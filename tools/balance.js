// CPU vs CPU round robin with the starter decks.  node tools/balance.js [matches per pairing] [only pairings with these decks, by id]
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { DECKS, CARDS } = require('../src/cards');
const N = +process.argv[2] || 150, w = {}, played = {}, won = {}, only = process.argv.slice(3); let draws = 0;
const table = DECKS.map(() => DECKS.map(() => 0)), M = DECKS.length;
for (let a = 0; a < M; a++) for (let b = a + 1; b < M; b++) if (!only.length || only.includes(DECKS[a].id) || only.includes(DECKS[b].id)) for (let n = 0; n < N; n++) {
  const g = E.newGame([DECKS[a].cards, DECKS[b].cards], ['A', 'B'], (Math.random() * 2 ** 31) | 0, null, [DECKS[a].places, DECKS[b].places]), used = [new Set(), new Set()];
  while (!g.over) { const pl = [AI.choose(g, 0, 60), AI.choose(g, 1, 60)]; pl.forEach((x, i) => x.forEach(q => { const c = g.p[i].hand.find(c => c.uid === q.uid); if (c) used[i].add(c.id); })); E.playTurn(g, pl); }
  if (g.winner < 0) { draws++; continue; }
  table[a][b] += g.winner === 0; table[b][a] += g.winner === 1;
  used.forEach((u, i) => u.forEach(id => { played[id] = (played[id] || 0) + 1; won[id] = (won[id] || 0) + (g.winner === i); }));
}
DECKS.forEach((d, i) => (!only.length || only.includes(d.id)) && console.log(d.name.padEnd(16), 'overall', (table[i].reduce((x, y) => x + y) / ((M - 1) * N) * 100).toFixed(1) + '%', ' vs', DECKS.map((e, j) => i === j ? '--' : `${e.name} ${(table[i][j] / N * 100).toFixed(0)}`).join(', ')));
console.log('draws', draws); const r = CARDS.map(c => [c.name, (won[c.id] || 0) / played[c.id] * 100, played[c.id]]).sort((a, b) => b[1] - a[1]);
console.log(r.map(x => `${x[0]} ${x[1].toFixed(0)}% (${x[2]})`).join(', '));
