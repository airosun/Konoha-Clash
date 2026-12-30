// Rules checks plus thousands of random matches looking for broken states.
'use strict';
const assert = require('assert'); const E = require('../src/engine'), D = require('../src/cards');
// training is quiet unless you play there, so tests put cards in play directly and use turn 4
const PLAIN = ['kamui', 'kamui', 'kamui'];
let n = 0; const t = (name, f) => { try { f(); } catch (e) { console.error('FAILED:', name); throw e; } n++; };
function b(stages = PLAIN, turn = 4) { const g = E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], 7, stages); g.p.forEach(P => { P.hand = []; P.energy = 0; }); g.turn = turn; g.stages.forEach(s => { s.open = true; s.side = [[], []]; }); g.first = 0; return g; }
const card = (g, id, o = 0) => ({ uid: ++g.uid, id, o, mod: 0, up: true, turn: 1, seq: ++g.seq });
const put = (g, s, i, ...ids) => ids.map(id => { const c = card(g, id, i); g.stages[s].side[i].push(c); return c; });
function play(g, i, ...list) { const pl = [[], []]; for (const [id, s] of list) { const c = card(g, id, i); g.p[i].hand.push(c); pl[i].push({ uid: c.uid, s }); } E.reveal(g, pl); return g; }
const does = (g, i, ...pl) => { const err = E.check(g, i, pl); if (err) return err; const a = [[], []]; a[i] = pl; E.reveal(g, a); return null; };
const P = (g, id, i = 0) => { const { pow } = E.compute(g); for (const s of g.stages) for (const c of s.side[i]) if (c.id === id) return pow[c.uid]; return null; };
const ids = (g, s, i = 0) => g.stages[s].side[i].map(c => c.id);
const count = (g, id, i = 0) => g.stages.reduce((a, s) => a + s.side[i].filter(c => c.id === id).length, 0);
const eq = assert.deepEqual;

