// The solution, one take. The look frame finds a garment in the dark, opens, and its daylight fills the page. Then the garment
// goes the whole way: handed over, inspected, recorded, graded, shipped together. The scroll position decides which picture is shown.
import { clamp, lerp, map, glide, settle, put, show, make, turns, $, $$, follow, calm } from '../motion.js';
import { fit, rrect } from '../canvas.js';
import { frames, saver } from '../frames.js';
import { pinned } from '../scroll.js';
import { icon } from '../icons.js';

const DIR = new URL('../../img/walk/', import.meta.url).href, SHOT = new URL('../../product/img/', import.meta.url).href;
// Where the magnifier looks: centre x and y as shares of the square picture, how far it wanders while it looks, and what it finds there.
const LOOKS = [[.4936, .262, 0, 0, 'Label matches'], [.42, .43, .15, .19, 'Front is clean'], [.184, .742, .01, -.03, 'Cuffs are fine'], [.334, .368, -.012, .062, 'Seams hold']];
const LENS = [.2, .28], ZOOM = 2;                                    // its size as a share of the picture (wide pages, phones); it shows everything twice as large
// Every look leaves a photo behind; together they are the record. file, the part of the garment picture it shows (left, top, side), what the finished photo shows (centre, side)
const SHOTS = [['label.webp', [.4079, .1763, .1714], [.4936, .262, .1]], [DIR + 's/037.webp', [0, 0, 1], [.5, .503, .8]], ['cuff.webp', [.0943, .6423, .1714], [.19, .718, .13]], ['seam.webp', [.2423, .3193, .1714], [.328, .405, .13]]];

