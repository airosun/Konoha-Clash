// Every icon is inline SVG so it looks the same on any screen.
const I = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const L = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  back: I('<path d="M15 5l-7 7 7 7"/>', L), close: I('<path d="M6 6l12 12M18 6L6 18"/>', L),
  help: I('<path d="M9 9a3 3 0 1 1 4.4 2.7c-1 .5-1.4 1-1.4 2.3M12 18v.1"/>', L), log: I('<path d="M5 6h14M5 12h14M5 18h9"/>', L),
  flag: I('<path d="M6 21V4h11l-2 4 2 4H6"/>', L), cards: I('<rect x="4" y="6" width="10" height="14" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v11"/>', L),
  chakra: I('<path d="M12 2q1.5 5 5 8.5T19 17a7 7 0 0 1-14 0q0-4 3-7 .6 2.6 2.4 2.6Q11.500 8 12 2z" fill="currentColor"/>'),
  move: I('<path d="M4 12h15M13 6l6 6-6 6"/>', L), act: I('<path d="M13 2L5 13.500h5.500L10 22l9-12.500h-6z" fill="currentColor"/>'), eye: I('<path d="M2 12q10-13 20 0-10 13-20 0z"/><circle cx="12" cy="12" r="3.200"/>', L), team: I('<circle cx="12" cy="7" r="3.500"/><path d="M5 20q0-7 7-7t7 7"/>', L),
  bolt: I('<path d="M13 2L5 13.5h5.5L10 22l9-12.5h-6z" fill="currentColor"/>'), edit: I('<path d="M4 20l1-5L16 4l4 4L9 19z"/>', L), trash: I('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', L), plus: I('<path d="M12 5v14M5 12h14"/>', L),
};
// chakra natures
const N = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
const NAT = {
  Fire: N('<path d="M12 1q1.500 6 5.500 9.500T19 17a7 6.500 0 0 1-14 0q0-5 4-8 .3 3.500 2 3.500Q11 7 12 1z"/>'),
  Wind: N('<path d="M2 8h11a3 3 0 1 0-3-3h2.400a.8.8 0 1 1 .8.700H2zM2 12.500h16a3.500 3.500 0 1 1-3.500 3.500H17a1 1 0 1 0 1-1H2zM2 17h8a3 3 0 1 1-3 3h2.400a.8.8 0 1 0 .6-.700H2z"/>'),
  Lightning: N('<path d="M14 1L4 14h6.500L9 23l11-13.500h-7z"/>'),
  Earth: N('<path d="M1 21L9 5l4 7 3-4 7 13z"/>'),
  Water: N('<path d="M12 1.500Q20 11 20 15.500a8 7.500 0 0 1-16 0Q4 11 12 1.500z"/>'),
};
// the leaf on the back of every card
const LEAF = '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M33 33a5 5 0 1 0-5-5c0 8 14 10 18 2 4-10-6-20-18-18C14 14 8 28 14 40l-8 12 14-4c14 8 32-2 34-18l4-12"/></svg>';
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
  bridge: '<path d="M2 40q30-26 60 0v8Q32 24 2 48zM10 42h5v14h-5zM29 32h5v24h-5zM49 42h5v14h-5z"/>',
  bell: '<path d="M32 6q16 2 16 22 0 14 8 20H8q8-6 8-20Q16 8 32 6zM26 51h12q-1 8-6 8t-6-8z"/>',
  summit: '<path d="M32 4l8 14 16 2-10 13 3 17-17-7-17 7 3-17L8 20l16-2z"/>',
  akatsuki: '<path d="M14 46q-10-2-8-12 2-8 11-7 3-13 16-12 11 0 14 10 12-1 12 9 0 12-12 12z"/>',
  trial: '<path d="M32 4L60 24 50 58H14L4 24z" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="33" r="9"/>',
};
