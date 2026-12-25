// Canvas helpers: sizing, bitmaps decoded off the main thread, and the red thread.
export function fit(cv, w, h, max = 2) {
  const d = Math.min(max, devicePixelRatio || 1), cw = Math.round(w * d), ch = Math.round(h * d);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const g = cv.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  return [g, d];
}

export async function bmp(url, o) {
  const r = await fetch(url);
  if (!r.ok) throw Error(url + ' ' + r.status);
  return createImageBitmap(await r.blob(), o);
}

// small repeatable random numbers
export const rand = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// add: one more shape in the same path. Browsers before 2023 have no roundRect
export function rrect(g, x, y, w, h, r, add) {
  if (!add) g.beginPath();
  if (g.roundRect) return g.roundRect(x, y, w, h, r);
  r = Math.max(0, Math.min(r, w / 2, h / 2)); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// a twisted cord along a list of points [[x, y], …]
export function cord(g, pts, w = 6, { a = 1, dark = '#9E2A10', mid = '#D4401F', light = '#F08A6B', shadow = .28 } = {}) {
  if (pts.length < 2) return;
  g.save();
  g.globalAlpha *= a;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = o => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1] + o * 1.5) : g.moveTo(p[0] + o, p[1] + o * 1.5)); };
  if (shadow) { g.strokeStyle = `rgba(4,14,10,${shadow})`; g.lineWidth = w; path(w * .5); g.stroke(); }
  g.strokeStyle = dark; g.lineWidth = w; path(0); g.stroke();
  g.strokeStyle = mid; g.lineWidth = w * .72; path(-w * .05); g.stroke();
  // the twist
  g.strokeStyle = light;
  g.lineWidth = Math.max(.6, w * .15);
  g.beginPath();
  const st = w * .86, h = w * .32, l = w * .34;
  let left = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0) || 1e-6, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    let s = left;
    for (; s < L; s += st) {
      const x = x0 + ux * s, y = y0 + uy * s;
      g.moveTo(x - ux * l - uy * h, y - uy * l + ux * h);
      g.quadraticCurveTo(x - ux * l * .1, y - uy * l * .1, x + ux * l + uy * h, y + uy * l - ux * h);
    }
    left = s - L;
  }
  g.stroke();
  g.restore();
}

export const curve = (a, b, c, d, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
});