t('pool', () => { eq(D.CARDS.length, 126); assert(D.DECKS.every(d => D.validDeck(d.cards))); eq(new Set(D.DECKS.flatMap(d => d.cards)).size, 126); for (const s of new Set(D.CARDS.map(c => c.style))) eq(D.CARDS.filter(c => c.style === s).length, 14); });
t('every Jutsu has its own name', () => { const w = D.CARDS.filter(c => c.kw); assert(w.every(c => c.jutsu)); eq(new Set(w.map(c => c.jutsu)).size, w.length); });
t('names are called, and a blocked attacker keeps theirs apart', () => { const g = b(); g.steps = []; put(g, 0, 1, 'gaara', 'ino'); play(g, 0, ['temari', 0]); const c = g.steps.find(s => s.call); eq(c.call, 'Shield of Sand'); assert(!g.steps.some(s => s.call === 'Wind Scythe Jutsu')); });
t('roster order and framing cover every card', () => { eq(D.CARDS.map(c => c.no).sort((a, b) => a - b), D.CARDS.map((_, i) => i + 1)); const a = D.art().cards; assert.deepEqual(Object.keys(D.art().natures), Object.keys(D.NATURES)); assert.deepEqual(Object.keys(D.art().teams), Object.keys(D.TEAMS)); assert(D.STAGES.every(s => !D.art().stages[s.id] || ['s', 'f'].every(k => { const f = D.FRAMES['stage-' + s.id][k]; return f.length === 3 && f[2] >= 100; }))); assert(D.CARDS.every(c => !c.team || D.TEAMS[c.team])); assert(D.CARDS.every(c => !c.nature || D.NATURES[c.nature])); for (const c of [...D.CARDS, ...D.FORMS, ...D.TOKENS]) { assert(a[c.id] !== 'missing.svg', c.id); for (const k of ['s', 'f']) assert(D.FRAMES[c.id][k].length === 3 && D.FRAMES[c.id][k].every(Number.isFinite), c.id); } });
// destroy
t('kakuzu eats the weakest; zetsu leaves a clone', () => { const g = b(); put(g, 0, 0, 'zetsu', 'raikage'); play(g, 0, ['kakuzu', 0]); eq(P(g, 'kakuzu'), 4); eq(count(g, 'zclone'), 1); eq(count(g, 'raikage'), 1); });
t('hidan returns to hand with +2 each time', () => { const g = b(); put(g, 0, 0, 'hidan'); play(g, 0, ['kakuzu', 0]); eq(g.p[0].hand[0].id, 'hidan'); eq(g.p[0].hand[0].mod, 2); });
t('konan replaces one a turn', () => { const g = b(); put(g, 0, 0, 'konan', 'zetsu', 'tenten'); g.stages[0].side[0][0].mod = 9; play(g, 0, ['deidara', 0]); eq(count(g, 'paper'), 1); });
t('deidara needs a sacrifice', () => { const g = b(); put(g, 0, 1, 'raikage'); play(g, 0, ['deidara', 0]); eq(P(g, 'raikage', 1), 9); put(g, 0, 0, 'zetsu'); play(g, 0, ['deidara', 0]); eq(P(g, 'raikage', 1), 7); });
t('pain clears both sides but not gaara’s', () => { const g = b(); put(g, 0, 0, 'tenten'); put(g, 0, 1, 'raikage', 'ino'); play(g, 0, ['pain', 0]); eq(ids(g, 0), ['pain']); eq(ids(g, 0, 1), []); const h = b(); put(h, 0, 1, 'raikage', 'gaara'); play(h, 0, ['pain', 0]); eq(ids(h, 0, 1).length, 2); });
// discard
t('kabuto, kidomaru, kimimaro', () => { const g = b(); put(g, 1, 0, 'kidomaru'); g.p[0].hand = [card(g, 'kimimaro'), card(g, 'pain')]; play(g, 0, ['kabuto', 0]); eq(P(g, 'kidomaru'), 3); const k = g.p[0].hand.find(c => c.id === 'kimimaro2'); assert(k); eq(D.byId.kimimaro2.power + k.mod, 9); });
t('kimimaro only comes back once', () => { const g = b(); g.p[0].hand = [card(g, 'kimimaro')]; play(g, 0, ['kabuto', 0]); play(g, 0, ['kabuto', 1]); eq(g.p[0].hand.length, 0); eq(g.p[0].pile[0].id, 'kimimaro2'); play(g, 0, ['orochimaru', 2]); eq(P(g, 'kimimaro2'), 9); });
t('jirobo gains the cost', () => { const g = b(); g.p[0].hand = [card(g, 'pain'), card(g, 'tenten')]; play(g, 0, ['jirobo', 0]); eq(P(g, 'jirobo'), 9); });
t('tayuya', () => { const g = b(); put(g, 0, 1, 'raikage'); play(g, 0, ['tayuya', 0]); eq(P(g, 'raikage', 1), 8); });
// ongoing
t('hanabi hinata neji', () => { const g = b(); put(g, 0, 0, 'hanabi'); eq(P(g, 'hanabi'), 1); put(g, 0, 0, 'hinata'); eq(P(g, 'hanabi'), 3); eq(P(g, 'hinata'), 3); put(g, 0, 0, 'neji'); eq(P(g, 'hanabi'), 5); eq(P(g, 'hinata'), 6); eq(P(g, 'neji'), 3); });
t('sasuke counts enemies, not wood walls he faces from his own side', () => { const g = b(); put(g, 0, 0, 'sasuke'); put(g, 0, 1, 'ino', 'raikage', 'wall'); eq(P(g, 'sasuke'), 7); });
t('madara', () => { const g = b(); put(g, 0, 0, 'madara'); put(g, 1, 0, 'gaara', 'tobirama'); eq(P(g, 'madara'), 10); });
t('hiashi stops destroy, weaken and switch off', () => { const g = b(); put(g, 0, 1, 'hiashi', 'madara'); play(g, 0, ['danzo', 0], ['shizune', 0], ['kisame', 0]); const m = g.stages[0].side[1].find(c => c.id === 'madara'); assert(!m.muted); eq(m.mod, 0); play(g, 1, ['kakuzu', 0]); eq(count(g, 'hiashi', 1) + count(g, 'madara', 1), 2); });
t('danzo mutes the highest cost', () => { const g = b(); put(g, 0, 1, 'neji', 'sasuke'); play(g, 0, ['danzo', 0]); assert(g.stages[0].side[1][1].muted); eq(P(g, 'sasuke', 1), 3); });
// on reveal
t('tenten charges the next reveal card', () => { const g = b(); play(g, 0, ['tenten', 0], ['raikage', 1], ['yugito', 2]); eq(P(g, 'yugito'), 4); eq(P(g, 'raikage'), 9); eq(g.p[0].bonus, 1); });
t('sakura', () => { const g = b(); put(g, 0, 0, 'kakashi', 'raikage'); play(g, 0, ['sakura', 0]); eq(P(g, 'kakashi'), 7); eq(P(g, 'raikage'), 10); });
t('kakashi copies either player', () => { const g = b(); play(g, 1, ['bee', 0]); play(g, 0, ['kakashi', 0]); eq(g.p[0].bonus, 2); });
t('jiraiya, hiruzen', () => { const g = b(); play(g, 0, ['jiraiya', 0]); eq(count(g, 'toad'), 1); put(g, 1, 0, 'haku'); play(g, 0, ['hiruzen', 2]); eq(P(g, 'hiruzen'), 8); });
t('tsunade', () => { const g = b(); put(g, 1, 0, 'raikage')[0].mod = -4; put(g, 0, 0, 'ino'); play(g, 0, ['tsunade', 0]); eq(P(g, 'raikage'), 9); eq(P(g, 'ino'), 3); });
// swarm
t('naruto, konohamaru, tobirama', () => { const g = b(); put(g, 0, 0, 'konohamaru'); play(g, 0, ['naruto1', 0]); eq(count(g, 'sclone'), 2); eq(P(g, 'konohamaru'), 3); put(g, 1, 0, 'tobirama'); eq(P(g, 'sclone'), 2); eq(P(g, 'tobirama'), 3); });
t('shino fills up', () => { const g = b(); play(g, 0, ['shino', 0]); eq(count(g, 'insect'), 1); for (let k = 0; k < 5; k++) { g.turn = 4; E.reveal(g, [[], []]); } eq(ids(g, 0).length, 4); });
t('kiba copies his own power', () => { const g = b(); play(g, 0, ['tenten', 1], ['kiba', 0]); eq(P(g, 'kiba'), 5); eq(P(g, 'akamaru'), 5); });
t('kankuro', () => { const g = b(); play(g, 0, ['kankuro', 0]); eq(g.p[0].hand.map(c => c.id), ['crow', 'blackant']); eq(E.costOf(g, 0, g.p[0].hand[0]), 1); });
// weaken
t('shizune hits two, sasori one', () => { const g = b(); put(g, 0, 1, 'raikage', 'raikage', 'raikage'); play(g, 0, ['shizune', 0]); eq(g.stages[0].side[1].reduce((a, c) => a + c.mod, 0), -2); play(g, 0, ['sasori', 0]); eq(g.stages[0].side[1].reduce((a, c) => a + c.mod, 0), -3); });
t('kurenai fogs the enemy view only', () => { const g = b(); const [k, r] = put(g, 0, 0, 'kurenai', 'raikage'); const m = E.snapshot(g, 0).stages[0], f = E.snapshot(g, 1).stages[0]; eq(m.me.map(c => c.p), [3, 9]); assert(f.foe.every((c, x) => c.p !== [3, 9][x])); eq(f.t[1], f.foe[0].p + f.foe[1].p); eq(f.fog, 1); g.over = true; eq(E.snapshot(g, 1).stages[0].t[1], 12); });
t('itachi is hidden, then drops it', () => {
  const g = b(); put(g, 0, 1, 'raikage'); g.steps = []; const c = card(g, 'itachi'); g.p[0].hand.push(c); E.reveal(g, [[{ uid: c.uid, s: 0 }], []]);
  assert(c.mask); const f = E.snapshot(g, 1).stages[0]; eq(f.foe[0].i, c.mask); assert(!JSON.stringify(g.steps.map(s => [s.text[1], s.view[1]])).toLowerCase().includes('itachi')); assert(g.steps.some(s => s.text[0].includes('Itachi')));
  assert(does(g, 0, { uid: c.uid, act: 1 })); g.turn = 5; g.steps = null; eq(does(g, 0, { uid: c.uid, act: 1 }), null); eq(P(g, 'raikage', 1), 7); eq(c.mask, null); assert(does(g, 0, { uid: c.uid, act: 1 }));
});
t('kisame, hanzo', () => { const g = b(); put(g, 0, 1, 'raikage', 'ino', 'wall'); play(g, 0, ['kisame', 0]); eq(P(g, 'kisame'), 6); play(g, 0, ['hanzo', 0]); eq(ids(g, 0, 1), ['raikage', 'wall']); });
// control
t('ino swaps', () => { const g = b(); put(g, 0, 1, 'raikage', 'gaara1'); play(g, 0, ['ino', 0]); eq(ids(g, 0), ['gaara1']); eq(ids(g, 0, 1), ['raikage', 'ino']); eq(g.stages[0].side[0][0].o, 0); });
t('shikamaru locks next turn only', () => { const g = b(['leaf', 'leaf', 'leaf'], 3); play(g, 0, ['shikamaru', 0]); g.turn = 4; g.p[1].energy = 9; const c = card(g, 'ino', 1); g.p[1].hand.push(c); assert(E.check(g, 1, [{ uid: c.uid, s: 0 }])); eq(E.check(g, 1, [{ uid: c.uid, s: 1 }]), null); g.turn = 5; eq(E.check(g, 1, [{ uid: c.uid, s: 0 }]), null); });
t('yamato', () => { const g = b(); play(g, 0, ['yamato', 0]); eq(ids(g, 0, 1), ['wall']); put(g, 1, 0, 'haku'); play(g, 0, ['yamato', 1]); eq(ids(g, 1, 1), ['wall', 'wall']); });
t('temari moves lee into his gates', () => { const g = b(); put(g, 0, 1, 'lee'); play(g, 0, ['temari', 0]); eq(P(g, 'lee2', 1), 6); eq(ids(g, 0, 1), []); });
// ramp
t('choji needs unspent chakra', () => { const g = b(); put(g, 0, 0, 'choji'); E.reveal(g, [[], []]); eq(count(g, 'choji'), 1); g.p[0].energy = 1; E.reveal(g, [[], []]); eq(P(g, 'choji2'), 8); });
t('shukaku', () => { const g = b(); put(g, 0, 0, 'gaara1'); play(g, 0, ['tsunade', 1]); eq(P(g, 'gaara2'), 10); });
t('kurama mode', () => { const g = b(); put(g, 1, 0, 'ino'); put(g, 0, 0, 'ino'); play(g, 0, ['narutok', 0]); eq(g.stages[1].side[0][0].mod, 1); eq(g.stages[0].side[0][0].mod, 0); });
// move
t('shisui moves once and substitutes once', () => { const g = b(); const [c] = put(g, 0, 0, 'shisui'); eq(does(g, 0, { uid: c.uid, s: 1, mv: 1 }), null); eq(ids(g, 1), ['shisui']); assert(does(g, 0, { uid: c.uid, s: 0, mv: 1 })); play(g, 0, ['kakuzu', 1]); eq(P(g, 'shisui'), 4); eq(g.p[0].fallen.length, 0); eq(P(g, 'kakuzu'), 3); });
t('minato moves every turn', () => { const g = b(); const [c] = put(g, 0, 0, 'minato'); eq(does(g, 0, { uid: c.uid, s: 1, mv: 1 }), null); eq(P(g, 'minato'), 6); assert(E.check(g, 0, [{ uid: c.uid, s: 0, mv: 1 }])); g.turn = 5; eq(E.check(g, 0, [{ uid: c.uid, s: 0, mv: 1 }]), null); });
t('haku pulls the last card played', () => { const g = b(); put(g, 1, 0, 'raikage', 'lee'); play(g, 0, ['haku', 0]); eq(P(g, 'lee2'), 7 + 0); });
t('guy', () => { const g = b(); const [c] = put(g, 0, 0, 'guy'); eq(does(g, 0, { uid: c.uid, s: 2, act: 1 }), null); eq(ids(g, 2), ['guy']); eq(P(g, 'guy'), 11); });
t('obito', () => { const g = b(); put(g, 0, 0, 'ino', 'raikage'); play(g, 0, ['obito', 0]); eq(ids(g, 0), ['obito']); eq(P(g, 'raikage'), 11); });
t('a move frees the slot for a new card', () => { const g = b(); const c = put(g, 0, 0, 'minato', 'ino', 'ino', 'ino')[0], x = card(g, 'ino'); g.p[0].hand.push(x); g.p[0].energy = 9; assert(E.check(g, 0, [{ uid: x.uid, s: 0 }])); eq(does(g, 0, { uid: x.uid, s: 0 }, { uid: c.uid, s: 1, mv: 1 }), null); eq(ids(g, 0).length, 4); });
// teams
t('team bonus', () => { const g = b(); put(g, 0, 0, 'sakura', 'kakashi'); eq(P(g, 'kakashi'), 5); put(g, 0, 0, 'narutok'); eq(P(g, 'kakashi'), 6); const h = b(); put(h, 0, 0, 'naruto1', 'narutok'); eq(P(h, 'narutok'), 9); put(h, 1, 0, 'toad', 'jiraiya'); eq(P(h, 'jiraiya'), 4); });
// locations
t('power locations', () => { const g = b(['leaf', 'myoboku', 'rain']); put(g, 0, 0, 'raikage'); put(g, 1, 0, 'toad', 'ino'); put(g, 2, 0, 'gaara'); eq([P(g, 'raikage'), P(g, 'toad'), P(g, 'ino'), P(g, 'gaara')], [10, 6, 2, 4]); const h = b(['hyuga', 'fire', 'rain']); put(h, 0, 0, 'gaara'); put(h, 1, 0, 'obito'); put(h, 2, 0, 'madara', 'hiashi'); eq([P(h, 'gaara'), P(h, 'obito'), P(h, 'hiashi')], [7, 8, 7]); });
t('valley, uchiha, mist', () => { const g = b(['valley', 'uchiha', 'mist']); play(g, 0, ['raikage', 0], ['ino', 0]); eq(ids(g, 0), ['ino']); play(g, 0, ['yugito', 1]); eq(g.p[0].bonus, 2); play(g, 0, ['yugito', 2]); eq(g.p[0].bonus, 2); });
t('ino swaps only once at the hideout', () => { const g = b(['uchiha', 'kamui', 'kamui']); put(g, 0, 1, 'raikage'); play(g, 0, ['ino', 0]); eq(ids(g, 0), ['raikage']); });
t('chunin, kamui, training, office', () => { const g = b(['chunin', 'kamui', 'training'], 5); g.p[0].energy = 9; const a = card(g, 'raikage'), c = card(g, 'ino'); g.p[0].hand.push(a, c); assert(E.check(g, 0, [{ uid: a.uid, s: 0 }])); eq(E.check(g, 0, [{ uid: c.uid, s: 0 }]), null); assert(E.check(g, 0, [{ uid: c.uid, s: 1 }])); eq(does(g, 0, { uid: c.uid, s: 2 }), null); eq(g.p[0].bonus, 1); const h = b(['office', 'kamui', 'kamui']); play(h, 0, ['ino', 0], ['ino', 0]); eq(h.p[0].hand.length, 1); });
t('forest and orochimaru’s hideout', () => { const g = E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], 1, ['forest', 'orochi', 'kamui']); eq(ids(g, 0, 0), ['snake']); eq(ids(g, 0, 1), ['snake']); const h = b(['orochi', 'kamui', 'kamui']); put(h, 1, 0, 'raikage'); play(h, 0, ['kakuzu', 1]); eq(ids(h, 0), ['raikage']); });
t('villages and other new places', () => {
  let g = b(['suna', 'kumo', 'iron']); put(g, 0, 1, 'raikage'); play(g, 0, ['onoki', 0]); eq(ids(g, 0, 1), ['raikage']); put(g, 1, 0, 'raikage', 'gaara'); eq([P(g, 'gaara'), g.stages[1].side[0].length], [5, 2]); put(g, 2, 0, 'hinata', 'wall'); eq(P(g, 'hinata'), 4); eq(P(g, 'wall'), 0);
  g = b(['iwa', 'kumo', 'kumo']); const [m] = put(g, 1, 0, 'mu'); eq(does(g, 0, { uid: m.uid, s: 0, mv: 1 }), null); eq([P(g, 'mu'), P(g, 'muclone')], [5, 3]);
  g = b(['ramen', 'kamui', 'kamui']); put(g, 0, 0, 'raikage', 'ino', 'wall'); put(g, 0, 1, 'tenten'); play(g, 0); eq([P(g, 'ino'), P(g, 'raikage'), P(g, 'tenten', 1)], [3, 9, 2]);
  g = b(['ryuchi', 'kamui', 'kamui']); g.p[0].hand = [card(g, 'pain')]; play(g, 0, ['ino', 0]); eq([P(g, 'ino'), g.p[0].hand.length, g.p[0].pile.length], [5, 0, 1]); play(g, 0, ['tenten', 0]); eq(P(g, 'tenten'), 1);
  g = b(['shikkotsu', 'kamui', 'kamui']); put(g, 0, 1, 'raikage'); play(g, 0, ['sasukem', 0], ['itachis', 0]); eq(P(g, 'raikage', 1), 9);
});
t('the unused deck shows only once the match is over', () => { const g = E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], 3); eq(E.snapshot(g, 0).rest, undefined); const next = g.p[0].deck.at(-1).id; E.concede(g, 1); const r = E.snapshot(g, 0).rest; eq(r[0].i, next); eq(r.length, g.p[0].deck.length); });
t('missions', () => {
  const who = (id, a, c) => { const g = b([id, 'kamui', 'kamui']); put(g, 0, 0, ...a); put(g, 0, 1, ...c); return E.holder(g, 0, E.compute(g)); };
  eq(who('bridge', ['ino', 'tenten'], ['raikage']), 0); eq(who('bridge', ['ino', 'wall'], ['raikage']), 1); eq(who('bell', ['kiba', 'shino'], ['raikage', 'pain']), 0); eq(who('summit', ['raikage'], ['gaara', 'danzo']), 0);
  eq(who('akatsuki', ['ino'], ['raikage']), 0); eq(who('akatsuki', [], ['raikage']), 1); eq(who('akatsuki', [], []), -1); eq(who('trial', ['konan', 'haku'], ['raikage']), 0); eq(who('allied', ['konan', 'haku'], ['kiba', 'shino', 'hinata']), 0); eq(who('bridge', ['ino'], ['raikage']), 1);
});
t('at most one mission', () => { for (let k = 0; k < 500; k++) assert(E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], k).stages.filter(s => D.stageById[s.id].tier === 'mission').length <= 1); });
t('locations come from the two decks', () => {
  assert(D.DECKS.every(d => d.places.length === 3 && D.validPlaces(d.places)));
  const go = (a, b, k) => E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], k, null, [a, b]).stages.map(s => s.id), seen = {};
  const A = ['leaf', 'rain', 'bell'], B = ['leaf', 'mist', 'trial'];
  for (let k = 0; k < 600; k++) { const x = go(A, B, k); assert(new Set(x).size === 3 && x.every(id => A.includes(id) || B.includes(id)) && x.filter(id => D.stageById[id].tier === 'mission').length <= 1); x.forEach(id => { seen[id] = (seen[id] || 0) + 1; }); eq(go(A, A, k).sort(), A.slice().sort()); eq(new Set(go(['fire'], undefined, k)).size, 3); }
  eq(Object.keys(seen).length, 5); assert(seen.leaf > seen.rain);
  for (const x of [null, 'leaf', ['nope'], ['constructor'], ['leaf', 'leaf'], ['bell', 'trial'], ['leaf', 'rain', 'mist', 'fire'], [{}]]) assert(!D.validPlaces(x));
});
t('illegal turns', () => { const g = E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], 3); for (const x of [[{ uid: 999, s: 0 }], g.p[0].hand.map(c => ({ uid: c.uid, s: 0 })), [null], [{ uid: 999, s: 0, mv: 1 }], [{ uid: 999, act: 1 }], 'x']) assert(E.check(g, 0, x)); });
t('enemy face-down cards stay secret', () => { const g = b(); const c = card(g, 'pain', 1); c.up = false; g.stages[0].side[1].push(c); eq(E.snapshot(g, 0).stages[0].foe, [{ u: c.uid, up: 0 }]); });

