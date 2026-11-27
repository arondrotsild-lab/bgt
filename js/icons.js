/* BGT — собственный набор объёмных иконок (SVG, без эмодзи).
   ico(name, tone, size) → «3D»-плитка: металлический корпус, фаска, блик, светящийся глиф.
   glyph(name) → только глиф (для кнопок и текста). */
(() => {
const G = {
  noise: '<path d="M4 9.5h3l4.5-4v13L7 14.5H4z" fill="currentColor" fill-opacity=".18"/><path d="M4 9.5h3l4.5-4v13L7 14.5H4z"/><path d="M15 9a4 4 0 0 1 0 6M17.6 6.5a7.5 7.5 0 0 1 0 11"/>',
  knock: '<path d="M13.5 4.5l6 6-2.6 2.6-6-6z" fill="currentColor" fill-opacity=".18"/><path d="M13.5 4.5l6 6-2.6 2.6-6-6zM12.2 8.8L4.4 16.6a1.8 1.8 0 0 0 2.6 2.6l7.8-7.8"/><path d="M3 5l2 1M5 3l1 2M3.5 9.5l2.2-.6"/>',
  oil: '<path d="M12 3.5s6 6.6 6 10.6a6 6 0 0 1-12 0c0-4 6-10.6 6-10.6z" fill="currentColor" fill-opacity=".18"/><path d="M12 3.5s6 6.6 6 10.6a6 6 0 0 1-12 0c0-4 6-10.6 6-10.6z"/><path d="M9 14.5a3 3 0 0 0 3 3"/>',
  vibro: '<rect x="8" y="4" width="8" height="16" rx="2" fill="currentColor" fill-opacity=".18"/><rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 8l-1.5 2 1.5 2-1.5 2 1.5 2M19.5 8l1.5 2-1.5 2 1.5 2-1.5 2"/>',
  cold: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 6.5l2.5-2M9.5 19.5L12 17.5l2.5 2M4 11l2.8.9-.5 2.8M20 13l-2.8-.9.5-2.8M4.6 13.6l2.3-1.6M19.4 10.4l-2.3 1.6"/>',
  pressure: '<path d="M4 16a8 8 0 1 1 16 0" fill="currentColor" fill-opacity=".14"/><path d="M4 16a8 8 0 1 1 16 0M2.5 16h19"/><path d="M12 16l-3.5-5"/><circle cx="12" cy="16" r="1.4" fill="currentColor"/><path d="M6.3 10.2l1 .9M12 7v1.3M17.7 10.2l-1 .9"/>',
  piston: '<rect x="6" y="3.5" width="12" height="8" rx="1.5" fill="currentColor" fill-opacity=".18"/><rect x="6" y="3.5" width="12" height="8" rx="1.5"/><path d="M6 6.5h12M6 8.5h12"/><path d="M10 11.5l-1.5 6.5M14 11.5l1.5 6.5"/><circle cx="12" cy="19" r="2.5"/>',
  heat: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" fill="currentColor" fill-opacity=".18"/><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><circle cx="12" cy="17.6" r="1.6" fill="currentColor"/><path d="M12 16V9M17 6h2.5M17 9h2.5M17 12h1.5"/>',
  gear: '<path d="M12 2.8l1.6 2.3 2.7-.7.6 2.7 2.6 1-1 2.6 1.9 2-2.3 1.6.7 2.7-2.7.6-1 2.6-2.6-1-2 1.9-1.6-2.3-2.7.7-.6-2.7-2.6-1 1-2.6-1.9-2 2.3-1.6-.7-2.7 2.7-.6 1-2.6 2.6 1z" fill="currentColor" fill-opacity=".16"/><path d="M12 2.8l1.6 2.3 2.7-.7.6 2.7 2.6 1-1 2.6 1.9 2-2.3 1.6.7 2.7-2.7.6-1 2.6-2.6-1-2 1.9-1.6-2.3-2.7.7-.6-2.7-2.6-1 1-2.6-1.9-2 2.3-1.6-.7-2.7 2.7-.6 1-2.6 2.6 1z"/><circle cx="12" cy="12" r="3.2"/>',
  shield: '<path d="M12 2.8l7.5 3v5.6c0 4.8-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5-7.5-9.8V5.8z" fill="currentColor" fill-opacity=".18"/><path d="M12 2.8l7.5 3v5.6c0 4.8-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5-7.5-9.8V5.8z"/><path d="M8.6 12l2.4 2.4 4.6-4.8"/>',
  pump: '<rect x="4" y="3.5" width="10" height="17" rx="2" fill="currentColor" fill-opacity=".18"/><rect x="4" y="3.5" width="10" height="17" rx="2"/><rect x="6.5" y="6" width="5" height="4" rx=".8"/><path d="M14 8h2.2a1.6 1.6 0 0 1 1.6 1.6v6.2a1.4 1.4 0 0 0 2.8 0V8.5l-2.4-2.6M2.5 20.5h13"/>',
  speedo: '<path d="M3.5 17a8.5 8.5 0 1 1 17 0" fill="currentColor" fill-opacity=".14"/><path d="M3.5 17a8.5 8.5 0 1 1 17 0"/><path d="M12 17l-4.6-3.2"/><circle cx="12" cy="17" r="1.5" fill="currentColor"/><path d="M5.8 12.2l1.2.6M8.2 9.3l.8 1M12 8v1.3M15.8 9.3l-.8 1M18.2 12.2l-1.2.6"/>',
  pedal: '<rect x="7.5" y="4" width="9" height="13" rx="2.5" transform="rotate(-12 12 10.5)" fill="currentColor" fill-opacity=".18"/><rect x="7.5" y="4" width="9" height="13" rx="2.5" transform="rotate(-12 12 10.5)"/><path d="M9.6 8.2l4.9-1M10.1 10.6l4.9-1M10.6 13l4.9-1M12 17.5l1.5 3.5M9 21h7"/>',
  smoke: '<path d="M3 17h7.5M3 14h5" /><rect x="10.5" y="12.5" width="3" height="6" rx="1" fill="currentColor" fill-opacity=".2"/><rect x="10.5" y="12.5" width="3" height="6" rx="1"/><path d="M15 12.5a2.5 2.5 0 0 1 .8-4.9 3.3 3.3 0 0 1 6.2 1.3 2.3 2.3 0 0 1-1 4.4h-2.6"/><path d="M16.5 17.5a1.7 1.7 0 0 1 1-3.1h1.6a1.6 1.6 0 0 1 0 3.1z" fill="currentColor" fill-opacity=".2"/>',
  tacho: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".12"/><circle cx="12" cy="12" r="8.5"/><path d="M5 13h2.2l1.4-3 2 6 2-8 1.8 5h4.6"/>',
  injector: '<path d="M10 2.5h4v3h-4zM9 5.5h6v6.5l-1.5 2h-3L9 12z" fill="currentColor" fill-opacity=".18"/><path d="M10 2.5h4v3h-4zM9 5.5h6v6.5l-1.5 2h-3L9 12zM11 14v3.5h2V14"/><path d="M12 19.5l-2.5 2M12 19.5v2.3M12 19.5l2.5 2M9 8.5h6"/>',
  flask: '<path d="M9.5 3.5v6L4.6 18.3A1.6 1.6 0 0 0 6 20.5h12a1.6 1.6 0 0 0 1.4-2.2L14.5 9.5v-6" /><path d="M6.8 14.5h10.4l2.2 3.8a1.6 1.6 0 0 1-1.4 2.2H6a1.6 1.6 0 0 1-1.4-2.2z" fill="currentColor" fill-opacity=".28"/><path d="M8 3.5h8"/><circle cx="10.5" cy="17" r=".9" fill="currentColor"/><circle cx="14" cy="16.2" r=".6" fill="currentColor"/>',
  coin: '<ellipse cx="12" cy="7" rx="7.5" ry="3" fill="currentColor" fill-opacity=".2"/><ellipse cx="12" cy="7" rx="7.5" ry="3"/><path d="M4.5 7v5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V7M4.5 12v5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-5"/>',
  turbo: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".1"/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 10.2c0-3 1.5-5 4-5.6M13.6 12.9c2.6 1.5 3.6 3.8 2.8 6.2M10.4 12.9c-2.6 1.5-5.1 1.3-6.8-.6"/>',
  car: '<path d="M3.5 15.5v-3l2-5A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.9 1.5l2 5v3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill="currentColor" fill-opacity=".18"/><path d="M3.5 15.5v-3l2-5A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.9 1.5l2 5v3a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM3.5 12.5h17"/><circle cx="7.5" cy="14.3" r="1" fill="currentColor"/><circle cx="16.5" cy="14.3" r="1" fill="currentColor"/><path d="M5.5 16.5v2M18.5 16.5v2"/>',
  checklist: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5" fill="currentColor" fill-opacity=".14"/><rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M7.5 8.5l1.3 1.3 2.4-2.6M7.5 14l1.3 1.3 2.4-2.6M13.5 9h3.5M13.5 14.5h3.5"/>',
  target: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".1"/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 12l7-7M16.5 5h2.5v2.5"/>',
  phone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a10.5 10.5 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="currentColor" fill-opacity=".2"/><path d="M6.6 3.5h2.6l1.4 4-2 1.3a10.5 10.5 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>',
  pin: '<path d="M12 21.5s-6.5-6-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21.5 12 21.5z" fill="currentColor" fill-opacity=".18"/><path d="M12 21.5s-6.5-6-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21.5 12 21.5z"/><circle cx="12" cy="10.2" r="2.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".12"/><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="currentColor" fill-opacity=".14"/><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 6 7.5-6"/>',
  star: '<path d="M12 3.2l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9z" fill="currentColor" fill-opacity=".22"/><path d="M12 3.2l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9z"/>',
  send: '<path d="M21 3.5L3 10.8l6.5 2.4 2.4 6.8z" fill="currentColor" fill-opacity=".2"/><path d="M21 3.5L3 10.8l6.5 2.4 2.4 6.8zM21 3.5L9.5 13.2"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z" fill="currentColor" fill-opacity=".25"/><path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
  warn: '<path d="M12 3.5l9.5 16.5h-19z" fill="currentColor" fill-opacity=".18"/><path d="M12 3.5l9.5 16.5h-19zM12 10v4.5"/><circle cx="12" cy="17.2" r="1" fill="currentColor"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  road: '<path d="M8 3.5L4 20.5M16 3.5l4 17"/><path d="M12 4.5v2.5M12 10v3M12 16v3.5"/>',
  engine: '<path d="M4 9.5h2V8h3V6h6v2h2.5l2 2.5H21v5h-1.5L17.5 18H9l-2-2H4z" fill="currentColor" fill-opacity=".18"/><path d="M4 9.5h2V8h3V6h6v2h2.5l2 2.5H21v5h-1.5L17.5 18H9l-2-2H4zM2.5 11v3.5M10 6V4h4v2"/><path d="M11 10l-1.5 3h3l-1.5 3"/>',
  drop: '<path d="M12 3.5s6 6.6 6 10.6a6 6 0 0 1-12 0c0-4 6-10.6 6-10.6z" fill="currentColor" fill-opacity=".25"/><path d="M12 3.5s6 6.6 6 10.6a6 6 0 0 1-12 0c0-4 6-10.6 6-10.6z"/>',
  flame: '<path d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.5 3-5.5 3.5-9.2 2.4 1.3 3.6 3.3 3.8 5.4.8-.6 1.3-1.6 1.5-2.6 2 1.6 3.2 3.9 3.2 6.4 0 3.3-2.4 5.8-6 5.8z" fill="currentColor" fill-opacity=".22"/><path d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.5 3-5.5 3.5-9.2 2.4 1.3 3.6 3.3 3.8 5.4.8-.6 1.3-1.6 1.5-2.6 2 1.6 3.2 3.9 3.2 6.4 0 3.3-2.4 5.8-6 5.8z"/>',
  doc: '<path d="M6.5 3.5h7.5l4.5 4.5v12.5H6.5z" fill="currentColor" fill-opacity=".14"/><path d="M6.5 3.5h7.5l4.5 4.5v12.5H6.5zM14 3.5V8h4.5M9 12.5h6.5M9 16h6.5"/>',
  syringe: '<path d="M14.5 4.5l5 5M17 7l-9.5 9.5-3 .5.5-3L14.5 4.5" fill="none"/><path d="M14.5 6.5l3 3L9 18l-3 .5.5-3z" fill="currentColor" fill-opacity=".25"/><path d="M4.5 19.5l-2 2M10 11.5l1.5 1.5M12 9.5l1.5 1.5"/>',
  refresh: '<path d="M19.5 8.5A8 8 0 0 0 5 7.5M4.5 15.5A8 8 0 0 0 19 16.5"/><path d="M19.5 3.5v5h-5M4.5 20.5v-5h5"/>',
  home: '<path d="M3.5 11L12 4l8.5 7v8.5a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z"/>',
  share: '<path d="M12 3.5v11M8 7l4-4 4 4"/><path d="M8.5 10H6.5a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7.5a1.5 1.5 0 0 0-1.5-1.5h-2"/>',
  addsq: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  dots: '<circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="currentColor"/><path d="M10 9v6l5-3z" fill="#fff" stroke="none"/>',
  dzen: '<path d="M12 2.5c.3 5.3 4.2 9.2 9.5 9.5-5.3.3-9.2 4.2-9.5 9.5-.3-5.3-4.2-9.2-9.5-9.5 5.3-.3 9.2-4.2 9.5-9.5z" fill="currentColor"/>',
  d2: '<text x="12" y="16.3" text-anchor="middle" font-family="Oswald,Arial" font-weight="700" font-size="11" fill="currentColor" stroke="none">D2</text>'
};
const TONES = { red:['#ff6b72', '#e3262f', '#8f0d14'], gold:['#ffe08a', '#f0b429', '#a86b00'], green:['#7cf0b4', '#2bb673', '#11663d'], blue:['#8fd4ff', '#2aa3e0', '#0b5e8c'], silver:['#ffffff', '#c9c9d1', '#6d6d78'] };
let n = 0;
window.glyph = (name, cls = '') => `<svg class="gl ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[name] || G.target}</svg>`;
window.ico = (name, tone = 'red', size = 46) => {
  const [l, m, d] = TONES[tone] || TONES.red, id = 'ic' + (++n);
  return `<span class="i3d t-${tone}" style="--s:${size}px"><svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".5" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
    <g transform="translate(.35 .9)" stroke="#000" stroke-opacity=".55" stroke-width="2.2" color="#000" opacity=".55">${G[name] || G.target}</g>
    <g stroke="url(#${id})" stroke-width="1.9" color="${m}">${G[name] || G.target}</g>
    <g stroke="#fff" stroke-opacity=".35" stroke-width=".5" color="transparent" transform="translate(-.25 -.3)">${G[name] || G.target}</g>
  </svg></span>`;
};
})();