export default async function solution(sec) {
  const pin = $('.pin', sec), day = $('.day', pin), ring = $('.ring', pin), cv = $('canvas', pin), over = $('.over', pin), head = $('.head', pin), says = $$('.says li', pin);
  const ok = t => make(`<div class="ok">${icon.check(2.8)}<span>${t}</span></div>`);
  const lk = make('<div class="lk"></div>'), oks = LOOKS.map(l => ok(l[4])), both = ['You agree', 'Your customer agrees'].map(ok),
    hands = [['shop', 'Parcel shop'], ['person', 'Your customer']].map(([k, t]) => make(`<div class="ok who">${icon[k]()}<span>${t}</span></div>`));   // who hands over to whom; later the same two agree
  over.append(lk, ...oks, ...both, ...hands);
  const narrow = matchMedia('(max-width:820px)').matches, J = await fetch(DIR + 'walk.json').then(r => r.json());   // { n, ext, rest: [k0 … k4] }
  const [k0, k1, k2, k3, k4] = J.rest, talk = turns([head, ...says]);
  const shots = narrow ? [] : SHOTS.map(([f]) => { const m = new Image(); m.src = f.includes('/') ? f : SHOT + f; m.decode().then(() => { m.ok = true; P?.wake(); }, () => {}); return m; });
  let P, seen = null, came = 0, kept = 0, shown; const first = new Promise(done => { shown = done; });

  // the timeline; how many screens of scrolling it gets is decided in the stylesheet
  const O = 1.85;                                                   // here the walkthrough begins; before it: the door and the headline
  const SAY = [.2, O - .46, O + 1.1, O + 3.48, O + 5];                 // here the headline comes (the frame is wide enough for it), and then the four lines: something to read is always there
  const TL = [[0, k0], [O + .9, k0], [O + 1.6, k1], [O + 3.35, k1], [O + 3.95, k2], [O + 4.7, k2], [O + 5.5, k3], [O + 6, k3], [O + 6.5, k4], [99, k4]];
  const at = p => { let i = 0; while (i < TL.length - 2 && p >= TL[i + 1][0]) i++; const [a, x] = TL[i], [b, y] = TL[i + 1]; return lerp(x, y, x === y ? 0 : clamp((p - a) / (b - a))); };

  // sharp pictures for sharp or large screens, small ones for phones; browsers without AVIF get the resting pictures as WebP
  const sharp = Math.min(innerHeight * 1.04, innerWidth * (narrow ? 1.3 : .66)) * Math.min(2, devicePixelRatio || 1) > 860, set = innerWidth < 560 || saver || !sharp ? 's' : 'l';
  const name = (d, i, ext) => `${DIR}${d}/${String(i).padStart(3, '0')}.${ext}`, slow = saver || /2g/.test(navigator.connection?.effectiveType || '');
  // where the scene rests, sharp screens get the picture once more with every stitch: large screens from x (2400 px), phones from l
  const more = slow || devicePixelRatio < 1.5 ? '' : set === 's' ? 'l' : J.fine ? 'x' : '';
  const film = frames({ n: J.n, rest: J.rest, keep: set === 's' ? 26 : 20, url: (i, old) => name(set, i, old ? 'webp' : J.ext), fine: more && (i => name(more, i, J.ext)), ready: () => { shown(); P?.wake(); } });
  await first; if (sec.classList.contains('plain')) return;            // no picture, no scene: then the words stand alone

  // Three places for the picture, each as centre x, centre y and size: close up in the frame, beside the headline, and the walkthrough.
  // J.box says where things lie in the resting pictures, so words and garment never cross, whatever the window.
  let A, B, C, rec, half = [];                                          // half: half the width of each little answer, so none leaves the window
  const mid = (b, cx, cy, S) => [cx - ((b[0] + b[2]) / 2 - .5) * S, cy - ((b[1] + b[3]) / 2 - .5) * S, S];
  const layout = ({ W, H, phone }) => {
    half = [...oks, ...both, ...hands].map(o => o.offsetWidth / 2 + 12);
    const SW = Math.min(W, 1800), off = (W - SW) / 2, edge = phone ? 20 : Math.max(clamp(W * .046, 20, 80), (W - 1640) / 2), low = !phone && H < 520, b0 = J.box[0];
    A = mid(b0, W / 2, H / 2, Math.min(W, H) * .27 * 2.5);
    const S = Math.min(H * 1.04, SW * .66); C = J.rest.map(() => [W - off - SW * .015 - S / 2, H / 2, S]);
    const y0 = low ? 84 : head.offsetTop + head.offsetHeight + (phone ? 22 : 34), y1 = H - (phone ? 26 : low ? 16 : 40), s = Math.min((phone ? W * .74 : SW * .34) / (b0[2] - b0[0]), (y1 - y0) / (b0[3] - b0[1]));
    B = mid(b0, phone ? W / 2 : low ? W - H * .5 : W - off - SW * .27, (y0 + y1) / 2, s);
    if (!phone) says.forEach((e, i) => { const l = C[0][0] - S / 2 + S * Math.min(...[[1], [1], [2], [3, 4]][i].map(j => J.box[j][0])); e.style.width = low ? '' : clamp(l - edge - 34, 200, 430).toFixed(0) + 'px'; });
    else says.forEach(e => { e.style.width = ''; });
    // wide windows have room for the record above the words: four photos, two by two
    const q = clamp(H * .142, 84, 156), foot = Math.max(H * .09, 64) + Math.max(says[1].offsetHeight, says[2].offsetHeight);
    rec = phone || low ? null : { x: edge, y: H - foot - 2 * q - Math.max(10, q * .09) - clamp(H * .05, 28, 52), q, gap: Math.max(10, q * .09) };
    if (rec?.y < 96) rec = null;                                       // very large letters: then the words have the room
    // phones and low windows: things fill the room between the navigation and the words; the garment keeps its size, only the cartons need more room
    if (phone || low) {
      const area = J.rest.map((_, i) => { const e = says[Math.min(i, 3)]; return phone ? [14, 84, W - 14, e.offsetTop - 24] : [edge + e.offsetWidth + 26, 88, W - 18, H - 14]; });
      const box = [...J.box]; box[1] = [Math.min(box[1][0], LOOKS[2][0] - LENS[1] / 2 + .02), box[1][1], box[1][2], box[1][3]]; if (phone) area[1][3] -= 40;   // the magnifier over the cuff and its answer need room too
      const fits = area.map((a, i) => Math.min((a[2] - a[0]) / (box[i][2] - box[i][0]), (a[3] - a[1]) / (box[i][3] - box[i][1]), W * 1.34)), one = Math.min(...fits.slice(0, 3)), many = Math.min(...fits.slice(3));
      C = area.map((a, i) => mid(box[i], (a[0] + a[2]) / 2, (a[1] + a[3]) / 2, i < 3 ? one : many));
    }
  };

  // the garment never stays half folded: when the hand rests between two pictures of the story, the movement is finished by itself
  const rest = { x: 0, v: 0 }; let was = 0, moved = 0;
  const near = q => J.rest.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a);

  // part [centre x, centre y, side] of a picture that itself shows the part [left, top, side] of the garment, drawn as a rounded square
  const patch = (g, im, w, f, part, x, y, z) => { const e = w / f[2]; g.save(); rrect(g, x, y, z, z, z * .24); g.clip(); g.drawImage(im, (part[0] - part[2] / 2 - f[0]) * e, (part[1] - part[2] / 2 - f[1]) * e, part[2] * e, part[2] * e, x, y, z, z); g.restore(); };

  P = pinned(sec, (p, m, now, dt) => {
    if (m.dirty) layout(m);
    const { W, H, phone } = m, [g] = fit(cv, W, H);
    // the frame opens
    const k = glide(map(p, -.8, .7)), s0 = Math.min(W, H) * .27, w = lerp(s0, W + 140, k), h = lerp(s0, H + 140, k), x = (W - w) / 2, y = (H - h) / 2, r = lerp(s0 * .24, 100, k) * (1 - map(k, .86, 1));
    put(day, 'clipPath', k >= 1 ? 'none' : `inset(${y.toFixed(1)}px ${x.toFixed(1)}px round ${r.toFixed(1)}px)`);
    show(ring, k < 1 ? 1 : 0);
    if (k < 1) { put(ring, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`); put(ring, 'width', w.toFixed(1) + 'px'); put(ring, 'height', h.toFixed(1) + 'px'); put(ring, 'borderRadius', r.toFixed(1) + 'px'); }
    if (Math.abs(p - was) > .0004) { was = p; moved = now; }
    const want = at(p), idle = now - moved > .22, done = calm.matches ? (rest.x = 0, false) : follow(rest, idle ? (near(want) - want) * 10 : 0, idle ? 7 : 14, dt);
    const q = clamp(want + rest.x / 10, 0, k4), n = q < k1 ? 0 : q < k2 ? 1 : q < k3 ? 2 : 3, u = glide(map(q, J.rest[n], J.rest[n + 1])), to = C[n].map((v, i) => lerp(v, C[n + 1][i], u));
    const kb = glide(map(p, -.4, .5)), kc = glide(map(p, O - .5, O + (phone ? -.16 : .1))), [cx, cy, S] = A.map((a, i) => lerp(lerp(a, B[i], kb), to[i], kc)), X = cx - S / 2, Y = cy - S / 2;
    const im = film.at(Math.round(q)), stop = near(q), sharpest = film.fine(stop), close = 1 - map(Math.abs(q - stop), .1, 1.6);
    g.clearRect(0, 0, W, H); if (im) g.drawImage(im, X, Y, S, S);
    // the fine picture lies on top while the garment rests, and is gone before it moves; one that arrives late comes in softly
    if (sharpest !== seen) { seen = sharpest; came = 0; }
    if (sharpest && close > 0) { came = Math.min(1, came + .1); g.globalAlpha = close * came; g.drawImage(sharpest, X, Y, S, S); g.globalAlpha = 1; }

    // the magnifier goes from place to place, looks closer and finds nothing wrong
    const s = p - O, t = map(s, 1.66, 3.1) * LOOKS.length, i = Math.min(LOOKS.length - 1, Math.floor(t)), on = settle(map(s, 1.6, 1.74)) * (1 - settle(map(s, 3.3, 3.44)));
    const L = S * LENS[+phone], part = L / S / ZOOM, spot = j => { const l = LOOKS[j], w = glide(map(t - j, .3, 1)); return [l[0] + l[2] * w, l[1] + l[3] * w]; };
    const inX = c => clamp(X + c * S - L / 2, 12, W - 12 - L), inY = c => clamp(Y + c * S - L / 2, 78, H - 12 - L);      // never at the window's edge, never behind the navigation
    show(lk, on);
    if (on) {
      const a = i ? spot(i - 1) : spot(0), b = spot(i), w = i ? glide(map(t - i, 0, .42)) : 1, c = [lerp(a[0], b[0], w), lerp(a[1], b[1], w)], x = inX(c[0]), y = inY(c[1]), big = sharpest && stop === k1 ? sharpest : im;
      if (big) { g.globalAlpha = on; patch(g, big, big.width, [0, 0, 1], [c[0], c[1], part], x, y, L); g.globalAlpha = 1; }
      put(lk, 'transform', `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`); put(lk, 'width', L.toFixed(1) + 'px'); put(lk, 'height', L.toFixed(1) + 'px'); put(lk, 'borderRadius', (L * .24).toFixed(1) + 'px');
    }
    oks.forEach((o, j) => { const v = settle(map(t - j, .46, .66)) * (j < 3 ? 1 - map(t - j, .98, 1.12) : 1 - map(s, 3.3, 3.42)); show(o, v); if (v) { const c = spot(j), y = inY(c[1]), low = y + L + 62 > H; put(o, 'transform', `translate(${clamp(inX(c[0]) + L / 2, half[j], W - half[j]).toFixed(1)}px,${((low ? y - 56 : y + L + 14) + (1 - v) * 10).toFixed(1)}px) translateX(-50%)`); } });
    // each look leaves its photo: it flies out of the magnifier to its place in the record
    const stay = +(s < 4.9); kept = calm.matches || Math.abs(stay - kept) < .01 ? stay : stay + (kept - stay) * Math.exp(-12 * dt);
    if (rec && kept > 0) shots.forEach((im, j) => {
      const u = glide(map(s, 1.66 + (j + .8) * .36, 1.66 + (j + .8) * .36 + .24)); if (!u || !im.ok) return;
      const c = spot(j), to = SHOTS[j][2], z = lerp(L, rec.q, u), x = lerp(inX(c[0]), rec.x + (j % 2) * (rec.q + rec.gap), u), y = lerp(inY(c[1]), rec.y + (j >> 1) * (rec.q + rec.gap), u), k = [lerp(c[0], to[0], u), lerp(c[1], to[1], u), lerp(part, to[2], u)], e = 3 * u;
      g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = kept * Math.min(1, u * 8); g.shadowColor = 'rgba(15,26,21,.26)'; g.shadowBlur = 18 * g.getTransform().a; g.shadowOffsetY = 6 * g.getTransform().a; g.fillStyle = '#fff'; rrect(g, x - e, y - e, z + 2 * e, z + 2 * e, z * .24 + e); g.fill(); g.shadowColor = 'transparent'; patch(g, im, im.naturalWidth, SHOTS[j][1], k, x, y, z); g.restore();
    });
    both.forEach((o, j) => { const v = settle(map(s, 4 + j * .2, 4.2 + j * .2)) * (1 - map(s, 4.7, 4.82)); show(o, v); if (v) put(o, 'transform', `translate(${clamp(X + S * (phone ? (j ? .6 : .4) : j ? .74 : .3), half[j + 4], W - half[j + 4]).toFixed(1)}px,${(Y + S * (phone ? (j ? .52 : .38) : j ? .74 : .24) + (1 - v) * 14).toFixed(1)}px) translateX(-50%)`); });
    hands.forEach((o, j) => { const v = settle(map(s, j ? .02 : .24, j ? .22 : .44)) * (1 - map(s, .86, 1)); show(o, v); if (v) put(o, 'transform', `translate(${clamp(X + S * (phone ? (j ? .6 : .4) : j ? .74 : .3), half[j + 6], W - half[j + 6]).toFixed(1)}px,${(Y + S * (phone ? (j ? .52 : .38) : j ? .74 : .24) + (1 - v) * 14).toFixed(1)}px) translateX(-50%)`); });
    // on phones the garment has to leave the place of the words before they come
    const line = SAY.filter(x => p >= x).length - 1, said = talk(phone && line === 1 && p < O - .28 ? -1 : line, dt, calm.matches);
    return done || !idle || said.busy || kept !== stay || (sharpest && close > 0 && came < 1);
  }, [0, 1.1, O + .5, ...LOOKS.map((_, i) => O + 1.66 + (i + .8) * 1.44 / LOOKS.length), O + 4.5, O + 5.8, O + 7], O + 7.25);
  P.wake();
}
