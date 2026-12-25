// Parcels and folded garments seen from above: rendered pictures, packed by _tools/pack_box.py into assets/img/box.
import { bmp } from '../canvas.js';
import { frames } from '../frames.js';
import { clamp } from '../motion.js';

const U = new URL('../../img/box/', import.meta.url).href;
let P;
export const sprites = small => P ||= make(small ? 's' : 'l');

async function make(t) {
  const J = await (await fetch(U + 'box.json')).json(), n = J.n;
  const [body, flaps, inside, folded, shadow, closed] = await Promise.all([`body-${t}`, `flaps-${t}`, `inside-${t}`, `folded-${t}`, 'shadow', `closed-${t}`].map(f => bmp(`${U}${f}.webp`)));
  const q = body.width / 6, qi = inside.width / 4, qf = folded.width / 4;
  const S = { box: .8 / J.lid[3], label: J.label, tilt: J.label[4] * Math.PI / 180, garments: J.colours.length, lay: .508 * .8 / J.lid[3] };
  // the parcel in the conflict scene fills half the window: its opening exists once more in sharp single pictures
  let four = null;                                                 // comes later too: it is needed at the very end
  S.closeup = ready => { bmp(`${U}four-${t}.webp`).then(im => { four = im; ready?.(); }, () => {}); S.conflict = J.conflict && frames({ n, rest: [n - 1], keep: n, url: (i, old) => `${U}conflict-${t}/${String(i).padStart(3, '0')}.${old ? 'webp' : 'avif'}`, ready }); };
  const near = J.label[2] / J.labelLarge[2];                       // the close-up shows the same parcel in a tighter frame
  const surface = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const shade = im => { const [c, g] = surface(im.width, im.height); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#170d05'; g.fillRect(0, 0, c.width, c.height); return c; };
  const dark = shade(inside);

  // everything once more at the size it has in the grid: sharper, and a hundred of them cost next to nothing
  let A = { px: 0 };
  const small = (im, from, cols, count, px) => { const [c, g] = surface(cols * px, Math.ceil(count / cols) * px); g.imageSmoothingQuality = 'high'; for (let i = 0; i < count; i++) { const x = i % cols, y = i / cols | 0; g.drawImage(im, x * from, y * from, from, from, x * px, y * px, px, px); } return c; };
  S.size = (cell, dpr) => {
    const px = Math.max(24, Math.round(cell * S.box * dpr)), pg = Math.round(cell * dpr);
    if (A.px === px || px > q) { if (px > q) A = { px: 0 }; return; }
    A = { px, pg, body: small(body, q, 6, n, px), flaps: small(flaps, q, 6, n, px), inside: small(inside, qi, 4, 8, px), dark: small(dark, qi, 4, 8, px), folded: small(folded, qf, 4, 8, pg) };
    const [c, g] = surface(px, px); g.drawImage(A.body, 0, 0); g.drawImage(A.flaps, 0, 0); A.flat = c;
  };

  // one parcel: s = cell size on the screen, open 0 … 1, col = garment inside
  S.parcel = (g, x, y, s, a, open, col, stain) => {
    const F = s * S.box, d = g.getTransform().a, al = g.globalAlpha, big = !A.px || F * d > A.px * 1.3, f = Math.round(clamp(open) * (n - 1));
    const put = (im, w, cols, i, k = 1) => g.drawImage(im, i % cols * w, (i / cols | 0) * w, w, w, -F * k / 2, -F * k / 2, F * k, F * k);
    g.save(); g.translate(x, y); g.rotate(a);
    const sharp = stain && S.conflict && S.conflict.at(f);
    if (sharp) { put(sharp, sharp.width, 1, 0); g.restore(); return; }
    const so = clamp((f - 5) / 15);
    if (so < 1) { g.globalAlpha = al * (1 - so); put(shadow, 160, 2, 0); }
    if (so > 0) { g.globalAlpha = al * so; put(shadow, 160, 2, 1); }
    g.globalAlpha = al;
    if (!f) big ? put(closed, closed.width, 1, 0, near) : put(A.flat, A.px, 1, 0);
    else {
      big ? put(body, q, 6, f) : put(A.body, A.px, 6, f);
      if (J.light[f] > 0) { big ? put(inside, qi, 4, col) : put(A.inside, A.px, 4, col); const k = 1 - J.light[f]; if (k > .01) { g.globalAlpha = al * k; big ? put(dark, qi, 4, col) : put(A.dark, A.px, 4, col); g.globalAlpha = al; } }
      big ? put(flaps, q, 6, f) : put(A.flaps, A.px, 6, f);
    }
    g.restore();
  };

  // a folded garment on its own, w = width of its picture on the screen
  S.garment = (g, x, y, w, a, col) => {
    const d = g.getTransform().a, use = A.px && w * d < A.pg * 1.35, im = use ? A.folded : folded, e = use ? A.pg : qf;
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(im, col % 4 * e, (col / 4 | 0) * e, e, e, -w / 2, -w / 2, w, w); g.restore();
  };
  // one of the four that need work: 0 coffee ring, 1 hole, 2 pulled thread, 3 make-up on the collar. col = the same garment without its fault
  S.fault = (g, x, y, w, a, i, col) => { if (!four) return S.garment(g, x, y, w, a, col); const e = four.width / 4; g.save(); g.translate(x, y); g.rotate(a); g.imageSmoothingQuality = 'high'; g.drawImage(four, i * e, 0, e, e, -w / 2, -w / 2, w, w); g.restore(); };
  return S;
}