// second set
t('chiyo, nagato', () => { const g = b(); put(g, 0, 0, 'raikage', 'chiyo'); play(g, 0, ['kakuzu', 0]); eq(P(g, 'raikage'), 11); eq(g.p[0].fallen, ['chiyo']); g.p[0].fallen.push('zetsu', 'pain'); play(g, 0, ['nagato', 0]); eq(count(g, 'pain') + count(g, 'chiyo'), 2); eq(g.p[0].fallen, ['zetsu']); eq(ids(g, 0).length, 3); });
t('sakon and iruka draw; suigetsu flows into play', () => { const g = b(); g.p[0].deck = [card(g, 'pain'), card(g, 'ino')]; g.p[0].hand = [card(g, 'suigetsu')]; play(g, 0, ['sakon', 0]); eq(count(g, 'suigetsu'), 1); eq(g.p[0].hand.map(c => c.id), ['ino']); eq(g.p[0].pile, []); play(g, 0, ['iruka', 0]); eq(g.p[0].hand.length, 2); const h = b(); for (const s of [0, 1, 2]) put(h, s, 0, 'wall', 'wall', 'wall', 'wall'); h.stages[0].side[0].pop(); h.p[0].hand = [card(h, 'suigetsu')]; play(h, 0, ['kabuto', 0]); eq(h.p[0].pile.map(c => c.id), ['suigetsu']); });
t('asuma and hashirama', () => { const g = b(); put(g, 0, 0, 'asuma', 'ino', 'tenten'); eq(P(g, 'ino'), 4); eq(P(g, 'asuma'), 5); eq(P(g, 'tenten'), 1); put(g, 1, 0, 'hashirama', 'wall'); eq(P(g, 'tenten'), 2); eq(P(g, 'hashirama'), 5); eq(P(g, 'wall'), 0); });
t('kakashi mangekyo sets off the others, never a kakashi', () => { const g = b(); put(g, 0, 0, 'yugito', 'kakashi', 'kakashim'); g.lastReveal = 'bee'; play(g, 0, ['kakashim', 0]); eq(g.p[0].bonus, 1); eq(g.lastReveal, 'bee'); });
t('sai and naruto fill their side', () => { const g = b(); play(g, 0, ['sai', 0], ['narutos', 1]); eq(ids(g, 0), ['sai', 'inkbird', 'inkbird']); eq(ids(g, 1), ['narutos', 'sclone', 'sclone', 'sclone']); });
t('sasuke mangekyo, mei', () => { const g = b(); put(g, 0, 1, 'raikage', 'ino'); play(g, 0, ['sasukem', 0]); eq(P(g, 'raikage', 1), 5); play(g, 0, ['mei', 0]); eq(P(g, 'raikage', 1), 4); eq(P(g, 'ino', 1), 1); const h = b(); put(h, 0, 1, 'raikage', 'gaara'); play(h, 0, ['sasukem', 0], ['mei', 0]); eq(P(h, 'raikage', 1), 9); });
t('zabuza stops enemy reveals only', () => { const g = b(); put(g, 0, 1, 'zabuza'); play(g, 0, ['yugito', 0]); eq(g.p[0].bonus, 0); play(g, 0, ['yugito', 1]); eq(g.p[0].bonus, 1); play(g, 1, ['yugito', 0]); eq(g.p[1].bonus, 1); });
t('kushina and onoki', () => { const g = b(); put(g, 0, 1, 'neji', 'hinata', 'raikage'); play(g, 0, ['kushina', 0]); eq(g.stages[0].side[1].map(c => !!c.muted), [true, true, false]); play(g, 0, ['onoki', 0]); eq(ids(g, 0, 1), ['neji', 'hinata']); const h = b(); put(h, 0, 1, 'hiashi', 'neji'); play(h, 0, ['kushina', 0]); assert(!h.stages[0].side[1].some(c => c.muted)); });
t('darui needs spare chakra', () => { const g = b(); put(g, 0, 0, 'darui'); play(g, 0); eq(P(g, 'darui'), 3); g.p[0].energy = 1; play(g, 0); eq(P(g, 'darui'), 5); });
t('mu leaves a clone, karin senses it, and his old slot stays taken', () => { const g = b(); const [m] = put(g, 0, 0, 'mu', 'ino', 'ino', 'ino'); m.mod = 1; put(g, 1, 0, 'karin'); const c = card(g, 'tenten'); g.p[0].hand = [c]; g.p[0].energy = 1; assert(E.check(g, 0, [{ uid: m.uid, s: 1, mv: 1 }, { uid: c.uid, s: 0 }])); eq(does(g, 0, { uid: m.uid, s: 1, mv: 1 }), null); eq(ids(g, 0), ['muclone', 'ino', 'ino', 'ino']); eq(P(g, 'muclone'), 4); eq(P(g, 'karin'), 4); assert(!E.canMove(g, m)); });

