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

// A friend room works like the other games: everyone who joins stands in line, the host begins, and the first two in line play.
// Everyone else watches from the stands. A CPU room goes straight to the match.
// phase: lobby (the line) -> select (the two players pick Bingo Books) -> battle
const MAX_MEMBERS = 8;
const line = r => r.members.filter(m => !m.stand), nextUp = r => line(r).filter(m => !m.away).slice(0, 2);
function send(r, only) {
  const next = nextUp(r), about = m => ({ name: m.name, host: m === r.host, away: !!m.away, stand: !!m.stand, seat: r.seats.indexOf(m), next: next.includes(m), ready: !!m.deck });
  for (const m of r.members) {
    const sock = sockOf(m); if (!sock || (only && m !== only)) continue;
    const mine = r.seats.indexOf(m), spec = mine < 0, i = spec ? m.side || 0 : mine, me = r.seats[i], f = r.seats[1 - i];   // someone watching sees the match from the side they picked
    const msg = { code: r.code, cpu: r.cpu, phase: r.phase, spec, me: me ? me.name : m.name, foe: f ? { name: f.name, ready: !!f.deck, away: !!f.away } : null, ready: !!m.deck, host: m === r.host, stand: !!m.stand, watching: r.cpu ? 0 : r.members.length - r.seats.filter(Boolean).length,
      members: r.cpu ? [] : r.members.map(x => ({ ...about(x), me: x === m })) };
    if (r.g) Object.assign(msg, { match: r.match, view: E.snapshot(r.g, i), steps: r.steps.map(s => ({ text: s.text[i], call: s.call, hot: s.hot, kind: s.kind, fx: s.fx, mine: s.who === i || (s.fx && s.fx.o === i), n: s.n, view: s.view[i] })), stepTurn: r.stepTurn,
      log: r.log.map(l => l.rows ? { t: l.t, rows: l.rows[i] } : { t: l.t, w: l.w < 0 ? '' : l.w === i ? 'me' : 'foe', text: Array.isArray(l.text) ? l.text[i] : l.text }),
      sent: !!r.plays[i], foeSent: !!r.plays[1 - i], over: r.g.over, result: r.g.over ? (r.g.winner < 0 ? 'draw' : r.g.winner === i ? 'win' : 'lose') : null,
      conceded: r.g.conceded === null ? null : r.g.conceded === i ? 'me' : 'foe', again: !!me.again, foeAgain: !!f.again, left: r.deadline ? Math.max(0, r.deadline - Date.now()) : null });
    sock.emit('state', msg);
  }
}
const tell = (r, text, except) => r.members.forEach(m => { const s = m !== except && sockOf(m); if (s) s.emit('notice', text); });
function clearMatch(r) { clearTimeout(r.timer); r.deadline = null; r.g = null; r.steps = []; r.log = []; r.members.forEach(m => { m.deck = null; m.again = false; }); }
// Back to the line. The loser goes to the back of it, or the second player after a draw.
function toLobby(r) {
  if (r.g && r.g.over) { const m = r.seats[r.g.winner === 0 ? 1 : r.g.winner === 1 ? 0 : 1], k = r.members.indexOf(m); if (k >= 0) { r.members.splice(k, 1); r.members.push(m); } }
  clearMatch(r); r.phase = 'lobby'; r.seats = [];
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
function drop(r, m) {   // someone leaves the room for good
  clearTimeout(m.hold); const played = r.seats.includes(m), live = r.phase === 'battle' && r.g && !r.g.over;
  r.members = r.members.filter(x => x !== m);
  if (!r.members.length || r.cpu) { clearTimeout(r.timer); rooms.delete(r.code); return; }
  if (r.host === m) { r.host = r.members.find(x => !x.away) || r.members[0]; }
  if (played) { clearMatch(r); r.phase = 'lobby'; r.seats = []; }
  tell(r, played ? `${m.name} left ${live ? 'the match' : 'the room'}. Back to the lobby.` : `${m.name} left the room.`);
  send(r);
}

io.on('connection', sock => {
  const pid = String((sock.handshake.auth && sock.handshake.auth.pid) || sock.id).slice(0, 64);
  let r = null, m = null;
  for (const x of rooms.values()) { const s = x.members.find(q => q.pid === pid); if (s) { r = x; m = s; } }
  if (m) { clearTimeout(m.hold); m.sid = sock.id; m.away = false; send(r); } else sock.emit('home');

  const valid = () => m && m.sid === sock.id && rooms.get(r.code) === r;
  const seat = () => r.seats.indexOf(m);
  const name = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const leave = () => { if (valid()) drop(r, m); r = m = null; };
  const on = (ev, f) => sock.on(ev, a => { try { f(a && typeof a === 'object' ? a : {}); } catch (e) { console.error(ev, e); sock.emit('notice', 'Something went wrong with that action.'); } });

  on('create', a => { leave(); m = { pid, sid: sock.id, name: name(a.name) || 'Player 1' }; r = { code: newCode(), cpu: false, phase: 'lobby', members: [m], host: m, seats: [], g: null, steps: [], log: [] }; rooms.set(r.code, r); send(r); });
  on('join', a => {
    const t = rooms.get(String(a.code || '').toUpperCase().trim());
    if (!t || t.cpu) return sock.emit('notice', 'No room has that code. Check it with your friend.');
    if (t === r) return send(r);
    if (t.members.length >= MAX_MEMBERS) return sock.emit('notice', `That room is full. It holds ${MAX_MEMBERS} people.`);
    leave(); r = t; m = { pid, sid: sock.id, name: name(a.name) || `Player ${r.members.length + 1}` }; r.members.push(m); tell(r, `${m.name} joined the room.`, m); send(r);
  });
  on('cpu', a => {
    if (!D.validDeck(a.deck)) return sock.emit('notice', 'Pick a full Bingo Book of 12 cards first.');
    leave(); m = bring({ pid, sid: sock.id, name: name(a.name) || 'Player' }, a);
    r = { code: newCode(), cpu: true, foeDeck: a.foe, phase: 'battle', members: [m], host: m, seats: [m, bring({ name: 'CPU', cpu: true }, cpuDeck(a.foe))], g: null }; rooms.set(r.code, r); begin(r);
  });
  on('deck', a => {
    if (!valid() || r.phase !== 'select' || seat() < 0) return;
    if (a.deck === null) m.deck = null; else if (D.validDeck(a.deck)) bring(m, a); else return sock.emit('notice', 'Pick a full Bingo Book of 12 cards first.');
    if (r.seats.every(s => s.deck)) begin(r); else send(r);
  });
  on('begin', () => {   // the host starts the next match
    if (!valid() || r.cpu || r.phase !== 'lobby' || m !== r.host) return;
    const two = nextUp(r); if (two.length < 2) return sock.emit('notice', 'You need two people in line to start a match.');
    clearMatch(r); r.seats = two; r.phase = 'select'; send(r);
  });
  on('stand', () => { if (!valid() || r.cpu || seat() >= 0) return; m.stand = !m.stand; if (!m.stand) { r.members = r.members.filter(x => x !== m); r.members.push(m); } send(r); });   // sit in the stands, or rejoin at the back of the line
  on('side', () => { if (!valid() || seat() >= 0) return; m.side = m.side ? 0 : 1; send(r, m); });
  on('lobby', () => { if (!valid() || r.cpu || seat() < 0 || r.phase === 'lobby' || (r.g && !r.g.over)) return; toLobby(r); send(r); });
  on('end', a => {
    if (!valid() || !r.g || r.g.over || a.match !== r.match || a.turn !== r.g.turn) return;
    const i = seat(); if (i < 0 || r.plays[i]) return;
    const err = E.check(r.g, i, a.plays); if (err) { sock.emit('notice', err); return send(r); }
    r.plays[i] = a.plays.map(p => ({ uid: p.uid, s: p.s, mv: p.mv ? 1 : 0, act: p.act ? 1 : 0 }));
    if (r.cpu) r.plays[1] = AI.choose(r.g, 1);
    run(r);
  });
  on('concede', () => { if (!valid() || !r.g || r.g.over || seat() < 0) return; E.concede(r.g, seat()); r.log.push({ t: r.g.turn, w: seat(), text: `${m.name} concedes.` }); r.steps = []; clearTimeout(r.timer); r.deadline = null; send(r); });
  on('again', () => { if (!valid() || !r.g || !r.g.over || seat() < 0) return; m.again = true; if (r.cpu) { bring(r.seats[1], cpuDeck(r.foeDeck)); return begin(r); } if (r.seats.every(s => s.again)) begin(r); else send(r); });
  on('redeck', () => { if (!valid() || !r.g || !r.g.over || r.cpu || seat() < 0) return; clearMatch(r); r.phase = 'select'; tell(r, `${m.name} is switching Bingo Books.`, m); send(r); });   // the same two players, new Bingo Books
  on('leave', () => { leave(); sock.emit('home'); });
  sock.on('disconnect', () => { if (!valid()) return; const R = r, M = m; M.away = true; M.sid = null; M.hold = setTimeout(() => drop(R, M), GRACE); send(R); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Konoha Clash on ${PORT}`));
