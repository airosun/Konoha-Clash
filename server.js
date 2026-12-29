// Konoha Clash server: serves the client and runs every match on the shared engine.
'use strict';
const path = require('path'), http = require('http'), express = require('express');
const { Server } = require('socket.io');
const E = require('./src/engine'), AI = require('./src/ai'), D = require('./src/cards');

const app = express(), server = http.createServer(app), io = new Server(server);
app.set('trust proxy', 1);   // Render sits in front of the app
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), { setHeaders: r => r.setHeader('Cache-Control', 'no-cache') }));
app.get('/api/data', (_, res) => res.json({ rules: D.RULES, ranks: D.RANKS, cards: D.CARDS, tokens: [...D.FORMS, ...D.TOKENS], stages: D.STAGES.map(s => ({ ...s, img: D.art().stages[s.id] })), decks: D.DECKS, art: D.art().cards, natures: Object.entries(D.NATURES).map(([name, color]) => ({ name, color, img: D.art().natures[name] || null })), teams: Object.entries(D.TEAMS).map(([name, t]) => ({ name, img: D.art().teams[name] || null, fit: t.fill ? 'fill' : t.wide ? 'wide' : '', cards: D.CARDS.filter(c => c.team === name).sort((a, b) => a.no - b.no).map(c => c.name) })), frames: D.FRAMES }));
require('./src/accounts').mountAccounts(app);
app.get('/healthz', (_, res) => res.send('ok'));

// Turn timer: off by default. Set TURN_SECONDS (or RULES.turnSeconds) to switch it on everywhere.
const TURN_SECONDS = Number(process.env.TURN_SECONDS) || D.RULES.turnSeconds;
const GRACE = 5 * 60e3;   // how long a dropped player's seat is held
const rooms = new Map(); let matchNo = 0;
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join(''); while (rooms.has(c)); return c; };
const sockOf = m => m && m.sid && io.sockets.sockets.get(m.sid);

function send(r) {
  r.seats.forEach((m, i) => {
    const sock = sockOf(m); if (!sock) return;
    const f = r.seats[1 - i];
    const msg = { code: r.code, cpu: r.cpu, phase: r.phase, me: m.name, foe: f ? { name: f.name, ready: !!f.deck, away: !!f.away } : null, ready: !!m.deck };
    if (r.g) Object.assign(msg, { match: r.match, view: E.snapshot(r.g, i), steps: r.steps.map(s => ({ text: s.text[i], call: s.call, hot: s.hot, kind: s.kind, fx: s.fx, mine: s.who === i || (s.fx && s.fx.o === i), n: s.n, view: s.view[i] })), stepTurn: r.stepTurn,
      log: r.log.map(l => l.rows ? { t: l.t, rows: l.rows[i] } : { t: l.t, w: l.w < 0 ? '' : l.w === i ? 'me' : 'foe', text: Array.isArray(l.text) ? l.text[i] : l.text }),
      sent: !!r.plays[i], foeSent: !!r.plays[1 - i], over: r.g.over, result: r.g.over ? (r.g.winner < 0 ? 'draw' : r.g.winner === i ? 'win' : 'lose') : null,
      conceded: r.g.conceded === null ? null : r.g.conceded === i ? 'me' : 'foe', again: !!m.again, foeAgain: !!(f && f.again), left: r.deadline ? Math.max(0, r.deadline - Date.now()) : null });
    sock.emit('state', msg);
  });
}
function arm(r) {
  clearTimeout(r.timer); r.deadline = null;
  if (!TURN_SECONDS || r.g.over) return;
  const ms = TURN_SECONDS * 1000 + r.steps.length * 1200;   // the reveal animation doesn't eat into the turn
  r.deadline = Date.now() + ms;
  r.timer = setTimeout(() => { r.plays = r.plays.map(p => p || []); run(r); }, ms + 1500);
}
function begin(r) {
  r.g = E.newGame(r.seats.map(s => s.deck), r.seats.map(s => s.name), (Math.random() * 2 ** 31) | 0, null, r.seats.map(s => s.places));
  r.log = []; note(r, r.g.opening); delete r.g.opening;
  r.match = ++matchNo; r.plays = [null, null]; r.steps = []; r.stepTurn = 0; r.phase = 'battle'; r.seats.forEach(s => { s.again = false; });
  arm(r); send(r);
}
// the match log lives on the server, so a reload keeps it
function note(r, steps, tally) {
  let done = !tally;
  const total = () => { r.log.push({ t: tally.turn, rows: tally.rows }); done = true; };
  for (const s of steps) { if (!done && s.turn > tally.turn) total(); s.n = r.log.push({ t: s.turn, w: s.who, text: s.text }) - 1; }
  if (!done) total();
}
function run(r) {
  if (!r.plays[0] || !r.plays[1]) return send(r);
  r.stepTurn = r.g.turn; r.steps = E.playTurn(r.g, r.plays); note(r, r.steps, r.g.tally); r.plays = [null, null];
  if (r.g.over) r.log.push({ t: r.g.turn, w: r.g.winner, text: r.g.winner < 0 ? 'The match is a draw.' : `${r.g.p[r.g.winner].name} wins the match!` });
  arm(r); send(r);
}
const cpuDeck = id => (D.DECKS.find(d => d.id === id) || D.DECKS[(Math.random() * D.DECKS.length) | 0]);
const bring = (s, a) => { s.deck = a.deck || a.cards; s.places = D.validPlaces(a.places) ? a.places : []; return s; };   // a player's cards and preferred locations
function drop(r, m) {   // a player leaves for good
  clearTimeout(m.hold); r.seats = r.seats.filter(x => x !== m);
  if (!r.seats.length || r.cpu) { clearTimeout(r.timer); rooms.delete(r.code); return; }
  clearTimeout(r.timer); r.g = null; r.phase = 'lobby'; r.deadline = null;
  const o = r.seats[0]; o.deck = null; o.again = false;
  const s = sockOf(o); if (s) s.emit('notice', `${m.name} left the room.`);
  send(r);
}

