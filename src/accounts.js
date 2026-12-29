// Accounts and saved Bingo Books, stored in Postgres (Neon). Off until DATABASE_URL is set; the game works without it.
// Passwords are stored as salted scrypt hashes. The browser holds a random session token in an httpOnly cookie, and only its hash is stored.
'use strict';
const crypto = require('crypto'), { promisify } = require('util'), express = require('express');
const { CARDS, RULES, validPlaces } = require('./cards');
const scrypt = promisify(crypto.scrypt), known = new Set(CARDS.map(c => c.id));
const DAYS = 90, MAX_DECKS = 60, COOKIE = 'kc_session';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
async function hashPassword(pw) { const salt = crypto.randomBytes(16); return `s1$${salt.toString('hex')}$${(await scrypt(pw, salt, 32, SCRYPT)).toString('hex')}`; }
async function checkPassword(pw, stored) { const [, salt, want] = stored.split('$'), got = await scrypt(pw, Buffer.from(salt, 'hex'), 32, SCRYPT); return crypto.timingSafeEqual(got, Buffer.from(want, 'hex')); }
const NOBODY = `s1$${'00'.repeat(16)}$${'00'.repeat(32)}`;   // checked when a name doesn't exist, so both cases take as long

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS kc_users (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, pass_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())',
  'CREATE TABLE IF NOT EXISTS kc_sessions (token_hash TEXT PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES kc_users(id) ON DELETE CASCADE, expires_at TIMESTAMPTZ NOT NULL)',
  'CREATE TABLE IF NOT EXISTS kc_decks (user_id BIGINT NOT NULL REFERENCES kc_users(id) ON DELETE CASCADE, id TEXT NOT NULL, name TEXT NOT NULL, cards JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, id))',
  "ALTER TABLE kc_decks ADD COLUMN IF NOT EXISTS places JSONB NOT NULL DEFAULT '[]'",   // preferred locations, added after the first release
];
class Oops extends Error { constructor(status, text) { super(text); this.status = status; } }

