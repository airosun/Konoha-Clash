// CPU opponent: tries many possible turns on a copy of the match and keeps the best-looking one.
// It never sees your hand, your picks, hidden locations, or the real order of either deck. Genjutsu doesn't fool it.
'use strict';
const E = require('./engine');

const SLOT = 0.35;
function clone(g, seed) { const c = structuredClone(g); c.steps = null; c.seed = seed; c.p.forEach(P => E.shuffle(c, P.deck)); return c; }
function randomTurn(g, i) {
  const plays = [], ok = x => E.check(g, i, [...plays, x]) === null, any = a => a[(Math.random() * a.length) | 0];
  g.stages.forEach((st, s) => st.side[i].forEach(c => {
    const to = [0, 1, 2].filter(t => t !== s);
    if (E.canMove(g, c) && Math.random() < 0.45) { const x = { uid: c.uid, s: any(to), mv: 1 }; if (ok(x)) plays.push(x); }
    if (E.canAct(g, c) && Math.random() < 0.55) { const x = { uid: c.uid, s: any(to), act: 1 }; if (ok(x)) plays.push(x); }
  }));
  const hand = E.shuffle({ seed: (Math.random() * 2 ** 31) | 0 }, g.p[i].hand.slice());
  for (const c of hand) { if (Math.random() < 0.06) break; const o = [0, 1, 2].map(s => ({ uid: c.uid, s })).filter(ok); if (o.length) plays.push(any(o)); }
  return plays;
}
// how far ahead player i is at one location, in Combat Power terms
function margin(g, s, i, C) {
  const t = C.tot[s], d = t[i] - t[1 - i], m = E.mission(g, s, C); if (!m) return d;
  const a = m[i], b = m[1 - i], id = g.stages[s].id;
  if (id === 'akatsuki') return a === null ? (b === null ? 0 : -6) : b === null ? 6 : -d;
  return (id === 'summit' ? a - b : 4 * (a - b)) + 0.25 * d;
}
function score(g, i, slot) {
  const C = E.compute(g), left = g.last - g.turn, P = g.p[i]; let v = 0;
  for (const s of [0, 1, 2]) v += Math.tanh(margin(g, s, i, C) / (4 + 2.5 * left));
  if (g.over) return v + (g.winner === i ? 2 : g.winner === -1 ? 0 : -2);   // the opponent plays too, so a bigger lead is still worth having
  const pays = [...P.hand, ...P.deck].map(c => c.id);
  if (pays.includes('orochimaru') && P.pile.length) v += 0.03 * Math.max(...P.pile.map(c => c.mod + 5));
  if (P.hand.some(c => c.id === 'kimimaro2')) v += 0.15;
  // keep room for the expensive cards still to come: a full side early on is worth less
  if (left > 0) for (const st of g.stages) { const free = 4 - st.side[i].length; v -= slot * Math.max(0, Math.min(left, 3) - free); }
  return v + 0.05 * P.hand.length + 0.09 * P.bonus + 0.03 * P.charge + 0.03 * P.gust + 0.09 * P.hand.reduce((n, c) => n + (c.cut || 0), 0) + (left > 0 && P.hand.some(c => c.id === 'narutol') ? 0.05 * Math.min(4, P.left) : 0);
}
function choose(g, i, tries = 160, slot = SLOT) {
  let best = [], bv = -Infinity; const seen = new Set();
  for (let n = 0; n < tries; n++) {
    const plays = n ? randomTurn(g, i) : [], key = JSON.stringify(plays);
    if (seen.has(key)) continue; seen.add(key);
    let v = 0;
    for (let r = 0; r < 2; r++) { const c = clone(g, (Math.random() * 2 ** 31) | 0), all = [[], []]; all[i] = plays; E.reveal(c, all); v += score(c, i, slot); }
    if (v > bv) { bv = v; best = plays; }
  }
  return best;
}
module.exports = { choose };