io.on('connection', sock => {
  const pid = String((sock.handshake.auth && sock.handshake.auth.pid) || sock.id).slice(0, 64);
  let r = null, m = null;
  for (const x of rooms.values()) { const s = x.seats.find(q => q.pid === pid); if (s) { r = x; m = s; } }
  if (m) { clearTimeout(m.hold); m.sid = sock.id; m.away = false; send(r); } else sock.emit('home');

  const valid = () => m && m.sid === sock.id && rooms.get(r.code) === r;
  const seat = () => r.seats.indexOf(m);
  const name = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const leave = () => { if (valid()) drop(r, m); r = m = null; };
  const on = (ev, f) => sock.on(ev, a => { try { f(a && typeof a === 'object' ? a : {}); } catch (e) { console.error(ev, e); sock.emit('notice', 'Something went wrong with that action.'); } });

  on('create', a => { leave(); m = { pid, sid: sock.id, name: name(a.name) || 'Player 1' }; r = { code: newCode(), cpu: false, phase: 'lobby', seats: [m], g: null }; rooms.set(r.code, r); send(r); });
  on('join', a => {
    const t = rooms.get(String(a.code || '').toUpperCase().trim());
    if (!t || t.cpu) return sock.emit('notice', 'No room has that code. Check it with your friend.');
    if (t === r) return send(r);
    if (t.seats.length > 1) return sock.emit('notice', 'That room already has two players.');
    leave(); r = t; m = { pid, sid: sock.id, name: name(a.name) || 'Player 2' }; r.seats.push(m); send(r);
  });
  on('cpu', a => {
    if (!D.validDeck(a.deck)) return sock.emit('notice', 'Pick a full Bingo Book of 12 cards first.');
    leave(); m = bring({ pid, sid: sock.id, name: name(a.name) || 'Player' }, a);
    r = { code: newCode(), cpu: true, foeDeck: a.foe, phase: 'battle', seats: [m, bring({ name: 'CPU', cpu: true }, cpuDeck(a.foe))], g: null }; rooms.set(r.code, r); begin(r);
  });
  on('deck', a => {
    if (!valid() || r.phase !== 'lobby') return;
    if (a.deck === null) m.deck = null; else if (D.validDeck(a.deck)) bring(m, a); else return sock.emit('notice', 'Pick a full Bingo Book of 12 cards first.');
    if (r.seats.length === 2 && r.seats.every(s => s.deck)) begin(r); else send(r);
  });
  on('end', a => {
    if (!valid() || !r.g || r.g.over || a.match !== r.match || a.turn !== r.g.turn) return;
    const i = seat(); if (r.plays[i]) return;
    const err = E.check(r.g, i, a.plays); if (err) { sock.emit('notice', err); return send(r); }
    r.plays[i] = a.plays.map(p => ({ uid: p.uid, s: p.s, mv: p.mv ? 1 : 0, act: p.act ? 1 : 0 }));
    if (r.cpu) r.plays[1] = AI.choose(r.g, 1);
    run(r);
  });
  on('concede', () => { if (!valid() || !r.g || r.g.over) return; E.concede(r.g, seat()); r.log.push({ t: r.g.turn, w: seat(), text: `${m.name} concedes.` }); r.steps = []; clearTimeout(r.timer); r.deadline = null; send(r); });
  on('again', () => { if (!valid() || !r.g || !r.g.over) return; m.again = true; if (r.cpu) { bring(r.seats[1], cpuDeck(r.foeDeck)); return begin(r); } if (r.seats.every(s => s.again)) begin(r); else send(r); });
  on('redeck', () => { if (!valid() || !r.g || !r.g.over || r.cpu) return; r.phase = 'lobby'; r.g = null; r.seats.forEach(s => { s.deck = null; s.again = false; }); send(r); });
  on('leave', () => { leave(); sock.emit('home'); });
  sock.on('disconnect', () => { if (!valid()) return; const R = r, M = m; M.away = true; M.sid = null; M.hold = setTimeout(() => drop(R, M), GRACE); send(R); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Konoha Clash on ${PORT}`));
