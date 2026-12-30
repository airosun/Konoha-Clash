// Battle animations. Each ability has its own symbol, colour and motion; every symbol is SVG.
// Motions: shoot (card to targets), pull (targets to card), slash, drop (from above), beam, aura (rings out), hand (card to hand or energy).
'use strict';
const SYM = {
  scythe: '<path d="M10 60L40 14l6 4L18 62zM34 8q18-8 28 12-14-8-24 0zM30 20q14-4 22 12-12-8-24-4z"/>', ring: '<path d="M32 2a30 30 0 1 0 0 60 30 30 0 0 0 0-60zm0 8a22 22 0 1 1 0 44 22 22 0 0 1 0-44zm0 7a15 15 0 1 0 0 30 15 15 0 0 0 0-30zm0 7a8 8 0 1 1 0 16 8 8 0 0 1 0-16z" fill-rule="evenodd"/>',
  web: '<path d="M32 4v56M4 32h56M12 12l40 40M52 12L12 52M32 16l12 4 4 12-4 12-12 4-12-4-4-12 4-12zM32 6l19 7 7 19-7 19-19 7-19-7-7-19 7-19z" fill="none" stroke="currentColor" stroke-width="4"/>', snake: '<path d="M10 58q-4-14 16-16 16-2 14-10-2-6-14-6-14-1-14-11Q12 4 28 4q14 0 24 10l-8 6Q36 13 28 13q-7 0-7 3t8 3q19 1 20 14 1 15-20 17-10 1-10 8z"/>',
  eye: '<path d="M2 32Q32-2 62 32 32 66 2 32zm30-14a14 14 0 1 0 0 28 14 14 0 0 0 0-28z" fill-rule="evenodd"/>', palm: '<path d="M14 34V16a4 4 0 0 1 8 0V8a4 4 0 0 1 8 0V6a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v26l6-6a5 5 0 0 1 7 7L46 56q-6 6-16 6-16 0-16-18z"/>',
  fan: '<path d="M4 28A28 28 0 0 1 60 28Q46 38 36 38v24h-8V38Q18 38 4 28z"/>', kunai: '<path d="M60 4L46 34l-8-2-14 14 2 4-6 6-6-6 6-6 4 2 14-14-2-8z"/><circle cx="10" cy="54" r="6" fill="none" stroke="currentColor" stroke-width="4"/>',
  tomoe: '<path d="M32 2a30 30 0 1 0 0 60 30 30 0 0 0 0-60zm0 7a23 23 0 1 1 0 46 23 23 0 0 1 0-46z" fill-rule="evenodd"/><circle cx="32" cy="32" r="6"/><circle cx="32" cy="17" r="5"/><circle cx="45" cy="40" r="5"/><circle cx="19" cy="40" r="5"/>', diamond: '<path d="M32 2l20 30-20 30L12 32z"/>',
  smoke: '<path d="M16 50a12 12 0 0 1-4-23 14 14 0 0 1 24-13 12 12 0 0 1 18 12 13 13 0 0 1-4 24z"/>', insect: '<path d="M32 14a9 12 0 1 0 .1 0zM30 28q-22-22-26-6-2 12 24 12zM34 28q22-22 26-6 2 12-24 12zM24 8l5 8M40 8l-5 8" stroke="currentColor" stroke-width="3"/>',
  petal: '<path d="M32 30Q18 14 32 4q14 10 0 26zM34 32Q42 12 58 18q-2 18-24 14zM33 34q22 4 16 20-18 2-16-20zM30 34q4 22-14 20-8-16 14-20zM29 32Q8 36 6 18q16-8 23 14z"/>', shadow: '<path d="M30 2h6l2 34 18 22-8 4-15-18-14 18-8-4 17-22z"/>',
  tree: '<path d="M26 62V40L8 30l4-7 14 8V8h9v18l14-10 5 7-19 14v25z"/>', wind: '<path d="M4 22h34a8 8 0 1 0-8-8M4 34h48a8 8 0 1 1-8 8M4 46h22a7 7 0 1 1-7 7" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>', sand: '<path d="M4 52q8-20 20-14Q22 14 42 8q18-2 16 14-8-6-14 0-6 8 6 14 12 8 8 20z"/>', log: '<path d="M14 16h36v32H14q-10-16 0-32zm36 0a8 16 0 1 0 .1 32 8 16 0 0 0 0-32z"/>',
  bolt: '<path d="M38 2L12 36h16l-6 26 30-38H34z"/>', claw: '<path d="M8 6q16 22 12 54Q8 34 8 6zM26 2q16 24 10 60Q24 32 26 2zM44 6q14 22 8 52Q42 34 44 6z"/>',
  flame: '<path d="M32 2q4 16 14 24t4 28q-8 8-18 8t-18-8Q6 40 18 24q2 8 8 8 0-18 6-30z"/>', orb: '<circle cx="32" cy="32" r="22"/><circle cx="25" cy="24" r="7" fill="#fff"/>',
  star: '<path d="M32 3l8 20 22 2-17 14 6 22-19-12-19 12 6-22L2 25l22-2z"/>', feather: '<path d="M54 4Q20 10 14 40L6 60l6-2 6-12q34-6 36-42zM18 44Q30 24 46 14"/>',
  leaf: '<path d="M32 60V34M32 36Q8 38 6 12q26 0 26 24zM32 30Q34 8 58 6q0 26-26 24z" stroke="currentColor" stroke-width="5"/>', heart: '<path d="M32 58L8 32q-8-12 2-22t22 6q12-16 22-6t2 22z"/>',
  hex: '<path d="M32 3l26 15v28L32 61 6 46V18zM32 15L17 24v16l15 9 15-9V24z" fill-rule="evenodd"/>', needle: '<path d="M4 34l44-8 12 6-12 6z"/>',
  note: '<path d="M24 8l30-6v36a9 8 0 1 1-6-8V16l-18 4v26a9 8 0 1 1-6-8z"/>', hammer: '<path d="M8 6h48v24H8zM27 30h10v32H27z"/>', fist: '<path d="M10 20q0-10 12-10h22q14 0 14 14v16q0 14-14 14H22q-12 0-12-12zM10 28h20v5H10zM10 38h20v5H10z" fill-rule="evenodd"/>',
  sword: '<path d="M60 4L24 34l6 6zM20 32l12 12-6 6-5-5L8 60l-6-6 13-13-4-4z"/>', crystal: '<path d="M32 2l6 18 20-4-14 16 14 16-20-4-6 18-6-18-20 4 14-16L6 16l20 4z"/>',
  key: '<path d="M44 4a16 16 0 1 0 6 30l0 0L30 34 6 58l6 4 6-6 6 4 4-6-4-5 12-12A16 16 0 0 0 44 4zm2 10a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill-rule="evenodd"/>', box: '<path d="M6 20L32 8l26 12v32L32 62 6 52zM30 28v30h4V28zM14 28h10v5H14z" fill-rule="evenodd"/>',
  glyph: '<path d="M32 4a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm0 8a20 20 0 1 1 0 40 20 20 0 0 1 0-40zM18 22h28v5H35v22h-6V27H18z" fill-rule="evenodd"/>', card: '<path d="M14 4h36v56H14zM21 11v42h22V11z" fill-rule="evenodd"/>',
  page: '<path d="M6 10q14-6 26 4 12-10 26-4v42q-14-6-26 4-12-10-26-4zM30 20h4v28h-4z" fill-rule="evenodd"/>', crest: '<path d="M32 4l24 8v18q0 22-24 32Q8 52 8 30V12zM32 16l-10 14 10 16 10-16z" fill-rule="evenodd"/>',
  wave: '<path d="M4 32q14-24 28 0t28 0v14q-14 22-28 0t-28 0z"/>', clock: '<path d="M32 3a29 29 0 1 0 0 58 29 29 0 0 0 0-58zm0 8a21 21 0 1 1 0 42 21 21 0 0 1 0-42zM29 17h6v14l10 8-4 5-12-10z" fill-rule="evenodd"/>',
  swirl: '<path d="M32 6a26 26 0 1 0 26 26h-8a18 18 0 1 1-18-18 12 12 0 1 1-10 18h8a5 5 0 1 0 2-8 10 10 0 0 0 0-18z"/>', wing: '<path d="M4 50Q4 14 60 6 54 18 44 22q6 0 10-2-6 12-18 14 6 1 10 0-8 10-20 10-10 0-22 6z"/>',
  skull: '<path d="M32 4Q8 4 8 28q0 12 8 17v13h32V45q8-5 8-17Q56 4 32 4zM22 24a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm20 0a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill-rule="evenodd"/>', cross: '<path d="M12 4l20 20L52 4l8 8-20 20 20 20-8 8-20-20-20 20-8-8 20-20L4 12z"/>',
  mask: '<path d="M2 18q16-6 30 6 14-12 30-6-2 28-18 28-8 0-12-10-4 10-12 10Q4 46 2 18zm12 10q2 8 9 8l5-3q-6-6-14-5zm36 0q-8-1-14 5l5 3q7 0 9-8z" fill-rule="evenodd"/>', egg: '<path d="M32 3q22 16 22 36 0 22-22 22T10 39Q10 19 32 3zM24 22a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm16 14a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" fill-rule="evenodd"/>', cube: '<path d="M32 3l26 14v30L32 61 6 47V17zM12 22v21l17 9V31zM52 22L35 31v21l17-9z" fill-rule="evenodd"/>', chomp: '<path d="M56 14A29 29 0 1 0 56 50L32 32z"/>', gear: '<path d="M27 2h10l2 9 8 4 8-5 7 8-6 8 2 8 5 3-3 10-9 0-6 6 0 9-10 3-5-8h-8l-6 6-9-5 2-9-4-7-8-3 1-10 9-2 4-7-3-9 8-6 7 5zM32 22a10 10 0 1 0 0 20 10 10 0 0 0 0-20z" fill-rule="evenodd"/>',
};
const FX = {
  // Destroy
  zetsu: ['leaf', '#a6e07a', 'aura'], hidan: ['scythe', '#ff5a5a', 'hand'], konan: ['page', '#cfe0ff', 'drop'], kakuzu: ['heart', '#ff5a5a', 'pull'], deidara: ['flame', '#ffd23d', 'aura'], pain: ['ring', '#c9a6ff', 'aura'],
  // Discard
  kidomaru: ['web', '#ffcf5a', 'aura'], kabuto: ['card', '#b9c6ff', 'aura'], tayuya: ['note', '#ff9ec0', 'aura'], jirobo: ['fist', '#ffb35a', 'aura'], kimimaro: ['needle', '#f4f0e0', 'hand'], orochimaru: ['snake', '#c78bff', 'beam'],
  // Ongoing
  hanabi: ['eye', '#e6dcff', 'aura'], hinata: ['palm', '#c9b8ff', 'aura'], neji: ['eye', '#e6dcff', 'shoot'], sasuke: ['bolt', '#8fc4ff', 'pull'], hiashi: ['eye', '#e6dcff', 'aura'], madara: ['fan', '#ff7a5a', 'pull'],
  // On Reveal
  tenten: ['kunai', '#e4e8f0', 'aura'], sakura: ['heart', '#8ff0a8', 'shoot'], kakashi: ['tomoe', '#ff5046', 'aura'], jiraiya: ['swirl', '#ff9d5a', 'drop'], hiruzen: ['fan', '#ffd88a', 'aura'], tsunade: ['diamond', '#9af0b4', 'shoot'],
  // Swarm
  konohamaru: ['leaf', '#9ce070', 'pull'], naruto1: ['smoke', '#ffffff', 'drop'], shino: ['insect', '#b8c878', 'aura'], kiba: ['claw', '#f0e4d0', 'drop'], kankuro: ['web', '#c79bff', 'hand'], tobirama: ['wave', '#7fc4ff', 'shoot'],
  // Weaken
  shizune: ['needle', '#c08be0', 'shoot'], kurenai: ['petal', '#ff9ec4', 'aura'], sasori: ['orb', '#b06be0', 'shoot'], itachi: ['tomoe', '#ff4038', 'beam'], kisame: ['wave', '#6fb4ff', 'pull'], hanzo: ['scythe', '#c08be0', 'slash'],
  // Control
  ino: ['petal', '#ffd0f0', 'shoot'], shikamaru: ['shadow', '#8a93b8', 'aura'], yamato: ['tree', '#c99a5a', 'drop'], temari: ['wind', '#b8f0d8', 'shoot'], gaara: ['sand', '#e8c88a', 'aura'], danzo: ['cross', '#d0a0ff', 'shoot'],
  // Ramp
  yugito: ['flame', '#7fc4ff', 'hand'], bee: ['bolt', '#ffe05a', 'hand'], choji: ['wing', '#8fd8ff', 'aura'], raikage: ['bolt', '#ffe05a', 'quake'], narutok: ['flame', '#ffc83d', 'shoot'],
  // Move
  sub: ['log', '#c99a5a', 'aura'], move: ['wind', '#ffffff', 'aura'], haku: ['crystal', '#b8ecff', 'shoot'], guy: ['flame', '#6df07a', 'aura'], obito: ['swirl', '#c9a6ff', 'pull'], minato: ['kunai', '#ffe05a', 'slash'], shisui: ['wind', '#ff9a7a', 'aura'], lee: ['fist', '#7be07a', 'aura'], gaara1: ['sand', '#e8c88a', 'aura'],
  // second set
  chiyo: ['heart', '#ffe9a8', 'aura'], nagato: ['ring', '#c9a6ff', 'beam'], sakon: ['card', '#c78bff', 'hand'], suigetsu: ['wave', '#9adcff', 'drop'], asuma: ['wind', '#b8f0a8', 'shoot'], hashirama: ['tree', '#9ad06a', 'shoot'], iruka: ['page', '#ffe0a0', 'hand'], kakashim: ['tomoe', '#8fc4ff', 'aura'], sai: ['feather', '#ffffff', 'drop'], narutos: ['smoke', '#ffffff', 'drop'], sasukem: ['flame', '#b48aff', 'shoot'], mei: ['smoke', '#ffb0a0', 'aura'], zabuza: ['smoke', '#dfeaf0', 'aura'], kushina: ['hex', '#ffd84a', 'shoot'], darui: ['bolt', '#c9a6ff', 'aura'], onoki: ['box', '#ffffff', 'beam'], karin: ['eye', '#ff9ab0', 'aura'], mu: ['smoke', '#e8e0cc', 'aura'],
  // third set
  blackz: ['shadow', '#7d8a5a', 'aura'], anko: ['snake', '#c9a86a', 'hand'], kurotsuchi: ['wave', '#f0ead8', 'shoot'], yagura: ['wave', '#8fd8ff', 'aura'], jiraiyas: ['note', '#ffd84a', 'shoot'], kabutos: ['snake', '#e8e0cc', 'drop'], chojuro: ['sword', '#9adcff', 'shoot'], masked: ['eye', '#ffa04a', 'beam'], narutosage: ['wind', '#ffcf5a', 'aura'], minaton: ['bolt', '#ffd84a', 'aura'], fu: ['petal', '#a8f0d8', 'shoot'],
  han: ['smoke', '#ffffff', 'aura'], utakata: ['orb', '#bfe4ff', 'aura'], mifune: ['sword', '#ffffff', 'shoot'], karui: ['key', '#ffcf5a', 'aura'], itachis: ['flame', '#ff8a4a', 'shoot'],
  // fourth set
  tobi: ['hammer', '#ffa04a', 'hand'], obitot: ['orb', '#5a5a6a', 'shoot'], jugo: ['claw', '#e08a5a', 'hand'], orochi8: ['snake', '#e8e0f0', 'aura'], akatsuchi: ['fist', '#c9a070', 'aura'], gengetsu: ['wave', '#8fd8ff', 'shoot'], ao: ['eye', '#c9f0ff', 'beam'], sakuras: ['diamond', '#ff9ac8', 'shoot'], konana: ['page', '#ffffff', 'drop'], sasorip: ['sand', '#8a8a9a', 'drop'],
  shinos: ['insect', '#b0b070', 'shoot'], kisamef: ['wave', '#7ab0d8', 'aura'], shikamarus: ['shadow', '#8a8ab0', 'beam'], choji1: ['heart', '#ffcf5a', 'aura'], naruto6: ['orb', '#ffcf5a', 'shoot'], sasuker: ['ring', '#c9a6ff', 'shoot'], shisuis: ['sword', '#6af0a8', 'shoot'],
  // fifth set
  hidanb: ['scythe', '#ff5046', 'slash'], kakuzug: ['heart', '#a0b080', 'aura'], kidomaruc: ['needle', '#ffcf5a', 'shoot'], tayuyac: ['note', '#ff9ac8', 'hand'], hinatat: ['claw', '#8fd8ff', 'aura'], madarap: ['sword', '#6fb4ff', 'aura'], sakura1: ['petal', '#ff9ac8', 'shoot'], tsunadeh: ['diamond', '#9af0b4', 'shoot'], hashiramas: ['tree', '#9ad06a', 'aura'], kiba1: ['claw', '#f0e4d0', 'aura'],
  naruto4: ['orb', '#c93a4a', 'quake'], rasa: ['sand', '#ffd84a', 'shoot'], kakashid: ['swirl', '#8fc4ff', 'beam'], neji1: ['palm', '#dfeaf0', 'shoot'], tenten1: ['page', '#e4e8f0', 'hand'], temari1: ['wind', '#b8f0d8', 'aura'], guyg: ['flame', '#ff5a3a', 'quake'],
  // shared and locations
  suna: ['sand', '#ffd98a', 'aura'], iwa: ['fist', '#e0b080', 'aura'], ramen: ['heart', '#ffb05a', 'aura'], ryuchi: ['snake', '#b0d07a', 'hand'], shikkotsu: ['heart', '#8ff0d0', 'aura'],
  transform: ['star', '#ffd84a', 'beam'], gain: ['star', '#8ee07a', 'aura'], fizz: ['smoke', '#a89a88', 'aura'], crush: ['cross', '#ffb45c', 'aura'], uchiha: ['fan', '#ff6a5a', 'aura'], mist: ['smoke', '#dfeaf0', 'aura'], valley: ['wave', '#7fd0e0', 'drop'],
  training: ['fist', '#ffd23d', 'hand'], office: ['card', '#ffb05a', 'hand'], forest: ['snake', '#9ad06a', 'drop'], orochi: ['snake', '#c78bff', 'beam'],
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const layer = document.createElement('div'); layer.id = 'fx'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width });
const slotOf = u => document.querySelector(`.lanes [data-u="${u}"]`);
const rectOf = u => { const e = slotOf(u); return e && e.getBoundingClientRect(); };
function run(el, frames, o, at) { if (at) { el.style.left = at.x + 'px'; el.style.top = at.y + 'px'; } layer.append(el); const a = el.animate(frames, { fill: 'both', ...o }); a.onfinish = a.oncancel = () => el.remove(); return a; }
function symEl(name, color, size) { const e = document.createElement('div'); e.className = 'sym'; e.style.cssText = `width:${size}px;height:${size}px;color:${color}`; e.innerHTML = `<svg viewBox="0 0 64 64" fill="currentColor">${SYM[name]}</svg>`; return e; }
function ring(p, color, big = 1, delay = 0) { const e = document.createElement('div'); e.className = 'ring'; e.style.color = color; run(e, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${big})`, opacity: 0 }], { duration: 520, delay, easing: 'ease-out' }, p); }
function sparks(p, color, n = 7, delay = 0) { for (let i = 0; i < n; i++) { const e = document.createElement('i'), a = i / n * 6.283 + .4, d = 34 + (i % 3) * 12; e.className = 'spark'; e.style.background = color; run(e, [{ transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0 }], { duration: 480, delay, easing: 'ease-out' }, p); } }
function fly(sym, color, a, b, delay = 0, ms = 380) {
  const dx = b.x - a.x, dy = b.y - a.y, lift = Math.min(70, Math.abs(dx) * .3 + 14), turn = sym === 'needle' ? Math.atan2(dy, dx) * 57.3 : 0, spin = sym === 'needle' ? turn : 300, T = (x, y, s, r) => `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${s}) rotate(${r}deg)`;
  run(symEl(sym, color, 40), [{ transform: T(0, 0, .4, turn), opacity: .2 }, { transform: T(dx * .5, dy * .5 - lift, 1.25, (turn + spin) / 2), opacity: 1, offset: .5 }, { transform: T(dx, dy, .8, spin), opacity: 1 }], { duration: ms, delay, easing: 'ease-in-out' }, a);
}
function pop(sym, color, p, size = 74, delay = 0) { run(symEl(sym, color, size), [{ transform: 'translate(-50%,-50%) scale(.2) rotate(-25deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(6deg)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-62%) scale(1.1)', opacity: 0 }], { duration: 760, delay }, p); }
function num(p, n, delay = 0) { const e = document.createElement('b'); e.className = 'num ' + (n > 0 ? 'hi' : 'lo'); e.textContent = (n > 0 ? '+' : '') + n; run(e, [{ transform: 'translate(-50%,-20%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.25)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 950, delay }, p); }
function hitCard(u, color, delay = 0) { const e = slotOf(u); if (e) e.firstElementChild.animate([{ filter: 'brightness(1)', transform: 'none' }, { filter: `brightness(1.9) drop-shadow(0 0 8px ${color})`, transform: 'scale(1.12)', offset: .35 }, { filter: 'brightness(1)', transform: 'none' }], { duration: 420, delay }); }
function shake(u) { const e = slotOf(u); if (e) e.firstElementChild.animate([-5, 5, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300 }); }
function floor() { const e = document.querySelector('.lanes'); if (e) e.animate([0, 5, -4, 3, -1, 0].map(y => ({ transform: `translateY(${y}px)` })), { duration: 340 }); }
// break a card in two where it stood
function shatter(html, r, color) {
  for (const k of [0, 1]) {
    const e = document.createElement('div'); e.className = 'shard'; e.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;clip-path:polygon(${k ? '62% 0,100% 0,100% 100%,38% 100%' : '0 0,62% 0,38% 100%,0 100%'})`; e.innerHTML = html;
    run(e, [{ transform: 'none', opacity: 1, filter: 'brightness(2)' }, { transform: `translate(${k ? 34 : -34}px, 26px) rotate(${k ? 22 : -22}deg)`, opacity: 0, filter: 'brightness(.7)' }], { duration: 560, easing: 'ease-in' });
  }
  sparks(mid(r), color);
}
const zone = mine => { const e = document.querySelector(mine ? '.hand' : '.bar .who'); return mid(e.getBoundingClientRect()); };
const stageRect = k => { const e = document.querySelectorAll('.mid')[k]; return e && e.getBoundingClientRect(); };