// third set
t('black zetsu and roshi', () => { const g = b(); put(g, 0, 0, 'roshi', 'tenten'); put(g, 1, 0, 'blackz'); play(g, 0, ['kakuzu', 0]); eq(P(g, 'roshi2'), 7); eq(P(g, 'blackz'), 4); const h = b(); put(h, 0, 0, 'roshi', 'wall'); play(h, 0, ['kakuzu', 0]); eq(count(h, 'roshi') + count(h, 'roshi2'), 1); });
t('anko and curse mark sasuke', () => { const g = b(); put(g, 1, 0, 'sasuke1', 'kidomaru'); g.p[0].hand = [card(g, 'ino')]; play(g, 0, ['anko', 0]); eq(ids(g, 0), ['anko', 'snake']); eq(g.p[0].pile.map(c => c.id), ['ino']); eq(P(g, 'sasuke1c'), 7); eq(P(g, 'kidomaru'), 3); });
t('han alone, utakata counts the hand', () => { const g = b(); put(g, 0, 0, 'han'); eq(P(g, 'han'), 5); put(g, 0, 0, 'wall'); eq(P(g, 'han'), 5); put(g, 0, 0, 'tenten'); eq(P(g, 'han'), 2); put(g, 1, 0, 'utakata'); g.p[0].hand = [card(g, 'ino'), card(g, 'ino')]; eq(P(g, 'utakata'), 3); });
t('kurotsuchi needs an enemy card this turn', () => { const g = b(); put(g, 0, 1, 'raikage'); play(g, 0, ['kurotsuchi', 0]); eq(P(g, 'kurotsuchi'), 2); const h = b(); h.first = 0; const x = card(h, 'kurotsuchi'), y = card(h, 'raikage'); h.p[0].hand = [x]; h.p[1].hand = [y]; E.reveal(h, [[{ uid: x.uid, s: 0 }], [{ uid: y.uid, s: 0 }]]); eq(P(h, 'kurotsuchi'), 5); });
t('yagura mirrors, never shrinks', () => { const g = b(); put(g, 0, 1, 'raikage'); play(g, 0, ['yagura', 0]); eq(P(g, 'yagura'), 9); const h = b(); put(h, 0, 1, 'tenten'); play(h, 0, ['yagura', 0]); eq(P(h, 'yagura'), 1); });
t('jiraiya and kabuto sage modes', () => { const g = b(); play(g, 0, ['kabutos', 0]); eq(count(g, 'edogen') + count(g, 'edorasa'), 2); put(g, 0, 0, 'wall'); play(g, 0, ['jiraiyas', 0]); eq(P(g, 'edogen'), 6); eq(P(g, 'wall'), 0); });
t('chojuro and the masked man hit the last card played', () => { const g = b(); play(g, 1, ['raikage', 0]); play(g, 1, ['ino', 1], ['choji', 0]); play(g, 0, ['chojuro', 0]); eq(P(g, 'choji', 1), 2); eq(P(g, 'raikage', 1), 9); play(g, 0, ['masked', 0]); eq(ids(g, 0, 1), ['raikage']); eq(g.p[1].hand.map(c => [c.id, c.mod]), [['choji', 0]]); play(g, 0, ['masked', 0]); eq(ids(g, 0, 1), ['raikage']); });
t('itachi susanoo, mifune', () => { const g = b(); put(g, 0, 1, 'raikage', 'bee', 'wall'); eq(P(g, 'raikage', 1), 10); put(g, 0, 0, 'mifune'); eq(P(g, 'raikage', 1), 9); put(g, 0, 0, 'itachis'); eq(P(g, 'raikage', 1), 7); eq(P(g, 'wall', 1), 0); put(g, 0, 1, 'gaara'); eq(P(g, 'raikage', 1), 9); });
t('karui makes 6-cost cards cost 5', () => { const g = b(); const c = card(g, 'pain'); g.p[0].hand = [c]; g.p[0].energy = 5; assert(E.check(g, 0, [{ uid: c.uid, s: 0 }])); put(g, 1, 0, 'karui'); eq(does(g, 0, { uid: c.uid, s: 0 }), null); eq(g.p[0].energy, 0); });
t('naruto sage mode needs a quiet turn', () => { const g = b(); g.turn = 5; play(g, 0, ['narutosage', 0]); eq(P(g, 'narutosage'), 12); g.turn = 6; play(g, 0, ['narutosage', 1]); eq(g.stages[1].side[0][0].mod, 0); });
t('fu shares powder, minato counts moves', () => { const g = b(); const [f] = put(g, 0, 0, 'fu'); put(g, 1, 0, 'tenten'); eq(does(g, 0, { uid: f.uid, s: 1, mv: 1 }), null); eq(P(g, 'tenten'), 2); assert(!E.canMove(g, f)); play(g, 0, ['minaton', 2]); eq(P(g, 'minaton'), 8); });

