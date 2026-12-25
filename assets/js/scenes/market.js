// Three facts, three things from a tailor's table: a knitted patch, a measuring tape, a scarf. One stitch is one item.
import { clamp, lerp, map, glide, settle, put, $, $$, scene, wake, calm } from '../motion.js';
import { fit, bmp } from '../canvas.js';

const IMG = new URL('../../img/', import.meta.url).href, art = n => bmp(IMG + n + '.avif').catch(() => bmp(IMG + n + '.webp'));

// ---- the measuring tape: one box per day. Red is the time saved, measured from the start: twelve days for certain, up to sixteen in a lighter weave ----
function tape(g, W, H, k, gut) {                      // k: 0 outside on the right, 1 pulled in so far that the red days can be seen
  // the whole length is always in the window; on phones the boxes are narrow, and every second one carries its number
  const u = (W - 2 * gut) / 16.9, step = u < 36 ? 2 : 1, h = Math.min(H * .8, u * 3.5), y = H * .06, x0 = lerp(W * 1.02, gut, k), d = i => x0 + u * i, L = Math.max(W * 1.6, u * 26);
  g.save(); g.shadowColor = 'rgba(2,10,7,.55)'; g.shadowBlur = h * .16; g.shadowOffsetY = h * .1; g.fillStyle = '#EFEEE5'; g.beginPath(); g.roundRect(x0, y, L, h, 5); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(x0, y, L, h, 5); g.clip();
  g.fillStyle = '#D4401F'; g.fillRect(x0, y, u * 12, h); g.save(); g.beginPath(); g.rect(d(12), y, u * 4, h); g.clip(); g.fillStyle = '#F4C3B6'; g.fillRect(d(12), y, u * 4, h);
  g.strokeStyle = 'rgba(212,64,31,.5)'; g.lineWidth = Math.max(2.5, u * .05); g.beginPath(); for (let v = d(12) - h; v < d(16); v += u * .2) { g.moveTo(v, y + h); g.lineTo(v + h, y); } g.stroke(); g.restore();
  // woven surface
  g.globalAlpha = .05; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); for (let v = y + 1.5; v < y + h; v += 3) { g.moveTo(Math.max(0, x0), v); g.lineTo(W, v); } g.stroke(); g.globalAlpha = 1;
  const last = Math.ceil((W - x0) / u) + 1;
  for (let i = 0; i <= last; i++) for (let q = 0; q < 4; q += step) { const v = i + q / 4, x = d(v); if (x < -4 || x > W + 4) continue; const l = q === 0 ? h * .3 : q === 2 ? h * .2 : h * .12; g.fillStyle = v < 12 ? 'rgba(255,255,255,.92)' : v < 16 ? '#8A2510' : '#17231D'; const w = q === 0 ? 2.4 : 1.5; g.fillRect(x - w / 2, y + 6, w, l); g.fillRect(x - w / 2, y + h - 6 - l * .55, w, l * .55); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; if ('fontStretch' in g) g.fontStretch = 'semi-condensed'; g.font = `600 ${(Math.min(u * (step > 1 ? .92 : .56), h * .42)).toFixed(1)}px "Instrument Sans"`;
  for (let i = step; i <= last; i += step) { const x = d(i) - u / 2; if (x < -u || x > W + u) continue; g.fillStyle = i <= 12 ? '#fff' : i <= 16 ? '#7A1F0C' : '#17231D'; g.fillText(i, x, y + h * .6); }
  // edges and the soft curve of the ribbon
  const c = g.createLinearGradient(0, y, 0, y + h); c.addColorStop(0, 'rgba(0,0,0,.2)'); c.addColorStop(.09, 'rgba(255,255,255,.2)'); c.addColorStop(.34, 'rgba(255,255,255,.12)'); c.addColorStop(.72, 'rgba(0,0,0,.02)'); c.addColorStop(1, 'rgba(0,0,0,.24)'); g.fillStyle = c; g.fillRect(x0, y, L, h);
  // metal end
  const m = g.createLinearGradient(0, y, 0, y + h); m.addColorStop(0, '#8F9693'); m.addColorStop(.12, '#F1F4F2'); m.addColorStop(.3, '#C3CAC6'); m.addColorStop(.62, '#9BA39F'); m.addColorStop(.8, '#D6DBD8'); m.addColorStop(1, '#6E7673'); g.fillStyle = m; g.fillRect(x0 - 2, y, u * .3, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x0 + u * .3 - 2, y, 1.5, h);
  g.fillStyle = 'rgba(15,26,21,.5)'; g.beginPath(); g.arc(x0 + u * .14, y + h / 2, u * .045, 0, 7); g.fill();
  g.restore();
}

export default async function market(sec) {
  await document.fonts.ready;
  const cv = Object.fromEntries($$('canvas[data-chart]', sec).map(c => [c.dataset.chart, c])), phone = () => document.documentElement.clientWidth <= 820;
  // each chart follows the scroll while its fact passes through the screen
  const follow = (el, a, b, draw) => {
    let top = 0, h = 0; const m = { x: 0 }, measure = () => { const r = el.getBoundingClientRect(); top = r.top + scrollY; h = r.height; m.size = true; };
    const s = scene({ el, frame(now, dt) { const want = calm.matches ? 1 : map(scrollY + innerHeight, top + innerHeight * a, top + h + innerHeight * b), d = want - m.x; m.x += d * (1 - Math.exp(-dt * 11)); if (Math.abs(d) < .0005) m.x = want; draw(m.x, el.clientWidth, el.clientHeight); return m.x !== want; } });
    measure(); new ResizeObserver(() => { measure(); wake(s); }).observe(sec); addEventListener('scroll', () => { if (s.on) wake(s); }, { passive: true }); wake(s); return s;
  };
  const gut = () => { const w = document.documentElement.clientWidth; return Math.max(clamp(w * .046, 20, 80), (w - 1640) / 2); };   // where the words begin
  follow(cv.tape.parentElement, .04, phone() ? .36 : .22, (p, W, H) => { const [g] = fit(cv.tape, W, H); g.clearRect(0, 0, W, H); tape(g, W, H, glide(p), gut()); });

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
