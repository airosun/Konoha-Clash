// Every icon is inline SVG so it looks the same on any screen.
const I = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const L = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  pin: I('<path d="M12 21q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12z"/><circle cx="12" cy="9" r="2.4"/>', L),
  star: I('<path d="M12 2.5l2.9 6.3 6.9.7-5.2 4.600 1.500 6.800L12 17.400l-6.100 3.500 1.500-6.800L2.200 9.500l6.900-.7z" fill="currentColor"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>', L), close: I('<path d="M6 6l12 12M18 6L6 18"/>', L),
  help: I('<path d="M9 9a3 3 0 1 1 4.4 2.7c-1 .5-1.4 1-1.4 2.3M12 18v.1"/>', L), log: I('<path d="M5 6h14M5 12h14M5 18h9"/>', L),
  flag: I('<path d="M6 21V4h11l-2 4 2 4H6"/>', L), cards: I('<rect x="4" y="6" width="10" height="14" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v11"/>', L),
  chakra: I('<path d="M12 2q1.5 5 5 8.5T19 17a7 7 0 0 1-14 0q0-4 3-7 .6 2.6 2.4 2.6Q11.500 8 12 2z" fill="currentColor"/>'),
  move: I('<path d="M4 12h15M13 6l6 6-6 6"/>', L), act: I('<path d="M13 2L5 13.500h5.500L10 22l9-12.500h-6z" fill="currentColor"/>'), eye: I('<path d="M2 12q10-13 20 0-10 13-20 0z"/><circle cx="12" cy="12" r="3.200"/>', L), team: I('<circle cx="12" cy="7" r="3.500"/><path d="M5 20q0-7 7-7t7 7"/>', L),
  bolt: I('<path d="M13 2L5 13.5h5.5L10 22l9-12.5h-6z" fill="currentColor"/>'), edit: I('<path d="M4 20l1-5L16 4l4 4L9 19z"/>', L), trash: I('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', L), plus: I('<path d="M12 5v14M5 12h14"/>', L),
};
// the leaf on the back of every card
const LEAF = '<span class="leaf" aria-hidden="true"></span>';
// one simple motif per location
const STAGE_ART = {
  leaf: '<path d="M6 54V34l10-8 10 8v20zM26 54V24l12-10 12 10v30zM50 54V38l5-5 5 5v16z"/>',
  myoboku: '<path d="M8 52q0-24 24-26 24 2 24 26zM14 28a8 8 0 1 1 14-4M50 28a8 8 0 1 0-14-4"/>',
  rain: '<path d="M14 6l-6 18M30 4l-8 24M46 6l-8 24M58 12l-6 18M18 34l-6 18M36 36l-6 20M54 38l-6 18" fill="none" stroke="#fff" stroke-width="5"/>',
  valley: '<path d="M4 58V12l12-6 6 14v38zM60 58V12L48 6l-6 14v38zM26 24h12v34H26z"/>',
  uchiha: '<path d="M12 28a20 20 0 0 1 40 0z"/><path d="M28 30h8v28h-8z"/><path d="M16 28q16 12 32 0"/>',
  mist: '<path d="M6 18h36M16 30h42M4 42h40M20 54h36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  hyuga: '<path d="M4 32q28-32 56 0-28 32-56 0z"/><circle cx="32" cy="32" r="10" fill="#0006"/>',
  forest: '<path d="M16 4L4 30h7L2 50h11v10h6V50h11L21 30h7zM46 8L34 32h7L32 50h11v10h6V50h11L51 32h7z"/>',
  chunin: '<path d="M6 20l26-14 26 14v6H6zM10 30h8v20h-8zM28 30h8v20h-8zM46 30h8v20h-8zM4 52h56v6H4z"/>',
  training: '<path d="M12 6h9v52h-9zM28 14h9v44h-9zM44 6h9v52h-9z"/>',
  office: '<circle cx="32" cy="30" r="22"/><path d="M20 20h24v6H36v18h-8V26h-8z" fill="#0006"/>',
  kamui: '<path d="M6 6h22v22H6zM36 14h22v22H36zM14 36h22v22H14z"/>',
  orochi: '<path d="M10 54q0-14 18-14 14 0 14-8t-12-8q-14 0-14-10T34 4q16 0 18 10l-10 2q-2-4-8-4-6 0-6 3t8 4q18 1 18 14 0 15-22 15-10 0-10 6z"/>',
  fire: '<path d="M32 4q4 16 14 24t4 26q-8 8-18 8t-18-8Q6 40 18 26q2 8 8 8 0-18 6-30z"/>',
  suna: '<path d="M14 6h36v8q0 10-13 18 13 8 13 18v8H14v-8q0-10 13-18-13-8-13-18z"/>',
  kumo: '<path d="M16 34a11 11 0 0 1 2-21 14 14 0 0 1 26-1 11 11 0 0 1 4 22zM36 36L22 50h9l-5 12 16-16h-9z"/>',
  iwa: '<path d="M4 56l14-34 10 14 12-26 20 46z"/>',
  iron: '<path d="M58 4L24 38l6 6L62 10zM20 40l6-6 10 10-6 6-4-4L8 62l-6-6 16-16z"/>',
  ramen: '<path d="M6 32h52q0 18-14 24v4H20v-4Q6 50 6 32zM20 8q-6 6 0 12M32 6q-6 6 0 14M44 8q-6 6 0 12" stroke="#fff" stroke-width="3"/>',
  ryuchi: '<path d="M8 58q0-14 16-14h16q8 0 8-8t-8-8H26q-14 0-14-12T26 4h14q12 0 14 10l-8 2q-2-4-6-4H26q-4 0-4 4t4 4h14q18 0 18 16T40 52H24q-6 0-6 6z"/>',
  shikkotsu: '<path d="M4 54q0-10 14-12 4-22 22-22 6 0 8 4l6-14 4 2-6 16q6 4 6 14 0 12-16 12z"/>',
  allied: '<path d="M20 26a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM44 26a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM4 54q0-24 16-24 8 0 12 7 4-7 12-7 16 0 16 24z"/>',
  bridge: '<path d="M2 40q30-26 60 0v8Q32 24 2 48zM10 42h5v14h-5zM29 32h5v24h-5zM49 42h5v14h-5z"/>',
  bell: '<path d="M32 6q16 2 16 22 0 14 8 20H8q8-6 8-20Q16 8 32 6zM26 51h12q-1 8-6 8t-6-8z"/>',
  summit: '<path d="M32 4l8 14 16 2-10 13 3 17-17-7-17 7 3-17L8 20l16-2z"/>',
  akatsuki: '<path d="M14 46q-10-2-8-12 2-8 11-7 3-13 16-12 11 0 14 10 12-1 12 9 0 12-12 12z"/>',
  trial: '<path d="M32 4L60 24 50 58H14L4 24z" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="33" r="9"/>',
};