// fourth set
t('tobi draws, ten-tails obito eats the lot', () => { const g = b(); put(g, 0, 0, 'tobi', 'raikage'); g.p[0].deck = [card(g, 'ino'), card(g, 'pain'), card(g, 'ino')]; play(g, 0, ['obitot', 0]); eq(ids(g, 0), ['obitot']); eq(P(g, 'obitot'), 15); eq(g.p[0].hand.length, 2); });
t('jugo and eight-headed orochimaru', () => { const g = b(); put(g, 0, 0, 'jugo'); g.p[0].hand = [card(g, 'ino'), card(g, 'ino')]; play(g, 0); eq(P(g, 'jugo'), 7); play(g, 0); play(g, 0); eq(P(g, 'jugo'), 10); play(g, 0, ['orochi8', 1]); eq(P(g, 'orochi8'), 8); });
t('akatsuchi and gengetsu', () => { const g = b(); put(g, 0, 0, 'akatsuchi', 'wall', 'wall'); eq(P(g, 'akatsuchi'), 3); put(g, 0, 0, 'wall'); eq(P(g, 'akatsuchi'), 6); put(g, 1, 0, 'gengetsu', 'kabuto', 'ino'); eq([P(g, 'gengetsu'), P(g, 'kabuto'), P(g, 'ino')], [4, 5, 2]); });
t('ao counts the enemy hand, sakura backs on reveal cards', () => { const g = b(); g.p[1].hand = [card(g, 'ino'), card(g, 'ino')]; play(g, 0, ['ao', 0]); eq(P(g, 'ao'), 3); put(g, 1, 0, 'raikage'); play(g, 0, ['sakuras', 1]); eq([P(g, 'ao'), P(g, 'raikage'), P(g, 'sakuras')], [5, 9, 5]); });
t('paper angel and puppet body', () => { const g = b(); play(g, 0, ['konana', 0]); eq(count(g, 'paper'), 3); play(g, 0, ['sasorip', 1]); eq(ids(g, 1).filter(x => x !== 'paper'), ['sasorip', 'kazekage3']); eq(P(g, 'kazekage3'), 5); eq(g.p[0].hand.length, 0); });
t('parasite and fused kisame', () => { const g = b(); put(g, 0, 1, 'raikage'); play(g, 0, ['shinos', 0]); eq(E.compute(g).tot[0][1], 7); play(g, 0, ['kisamef', 0]); eq(P(g, 'kisamef'), 5); play(g, 0, ['chojuro', 0]); play(g, 0, ['sasukem', 0]); play(g, 0, ['kisamef', 1]); eq(g.stages[1].side[0][0].mod, 2); });
t('shadow stitching and calorie control', () => { const g = E.newGame([D.DECKS[0].cards, D.DECKS[1].cards], ['A', 'B'], 5, ['fire', 'fire', 'fire']); g.p[1].bonus = -1; E.playTurn(g, [[], []]); eq(g.p[1].energy, 1); put(g, 0, 0, 'choji1'); g.p[0].energy = 3; E.playTurn(g, [[], []]); eq(g.p[0].energy, 5); });
t('kaguya swaps the location, never for a mission', () => { for (let k = 0; k < 40; k++) { const g = b(['bridge', 'leaf', 'fire']); g.seed = k * 7919 + 1; play(g, 0, ['kaguya', 0]); const id = g.stages[0].id; assert(id !== 'bridge' && id !== 'leaf' && id !== 'fire' && D.stageById[id].tier === 'place'); eq(count(g, 'kaguya'), 1); } });
t('six paths naruto, rinnegan sasuke, susanoo shisui', () => { const g = b(); put(g, 0, 0, 'raikage', 'ino'); play(g, 0, ['naruto6', 0]); eq([P(g, 'raikage'), P(g, 'ino')], [11, 2]); const h = b(); const [m] = put(h, 0, 0, 'sasuker'); put(h, 1, 1, 'raikage'); put(h, 2, 0, 'ino'); eq(does(h, 0, { uid: m.uid, s: 1, mv: 1 }), null); eq(P(h, 'raikage', 1), 8); play(h, 0, ['shisuis', 2]); eq([m.mod, P(h, 'ino')], [2, 2]); });

