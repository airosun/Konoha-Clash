// Konoha Clash rules engine. Pure state in, state out: no sockets, no timers, seeded randomness.
'use strict';
const { RULES, TEAM_BONUS, CARDS, STAGES, byId, stageById, validPlaces } = require('./cards');

function rnd(g) { let t = g.seed = (g.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (g, a) => a[(rnd(g) * a.length) | 0];
function shuffle(g, a) { for (let i = a.length - 1; i > 0; i--) { const j = (rnd(g) * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
// o = the side this card is on
const mk = (g, id, o) => ({ uid: ++g.uid, id, o, mod: 0, up: true });
const def = c => byId[c.id];
const LANES = [0, 1, 2];

// ---------- setup ----------
// Takes locations from a list until there are 3, with no repeats and at most one mission.
function three(out, list) {
  for (const s of list) { if (out.length === 3) break; if (!out.includes(s) && !(s.tier === 'mission' && out.some(x => x.tier === 'mission'))) out.push(s); }
  return out;
}
// Each player brings 3 preferred locations (random ones fill any gaps). The match uses 3 of those 6, so one that both players picked is twice as likely.
function pickStages(g, places) {
  const six = [0, 1].flatMap(i => three((validPlaces(places[i]) ? places[i] : []).map(id => stageById[id]), shuffle(g, STAGES.slice())));
  return three([], shuffle(g, six)).map(s => s.id);
}
function newGame(decks, names, seed, stages, places = []) {
  const g = { seed: seed | 0, uid: 0, seq: 0, turn: 0, last: RULES.turns, over: false, winner: null, conceded: null, first: 0, steps: [], who: -1, tally: null, lastReveal: null, p: [], stages: [] };
  g.salt = (rnd(g) * 1e6) | 0;
  g.stages = (stages || pickStages(g, places)).map(id => ({ id, open: false, played: [false, false], lock: [0, 0], side: [[], []] }));
  // hops = how often their cards have moved, thrown = how many cards they've discarded, played = the turns they played a card on, pile = discarded cards, fallen = destroyed cards, charge = Tenten's bonus waiting for the next On Reveal card, gust = Temari's (Part 1) for the next card that moves
  g.p = decks.map((d, i) => ({ name: names[i], book: d.slice(), deck: shuffle(g, d.map(id => mk(g, id, i))), hand: [], energy: 0, bonus: 0, pile: [], fallen: [], charge: 0, gust: 0, left: 0, trained: 0, hops: 0, thrown: 0, played: {} }));
  for (const i of [0, 1]) for (let k = 0; k < RULES.openingHand; k++) draw(g, i);
  beginTurn(g);
  g.opening = g.steps; g.steps = null;
  return g;
}

// ---------- queries ----------
const stageIs = (g, s, id) => g.stages[s].open && g.stages[s].id === id;
const room = (g, s, i) => RULES.slots - g.stages[s].side[i].length;
const ups = (g, s, i) => g.stages[s].side[i].filter(c => c.up);
const mine = (g, i) => LANES.flatMap(s => ups(g, s, i));
const has = (c, id) => c.up && c.id === id && !c.muted;                 // is this card's Jutsu live?
const sideHas = (g, s, i, id) => g.stages[s].side[i].some(c => has(c, id));
const anyHas = (g, i, id) => LANES.some(s => sideHas(g, s, i, id));
const isOngoing = c => c.up && !c.muted && def(c).kw === 'ongoing';
const isExtra = c => !!def(c).token, isTrap = c => !!def(c).trap;
// cut = Tenten's (Part 1) discount on this card, left = Chakra unspent at the end of last turn
const costOf = (g, i, c) => Math.max(0, (def(c).cost === 6 && anyHas(g, i, 'karui') ? 5 : def(c).cost) - (c.cut || 0) - (c.id === 'narutol' ? g.p[i].left : 0));
const where = (g, i, uid) => { for (const s of LANES) { const c = g.stages[s].side[i].find(x => x.uid === uid); if (c) return [s, c]; } return null; };
const canMove = (g, c) => c.up && ((has(c, 'shisui') && !c.moved) || ((has(c, 'mu') || has(c, 'fu')) && !c.moved) || ((has(c, 'minato') || has(c, 'sasuker')) && c.moved !== g.turn));
const canAct = (g, c) => c.up && !c.muted && !c.acted && def(c).kw === 'activate' && c.turn < g.turn;
// why player i can't play card c at stage s, or null
function barred(g, s, i, c) {
  if (g.stages[s].lock[i] === g.turn) return 'Shikamaru’s shadow stops you playing cards there this turn.';
  if (stageIs(g, s, 'kamui') && g.turn > 4) return 'The Kamui Dimension is closed. No more cards can be played there.';
  if (c && stageIs(g, s, 'chunin') && def(c).cost > 3) return 'Only cards that cost 1 to 3 can be played at the Chunin Exam Arena.';
  return null;
}

const FALSE = [-3, -2, -1, 1, 2, 3, 4];
// Combat Power of every face-up card plus side totals. With a viewer, Genjutsu on the other side shows false numbers.
function compute(g, viewer) {
  const pow = {}, tot = LANES.map(() => [0, 0]);
  const side = [0, 1].map(i => {
    const all = mine(g, i);
    return { ongoing: all.filter(isOngoing).length, extra: all.filter(c => isExtra(c) && !isTrap(c)).length, tobirama: all.filter(c => has(c, 'tobirama')).length, hashirama: all.filter(c => has(c, 'hashirama')).length, hiashi: anyHas(g, i, 'hiashi') };
  });
  for (const s of LANES) for (const i of [0, 1]) {
    const cards = ups(g, s, i), foes = ups(g, s, 1 - i), I = side[i], team = {};
    for (const c of cards) { const d = def(c); if (d.team && !d.token) (team[d.team] = team[d.team] || new Set()).add(d.char); }
    const neji = cards.filter(c => has(c, 'neji')), here = cards.filter(isOngoing).length, asuma = cards.filter(c => has(c, 'asuma')).length, alone = cards.filter(x => !isTrap(x)).length === 1, tide = cards.filter(c => has(c, 'gengetsu'));
    const blade = sideHas(g, s, i, 'gaara') || stageIs(g, s, 'shikkotsu') ? 0 : 2 * foes.filter(x => has(x, 'itachis')).length, iai = foes.some(x => has(x, 'mifune'));
    for (const c of cards) {
      const d = def(c), on = isOngoing(c); let v = d.power + c.mod;
      if (has(c, 'hanabi') && here > 1) v += 2;
      if (has(c, 'hinata')) v += cards.filter(x => !isTrap(x)).length - 1;
      if (has(c, 'sasuke')) v += 2 * foes.filter(x => !isTrap(x)).length;
      if (has(c, 'madara')) v += 2 * (I.ongoing - 1);
      if (has(c, 'konohamaru')) v += I.extra;
      if (has(c, 'han') && alone) v += 3;
      if (has(c, 'hinatat') && foes.filter(x => !isTrap(x)).length > cards.filter(x => !isTrap(x)).length) v += 4;
      if (has(c, 'akatsuchi') && cards.length >= RULES.slots) v += 3;
      if (d.nature === 'Water') v += 2 * tide.filter(x => x !== c).length;
      if (has(c, 'utakata')) v += g.p[i].hand.length;
      if (!d.trap && !(I.hiashi && on)) v -= blade;
      if (on) v += 2 * neji.filter(x => x !== c).length;
      if (d.power <= 2 && !d.trap) v += I.tobirama;
      if (!d.trap) v += I.hashirama - (has(c, 'hashirama') ? 1 : 0);
      if (d.team && !d.token && !iai) { const n = TEAM_BONUS[Math.min(4, team[d.team].size)]; v += n && n + asuma; }
      if (stageIs(g, s, 'leaf')) v += 1;
      if (stageIs(g, s, 'myoboku') && d.token) v += 2;
      if (stageIs(g, s, 'rain') && !(I.hiashi && on)) v -= 1;
      if (stageIs(g, s, 'hyuga') && on) v += 2;
      if (stageIs(g, s, 'fire') && d.nature === 'Fire') v += 2;
      if (stageIs(g, s, 'kumo') && d.cost >= 5) v += 3;
      if (stageIs(g, s, 'iron') && !d.nature && !d.trap) v += 2;
      pow[c.uid] = v; tot[s][i] += v;
    }
  }
  const whole = (s, i) => { if (sideHas(g, s, i, 'madarap')) tot[s][i] *= 2; };
  for (const s of LANES) for (const i of [0, 1]) whole(s, i);
  if (viewer !== undefined && !g.over) for (const s of LANES) {
    const i = 1 - viewer, cards = ups(g, s, i), fog = sideHas(g, s, i, 'kurenai'); tot[s][i] = 0;
    for (const c of cards) {
      if (c.mask) pow[c.uid] += byId[c.mask].power - def(c).power;
      if (fog) pow[c.uid] += FALSE[(c.uid * 31 + g.salt) % 7];
      tot[s][i] += pow[c.uid];
    }
    whole(s, i);
  }
  return { pow, tot };
}
// What a mission counts for each side, or null at an ordinary location
function mission(g, s, C, viewer) {
  const st = g.stages[s]; if (!st.open || stageById[st.id].tier !== 'mission') return null;
  return [0, 1].map(i => {
    const cards = ups(g, s, i).filter(c => !isTrap(c)), seen = c => c.mask && viewer === 1 - i && !g.over ? byId[c.mask] : def(c);
    if (st.id === 'bridge') return cards.length;
    if (st.id === 'allied') return new Set(cards.map(c => seen(c).team).filter(Boolean)).size;
    if (st.id === 'trial') return new Set(cards.map(c => seen(c).nature).filter(Boolean)).size;
    if (st.id === 'summit') return cards.length ? Math.max(...cards.map(c => C.pow[c.uid])) : 0;
    if (st.id === 'akatsuki') return cards.length ? C.tot[s][i] : null;
    const team = {}; for (const c of cards) { const d = seen(c); if (d.team) (team[d.team] = team[d.team] || new Set()).add(d.char); }
    return Math.max(0, ...Object.values(team).map(t => t.size));
  });
}
// who holds stage s: 0, 1 or -1
function holder(g, s, C, viewer) {
  const m = mission(g, s, C, viewer), t = C.tot[s], up = (a, b) => a === b ? -1 : a > b ? 0 : 1;
  if (!m) return up(t[0], t[1]);
  if (g.stages[s].id === 'akatsuki') return m[0] === null && m[1] === null ? -1 : m[0] === null ? 1 : m[1] === null ? 0 : up(m[1], m[0]);
  return m[0] !== m[1] ? up(m[0], m[1]) : up(t[0], t[1]);
}
function standing(g) {   // [stages held by 0, by 1, total 0, total 1]
  const C = compute(g), r = [0, 0, 0, 0];
  for (const s of LANES) { const w = holder(g, s, C); if (w >= 0) r[w]++; r[2] += C.tot[s][0]; r[3] += C.tot[s][1]; }
  return r;
}
const leader = r => r[0] !== r[1] ? (r[0] > r[1] ? 0 : 1) : r[2] !== r[3] ? (r[2] > r[3] ? 0 : 1) : -1;

// ---------- actions ----------
// A disguised card is written as a marker, so each player's log shows the name that player should see.
const nm = c => c.mask ? `\u0001${c.o}|${c.id}|${c.mask}\u0002` : def(c).name;
const read = (text, viewer) => text.replace(/\u0001(\d)\|(\w+)\|(\w+)\u0002/g, (_, o, real, mask) => byId[+o === viewer ? real : mask].name);
// fx tells the client which animation to play: { id: Jutsu or location, src: uid of the card using it, ko: uid destroyed, card: id discarded, stage: index }
// call = the name of the Jutsu being used, said first. act() leaves one in g.call for the first thing that happens.
function step(g, text, hot, kind, fx, call) {
  if (!g.steps) return;
  if (!call && g.call) { call = g.call; g.call = null; }
  if (call) text = `${call}! ${text}`;
  g.steps.push({ text: [read(text, 0), read(text, 1)], hot: (hot || []).map(c => c.uid), kind: kind || '', fx: fx || null, call: call || null, who: g.who, turn: g.turn, view: [snapshot(g, 0), snapshot(g, 1)] });
}
const own = (g, i, c) => `${g.p[i].name}’s ${nm(c)}`;
const sName = (g, s) => g.stages[s].open ? stageById[g.stages[s].id].name : ['the left location', 'the middle location', 'the right location'][s];
function draw(g, i) { const P = g.p[i]; if (!P.deck.length || P.hand.length >= RULES.handLimit) return false; P.hand.push(P.deck.pop()); return true; }
function toHand(g, i, c) { if (g.p[i].hand.length >= RULES.handLimit) return false; c.up = true; c.o = i; g.p[i].hand.push(c); return true; }
function add(g, s, i, c, at) { if (room(g, s, i) <= 0) return false; c.up = true; c.o = i; const side = g.stages[s].side[i]; side.splice(at ?? side.length, 0, c); return true; }
const otherRoom = (g, s, i) => LANES.filter(t => t !== s && room(g, t, i) > 0);
const weakest = (g, cards) => { const { pow } = compute(g); return cards.slice().reverse().sort((a, b) => pow[a.uid] - pow[b.uid])[0]; };   // ties: the most recent card

const strongest = (g, cards) => { const { pow } = compute(g); return cards.filter(c => !isTrap(c)).reverse().sort((a, b) => pow[b.uid] - pow[a.uid])[0]; };
const J = id => byId[id].jutsu;
function become(g, c, id, text) { const call = J(c.id); c.id = id; c.mask = null; step(g, text, [c], 'up', { id: 'transform', src: c.uid }, call); }
// Move an in-play card. Returns false if there's no room.
function shift(g, s, i, c, t, text, fx, call) {
  const side = g.stages[s].side[i], k = side.indexOf(c); if (k < 0 || s === t || room(g, t, i) <= 0) return false;
  side.splice(k, 1); g.stages[t].side[i].push(c); g.p[i].hops++; c.hop = true;
  if (has(c, 'minato')) c.mod++;
  const gust = isTrap(c) ? 0 : g.p[i].gust; if (gust) { g.p[i].gust = 0; c.mod += gust; }
  const iwa = stageIs(g, t, 'iwa') && !isTrap(c); if (iwa) c.mod += 2;
  step(g, text, [c], 'move', fx, call);
  if (gust) step(g, `Temari’s wind carries ${nm(c)}: +${gust} Combat Power.`, [c], 'up', { id: 'temari1', src: c.uid });
  if (iwa) step(g, `Hidden Stone Village: ${own(g, i, c)} gets +2 Combat Power for moving here.`, [c], 'up', { id: 'iwa', stage: t });
  if (has(c, 'mu')) { const x = mk(g, 'muclone'); x.mod = def(c).power + c.mod - (iwa ? 2 : 0) - def(x).power; if (add(g, s, i, x, k)) step(g, `${nm(c)} splits in two and leaves a Mu Clone behind.`, [x], 'up', { id: 'mu', src: c.uid }, call ? null : J('mu')); }
  for (const x of ups(g, t, i)) if (x !== c && has(x, 'karin') && !isTrap(c)) { x.mod += 2; step(g, `${nm(x)} senses ${nm(c)} arriving: +2 Combat Power.`, [x], 'up', { id: 'karin', src: x.uid }, J('karin')); }
  if (has(c, 'fu')) boost(g, i, ups(g, t, i).filter(x => x !== c && !isTrap(x)), 1, c, 'fu', `${nm(c)} scatters glittering powder: ${g.p[i].name}’s other cards here get +1 Combat Power.`);
  if (has(c, 'sasuker')) { const x = strongest(g, ups(g, t, 1 - i)); if (x) weaken(g, t, 1 - i, [x], 1, { id: 'sasuker', src: c.uid }, i); }
  if (has(c, 'lee')) become(g, c, 'lee2', 'Rock Lee opens the Gates and becomes Gates Open Lee!');
  return true;
}
const guarded = (g, i, c) => isOngoing(c) && anyHas(g, i, 'hiashi');
// Gaara's sand: true if it stops an enemy effect on side i of stage s
function sand(g, s, i) {
  const p = g.stages[s].side[i].find(c => has(c, 'gaara')); if (!p) return false;
  step(g, `${own(g, i, p)} shields the cards here with sand.`, ups(g, s, i), 'block', { id: 'gaara', src: p.uid }, J('gaara')); return true;
}
// Destroy card c at stage s on side i. by = the player doing it, or -1 for a location. Returns true if it was destroyed.
function destroy(g, s, i, c, by, fx) {
  const side = g.stages[s].side[i]; let k = side.indexOf(c); if (k < 0) return false;
  if (stageIs(g, s, 'suna')) { step(g, `The Hidden Sand Village protects ${own(g, i, c)}.`, [c], 'block', { id: 'suna', stage: s }); return false; }
  if (by === 1 - i && sideHas(g, s, i, 'gaara')) return false;
  if (guarded(g, i, c)) { step(g, `Hiashi protects ${own(g, i, c)}.`, [c], 'block', { id: 'hiashi' }, J('hiashi')); return false; }
  if (has(c, 'kakuzug') && (c.hearts || 0) < 3) { c.hearts = (c.hearts || 0) + 1; c.mod += 2; const n = 3 - c.hearts; step(g, `${own(g, i, c)} loses a heart but lives on: +2 Combat Power. ${n ? `He can do that ${n} more time${n > 1 ? 's' : ''}.` : 'That was his last spare heart.'}`, [c], 'up', { id: 'kakuzug', src: c.uid }, J('kakuzug')); return false; }
  if (has(c, 'shisui') && !c.sub && otherRoom(g, s, i).length) { c.sub = true; c.mod += 2; shift(g, s, i, c, pick(g, otherRoom(g, s, i)), `Substitution! ${own(g, i, c)} escapes with +2 Combat Power.`, { id: 'sub', src: c.uid }); return false; }
  const live = id => has(c, id), zetsu = live('zetsu'), hidan = live('hidan'), chiyo = live('chiyo'), tobi = live('tobi'), ritual = live('hidanb');
  c.mask = null; side.splice(k, 1);
  step(g, `${own(g, i, c)} is destroyed.`, [], 'ko', { ...fx, ko: c.uid });
  if (!isTrap(c)) { const x = side.find(y => has(y, 'konan') && y.paper !== g.turn); if (x) { x.paper = g.turn; const p = mk(g, 'paper'); if (add(g, s, i, p, Math.min(k, side.length))) step(g, 'Konan’s Paper Clone takes its place.', [p], 'up', { id: 'konan', src: x.uid }, J('konan')); } }
  if (!isTrap(c)) {
    for (const x of mine(g, i)) if (has(x, 'blackz')) { x.mod++; step(g, `${nm(x)} feeds on the loss: +1 Combat Power.`, [x], 'up', { id: 'blackz', src: x.uid }, J('blackz')); }
    for (const x of ups(g, s, i)) if (has(x, 'roshi')) become(g, x, 'roshi2', 'Roshi lets the beast out and becomes Four-Tails Son Goku!');
  }
  if (zetsu) { const o = otherRoom(g, s, i); if (o.length) { const t = pick(g, o), x = mk(g, 'zclone'); add(g, t, i, x); step(g, `A Zetsu Clone grows at ${sName(g, t)}.`, [x], 'up', { id: 'zetsu' }, J('zetsu')); } }
  if (chiyo) { const o = ups(g, s, i).filter(x => !isTrap(x)); if (o.length) { o.forEach(x => { x.mod += 2; }); step(g, `Chiyo gives her life: ${g.p[i].name}’s other cards here get +2 Combat Power.`, o, 'up', { id: 'chiyo' }, J('chiyo')); } }
  if (tobi) { const n = [0, 1].filter(() => draw(g, i)).length; if (n) step(g, `Tobi was just playing around. ${g.p[i].name} draws ${n > 1 ? 'two cards' : 'a card'}.`, [], 'up', { id: 'tobi', o: i }, J('tobi')); }
  if (ritual) { const x = strongest(g, ups(g, s, 1 - i)); g.call = J('hidanb'); if (x && !sand(g, s, 1 - i)) destroy(g, s, 1 - i, x, i, { id: 'hidanb' }); g.call = null; }
  if (hidan) { c.mod += 2; if (toHand(g, i, c)) { step(g, `Hidan can’t die. He returns to ${g.p[i].name}’s hand with +2 Combat Power.`, [], 'up', { id: 'hidan', o: i }, J('hidan')); return true; } }
  if (!isExtra(c)) g.p[i].fallen.push(def(c).form || c.id);
  return true;
}
function discard(g, i, c, fx) {
  const P = g.p[i], k = P.hand.indexOf(c); if (k < 0) return;
  P.hand.splice(k, 1); P.thrown++; step(g, `${P.name} discards ${nm(c)}.`, [], 'ko', { ...fx, card: c.id });
  if (c.id === 'kimimaro') { c.id = 'kimimaro2'; P.hand.push(c); step(g, `Kimimaro returns to ${P.name}’s hand as Curse Mark Kimimaro!`, [], 'up', { id: 'kimimaro', o: i }, J('kimimaro')); }
  else if (c.id === 'suigetsu' && LANES.some(s => room(g, s, i) > 0)) { const s = pick(g, LANES.filter(t => room(g, t, i) > 0)); c.turn = g.turn; c.seq = ++g.seq; add(g, s, i, c); step(g, `Suigetsu turns to water and joins ${sName(g, s)}.`, [c], 'up', { id: 'suigetsu', src: c.uid }, J('suigetsu')); }
  else P.pile.push(c);
  if (c.id === 'kidomaruc') { const x = strongest(g, mine(g, 1 - i)); if (x) { g.call = J('kidomaruc'); weaken(g, where(g, 1 - i, x.uid)[0], 1 - i, [x], 3, { id: 'kidomaruc' }, i); g.call = null; } }
  for (const x of mine(g, i)) if (has(x, 'sasuke1')) become(g, x, 'sasuke1c', 'The Curse Mark spreads! Sasuke becomes Curse Mark Sasuke.');
  for (const x of mine(g, i)) if (has(x, 'kidomaru')) { x.mod += 2; step(g, `${nm(x)} gets +2 Combat Power from the discard.`, [x], 'up', { id: 'kidomaru', src: x.uid }, J('kidomaru')); }
}
// Lower the Combat Power of some cards on side i, unless they're protected. Returns how many were lowered.
function weaken(g, s, i, cards, n, fx, by, text) {
  cards = cards.filter(c => !isTrap(c)); if (!cards.length) return 0;
  if (stageIs(g, s, 'shikkotsu')) { step(g, 'The slugs of Shikkotsu Forest heal the damage. Nothing here is weakened.', cards, 'block', { id: 'shikkotsu', stage: s }); return 0; }
  if (by === 1 - i && sand(g, s, i)) return 0;
  const hit = cards.filter(c => !guarded(g, i, c)), safe = cards.filter(c => !hit.includes(c));
  if (safe.length) step(g, `Hiashi protects ${safe.map(nm).join(', ')}.`, safe, 'block', { id: 'hiashi' }, J('hiashi'));
  if (!hit.length) return 0;
  hit.forEach(c => { c.mod -= n; });
  step(g, text ? text(hit.length) : `${hit.map(c => own(g, i, c)).join(', ')} ${hit.length > 1 ? 'lose' : 'loses'} ${n} Combat Power.`, hit, 'down', fx);
  return hit.length;
}
function boost(g, i, cards, n, src, id, text) { if (!cards.length) return; cards.forEach(c => { c.mod += n; }); step(g, text, cards, 'up', { id, src: src.uid }); }
function byCost(g, hand, high) { if (!hand.length) return null; const v = hand.map(c => def(c).cost), best = high ? Math.max(...v) : Math.min(...v); return pick(g, hand.filter(c => def(c).cost === best)); }
function sacrifice(g, s, i, c) { const x = weakest(g, ups(g, s, i).filter(y => y !== c)); if (!x) return null; const p = compute(g).pow[x.uid]; return destroy(g, s, i, x, i, { id: c.id, src: c.uid }) ? { p } : null; }

// On Reveal Jutsu. c = the card using it (Kakashi can use someone else's).
const REVEAL = {
  kakuzu(g, s, i, c) { const r = sacrifice(g, s, i, c); if (r && r.p > 0) boost(g, i, [c], r.p, c, 'gain', `${nm(c)} takes its heart: +${r.p} Combat Power.`); },
  deidara(g, s, i, c) { if (sacrifice(g, s, i, c)) weaken(g, s, 1 - i, ups(g, s, 1 - i), 2, { id: 'deidara', src: c.uid }, i, () => 'Enemy cards here lose 2 Combat Power.'); },
  pain(g, s, i, c) {
    step(g, `${nm(c)} blasts everything here away.`, [...ups(g, s, i), ...ups(g, s, 1 - i)].filter(x => x !== c), 'down', { id: 'pain', src: c.uid });
    if (ups(g, s, 1 - i).length) sand(g, s, 1 - i);
    for (const k of [i, 1 - i]) for (const x of ups(g, s, k)) if (x !== c) destroy(g, s, k, x, i, { id: 'crush' });
  },
  kabuto(g, s, i, c) { const x = byCost(g, g.p[i].hand, false); if (x) discard(g, i, x, { id: 'kabuto', src: c.uid }); },
  tayuya(g, s, i, c) { if (g.p[i].hand.length) discard(g, i, pick(g, g.p[i].hand), { id: 'tayuya', src: c.uid }); weaken(g, s, 1 - i, ups(g, s, 1 - i), 1, { id: 'tayuya', src: c.uid }, i, () => `${nm(c)}’s flute weakens enemy cards here: -1 Combat Power.`); },
  jirobo(g, s, i, c) { const x = byCost(g, g.p[i].hand, true); if (!x) return; const n = def(x).cost; discard(g, i, x, { id: 'jirobo', src: c.uid }); boost(g, i, [c], n, c, 'gain', `${nm(c)} gains ${n} Combat Power.`); },
  orochimaru(g, s, i, c) {
    const P = g.p[i]; if (!P.pile.length || room(g, s, i) <= 0) return;
    const v = x => def(x).power + x.mod, x = P.pile.slice().sort((a, b) => v(b) - v(a))[0];
    P.pile.splice(P.pile.indexOf(x), 1); x.turn = g.turn; x.seq = ++g.seq; add(g, s, i, x); step(g, `${nm(c)} brings back ${nm(x)}.`, [x], 'up', { id: 'orochimaru', src: c.uid });
  },
  tenten(g, s, i, c) { g.p[i].charge += 2; step(g, `${g.p[i].name}’s next On Reveal card gets +2 Combat Power.`, [c], 'up', { id: 'tenten', src: c.uid }); },
  sakura(g, s, i, c) { const o = ups(g, s, i).filter(x => x !== c && !isTrap(x)); if (!o.length) return; o.forEach(x => { x.mod += def(x).team === 'Team 7' ? 2 : 1; }); step(g, `${nm(c)} heals the cards here.`, o, 'up', { id: 'sakura', src: c.uid }); },
  kakashi(g, s, i, c) { const id = g.lastReveal; if (!id) return; step(g, `${nm(c)} copies ${byId[id].name}’s Jutsu.`, [c], 'up', { id: 'kakashi', src: c.uid }); g.call = J(id); REVEAL[id](g, s, i, c); },
  jiraiya(g, s, i, c) { const o = otherRoom(g, s, i); if (!o.length) return; const t = pick(g, o), x = mk(g, 'toad'); add(g, t, i, x); step(g, `${nm(c)} summons a Toad at ${sName(g, t)}.`, [x], 'up', { id: 'jiraiya', src: c.uid }); },
  hiruzen(g, s, i, c) { const n = new Set(mine(g, i).map(x => def(x).nature).filter(Boolean)).size; if (n) boost(g, i, [c], 2 * n, c, 'hiruzen', `${nm(c)} masters ${n} Chakra Nature${n > 1 ? 's' : ''}: +${2 * n} Combat Power.`); },
  tsunade(g, s, i, c) {
    const low = mine(g, i).filter(x => x.mod < 0); if (low.length) { low.forEach(x => { x.mod = 0; }); step(g, `${nm(c)} restores ${g.p[i].name}’s weakened cards.`, low, 'up', { id: 'tsunade', src: c.uid }); }
    boost(g, i, ups(g, s, i).filter(x => x !== c && !isTrap(x)), 1, c, 'tsunade', `${g.p[i].name}’s other cards here get +1 Combat Power.`);
  },
  naruto1(g, s, i, c) { const made = []; for (const t of LANES) if (t !== s) { const x = mk(g, 'sclone'); if (add(g, t, i, x)) made.push(x); } if (made.length) step(g, 'Clones join the other locations.', made, 'up', { id: 'naruto1', src: c.uid }); },
  kiba(g, s, i, c) { const x = mk(g, 'akamaru'); x.mod = def(c).power + c.mod - def(x).power; if (add(g, s, i, x)) step(g, 'Akamaru joins in.', [x], 'up', { id: 'kiba', src: c.uid }); },
  kankuro(g, s, i, c) { const n = ['crow', 'blackant'].filter(id => toHand(g, i, mk(g, id, i))).length; if (n) step(g, `${n > 1 ? 'Crow and Black Ant join' : 'Crow joins'} ${g.p[i].name}’s hand.`, [c], 'up', { id: 'kankuro', src: c.uid }); },
  shizune(g, s, i, c) { weaken(g, s, 1 - i, shuffle(g, ups(g, s, 1 - i).filter(x => !isTrap(x))).slice(0, 2), 1, { id: 'shizune', src: c.uid }, i); },
  kisame(g, s, i, c) { const n = weaken(g, s, 1 - i, ups(g, s, 1 - i), 1, { id: 'kisame', src: c.uid }, i, () => 'The blade shaves 1 Combat Power off each enemy card here.'); if (n) boost(g, i, [c], n, c, 'gain', `${nm(c)} gains ${n} Combat Power.`); },
  hanzo(g, s, i, c) { const { pow } = compute(g), e = ups(g, s, 1 - i).filter(x => !isTrap(x) && pow[x.uid] <= 1); if (!e.length || sand(g, s, 1 - i)) return; e.forEach(x => destroy(g, s, 1 - i, x, i, { id: 'hanzo', src: c.uid })); },
  ino(g, s, i, c) {
    const x = weakest(g, ups(g, s, 1 - i).filter(y => !isTrap(y))); if (!x || sand(g, s, 1 - i)) return;
    const a = g.stages[s].side[i], b = g.stages[s].side[1 - i]; if (!a.includes(c)) return;
    x.mask = null; c.mask = null; a[a.indexOf(c)] = x; b[b.indexOf(x)] = c; x.o = i; c.o = 1 - i;
    step(g, `${nm(c)} and ${nm(x)} swap sides.`, [c, x], 'move', { id: 'ino', src: c.uid });
  },
  shikamaru(g, s, i, c) { if (g.turn >= g.last) return; g.stages[s].lock[1 - i] = g.turn + 1; step(g, `${g.p[1 - i].name} can’t play cards here next turn.`, [c], 'up', { id: 'shikamaru', src: c.uid, stage: s }); },
  yamato(g, s, i, c) { const n = ups(g, s, i).some(x => x !== c && ['Earth', 'Water'].includes(def(x).nature)) ? 2 : 1, made = []; for (let k = 0; k < n; k++) { const x = mk(g, 'wall'); if (add(g, s, 1 - i, x)) made.push(x); } if (made.length) step(g, `${made.length > 1 ? 'Two Wood Walls block' : 'A Wood Wall blocks'} ${g.p[1 - i].name}’s side.`, made, 'down', { id: 'yamato', src: c.uid }); },
  temari(g, s, i, c) { const e = ups(g, s, 1 - i).filter(x => !isTrap(x)), o = otherRoom(g, s, 1 - i); if (!e.length || !o.length || sand(g, s, 1 - i)) return; const x = pick(g, e), t = pick(g, o); shift(g, s, 1 - i, x, t, `${nm(c)} blows ${own(g, 1 - i, x)} to ${sName(g, t)}.`, { id: 'temari', src: c.uid }); },
  danzo(g, s, i, c) {
    const e = ups(g, s, 1 - i).filter(x => def(x).kw && def(x).kw !== 'cost' && !x.muted && def(x).cost !== null); if (!e.length) return;
    const top = Math.max(...e.map(x => def(x).cost)), x = pick(g, e.filter(y => def(y).cost === top));
    if (guarded(g, 1 - i, x)) return step(g, `Hiashi protects ${own(g, 1 - i, x)}.`, [x], 'block', { id: 'hiashi' }, J('hiashi'));
    const was = x.mask; x.mask = null; x.muted = true; step(g, `${nm(c)} switches off ${own(g, 1 - i, x)}’s Jutsu${was ? ` and breaks the disguise` : ''}.`, [x], 'down', { id: 'danzo', src: c.uid });
  },
  yugito(g, s, i, c) { g.p[i].bonus++; step(g, `${g.p[i].name} gets +1 Chakra next turn.`, [c], 'up', { id: 'yugito', src: c.uid }); },
  bee(g, s, i, c) { g.p[i].bonus += 2; step(g, `${g.p[i].name} gets +2 Chakra next turn.`, [c], 'up', { id: 'bee', src: c.uid }); },
  narutok(g, s, i, c) { boost(g, i, LANES.filter(t => t !== s).flatMap(t => ups(g, t, i)).filter(x => !isTrap(x)), 1, c, 'narutok', `${nm(c)} shares his Chakra: +1 Combat Power at the other locations.`); },
  haku(g, s, i, c) {
    const o = LANES.filter(t => t !== s).flatMap(t => ups(g, t, i).filter(x => x.seq).map(x => [t, x])).sort((a, b) => b[1].seq - a[1].seq)[0]; if (!o || room(g, s, i) <= 0) return;
    o[1].mod++; shift(g, o[0], i, o[1], s, `${nm(c)} brings ${nm(o[1])} here with +1 Combat Power.`, { id: 'haku', src: c.uid });
  },
  obito(g, s, i, c) { for (const x of ups(g, s, i)) { if (x === c || isTrap(x)) continue; const o = otherRoom(g, s, i); if (!o.length) break; const t = pick(g, o); x.mod += 2; shift(g, s, i, x, t, `${nm(x)} goes to ${sName(g, t)} with +2 Combat Power.`, { id: 'obito', src: c.uid }); } },
};
Object.assign(REVEAL, {
  nagato(g, s, i, c) {
    const P = g.p[i], made = [];
    for (let n = 0; n < 2; n++) { const o = otherRoom(g, s, i); if (!P.fallen.length || !o.length) break; const id = P.fallen.slice().sort((a, b) => byId[b].power - byId[a].power)[0], x = mk(g, id), t = pick(g, o); P.fallen.splice(P.fallen.indexOf(id), 1); x.turn = g.turn; x.seq = ++g.seq; add(g, t, i, x); made.push(x); }
    if (made.length) step(g, `${nm(c)} brings back ${made.map(nm).join(' and ')}.`, made, 'up', { id: 'nagato', src: c.uid });
  },
  sakon(g, s, i, c) { const P = g.p[i]; if (P.hand.length) discard(g, i, pick(g, P.hand), { id: 'sakon', src: c.uid }); if (draw(g, i)) step(g, `${P.name} draws a card.`, [], 'up', { id: 'sakon', src: c.uid, o: i }); },
  iruka(g, s, i, c) { if (draw(g, i)) step(g, `${g.p[i].name} draws a card.`, [c], 'up', { id: 'iruka', src: c.uid, o: i }); },
  kakashim(g, s, i, c) {   // never sets off another Kakashi, so two of them can't loop
    for (const x of ups(g, s, i).slice()) { if (x === c || x.muted || def(x).kw !== 'reveal' || def(x).char === 'kakashi' || !g.stages[s].side[i].includes(x)) continue; step(g, `${nm(c)} sets off ${nm(x)}’s Jutsu again.`, [x], 'up', { id: 'kakashim', src: c.uid }); act(g, s, i, x); }
  },
  sai(g, s, i, c) { const made = []; for (let n = 0; n < 2; n++) { const x = mk(g, 'inkbird'); if (add(g, s, i, x)) made.push(x); } if (made.length) step(g, `${nm(c)} draws ${made.length > 1 ? 'two Ink Birds' : 'an Ink Bird'} to life.`, made, 'up', { id: 'sai', src: c.uid }); },
  narutos(g, s, i, c) { const made = []; while (room(g, s, i) > 0) { const x = mk(g, 'sclone'); add(g, s, i, x); made.push(x); } if (made.length) step(g, `${nm(c)} fills the location with Shadow Clones.`, made, 'up', { id: 'narutos', src: c.uid }); },
  sasukem(g, s, i, c) { const x = strongest(g, ups(g, s, 1 - i)); if (x) weaken(g, s, 1 - i, [x], 4, { id: 'sasukem', src: c.uid }, i, () => `Black flames burn ${own(g, 1 - i, x)}: -4 Combat Power.`); },
  kushina(g, s, i, c) {
    const e = ups(g, s, 1 - i).filter(isOngoing), safe = e.filter(x => guarded(g, 1 - i, x)), hit = e.filter(x => !safe.includes(x));
    if (safe.length) step(g, `Hiashi protects ${safe.map(nm).join(', ')}.`, safe, 'block', { id: 'hiashi' }, J('hiashi'));
    if (hit.length) { hit.forEach(x => { x.muted = true; }); step(g, `${nm(c)} chains up ${hit.map(x => own(g, 1 - i, x)).join(', ')}: ${hit.length > 1 ? 'their Ongoing Jutsu are' : 'that Ongoing Jutsu is'} switched off.`, hit, 'down', { id: 'kushina', src: c.uid }); }
  },
  onoki(g, s, i, c) { const x = strongest(g, ups(g, s, 1 - i)); if (!x || sand(g, s, 1 - i)) return; destroy(g, s, 1 - i, x, i, { id: 'onoki', src: c.uid }); },
});
// the last card player i played that's still at stage s
const lastPlayed = (g, s, i) => ups(g, s, i).filter(x => x.seq && !isTrap(x)).sort((a, b) => b.seq - a.seq)[0];
Object.assign(REVEAL, {
  anko(g, s, i, c) { if (g.p[i].hand.length) discard(g, i, pick(g, g.p[i].hand), { id: 'anko', src: c.uid }); const x = mk(g, 'snake'); if (add(g, s, i, x)) step(g, `${nm(c)} calls a Giant Snake.`, [x], 'up', { id: 'anko', src: c.uid }); },
  kurotsuchi(g, s, i, c) { if (g.stages[s].side[1 - i].some(x => !x.up || (x.seq && x.turn === g.turn))) boost(g, i, [c], 3, c, 'kurotsuchi', `${nm(c)} catches ${g.p[1 - i].name} mid-move: +3 Combat Power.`); },
  yagura(g, s, i, c) { const x = strongest(g, ups(g, s, 1 - i)); if (!x) return; const { pow } = compute(g), n = pow[x.uid] - pow[c.uid]; if (n > 0) boost(g, i, [c], n, c, 'yagura', `${nm(c)} mirrors ${own(g, 1 - i, x)}: +${n} Combat Power.`); },
  jiraiyas(g, s, i, c) { boost(g, i, mine(g, i).filter(x => isExtra(x) && !isTrap(x)), 2, c, 'jiraiyas', `${nm(c)} rallies ${g.p[i].name}’s Summons: +2 Combat Power.`); },
  kabutos(g, s, i, c) { const made = []; LANES.filter(t => t !== s).forEach((t, n) => { const x = mk(g, n ? 'edorasa' : 'edogen'); if (add(g, t, i, x)) made.push(x); }); if (made.length) step(g, `${nm(c)} raises ${made.map(nm).join(' and ')}.`, made, 'up', { id: 'kabutos', src: c.uid }); },
  chojuro(g, s, i, c) { const x = lastPlayed(g, s, 1 - i); if (x) weaken(g, s, 1 - i, [x], 2, { id: 'chojuro', src: c.uid }, i); },
  masked(g, s, i, c) {
    const x = lastPlayed(g, s, 1 - i); if (!x || def(x).cost === null || def(x).cost > 4 || g.p[1 - i].hand.length >= RULES.handLimit || sand(g, s, 1 - i)) return;
    const side = g.stages[s].side[1 - i], name = own(g, 1 - i, x); side.splice(side.indexOf(x), 1);
    const y = mk(g, def(x).form || x.id, 1 - i); toHand(g, 1 - i, y); step(g, `${nm(c)} warps ${name} back to ${g.p[1 - i].name}’s hand.`, [], 'move', { id: 'masked', src: c.uid });   // it comes back as a fresh copy
  },
  narutosage(g, s, i, c) { if (!g.p[i].played[g.turn - 1]) boost(g, i, [c], 6, c, 'narutosage', `${nm(c)} sat still and gathered nature energy: +6 Combat Power.`); },
  minaton(g, s, i, c) { const n = g.p[i].hops; if (n) boost(g, i, [c], 2 * n, c, 'minaton', `${nm(c)} counts ${n} move${n > 1 ? 's' : ''}: +${2 * n} Combat Power.`); },
});
// places Kaguya can bring in: they all do something straight away
const REALMS = ['leaf', 'myoboku', 'rain', 'uchiha', 'mist', 'hyuga', 'fire', 'suna', 'kumo', 'iwa', 'iron', 'ramen', 'shikkotsu'];
Object.assign(REVEAL, {
  obitot(g, s, i, c) { let n = 0; for (const x of ups(g, s, i)) if (x !== c) { const p = compute(g).pow[x.uid]; if (destroy(g, s, i, x, i, { id: 'obitot', src: c.uid })) n += p; } if (n > 0) boost(g, i, [c], n, c, 'gain', `${nm(c)} absorbs them all: +${n} Combat Power.`); },
  orochi8(g, s, i, c) { const n = g.p[i].thrown; if (n) boost(g, i, [c], 2 * n, c, 'orochi8', `${nm(c)} feeds on ${n} discarded card${n > 1 ? 's' : ''}: +${2 * n} Combat Power.`); },
  ao(g, s, i, c) { const n = g.p[1 - i].hand.length; if (n) boost(g, i, [c], n, c, 'ao', `${nm(c)} counts ${n} card${n > 1 ? 's' : ''} in ${g.p[1 - i].name}’s hand: +${n} Combat Power.`); },
  sakuras(g, s, i, c) { boost(g, i, mine(g, i).filter(x => x !== c && def(x).kw === 'reveal'), 2, c, 'sakuras', `${nm(c)} heals ${g.p[i].name}’s other On Reveal cards: +2 Combat Power.`); },
  konana(g, s, i, c) { const made = []; for (const t of LANES) { const x = mk(g, 'paper'); if (add(g, t, i, x)) made.push(x); } if (made.length) step(g, `${nm(c)} scatters Paper Clones everywhere.`, made, 'up', { id: 'konana', src: c.uid }); },
  sasorip(g, s, i, c) { const x = mk(g, 'kazekage3'); if (add(g, s, i, x)) step(g, `${nm(c)} brings out the Third Kazekage puppet.`, [x], 'up', { id: 'sasorip', src: c.uid }); },
  shinos(g, s, i, c) { const x = mk(g, 'parasite'); if (add(g, s, 1 - i, x)) step(g, `A Parasite latches on to ${g.p[1 - i].name}’s side: -2 Combat Power.`, [x], 'down', { id: 'shinos', src: c.uid }); },
  kisamef(g, s, i, c) { const n = mine(g, 1 - i).filter(x => !isTrap(x) && x.mod < 0).length; if (n) boost(g, i, [c], 2 * n, c, 'kisamef', `${nm(c)} drinks in the stolen Chakra of ${n} weakened card${n > 1 ? 's' : ''}: +${2 * n} Combat Power.`); },
  shikamarus(g, s, i, c) { if (g.turn >= g.last) return; g.p[1 - i].bonus--; step(g, `${nm(c)} pins ${g.p[1 - i].name} down: 1 less Chakra next turn.`, [c], 'up', { id: 'shikamarus', src: c.uid }); },
  kaguya(g, s, i, c) { const st = g.stages[s], was = sName(g, s); st.id = pick(g, REALMS.filter(id => !g.stages.some(x => x.id === id))); st.open = true; st.played = [true, true]; step(g, `${nm(c)} shifts dimensions. ${was} becomes ${stageById[st.id].name}. ${stageById[st.id].text}`, [c], 'up', { id: 'open', stage: s }); },
  naruto6(g, s, i, c) { boost(g, i, mine(g, i).filter(x => x !== c && def(x).cost >= 5), 2, c, 'naruto6', `${nm(c)} shares the power of the Six Paths: +2 Combat Power for ${g.p[i].name}’s other big cards.`); },
  shisuis(g, s, i, c) { boost(g, i, mine(g, i).filter(x => x !== c && x.hop && !isTrap(x)), 2, c, 'shisuis', `${nm(c)} covers ${g.p[i].name}’s fast movers: +2 Combat Power.`); },
});
Object.assign(REVEAL, {
  tayuyac(g, s, i, c) { const P = g.p[i], all = P.hand.slice(); if (!all.length) return; for (const x of all) discard(g, i, x, { id: 'tayuyac', src: c.uid }); const n = all.filter(() => draw(g, i)).length; if (n) step(g, `${P.name} draws ${n} new card${n > 1 ? 's' : ''}.`, [], 'up', { id: 'tayuyac', src: c.uid, o: i }); },
  sakura1(g, s, i, c) { const x = weakest(g, ups(g, s, i).filter(y => y !== c && !isTrap(y))); if (x) boost(g, i, [x], 2, c, 'sakura1', `${nm(c)} cheers ${nm(x)} on: +2 Combat Power.`); },
  tsunadeh(g, s, i, c) { const { pow } = compute(g), o = ups(g, s, i).filter(x => x !== c && !isTrap(x) && pow[x.uid] < 4); if (!o.length) return; o.forEach(x => { x.mod += 4 - pow[x.uid]; }); step(g, `${nm(c)} brings ${o.map(nm).join(', ')} up to 4 Combat Power.`, o, 'up', { id: 'tsunadeh', src: c.uid }); },
  hashiramas(g, s, i, c) { const n = mine(g, i).filter(x => x !== c && !isTrap(x)).length; if (n) boost(g, i, [c], n, c, 'hashiramas', `${nm(c)} stands with ${n} other card${n > 1 ? 's' : ''}: +${n} Combat Power.`); },
  naruto4(g, s, i, c) {
    weaken(g, s, 1 - i, ups(g, s, 1 - i), 2, { id: 'naruto4', src: c.uid }, i, () => `${nm(c)} loses control: enemy cards here get -2 Combat Power.`);
    weaken(g, s, i, ups(g, s, i).filter(x => x !== c), 2, { id: 'naruto4', src: c.uid }, i, () => `${g.p[i].name}’s other cards here are caught in it too: -2 Combat Power.`);
  },
  kakashid(g, s, i, c) { const x = strongest(g, ups(g, s, 1 - i)), o = otherRoom(g, s, 1 - i); if (!x || !o.length || sand(g, s, 1 - i)) return; const t = pick(g, o); shift(g, s, 1 - i, x, t, `${nm(c)} warps ${own(g, 1 - i, x)} to ${sName(g, t)}.`, { id: 'kakashid', src: c.uid }); },
  neji1(g, s, i, c) {
    const x = lastPlayed(g, s, 1 - i); if (!x || x.muted || !def(x).kw || def(x).kw === 'cost' || def(x).cost === null || def(x).cost > 3) return;
    if (guarded(g, 1 - i, x)) return step(g, `Hiashi protects ${own(g, 1 - i, x)}.`, [x], 'block', { id: 'hiashi' }, J('hiashi'));
    x.muted = true; step(g, `${nm(c)} seals ${own(g, 1 - i, x)}’s Chakra points: that Jutsu is switched off.`, [x], 'down', { id: 'neji1', src: c.uid });
  },
  tenten1(g, s, i, c) { const x = byCost(g, g.p[i].hand, true); if (!x) return; x.cut = (x.cut || 0) + 1; step(g, `The highest-Cost card in ${g.p[i].name}’s hand costs 1 less.`, [c], 'up', { id: 'tenten1', src: c.uid, o: i }); },
  temari1(g, s, i, c) { g.p[i].gust += 2; step(g, `The next card of ${g.p[i].name}’s that moves gets +2 Combat Power.`, [c], 'up', { id: 'temari1', src: c.uid }); },
});
// run an On Reveal Jutsu, and say so when it had nothing to do
function act(g, s, i, c) { const n = g.steps && g.steps.length; g.call = J(c.id); REVEAL[c.id](g, s, i, c); g.call = null; if (g.steps && g.steps.length === n) step(g, `${nm(c)}’s ${J(c.id)} has nothing to work on.`, [c], 'fizz', { id: 'fizz', src: c.uid }); }
// Ongoing Jutsu are always on; this shows which cards one reaches as it arrives.
function announce(g, s, i, c) {
  if (!g.steps) return;
  const here = ups(g, s, i).filter(x => x !== c), all = mine(g, i).filter(x => x !== c), P = g.p[i].name;
  const to = { neji: here.filter(isOngoing), hinata: here, sasuke: ups(g, s, 1 - i), madara: all.filter(isOngoing), konohamaru: all.filter(x => isExtra(x) && !isTrap(x)), tobirama: all.filter(x => def(x).power <= 2 && !isTrap(x)), hiashi: [c, ...all.filter(isOngoing)], gaara: [c, ...here], hashirama: all.filter(x => !isTrap(x)), asuma: here.filter(x => def(x).team), itachis: ups(g, s, 1 - i), gengetsu: here.filter(x => def(x).nature === 'Water') }[c.id];
  const text = { neji: `${nm(c)} gives ${P}’s other Ongoing cards here +2 Combat Power.`, hinata: `${nm(c)} fights harder beside ${P}’s cards here.`, sasuke: `${nm(c)} gets stronger with every enemy here.`, madara: `${nm(c)} draws power from ${P}’s other Ongoing cards.`, konohamaru: `${nm(c)} gets stronger with ${P}’s Summons.`,
    tobirama: `${nm(c)} gives ${P}’s small cards +1 Combat Power.`, hiashi: `${nm(c)} protects ${P}’s Ongoing cards.`, gaara: `${nm(c)} guards ${P}’s cards here.`, konan: `${nm(c)} will replace a destroyed card here with a Paper Clone.`, kidomaru: `${nm(c)} waits for ${P} to discard.`, hashirama: `${nm(c)} gives ${P}’s other cards +1 Combat Power.`, asuma: `${nm(c)} makes ${P}’s team bonuses here stronger.`, zabuza: `${nm(c)} hides this place in mist. Enemy On Reveal Jutsu won’t happen here.`, karin: `${nm(c)} watches for ${P}’s cards moving here.`, hinatat: `${nm(c)} fights hardest when outnumbered.`, madarap: `${nm(c)} doubles ${P}’s total Combat Power here.`, rasa: `${nm(c)} spreads gold dust. Cards ${g.p[1 - i].name} plays here will get -2 Combat Power.`, akatsuchi: `${nm(c)} stands firm when ${P}’s side here is full.`, gengetsu: `${nm(c)} gives ${P}’s other Water cards here +2 Combat Power.`, blackz: `${nm(c)} waits for ${P}’s cards to fall.`, han: `${nm(c)} fights best with nobody in the way.`, utakata: `${nm(c)} gets stronger with every card in ${P}’s hand.`, mifune: `${nm(c)} cuts off ${g.p[1 - i].name}’s team bonuses here.`, karui: `${nm(c)} makes ${P}’s 6-Cost cards cost 1 less.`, itachis: `${nm(c)} pins enemy cards here down: -2 Combat Power.`, hanabi: `${nm(c)} fights better beside another Ongoing card.` }[c.id];
  step(g, text, to && to.length ? to : [c], 'on', { id: c.id, src: c.uid }, J(c.id));
}
const MASKS = ['kimimaro', 'choji', 'gaara1', 'minato'];   // 4-Cost cards that do nothing visible when they flip
function flip(g, s, i, c) {
  const st = g.stages[s], d = def(c), P = g.p[i];
  g.who = i; c.up = true; c.turn = g.turn; c.seq = ++g.seq; P.played[g.turn] = true;
  if (c.id === 'itachi') { const o = MASKS.filter(id => !P.book.includes(id)); c.mask = pick(g, o.length ? o : MASKS); }
  step(g, `${P.name} plays ${nm(c)}${st.open ? ` at ${stageById[st.id].name}` : ''}.`, [c], 'flip', { id: 'play', src: c.uid });
  if (sideHas(g, s, 1 - i, 'rasa')) { const r = st.side[1 - i].find(x => has(x, 'rasa')); g.call = J('rasa'); weaken(g, s, i, [c], 2, { id: 'rasa', src: r.uid }, 1 - i, () => `${nm(c)} is slowed by gold dust: -2 Combat Power.`); g.call = null; }
  if (d.kw === 'ongoing') announce(g, s, i, c);
  else if (d.kw === 'genjutsu') step(g, `The Combat Power on ${P.name}’s side here can’t be trusted.`, ups(g, s, i), 'on', { id: 'kurenai', src: c.uid }, J('kurenai'));
  else if (d.kw === 'reveal') {
    if (P.charge) { const n = P.charge; P.charge = 0; boost(g, i, [c], n, c, 'tenten', `Tenten’s weapons give ${nm(c)} +${n} Combat Power.`); }
    if (stageIs(g, s, 'mist')) step(g, `The mist hides everything. ${d.name}’s Jutsu doesn’t happen.`, [c], 'block', { id: 'mist', stage: s });
    else if (sideHas(g, s, 1 - i, 'zabuza')) { const z = st.side[1 - i].find(x => has(x, 'zabuza')); step(g, `${nm(z)}’s mist hides everything. ${nm(c)}’s Jutsu doesn’t happen.`, [c], 'block', { id: 'zabuza', src: z.uid }, J('zabuza')); }
    else {
      const twice = stageIs(g, s, 'uchiha');
      for (let n = 0; n < (twice ? 2 : 1) && st.side[i].includes(c); n++) { if (n) step(g, `Uchiha Hideout: ${d.name}’s Jutsu happens again.`, [c], 'up', { id: 'uchiha', stage: s }); act(g, s, i, c); }
      if (d.char !== 'kakashi') g.lastReveal = c.id;
    }
  }
  if (d.cost === 6) for (const x of mine(g, i)) if (has(x, 'gaara1')) become(g, x, 'gaara2', 'The One-Tail awakens! Gaara becomes One-Tail Shukaku.');
  if (!st.open) return;
  if (st.id === 'training' && P.trained !== g.turn) { P.trained = g.turn; P.bonus++; step(g, `Training Ground: ${P.name} gets +1 Chakra next turn.`, [], 'up', { id: 'training', stage: s, o: i }); }
  if (!st.played[i]) {   // locations that react to the first card played after they open
    st.played[i] = true;
    if (st.id === 'ryuchi' && P.hand.length) { discard(g, i, pick(g, P.hand), { id: 'ryuchi', stage: s }); if (st.side[i].includes(c)) { c.mod += 3; step(g, `Ryuchi Cave: ${nm(c)} gets +3 Combat Power.`, [c], 'up', { id: 'ryuchi', stage: s }); } }
    if (st.id === 'office' && draw(g, i)) step(g, `Hokage’s Office: ${P.name} draws a card.`, [], 'up', { id: 'office', stage: s, o: i });
    if (st.id === 'valley' && st.side[i].includes(c)) { step(g, 'The Valley of the End claims its first fighter.', [c], 'down', { id: 'valley', stage: s }); destroy(g, s, i, c, -1, { id: 'crush' }); }
  }
}
// use an Activate Jutsu
function activate(g, i, pl) {
  const w = where(g, i, pl.uid); g.who = i; if (!w || !canAct(g, w[1])) return;
  const [s, c] = w; c.acted = true;
  if (c.id === 'itachi') { c.mask = null; step(g, `It was a Genjutsu! ${g.p[i].name}’s card is really Itachi.`, [c], 'up', { id: 'itachi', src: c.uid }); g.call = J('itachi'); weaken(g, s, 1 - i, ups(g, s, 1 - i), 2, { id: 'itachi', src: c.uid }, i, () => 'Enemy cards here lose 2 Combat Power.'); }
  g.call = null;
  if (c.id === 'guyg') {
    if (!shift(g, s, i, c, pl.s, `${nm(c)} opens the Gate of Death and charges to ${sName(g, pl.s)}!`, { id: 'guyg', src: c.uid }, J('guyg'))) return step(g, `${nm(c)} has nowhere to go.`, [c], 'fizz', { id: 'fizz', src: c.uid });
    const x = strongest(g, ups(g, pl.s, 1 - i)); if (x && !sand(g, pl.s, 1 - i)) destroy(g, pl.s, 1 - i, x, i, { id: 'guyg', src: c.uid });
    destroy(g, pl.s, i, c, i, { id: 'crush' });
  }
  if (c.id === 'guy') { c.mod += 4; if (!shift(g, s, i, c, pl.s, `${nm(c)} opens the Gates and charges to ${sName(g, pl.s)}: +4 Combat Power!`, { id: 'guy', src: c.uid }, J('guy'))) step(g, `${nm(c)} has nowhere to go, but opens the Gates anyway: +4 Combat Power!`, [c], 'up', { id: 'guy', src: c.uid }, J('guy')); }
}

// ---------- turn flow ----------
function beginTurn(g) {
  g.turn++; g.who = -1;
  const k = g.turn - 1, st = g.stages[k]; if (st) st.open = true;
  for (const i of [0, 1]) { const P = g.p[i]; P.energy = Math.max(0, g.turn + P.bonus); P.bonus = 0; draw(g, i); }
  if (st) {
    step(g, `${stageById[st.id].name} opens. ${stageById[st.id].text}`, [], 'stage', { id: 'open', stage: k });
    if (st.id === 'forest') { const made = [0, 1].map(i => { const x = mk(g, 'snake'); return add(g, k, i, x) && x; }).filter(Boolean); if (made.length) step(g, 'Giant Snakes slither out of the Forest of Death.', made, 'up', { id: 'forest', stage: k }); }
  }
  const l = leader(standing(g)); g.first = l >= 0 ? l : (rnd(g) < 0.5 ? 0 : 1);
}
// plays, in order: { uid, s } plays a card, { uid, s, mv: 1 } moves one, { uid, s?, act: 1 } activates one. Returns an error string or null.
function check(g, i, plays) {
  if (!Array.isArray(plays) || plays.length > 20) return 'That turn could not be read.';
  let e = g.p[i].energy; const used = LANES.map(s => g.stages[s].side[i].length), seen = new Set(), bad = 'That move isn’t allowed.';
  for (const pl of plays) { if (!pl || typeof pl !== 'object') return bad; const k = pl.uid + (pl.act ? 'a' : ''); if (seen.has(k)) return bad; seen.add(k); }
  for (const pl of plays) if (pl.mv) {   // moves happen before anything is played
    const w = where(g, i, pl.uid); if (!w || !canMove(g, w[1]) || !LANES.includes(pl.s) || pl.s === w[0]) return bad;
    if (used[pl.s] >= RULES.slots) return 'Your side of that location is full.';
    if (w[1].id !== 'mu') used[w[0]]--;   // his clone takes the slot he leaves
    used[pl.s]++;
  }
  for (const pl of plays) if (!pl.mv) {
    if (pl.act) {
      const w = where(g, i, pl.uid); if (!w || !canAct(g, w[1])) return bad;
      if (w[1].id === 'guy' || w[1].id === 'guyg') { if (!LANES.includes(pl.s) || pl.s === w[0]) return bad; if (used[pl.s] >= RULES.slots) return 'Your side of that location is full.'; used[pl.s]++; }   // his old slot stays taken until he leaves
      continue;
    }
    const c = g.p[i].hand.find(x => x.uid === pl.uid); if (!c || !LANES.includes(pl.s)) return 'That card isn’t in your hand.';
    const no = barred(g, pl.s, i, c); if (no) return no;
    e -= costOf(g, i, c); if (e < 0) return 'Not enough Chakra.';
    if (++used[pl.s] > RULES.slots) return 'Your side of that location is full.';
  }
  return null;
}
function reveal(g, plays) {
  const order = [g.first, 1 - g.first], queue = [[], []];
  for (const i of order) { g.who = i; for (const pl of plays[i]) if (pl.mv) { const w = where(g, i, pl.uid); if (!w || !canMove(g, w[1])) continue; w[1].moved = g.turn; shift(g, w[0], i, w[1], pl.s, `${own(g, i, w[1])} moves to ${sName(g, pl.s)}.`, { id: 'move', src: w[1].uid }, w[1].mask ? null : J(w[1].id)); } }
  for (const i of [0, 1]) for (const pl of plays[i]) {
    if (pl.mv) continue; if (pl.act) { queue[i].push(pl); continue; }
    const P = g.p[i], c = P.hand.splice(P.hand.findIndex(x => x.uid === pl.uid), 1)[0];
    P.energy -= costOf(g, i, c); c.up = false; g.stages[pl.s].side[i].push(c); queue[i].push({ s: pl.s, c });
  }
  for (const i of order) {
    if (!plays[i].length) { g.who = i; step(g, `${g.p[i].name} plays nothing.`, [], 'pass'); }
    for (const q of queue[i]) if (q.act) activate(g, i, q); else flip(g, q.s, i, q.c);
  }
  // end of turn: card Jutsu, then locations, left to right
  for (const s of LANES) for (const i of order) for (const c of ups(g, s, i)) {
    g.who = i;
    if (has(c, 'sasori')) { const e = ups(g, s, 1 - i).filter(x => !isTrap(x)); if (e.length) { g.call = J('sasori'); weaken(g, s, 1 - i, [pick(g, e)], 1, { id: 'sasori', src: c.uid }, i); g.call = null; } }
    if (has(c, 'shino')) { const x = mk(g, 'insect'); if (add(g, s, i, x)) step(g, `${nm(c)} releases an Insect.`, [x], 'up', { id: 'shino', src: c.uid }, J('shino')); }
    if (has(c, 'mei') && ups(g, s, 1 - i).some(x => !isTrap(x))) { g.call = J('mei'); weaken(g, s, 1 - i, ups(g, s, 1 - i), 1, { id: 'mei', src: c.uid }, i, () => `${nm(c)}’s acid mist burns enemy cards here: -1 Combat Power.`); g.call = null; }
    if (has(c, 'darui') && g.p[i].energy > 0) { c.mod += 2; step(g, `${nm(c)} charges up with spare Chakra: +2 Combat Power.`, [c], 'up', { id: 'darui', src: c.uid }, J('darui')); }
    if (has(c, 'jugo') && g.p[i].hand.length) { g.call = J('jugo'); discard(g, i, pick(g, g.p[i].hand), { id: 'jugo', src: c.uid }); g.call = null; if (c.up && ups(g, s, i).includes(c)) boost(g, i, [c], 3, c, 'jugo', `${nm(c)} loses control: +3 Combat Power.`); }
    if (has(c, 'choji1') && g.p[i].energy > 0 && g.turn < g.last) { const n = Math.min(2, g.p[i].energy); g.p[i].energy -= n; g.p[i].bonus += n; step(g, `${nm(c)} stores ${n} Chakra for next turn.`, [c], 'up', { id: 'choji1', src: c.uid }, J('choji1')); }
    if (has(c, 'choji') && g.p[i].energy > 0) become(g, c, 'choji2', 'Choji uses his spare Chakra and becomes Butterfly Choji!');
  }
  for (const s of LANES) for (const i of order) if (room(g, s, i) <= 0) for (const c of ups(g, s, i)) if (has(c, 'kiba1')) { g.who = i; become(g, c, 'kiba1w', 'The whole pack is here! Kiba and Akamaru become Two-Headed Wolf.'); }
  for (const P of g.p) P.left = P.energy;
  g.who = -1;
  for (const s of LANES) if (stageIs(g, s, 'ramen')) { const fed = order.map(i => weakest(g, ups(g, s, i).filter(c => !isTrap(c)))).filter(Boolean); fed.forEach(c => { c.mod++; }); if (fed.length) step(g, `Ichiraku Ramen: ${fed.map(c => own(g, c.o, c)).join(' and ')} ${fed.length > 1 ? 'get' : 'gets'} +1 Combat Power.`, fed, 'up', { id: 'ramen', stage: s }); }
  for (const s of LANES) if (stageIs(g, s, 'orochi') && g.turn === 4) for (const i of order) { const P = g.p[i]; if (!P.fallen.length || room(g, s, i) <= 0) continue; const id = P.fallen.splice((rnd(g) * P.fallen.length) | 0, 1)[0], x = mk(g, id); x.turn = g.turn; x.seq = ++g.seq; add(g, s, i, x); step(g, `Orochimaru’s Hideout brings back ${own(g, i, x)}.`, [x], 'up', { id: 'orochi', stage: s }); }
  if (g.turn >= g.last) { g.over = true; g.winner = leader(standing(g)); LANES.forEach(s => [0, 1].forEach(i => ups(g, s, i).forEach(c => { c.mask = null; }))); }
  if (g.steps) g.tally = { turn: g.turn, rows: [0, 1].map(v => { const C = compute(g, v); return LANES.map(s => ({ n: g.stages[s].open ? stageById[g.stages[s].id].name : 'Hidden Location', t: [C.tot[s][v], C.tot[s][1 - v]], w: turnTo(holder(g, s, C, v), v) })); }) };
}
const turnTo = (w, viewer) => w < 0 ? 0 : w === viewer ? 1 : -1;
function playTurn(g, plays) { g.steps = []; reveal(g, plays); if (!g.over) beginTurn(g); const out = g.steps; g.steps = null; return out; }
function concede(g, i) { g.over = true; g.winner = 1 - i; g.conceded = i; g.stages.forEach(st => st.side.flat().forEach(c => { c.mask = null; })); }

// What player i may see. Enemy face-down cards carry no identity, and Genjutsu shows its false version.
function snapshot(g, i) {
  const C = compute(g, i), P = g.p[i], F = g.p[1 - i];
  const me = c => !c.up ? { u: c.uid, i: c.id, up: 0 } : { u: c.uid, i: c.id, p: C.pow[c.uid], up: 1, m: c.muted ? 1 : 0, k: c.mask || undefined, mv: canMove(g, c) ? 1 : 0, ac: canAct(g, c) ? 1 : 0 };
  const foe = c => !c.up ? { u: c.uid, up: 0 } : { u: c.uid, i: c.mask || c.id, p: C.pow[c.uid], up: 1, m: c.muted ? 1 : 0 };
  return { turn: g.turn, last: g.last, energy: P.energy, first: g.first === i, charge: P.charge, deck: P.deck.length,
    hand: P.hand.map(c => ({ u: c.uid, i: c.id, cost: costOf(g, i, c), p: def(c).power + c.mod })),
    foe: { hand: F.hand.length, deck: F.deck.length },
    rest: g.over ? P.deck.map(c => ({ i: c.id, p: def(c).power + c.mod })).reverse() : undefined,   // the undrawn deck, next card first, shown once the match is over
    stages: g.stages.map((st, s) => { const m = mission(g, s, C, i);
      return { id: st.open ? st.id : null, me: st.side[i].map(me), foe: st.side[1 - i].map(foe), t: [C.tot[s][i], C.tot[s][1 - i]], w: turnTo(holder(g, s, C, i), i), q: m && [m[i], m[1 - i]], no: barred(g, s, i, null), max: stageIs(g, s, 'chunin') ? 3 : 0, fog: !g.over && sideHas(g, s, 1 - i, 'kurenai') ? 1 : 0 }; }) };
}
module.exports = { newGame, playTurn, reveal, check, compute, mission, holder, standing, leader, concede, snapshot, costOf, room, shuffle, canMove, canAct, CARDS };