function cleanDeck(id, d) {
  const name = String((d && d.name) || '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'My Bingo Book', cards = d && d.cards, places = (d && d.places) || [];
  if (!/^[\w-]{1,40}$/.test(id)) throw new Oops(400, 'That Bingo Book could not be read.');
  if (!Array.isArray(cards) || cards.length > RULES.deckSize || new Set(cards).size !== cards.length || !cards.every(c => known.has(c))) throw new Oops(400, 'That Bingo Book has cards that aren’t allowed.');
  if (!validPlaces(places)) throw new Oops(400, 'Pick up to 3 different locations, with one mission at most.');
  return { id, name, cards, places };
}

function mountAccounts(app, url = process.env.DATABASE_URL) {
  if (!url) { app.get('/api/me', (_, res) => res.json({ on: false })); app.use('/api/account', (_, res) => res.status(503).json({ error: 'Accounts aren’t switched on yet.' })); console.log('Accounts are off: DATABASE_URL is not set.'); return; }
  const { Pool } = require('pg'), local = /@(localhost|127\.0\.0\.1)/.test(url);
  const pool = new Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: true }, max: 4, idleTimeoutMillis: 20000, connectionTimeoutMillis: 12000 });
  pool.on('error', e => console.error('database', e.message));   // Neon closes idle connections; the pool opens a new one
  let setup = null;
  const q = async (text, args) => { setup = setup || (async () => { for (const s of SCHEMA) await pool.query(s); await pool.query('DELETE FROM kc_sessions WHERE expires_at < now()'); })().catch(e => { setup = null; throw e; }); await setup; return (await pool.query(text, args)).rows; };
  q('SELECT 1').then(() => console.log('Accounts are on.'), e => console.error('database', e.message));

  // slow down password guessing: 8 misses per name and address, 40 per address, every 15 minutes
  const misses = new Map(), WINDOW = 15 * 60e3;
  setInterval(() => { for (const [k, v] of misses) if (v.until < Date.now()) misses.delete(k); }, 60e3).unref();
  const count = (k, n = 0) => { let v = misses.get(k); if (!v || v.until < Date.now()) v = { n: 0, until: Date.now() + WINDOW }; v.n += n; if (n) misses.set(k, v); return v.n; };

  const token = req => { const m = /(?:^|;\s*)kc_session=([\w-]{20,})/.exec(req.headers.cookie || ''); return m && m[1]; };
  const setCookie = (req, res, v, age) => res.cookie(COOKIE, v, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: age, path: '/' });
  const user = async req => { const t = token(req); if (!t) return null; return (await q('SELECT u.id, u.name FROM kc_sessions s JOIN kc_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()', [sha(t)]))[0] || null; };
  const need = async req => { const u = await user(req); if (!u) throw new Oops(401, 'You’ve been signed out. Sign in again.'); return u; };
  const decks = id => q('SELECT id, name, cards, places FROM kc_decks WHERE user_id = $1 ORDER BY created_at, id', [id]);
  async function open(req, res, u) { const t = crypto.randomBytes(32).toString('base64url'); await q("INSERT INTO kc_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [sha(t), u.id, DAYS]); setCookie(req, res, t, DAYS * 864e5); return { user: { name: u.name }, decks: await decks(u.id) }; }
  const wrap = f => async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(await f(req, res)); } catch (e) { if (!(e instanceof Oops)) console.error('accounts', e.message); res.status(e.status || 503).json({ error: e instanceof Oops ? e.message : 'Saved Bingo Books can’t be reached right now. Try again in a moment.' }); } };

  app.get('/api/me', wrap(async req => { const u = await user(req); return { on: true, user: u && { name: u.name }, decks: u ? await decks(u.id) : [] }; }));
  const r = express.Router();
  // a cross-site page can't send JSON here without permission, which this server never gives
  r.use((req, res, next) => req.method === 'DELETE' || req.is('application/json') ? next() : res.status(415).json({ error: 'Send JSON.' }), express.json({ limit: '16kb' }));
  const creds = req => { const name = String((req.body || {}).name || '').replace(/\s+/g, ' ').trim(), pw = String((req.body || {}).password || ''); return { name, pw, key: name.toLowerCase() }; };
  r.post('/signup', wrap(async (req, res) => {
    const { name, pw, key } = creds(req), ip = 'new:' + req.ip;
    if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{2,13}$/.test(name)) throw new Oops(400, 'Use 3 to 14 letters, numbers, spaces, dashes or underscores for your name.');
    if (pw.length < 8 || pw.length > 128) throw new Oops(400, 'Use a password of at least 8 characters.');
    if (count(ip) >= 30) throw new Oops(429, 'Too many new accounts from here. Try again in 15 minutes.');
    const u = (await q('INSERT INTO kc_users (name, name_key, pass_hash) VALUES ($1, $2, $3) ON CONFLICT (name_key) DO NOTHING RETURNING id, name', [name, key, await hashPassword(pw)]))[0];
    if (!u) throw new Oops(409, 'That name is taken. Pick another, or sign in if it’s yours.');
    count(ip, 1); return open(req, res, u);
  }));
  r.post('/login', wrap(async (req, res) => {
    const { pw, key } = creds(req), a = `${req.ip}|${key}`, b = req.ip;
    if (count(a) >= 8 || count(b) >= 40) throw new Oops(429, 'Too many tries. Wait 15 minutes, then try again.');
    const u = pw.length <= 128 && (await q('SELECT id, name, pass_hash FROM kc_users WHERE name_key = $1', [key]))[0];
    const ok = await checkPassword(pw.slice(0, 128), u ? u.pass_hash : NOBODY);
    if (!u || !ok) { count(a, 1); count(b, 1); throw new Oops(401, 'That name and password don’t match.'); }
    misses.delete(a); return open(req, res, u);
  }));
  r.post('/logout', wrap(async (req, res) => { const t = token(req); if (t) await q('DELETE FROM kc_sessions WHERE token_hash = $1', [sha(t)]); setCookie(req, res, '', 0); return { ok: true }; }));
  r.put('/decks/:id', wrap(async req => {
    const u = await need(req), d = cleanDeck(req.params.id, req.body);
    const done = await q(`INSERT INTO kc_decks (user_id, id, name, cards, places) SELECT $1::bigint, $2::text, $3::text, $4::jsonb, $5::jsonb WHERE (SELECT count(*) FROM kc_decks WHERE user_id = $1 AND id <> $2) < ${MAX_DECKS}
      ON CONFLICT (user_id, id) DO UPDATE SET name = EXCLUDED.name, cards = EXCLUDED.cards, places = EXCLUDED.places, updated_at = now() RETURNING id`, [u.id, d.id, d.name, JSON.stringify(d.cards), JSON.stringify(d.places)]);
    if (!done.length) throw new Oops(400, `You can save up to ${MAX_DECKS} Bingo Books. Delete one first.`);
    return { deck: d };
  }));
  r.delete('/decks/:id', wrap(async req => { const u = await need(req); await q('DELETE FROM kc_decks WHERE user_id = $1 AND id = $2', [u.id, String(req.params.id)]); return { ok: true }; }));
  app.use('/api/account', r);
  app.use('/api/account', (err, req, res, next) => res.status(400).json({ error: 'That request could not be read.' }));
}
module.exports = { mountAccounts, SCHEMA };