// fifth set
t('death possession', () => { const g = b(); put(g, 0, 0, 'hidanb', 'raikage'); put(g, 0, 1, 'ino', 'narutok'); play(g, 0, ['kakuzu', 0]); eq(ids(g, 0), ['raikage', 'kakuzu']); eq(ids(g, 0, 1), ['ino']); });
t('five hearts run out', () => { const g = b(); const [k] = put(g, 0, 0, 'kakuzug'); for (let n = 1; n < 4; n++) { play(g, 1, ['onoki', 0]); eq(k.mod, 2 * n); g.stages[0].side[1] = []; } play(g, 1, ['onoki', 0]); eq(ids(g, 0), []); });
t('curse mark kidomaru and tayuya', () => { const g = b(); put(g, 2, 1, 'raikage'); g.p[0].hand = [card(g, 'kidomaruc'), card(g, 'kimimaro')]; g.p[0].deck = [card(g, 'ino'), card(g, 'ino'), card(g, 'ino')]; play(g, 0, ['tayuyac', 0]); eq(P(g, 'raikage', 1), 6); eq(g.p[0].hand.map(c => c.id).sort(), ['ino', 'ino', 'kimimaro2']); eq(g.p[0].thrown, 2); });
t('twin lion fists and the doubled total', () => { const g = b(); put(g, 0, 0, 'hinatat'); put(g, 0, 1, 'ino', 'ino'); eq(P(g, 'hinatat'), 7); put(g, 0, 0, 'madarap'); eq(P(g, 'hinatat'), 3); eq(E.compute(g).tot[0], [6, 4]); eq(E.compute(g, 1).tot[0][0], 6); g.stages[0].side[0][1].muted = true; eq(E.compute(g).tot[0][0], 3); });
t('part 1 sakura, hundred healings, sage hashirama', () => { const g = b(); put(g, 0, 0, 'raikage', 'ino'); play(g, 0, ['sakura1', 0]); eq(P(g, 'ino'), 4); play(g, 0, ['tsunadeh', 0]); eq([P(g, 'sakura1'), P(g, 'ino'), P(g, 'raikage')], [4, 4, 9]); play(g, 0, ['hashiramas', 1]); eq(P(g, 'hashiramas'), 7); });
t('kiba becomes the wolf when his side is full', () => { const g = b(); put(g, 0, 0, 'kiba1', 'ino', 'ino'); play(g, 0); eq(count(g, 'kiba1w'), 0); put(g, 0, 0, 'ino'); play(g, 0); eq(P(g, 'kiba1w'), 7); });
t('four-tails naruto and rasa', () => { const g = b(); put(g, 0, 0, 'raikage'); put(g, 0, 1, 'raikage'); play(g, 0, ['naruto4', 0]); eq([P(g, 'raikage'), P(g, 'raikage', 1), P(g, 'naruto4')], [7, 7, 7]); put(g, 1, 1, 'rasa'); play(g, 0, ['ino', 1]); eq(g.stages[1].side.flat().find(c => c.id === 'ino').mod, -2); });
t('double mangekyo and part 1 neji', () => { const g = b(); put(g, 0, 1, 'raikage', 'ino'); play(g, 0, ['kakashid', 0]); eq(ids(g, 0, 1), ['ino']); play(g, 1, ['hanabi', 2]); play(g, 0, ['neji1', 2]); assert(g.stages[2].side[1].find(c => c.id === 'hanabi').muted); play(g, 1, ['raikage', 2]); play(g, 0, ['neji1', 2]); assert(!g.stages[2].side[1].find(c => c.id === 'raikage').muted); });
t('tenten and kurama link make cards cheaper', () => { const g = b(); const x = card(g, 'narutok'), y = card(g, 'narutol'); g.p[0].hand = [x, card(g, 'ino')]; play(g, 0, ['tenten1', 0]); eq(E.costOf(g, 0, x), 5); eq(g.p[0].left, g.p[0].energy); g.p[0].hand = [y]; g.p[0].left = 2; eq(E.costOf(g, 0, y), 4); g.p[0].left = 9; eq(E.costOf(g, 0, y), 0); });
t('temari carries the next mover, guy trades himself', () => { const g = b(); const [m] = put(g, 0, 0, 'shisui'); play(g, 0, ['temari1', 0]); eq(does(g, 0, { uid: m.uid, s: 1, mv: 1 }), null); eq([m.mod, g.p[0].gust], [2, 0]); const h = b(); const [q] = put(h, 0, 0, 'guyg'); put(h, 1, 1, 'raikage', 'ino'); eq(does(h, 0, { uid: q.uid, s: 1, act: 1 }), null); eq([ids(h, 0), ids(h, 1), ids(h, 1, 1)], [[], [], ['ino']]); });

