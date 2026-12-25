// Three facts, three things made by hand: a knitted patch, a calendar crossed out in yarn, a scarf. One stitch is one item, or one day.
import { clamp, lerp, map, glide, settle, put, $, $$, scene, wake, calm } from '../motion.js';
import { fit, bmp } from '../canvas.js';

const IMG = new URL('../../img/', import.meta.url).href, art = n => bmp(IMG + n + '.avif').catch(() => bmp(IMG + n + '.webp'));

// ---- the calendar: a page of four weeks, crossed out day by day in red yarn. Twelve full crosses are the days saved for certain, four single
// stitches the days up to sixteen. The page and every strand are pictures (_tools/pack_days.py); a strand grows along its own direction ----
function page(g, im, J, n, W, H) {                    // n: strands sewn so far, 28 are all of them
  const k = Math.min(W / J.w, H / J.h), x0 = (W - J.w * k) / 2, y0 = (H - J.h * k) / 2; let i = 0;
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, J.w, J.h, x0, y0, J.w * k, J.h * k);
  for (const { at: [x, y, w, h], s } of J.days) for (const [u, v, ax, ay, bx, by] of s) {
    const e = glide(clamp(n - i++)); if (!e) continue;
    g.save();
    if (e < 1) {                                      // only the part of the strand that is already through
      const d = Math.hypot(bx - ax, by - ay), c = (bx - ax) / d, q = (by - ay) / d, l = d * e, r = w + h; g.beginPath();
      [[-r, -r], [l, -r], [l, r], [-r, r]].forEach(([p, o], j) => g[j ? 'lineTo' : 'moveTo'](x0 + (ax + c * p - q * o) * k, y0 + (ay + q * p + c * o) * k)); g.clip();
    }
    g.drawImage(im, u, v, w, h, x0 + x * k, y0 + y * k, w * k, h * k); g.restore();
  }
}

export default async function market(sec) {
  await document.fonts.ready;
  const cv = Object.fromEntries($$('canvas[data-chart]', sec).map(c => [c.dataset.chart, c])), phone = () => document.documentElement.clientWidth <= 820;
  // each chart follows the scroll while its fact passes through the screen
  const follow = (el, a, b, draw) => {
    let top = 0, h = 0; const m = { x: 0 }, measure = () => { const r = el.getBoundingClientRect(); top = r.top + scrollY; h = r.height; m.size = true; };
    const s = scene({ el, frame(now, dt) { const want = calm.matches ? 1 : map(scrollY + innerHeight, top + innerHeight * a, top + h + innerHeight * b), d = want - m.x; m.x += d * (1 - Math.exp(-dt * 11)); if (Math.abs(d) < .0005) m.x = want; const more = draw(m.x, el.clientWidth, el.clientHeight, dt); return m.x !== want || more === true; } });
    measure(); new ResizeObserver(() => { measure(); wake(s); }).observe(sec); addEventListener('scroll', () => { if (s.on) wake(s); }, { passive: true }); wake(s); return s;
  };
  const days = phone() ? 'days-s' : 'days';
  Promise.all([art(days), fetch(IMG + days + '.json').then(r => r.json())]).then(([im, J]) => {
    const all = J.days.reduce((n, d) => n + d.s.length, 0); let n = 0;
    // the scroll says how far, the hand sews: it always finishes a strand, so wherever the reader stops, no thread hangs in the air
    follow(cv.days.parentElement, .3, phone() ? .12 : .02, (p, W, H, dt) => {
      const [g] = fit(cv.days, W, H), want = Math.round(p * all), d = want - n, step = dt * Math.max(11, Math.abs(d) * 5); n = Math.abs(d) <= step || calm.matches ? want : n + Math.sign(d) * step;
      g.clearRect(0, 0, W, H); page(g, im, J, n, W, H); return n !== want;
    });
  }).catch(() => {});

  // The knitted charts are pictures of real stitches, cut row by row along the edge of the yarn (_tools/pack_knit.py).
  // The square is knitted stitch by stitch, back and forth like by hand, from the bottom up; then every fifth stitch turns red.
  const knit = phone() ? 'patch-s' : 'patch', tip = document.createElement('canvas'), tg = tip.getContext('2d');
  Promise.all([art(knit), fetch(IMG + knit + '.json').then(r => r.json())]).then(([im, J]) => {
    follow(cv.patch.parentElement, .1, .1, (p, W, H) => {
      const [g] = fit(cv.patch, W, H), k = Math.min(W / J.w, H / J.h), x0 = (W - J.w * k) / 2, y0 = (H - J.h * k) / 2, s = k * cv.patch.width / W, w = J.dx * 1.15,
        put1 = (q, a, l = 0, r = J.w) => { l = Math.max(l, q[4]); r = Math.min(r, q[4] + q[2]); if (r <= l) return; g.globalAlpha = a; g.drawImage(im, q[0] + l - q[4], q[1], r - l, q[3], x0 + l * k, y0 + q[5] * k, (r - l) * k, q[3] * k); },
        // the stitch on the needle: the yarn fades in softly between a (there) and b (not yet there)
        soft = (q, a, b) => {
          const l = Math.max(q[4], Math.min(a, b) - 3 / s), r = Math.min(q[4] + q[2], Math.max(a, b) + 3 / s); if (r - l < 1) return;
          const tw = Math.ceil((r - l) * s), th = Math.ceil(q[3] * s); tip.width = tw; tip.height = th; tg.drawImage(im, q[0] + l - q[4], q[1], r - l, q[3], 0, 0, tw, th);
          const f = tg.createLinearGradient((a - l) * s, 0, (b - l) * s, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = f; tg.fillRect(0, 0, tw, th);
          g.globalAlpha = 1; g.drawImage(tip, x0 + l * k, y0 + q[5] * k, (r - l) * k, q[3] * k);
        };
      g.clearRect(0, 0, W, H);
      const done = map(p, 0, .64) * 100;
      if (done > 1) {                                                             // the shadow grows with the finished rows, soft at the top
        const [sx, sy, sw, sh] = J.shade, i = Math.min(9, Math.floor(done / 10)), a = i ? J.rows[i - 1][5] : J.h, y = lerp(a, i > 8 ? -J.h * .2 : J.rows[i][5], done / 10 - i) / J.h * sh, f = tg.createLinearGradient(0, y, 0, y + sh * .16);
        tip.width = sw; tip.height = sh; tg.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = f; tg.fillRect(0, 0, sw, sh);
        g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(tip, x0, y0, J.w * k, J.h * k);
      }
      J.rows.forEach((q, i) => {
        const t = clamp(done / 10 - i, 0, 1), x = t * (J.w + w); if (t === 1) return put1(q, 1); if (!t) return;
        if (i % 2) { put1(q, 1, J.w - x + w, J.w); soft(q, J.w - x + w, J.w - x); } else { put1(q, 1, 0, x - w); soft(q, x - w, x); }
      });
      J.reds.forEach((q, i) => { const e = settle(map(p, .66 + i * .013, .74 + i * .013)); if (e) put1(q, e); });
      g.globalAlpha = 1;
    });
  }).catch(() => {});
  art(phone() ? 'scarf-s' : 'scarf').then(im => follow(cv.scarf.parentElement, .04, .2, (p, W, H) => {
    const [g] = fit(cv.scarf, W, H), w = Math.min(im.width * H / im.height, W - (phone() ? 6 : 24)), h = im.height * w / im.width; g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(im, (glide(p) - 1) * W, 0, w, h);   // from the window's left edge, never cut: 96 stitches and 4, all of them to be seen
  })).catch(() => {});
}
