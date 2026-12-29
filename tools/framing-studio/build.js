// Collects what the framing studio artifact needs into a folder: node tools/framing-studio/build.js <out folder>
'use strict';
const fs = require('fs'), path = require('path'), D = require('../../src/cards'), out = process.argv[2], root = path.join(__dirname, '../..');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'img'), { recursive: true }); fs.mkdirSync(path.join(out, 'fonts'));
const art = D.art().cards, art2 = D.art().stages, kind = c => c.form ? 'Transformations' : c.token ? 'Summons' : 'Cards';
const list = [...D.CARDS.slice().sort((a, b) => a.no - b.no), ...D.FORMS, ...D.TOKENS].map(c => ({ id: c.id, name: c.name, short: c.short || c.name, cost: c.cost, power: c.power, nature: c.nature, color: c.color, style: c.style || '', kind: kind(c), rank: D.RANKS.find(r => c.power >= r.min).id, img: art[c.id], frame: D.FRAMES[c.id] }));
const scenes = D.STAGES.filter(s => art2[s.id]).map(s => ({ id: 'stage-' + s.id, name: s.name, text: s.text, mission: s.tier === 'mission' ? 1 : 0, kind: 'Locations', stage: 1, cost: null, src: art2[s.id], img: `stage-${s.id}${path.extname(art2[s.id])}`, frame: D.FRAMES['stage-' + s.id] }));
for (const c of list) fs.copyFileSync(path.join(root, 'public/img', c.img), path.join(out, 'img', c.img));
for (const c of scenes) { fs.copyFileSync(path.join(root, 'public/img', c.src), path.join(out, 'img', c.img)); delete c.src; }
list.push(...scenes);
fs.writeFileSync(path.join(out, 'cards.json'), '[\n' + list.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
for (const f of ['potta-one-latin-400-normal', 'barlow-condensed-latin-700-normal', 'barlow-condensed-latin-800-normal', 'barlow-latin-500-normal', 'barlow-latin-700-normal']) fs.copyFileSync(path.join(root, 'public/fonts', f + '.woff2'), path.join(out, 'fonts', f + '.woff2'));
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(out, 'index.html'));
console.log(list.length, 'cards');