// random matches with random bingo books, moves and activations
const all = D.CARDS.map(c => c.id), rd = () => all.slice().sort(() => Math.random() - 0.5).slice(0, 12), used = new Set();
for (let m = 0; m < 4000; m++) {
  const g = E.newGame([rd(), rd()], ['A', 'B'], (Math.random() * 2 ** 31) | 0);
  while (!g.over) {
    const plays = [0, 1].map(i => { const out = [], go = x => { if (!E.check(g, i, [...out, x])) out.push(x); }; const s = () => (Math.random() * 3) | 0;
      g.stages.forEach(st => st.side[i].forEach(c => { if (E.canMove(g, c)) go({ uid: c.uid, s: s(), mv: 1 }); if (E.canAct(g, c)) go({ uid: c.uid, s: s(), act: 1 }); }));
      for (const c of g.p[i].hand) go({ uid: c.uid, s: s() }); return out; });
    for (const st of E.playTurn(g, plays)) { if (st.fx) used.add(st.fx.id); st.text.forEach(x => assert(x && !/undefined|null|NaN|\u0001/.test(x), x)); st.hot.forEach(u => assert(u)); }
    const seen = new Set();
    g.stages.forEach(s => s.side.forEach((x, i) => { assert(x.length <= 4); x.forEach(c => { assert(c.up); eq(c.o, i); assert(!seen.has(c.uid)); seen.add(c.uid); }); }));
    g.p.forEach(P => { assert(P.hand.length <= 7); assert(P.energy >= 0); }); assert(E.compute(g).tot.flat().every(Number.isFinite)); assert(g.turn <= 6);
  }
}
if (process.argv[2] === 'fx') console.log([...used].sort().join(' '));
console.log(`${n} rule checks and 4000 random matches passed`);