// Before the board changes: the attack leaves the card and reaches cards already in play.
function fxBefore(s) {
  const f = s.fx; if (!f || calm.matches) return 0;
  const x = FX[f.id]; if (!x) return 0;
  const [sym, color, move] = x, src = f.src && rectOf(f.src), to = [...new Set([...s.hot, ...(f.ko ? [f.ko] : [])])].filter(u => u !== f.src && rectOf(u));
  if (src) { hitCard(f.src, color); ring(mid(src), color, 1.2); }
  if (s.call && src) callOut(s.call, mid(src), color);
  if (f.stage !== undefined) { const r = stageRect(f.stage); if (r) { ring(mid(r), color, 2.2); if (move === 'aura' && !to.length) pop(sym, color, mid(r), 90); } }
  if (move === 'hand' && !src && f.stage === undefined) { pop(sym, color, zone(s.mine), 80); return 420; }
  if (move === 'hand') { const p = src ? mid(src) : f.stage !== undefined ? mid(stageRect(f.stage)) : zone(!s.mine); if (src) pop(sym, color, p, 60); fly(sym, color, p, zone(s.mine), src ? 260 : 0, 460); return src ? 560 : 380; }
  if (f.card) { if (src) pop(sym, color, mid(src)); return src ? 260 : 0; }
  if (!to.length) { if (src && move !== 'shoot' && move !== 'beam') { if (move === 'drop') return 120; pop(sym, color, mid(src)); return 330; } return src ? 160 : 0; }
  to.forEach((u, i) => {
    const p = mid(rectOf(u)), d = i * 70;
    if (move === 'shoot' && src) { fly(sym, color, mid(src), p, d); hitCard(u, color, d + 330); }
    else if (move === 'pull' && src) { hitCard(u, color, d); fly(sym, color, p, mid(src), d + 60); }
    else if (move === 'slash') { slash(p, color, d); }
    else if (move === 'drop') fall(sym, color, p, d);
    else if (move === 'beam') { beam(p, color, d); pop(sym, color, p, 58, d + 80); }
    else { if (src && !i) pop(sym, color, mid(src)); ring(p, color, 1.3, d + 160); pop(sym, color, p, 44, d + 160); hitCard(u, color, d + 180); }
  });
  return 400 + (to.length - 1) * 70;
}
// the Jutsu's name over the card using it, kept on screen
function callOut(name, p, color) {
  const e = document.createElement('b'); e.className = 'call'; e.textContent = name; e.style.borderColor = color; e.style.visibility = 'hidden'; layer.append(e);
  const w = e.offsetWidth / 2 + 6; e.style.visibility = ''; const T = (y, s) => `translate(-50%, ${y}%) scale(${s})`;
  run(e, [{ transform: T(-60, .5), opacity: 0 }, { transform: T(-130, 1.06), opacity: 1, offset: .15 }, { transform: T(-130, 1), opacity: 1, offset: .82 }, { transform: T(-170, 1), opacity: 0 }], { duration: 1500, easing: 'ease-out' }, { x: Math.max(w, Math.min(innerWidth - w, p.x)), y: p.y });
}
function slash(p, color, d = 0) { for (const k of [0, 1, 2]) { const e = document.createElement('div'); e.className = 'cut'; e.style.color = color; run(e, [{ transform: `translate(-50%,-50%) translate(${k * 14 - 14}px) rotate(62deg) scaleX(0)`, opacity: 1 }, { transform: `translate(-50%,-50%) translate(${k * 14 - 14}px) rotate(62deg) scaleX(1)`, opacity: 1, offset: .5 }, { transform: `translate(-50%,-50%) translate(${k * 14 - 14}px) rotate(62deg) scaleX(1) scaleY(0)`, opacity: 0 }], { duration: 380, delay: d + k * 50 }, p); } }
function fall(sym, color, p, d = 0) { run(symEl(sym, color, 58), [{ transform: 'translate(-50%,-260%) scale(1.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .55 }, { transform: 'translate(-50%,-50%) scale(1.3,.8)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 0 }], { duration: 620, delay: d, easing: 'ease-in' }, p); ring(p, color, 1.3, d + 340); }
function beam(p, color, d = 0) { const e = document.createElement('div'); e.className = 'beam'; e.style.color = color; e.style.width = p.w + 'px'; run(e, [{ transform: 'translate(-50%,-70%) scaleX(.1)', opacity: 0 }, { transform: 'translate(-50%,-70%) scaleX(1)', opacity: .95, offset: .35 }, { transform: 'translate(-50%,-70%) scaleX(.6)', opacity: 0 }], { duration: 700, delay: d }, p); }
// Big call at the start of a turn, across the middle of the board
function turnBanner(v) {
  const b = document.querySelector('.lanes'); if (!b) return 0;
  layer.querySelectorAll('.banner, .finale').forEach(e => e.remove());
  if (v.turn === v.last) return finalBanner(v, b.getBoundingClientRect());
  const r = b.getBoundingClientRect(), e = document.createElement('div'); e.className = 'banner';
  e.style.cssText = `left:${r.left}px;width:${r.width}px`; e.style.top = r.top + r.height / 2 + 'px';
  e.innerHTML = `<b>Turn ${v.turn}</b><span>${v.energy} Chakra. ${flipsFirst(v)}</span>`;
  layer.append(e);
  const T = (x, s = 1) => `translate(${x}, -50%) scaleY(${s})`;
  const a = e.animate(calm.matches ? [{ transform: T('0'), opacity: 1 }, { transform: T('0'), opacity: 1 }] : [{ transform: T('-60%', .4), opacity: 0 }, { transform: T('0'), opacity: 1, offset: .16 }, { transform: T('0'), opacity: 1, offset: .82 }, { transform: T('60%', .4), opacity: 0 }], { duration: 1500, easing: 'ease-out' });
  a.onfinish = a.oncancel = () => e.remove();
  return 1300;
}
// The last turn gets the whole screen: the board darkens, a red band crosses it and the words slam in.
const FINAL_MS = 2600;
function finalBanner(v, r) {
  const e = document.createElement('div'); e.className = 'finale';
  e.innerHTML = `<i class="dim"></i><div class="band" style="top:${r.top + r.height / 2}px"><i class="edge"></i><i class="fill"></i><b>Final Turn</b><span>${v.energy} Chakra. ${flipsFirst(v)}</span></div>`;
  layer.append(e);
  const o = (k, d, x = {}) => ({ duration: d, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both', ...x }), q = s => e.querySelector(s);
  if (!calm.matches) {
    q('.dim').animate([{ opacity: 0 }, { opacity: 1 }], o(0, 200));
    q('.edge').animate([{ transform: 'translateX(-101%)' }, { transform: 'none' }], o(0, 260)); q('.fill').animate([{ transform: 'translateX(101%)' }, { transform: 'none' }], o(0, 260, { delay: 60 }));
    q('b').animate([{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], o(0, 380, { delay: 260, easing: 'ease-in' }));
    q('span').animate([{ opacity: 0 }, { opacity: 1 }], o(0, 220, { delay: 660 }));
    q('.band').animate([0, -9, 7, -5, 3, 0].map(y => ({ translate: `0 ${y}px` })), { duration: 340, delay: 530 });
  }
  const a = e.animate([{ opacity: 1 }, { opacity: 1, offset: .88 }, { opacity: calm.matches ? 1 : 0 }], { duration: FINAL_MS });
  a.onfinish = a.oncancel = () => e.remove();
  return FINAL_MS - 200;
}
const snap = () => { const m = new Map(); document.querySelectorAll('.lanes [data-u]').forEach(e => m.set(+e.dataset.u, { r: e.getBoundingClientRect(), html: e.innerHTML })); return m; };

// After the board changes: arrivals, breaks and Power changes.
function fxAfter(s, was, prev, cardOf) {
  if (calm.matches) return;
  const f = s.fx || {}, x = FX[f.id], color = x ? x[1] : '#fff', src = f.src && (rectOf(f.src) || (was.get(f.src) || {}).r);
  if (f.ko && was.has(f.ko)) {
    const o = was.get(f.ko);
    if (f.id === 'kakuzu' && src) { const e = document.createElement('div'), a = mid(o.r), b = mid(src); e.className = 'shard'; e.style.cssText = `left:${o.r.left}px;top:${o.r.top}px;width:${o.r.width}px;height:${o.r.height}px`; e.innerHTML = o.html; run(e, [{ transform: 'none' }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) rotate(420deg) scale(.05)`, opacity: .6 }], { duration: 560, easing: 'ease-in' }); hitCard(f.src, color, 480); }
    else { shatter(o.html, o.r, color); if (f.id === 'crush') floor(); }
  }
  if (f.card) {   // the discarded card, shown to both players
    const from = zone(s.mine), e = document.createElement('div'), up = s.mine ? -1 : 1, to = f.id === 'jirobo' && src ? mid(src) : null; e.className = 'tossed'; e.innerHTML = cardOf(f.card);
    const y = up * Math.min(170, innerHeight * .22);
    run(e, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: `translate(-50%, calc(-50% + ${y}px)) scale(1.15) rotate(-4deg)`, opacity: 1, offset: .3 }, { transform: `translate(-50%, calc(-50% + ${y}px)) scale(1.15) rotate(-4deg)`, opacity: 1, offset: .65 },
      to ? { transform: `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px)) scale(.05) rotate(200deg)`, opacity: .4 } : { transform: `translate(-50%, calc(-50% + ${y + 60}px)) scale(.9) rotate(24deg)`, opacity: 0, filter: 'grayscale(1) brightness(.4)' }], { duration: 950 }, from);
  }
  if (s.kind === 'flip') {
    const u = s.hot[0], e = slotOf(u), d = s.view.stages.flatMap(t => [...t.me, ...t.foe]).find(c => c.u === u); if (e) { const p = mid(e.getBoundingClientRect()); e.firstElementChild.animate([{ transform: 'perspective(500px) translateY(-26px) rotateY(180deg) scale(1.25)' }, { transform: 'perspective(500px) translateY(-20px) rotateY(0) scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); ring(p, '#fff', 1.1, 400); }
    const kw = d && cardOf.def(d.i).kw, y = d && FX[d.i];
    if (e && y && !['reveal', 'ongoing', 'genjutsu', 'activate'].includes(kw)) { const p = mid(e.getBoundingClientRect()); setTimeout(() => { if (y[2] === 'slash') slash(p, y[1]); else pop(y[0], y[1], p, 66); if (y[2] === 'quake') floor(); sparks(p, y[1]); }, 400); }
    return;
  }
  if (s.kind === 'move') s.hot.forEach(u => {
    const e = slotOf(u), o = was.get(u); if (!e || !o) return; const n = e.getBoundingClientRect(), dx = o.r.left - n.left, dy = o.r.top - n.top; if (Math.hypot(dx, dy) < 4) return;
    e.style.zIndex = 5; e.style.position = 'relative'; e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 26}px) scale(1.18)`, offset: .5 }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' }); ring(mid(n), color, 1.2, 480);
  });
  const fresh = s.hot.filter(u => !was.has(u) && slotOf(u));
  fresh.forEach((u, i) => {
    const e = slotOf(u), p = mid(e.getBoundingClientRect()), d = i * 90, m = x ? x[2] : 'aura';
    if (m === 'shoot' && src) fly(x[0], color, mid(src), p, d); else if (m === 'drop') fall(x[0], color, p, d); else if (m === 'beam') { beam(p, color, d); pop(x[0], color, p, 60, d); } else if (x) pop(x[0], color, p, 90, d);
    e.firstElementChild.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: d + 330, fill: 'backwards' }); ring(p, color, 1.3, d + 360);
  });
  if (s.kind === 'down') s.hot.forEach(shake);
  if (s.kind === 'block' && s.hot[0]) shake(s.hot[0]);
  // floating numbers for every card whose Power moved
  const pow = v => { const m = new Map(); v.stages.forEach(t => [...t.me, ...t.foe].forEach(c => c.up && m.set(c.u, c.p))); return m; }, a = pow(prev), b = pow(s.view);
  b.forEach((v, u) => { if (a.has(u) && a.get(u) !== v) { const r = rectOf(u); if (r) num(mid(r), v - a.get(u)); } });
  s.view.stages.forEach((t, k) => t.t.forEach((v, i) => { if (v !== prev.stages[k].t[i]) { const e = document.querySelectorAll('.lane')[k].querySelector(i ? '.tot.f' : '.tot.m'); e.animate([{ scale: 1 }, { scale: 1.35, offset: .4 }, { scale: 1 }], { duration: 380 }); } }));
}
