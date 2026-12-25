// One family, drawn for this system: 24 px, 1.8 px line, round ends.
const S = (d, w = 1.8) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  check: (w = 2.4) => S('<path d="M5.4 12.6l4.2 4.2 9-9.6"/>', w),
  close: () => S('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  look: () => S('<rect x="4" y="4" width="16" height="16" rx="5.2"/>'),
  camera: () => S('<path d="M4.6 8.1h2.7l1.5-2.3h6.4l1.5 2.3h2.7A1.6 1.6 0 0 1 21 9.7v7.9a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.6V9.7a1.6 1.6 0 0 1 1.6-1.6Z"/><circle cx="12" cy="13.2" r="3.3"/>'),
  shop: () => S('<path d="M4.5 10.5V19a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-8.5M3.4 8.6 5 4.7a1 1 0 0 1 .9-.7h12.2a1 1 0 0 1 .9.7l1.6 3.9a2.2 2.2 0 0 1-4.3.5 2.2 2.2 0 0 1-4.3 0 2.2 2.2 0 0 1-4.3 0 2.2 2.2 0 0 1-4.3-.5ZM9.5 20v-4.4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V20"/>'),
  person: () => S('<circle cx="12" cy="8.4" r="3.7"/><path d="M5 19.8c.7-3.6 3.5-5.5 7-5.5s6.3 1.9 7 5.5"/>'),
  carton: () => S('<path d="M12 3.3 20 7.3v9.4l-8 4-8-4V7.3ZM4.2 7.5 12 11.4l7.8-3.9M12 11.4v9.1M8 5.3l7.9 4"/>'),
  euro: () => S('<path d="M17.6 6.6a6.9 6.9 0 1 0 0 10.8M4.4 10.3h8.8M4.4 13.7h7.7"/>'),
  phone: () => S('<rect x="7" y="2.8" width="10" height="18.4" rx="2.6"/><path d="M10.8 5.6h2.4"/>'),
  mail: () => S('<rect x="3.3" y="5.3" width="17.4" height="13.4" rx="2.6"/><path d="m4.2 7.2 7 5.3a1.3 1.3 0 0 0 1.6 0l7-5.3"/>'),
  copy: () => S('<rect x="8.6" y="8.6" width="11.2" height="11.2" rx="2.6"/><path d="M15.4 8.6V6.8a2.6 2.6 0 0 0-2.6-2.6h-6a2.6 2.6 0 0 0-2.6 2.6v6a2.6 2.6 0 0 0 2.6 2.6h1.8"/>'),
  down: () => S('<path d="M12 4.2v11.2M7.4 11l4.6 4.6 4.6-4.6M5 19.8h14"/>'),
  chevron: () => S('<path d="m9.5 6 6 6-6 6"/>'),
  play: () => '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M8 5.6c0-1 1.1-1.6 1.9-1.1l9.2 6.4c.7.5.7 1.6 0 2.1l-9.2 6.4c-.8.6-1.9 0-1.9-1Z"/></svg>',
  pause: () => '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><rect x="6.4" y="5" width="4" height="14" rx="1.3" fill="currentColor"/><rect x="13.6" y="5" width="4" height="14" rx="1.3" fill="currentColor"/></svg>',
  linkedin: () => '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M5 3.2A1.9 1.9 0 1 1 5 7a1.9 1.9 0 0 1 0-3.8ZM3.4 8.7h3.2V20H3.4ZM8.9 8.7H12v1.6c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.3 4.4 5.4V20h-3.2v-5.5c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V20H8.9Z"/></svg>',
};
export const mark = '<svg viewBox="420 243 360 382.5" height="1em" aria-hidden="true"><path fill="currentColor" d="M600 243 510 426.5 600 454ZM600 243l4.5 192L654 543.5l126 77ZM501 453.5l76.5 40.5L505.5 625H420ZM586.5 526l63 99h-108Z"/></svg>';
// real QR code of the demo return (RET-1042)
const Q = ['111111101101101111111', '100000101001001000001', '101110101000101011101', '101110100011001011101', '101110101010101011101', '100000100111101000001', '111111101010101111111', '000000000001100000000', '100111111100110010111', '000010001100101010011', '011100101100011011010', '000111010101000001000', '001011110110001001100', '000000001101100001111', '111111101000111110100', '100000101111110010101', '101110101001101101111', '101110101101100101000', '101110100100001100011', '100000100000011101110', '111111101001000010110'];
export const qr = () => `<svg viewBox="0 0 21 21" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${Q.map((r, y) => [...r].map((b, x) => b === '1' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`;
