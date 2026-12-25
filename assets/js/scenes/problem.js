// One hundred parcels. One camera, one number, four problems. Everything is a function of the scroll position.
import { clamp, lerp, map, settle, glide, put, show, fade, turns, $, $$, follow, calm } from '../motion.js';
import { fit, rand, rrect, cord, curve } from '../canvas.js';
import { pinned } from '../scroll.js';
import { sprites } from './sprites.js';

const N = 10, HERO = 44, CON = 45;              // the parcel the story starts with, the parcel with the conflict
const FOUR = [CON, 17, 62, 78], WEAR = [0, 6, 4, 3];   // the four that need work: coffee ring (the garment of the conflict), hole, pulled thread, make-up; and their colours
// all moments in screens of scroll
const T = {
  pull: [.25, 1.1], rain: [.5, 1.6],
  conflict: [2.35, 2.95], open: [2.85, 3.15], cards: [2.95, 3.2], tight: [3.25, 3.5], snap: [3.5, 3.62], back: [3.95, 4.45],
  dark: [4, 4.45], light: [5.25, 5.6], wave: [5.45, 6.3], four: [6.35, 6.7],
};
const SAY = [.92, 2.5, 4.04, 5.44], END = 7.3;                   // from here on each number and its words

export default async function problem(sec) {
  const pin = $('.pin', sec), cv = $('canvas', pin), slip = $('.slip', sec), paper = $('.paper', sec), fig = $('.fig span', sec), figw = $('.fig', sec);
  const says = $$('.says li', sec), line = turns(says), [t1, t2] = $$('.talk p', sec);
  const S = await sprites(innerWidth <= 820), r = rand(7);
  const box = Array.from({ length: N * N }, (_, i) => ({ i, c: i % N, r: i / N | 0, a: (r() - .5) * .07, dx: (r() - .5) * .07, dy: (r() - .5) * .07, col: r() * S.garments | 0, s: r() }));
  // arrival: one parcel is there, the others come one by one, faster and faster. Opening: a wave from the top left.
  const order = box.filter(b => b.i !== HERO).sort((a, b) => a.s - b.s);
  box[HERO].t = -1; FOUR.forEach((i, k) => { box[i].col = WEAR[k]; });
  order.forEach((b, k) => { b.t = (k / order.length) ** .62; });
  for (const b of box) b.o = (b.c + b.r + b.s * 2.2) / 20.2;

  let G = {}, ptr = null;
  const lens = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, k: 0 }, fall = { x: 100, v: 0 };
  // everything lies on one stage of at most 1800 px; the grid takes the room that the navigation and the number leave
  const layout = m => {
    const { W, H, phone } = m, SW = Math.min(W, 1800), g = phone ? 20 : Math.max(clamp(W * .046, 20, 80), (W - 1640) / 2), low = !phone && H < 520, room = figw.offsetTop + figw.offsetHeight - parseFloat(getComputedStyle(figw).fontSize) * .76 - 94, free = Math.max(room, 120);
    const side = phone ? Math.min(W - 2 * g, free) : Math.min(low ? H - 94 : H * .8, H - 126, SW * .5), y = phone ? 78 + (free - side) * .4 : low ? 80 : 78 + (H - 78 - side) / 2;   // centred below the navigation
    G = { g, side, cell: side / N, x: phone ? (W - side) / 2 : W - g - side, y, pw: paper.offsetWidth, o1: t1.offsetHeight / 2 - 8, o2: t2.offsetHeight / 2 - 8, w1: t1.offsetWidth / 2, w2: t2.offsetWidth / 2, h1: t1.offsetHeight / 2 };
    // the one parcel with the conflict: its size, and where it stands
    G.one = phone ? Math.min(W * .47, free * .54) : side * .56; G.cx = phone ? W / 2 : G.x + side / 2; G.cy = phone ? 80 + free / 2 : low ? 78 + (H - 78) / 2 : H / 2;
    S.size(G.cell, Math.min(2, devicePixelRatio || 1));
  };
  pin.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = pin.getBoundingClientRect(); ptr = [e.clientX - b.left, e.clientY - b.top]; P.wake(); }, { passive: true });
  pin.addEventListener('pointerleave', () => { ptr = null; P.wake(); });

  const at = b => [G.x + (b.c + .5 + b.dx) * G.cell, G.y + (b.r + .5 + b.dy) * G.cell];
  const euro = (g, x, y, s, a) => {
    if (a <= .01) return;
    g.save(); g.globalAlpha = a; g.fillStyle = '#D4401F'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = `600 ${(s * 1.36).toFixed(1)}px "Instrument Sans"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', x, y + s * .09); g.restore();
  };

  const draw = (p, m, now, dt) => {
    if (m.dirty) layout(m);
    const { W, H } = m, [g] = fit(cv, W, H);
    g.clearRect(0, 0, W, H);
    const k = (a, f = glide) => f(map(p, a[0], a[1]));
    const pull = k(T.pull), con = k(T.conflict) * (1 - k(T.back)), dark = k(T.dark) * (1 - k(T.light)), wave = map(p, ...T.wave), four = k(T.four, settle);
    let more = false;

    // camera: a focus point in the world, where it sits on the screen, and the zoom
    const h = at(box[HERO]), F = G.cell * S.box, z0 = G.pw / (F * S.label[2]);
    let z = Math.exp(lerp(Math.log(z0), 0, pull)), fx = h[0] + (S.label[0] - .5) * F * (1 - pull), fy = h[1] + (S.label[1] - .5) * F * (1 - pull);
    let sx = lerp(W / 2, h[0], pull), sy = lerp(H * (m.phone ? .46 : .5), h[1], pull);
    if (con > 0) {
      const c = at(box[CON]);
      z = Math.exp(Math.log(G.one / G.cell) * con); fx = c[0]; fy = c[1];
      sx = lerp(c[0], G.cx, con); sy = lerp(c[1], G.cy, con);
    }
    const X = x => (x - fx) * z + sx, Y = y => (y - fy) * z + sy, cs = G.cell * z;
    const rain = map(p, ...T.rain) * 1.12, costs = 1 - map(p, 2.25, 2.5);

    for (const b of box) {
      const a = b.t < 0 ? 1 : settle((rain - b.t) / .12);
      if (a <= 0) continue;
      const w = at(b), x = X(w[0]), y = Y(w[1]), R = cs * 2.4;
      if (x < -R || y < -R || x > W + R || y > H + R) continue;
      const me = b.i === CON, dim = con && !me ? 1 - .96 * con : 1;
      let open = me ? k(T.open) * (1 - k([3.95, 4.2])) : 0, out = 0;
      if (wave > 0) { const o = map(wave * 1.16, b.o * .92, b.o * .92 + .16); open = Math.max(open, clamp(o * 1.35)); out = settle(map(o, .5, 1)); }
      const s = cs * (1 + (1 - a) * .55), bad = FOUR.indexOf(b.i);
      if (out < 1) { g.globalAlpha = a * dim * (1 - out); S.parcel(g, x, y, s, b.i === HERO ? b.a * pull : b.a, open, b.col, me && con > 0); }
      if (out > 0) {
        g.globalAlpha = out * (1 - .8 * four);
        if (bad < 0) S.garment(g, x, y, s * lerp(S.lay, 1.02, out), b.a * .6, b.col); else if (!four) S.fault(g, x, y, s * lerp(S.lay, 1.02, out), b.a * .6, bad, b.col);
      }
      if (costs > 0 && pull > .8) euro(g, x + cs * .3, y - cs * .27, cs * .13 * lerp(.4, 1, settle(map(a, .55, 1))), costs * settle(map(b.t < 0 ? map(pull, .8, 1) : a, .5, .9)));
    }
    g.globalAlpha = 1;
    // the four step out of the crowd, large enough to see what is wrong with them
    if (four > 0) FOUR.forEach((n, i) => {
      const b = box[n], w = at(b), x = X(w[0]), y = Y(w[1]), q = cs * lerp(1, 2.36, four);
      g.globalAlpha = four; g.fillStyle = '#0B241B'; rrect(g, x - q / 2, y - q / 2, q, q, q * .2); g.fill();
      g.globalAlpha = 1; S.fault(g, x + q * .012 * four, y + q * .006 * four, cs * lerp(1.02, 2.3, four), b.a * .6 * (1 - four), i, b.col);
      g.globalAlpha = four; g.strokeStyle = '#D4401F'; g.lineWidth = Math.max(2.5, cs * .05); rrect(g, x - q / 2, y - q / 2, q, q, q * .2); g.stroke(); g.globalAlpha = 1;
    });

    // while the camera is close, parcels pass on the left too: the number and its words keep a clear ground
    const clear = map(con, .02, .2);
    if (clear) {
      const a = m.phone ? G.y + G.side + 26 : G.x - G.side * .06, b = m.phone ? a - 90 : G.x + G.side * .06, c = m.phone ? g.createLinearGradient(0, a, 0, b) : g.createLinearGradient(a, 0, b, 0);
      c.addColorStop(0, `rgba(0,0,0,${clear.toFixed(3)})`); c.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = c; m.phone ? g.fillRect(0, b, W, H - b) : g.fillRect(0, 0, b, H); g.restore();
    }

    // lights off: only the look frame still finds something, and all it finds is cardboard
    if (dark > 0) {
      const u = map(p, 4.1, 5.35), hand = ptr && ptr[0] > G.x - 20, q = G.cell * 2.5;
      const tx = hand ? ptr[0] : G.x + G.side * lerp(.2, .78, .5 - .5 * Math.cos(u * 5.2)), ty = hand ? ptr[1] : G.y + G.side * lerp(.22, .8, u);
      if (!lens.k) { lens.x.x = tx; lens.y.x = ty; lens.x.v = lens.y.v = 0; lens.k = 1; }
      more = !!(follow(lens.x, tx, 11, dt) | follow(lens.y, ty, 11, dt));
      const lx = clamp(lens.x.x, G.x + q * .4, G.x + G.side - q * .4) - q / 2, ly = clamp(lens.y.x, G.y + q * .4, G.y + G.side - q * .4) - q / 2;
      g.fillStyle = `rgba(7,24,17,${(.84 * dark).toFixed(3)})`; g.beginPath(); g.rect(0, 0, W, H); rrect(g, lx, ly, q, q, q * .24, true); g.fill('evenodd');
      g.globalAlpha = dark; g.strokeStyle = '#F3F6F4'; g.lineWidth = 3; rrect(g, lx, ly, q, q, q * .24); g.stroke(); g.globalAlpha = 1;
    } else lens.k = 0;

    // the thread between the customer and you: pulled tight, then it breaks
    const cd = k(T.cards, settle) * (1 - k([3.9, 4.1])), away = settle(map(p, 3.52, 3.8));
    show(t1, cd * (1 - .16 * away)); show(t2, cd);
    if (cd > 0) {
      const half = m.phone ? [W * .24, G.one * .87] : [G.side * .36, G.side * .36], sn = map(p, ...T.snap), up = (1 - cd) * 20;
      const go = m.phone ? 14 : 40, A = [Math.max(G.w1 + 14 + go, sx - half[0]) - away * go, Math.max(G.h1 + 84, sy - half[1]) - away * (m.phone ? 10 : 24)], B = [Math.min(W - G.w2 - 14, sx + half[0]), sy + half[1]];
      put(t1, 'transform', `translate(${A[0].toFixed(1)}px,${A[1].toFixed(1)}px) translate(-50%,-50%) translateY(${up.toFixed(1)}px) rotate(${(-3 * away).toFixed(2)}deg)`);
      put(t2, 'transform', `translate(${B[0].toFixed(1)}px,${B[1].toFixed(1)}px) translate(-50%,-50%) translateY(${up.toFixed(1)}px)`);
      const a = [A[0], A[1] + G.o1 + up], b = [B[0], B[1] - G.o2 + up], sag = (1 - k(T.tight)) * G.side * .3, th = clamp(G.side * .0098, 5, 12);
      if (sn <= 0) {
        const pt = curve(a, [a[0] - sag * .2, a[1] + (b[1] - a[1]) * .4 + sag * .9], [b[0] - (b[0] - a[0]) * .42 - sag * .5, b[1] + sag * .15], b, 60);
        cord(g, pt.slice(0, Math.max(2, Math.ceil(61 * cd))), th, { a: cd });
      } else {
        const cut = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e = settle(sn);
        const q = m.phone ? .5 : 1, short = m.phone ? .56 : .72;
        const half2 = (from, s) => {
          const d = [cut[0] - from[0], cut[1] - from[1]], end = [from[0] + d[0] * lerp(1, .4, e) + s * 34 * q * e, from[1] + d[1] * lerp(1, short, e) + (s < 0 ? 90 * (m.phone ? .1 : 1) : 30) * q * e];
          return curve(from, [from[0] + d[0] * .25 - s * 44 * q * e, from[1] + d[1] * .4 + 16 * q * e], [end[0] + s * 46 * q * e, end[1] - 46 * q * e], end);
        };
        cord(g, half2(a, 1), th, { a: cd }); cord(g, half2(b, -1), th, { a: cd });
      }
    }

    // the shipping label carries the headline and shrinks with its parcel
    const vis = 1 - map(pull, .62, .8);
    fade(slip, vis);
    if (vis) put(slip, 'transform', `translate(${X(h[0] + (S.label[0] - .5) * F).toFixed(2)}px,${Y(h[1] + (S.label[1] - .5) * F).toFixed(2)}px) rotate(${(box[HERO].a * pull + S.tilt).toFixed(4)}rad) scale(${(z / z0).toFixed(5)}) translate(-50%,-50%)`);

    // One number tells the story: 100 parcels, 1 conflict, 0 known, 100 opened to find 4. It comes and goes with its words, so wherever
    // the reader stops, number and sentence belong together. Only the last step, from 100 to 4, counts down, by itself and quickly.
    const t = line(SAY.filter(a => p >= a).length - 1, dt, calm.matches), ch = Math.max(0, t.i), last = p > T.four[0] ? 4 : 100;
    if (ch < 3 || calm.matches) { fall.x = last; fall.v = 0; } else more = follow(fall, last, 16, dt) || more;
    more = t.busy || more; show(figw, t.o);
    const v = [1 + Math.round(99 * clamp(order.filter(b => b.t <= rain - .04).length / order.length)), 1, 0, Math.round(fall.x)][ch];
    if (fig.textContent !== v + '') fig.textContent = v;
    return more;
  };
  slip.classList.add('real');
  const P = pinned(sec, draw, [0, 1.9, 3.2, 4.7, 6.33, 7], END);
  S.closeup(() => P.wake());
  P.wake();
  return P;
}
