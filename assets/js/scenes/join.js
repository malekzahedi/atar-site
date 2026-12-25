// Integration: three systems hang like garment tags on one red thread. Scrolling pulls the thread in; the tags swing and come to rest.
import { clamp, lerp, map, put, make, $, $$, scene, wake, calm } from '../motion.js';
import { fit, cord } from '../canvas.js';
import { icon } from '../icons.js';
import { photo, productCSS } from '../photos.js';

const sw = on => `<span class="sw${on ? ' on' : ''}"><i></i></span>`;
const item = (src, t, g) => `<li><span class="thumb"><img alt="" src="${src}"></span><b>${t}</b>${g ? `<span class="tag soft ${g === 'A' ? 'a' : 'n'}">${g}</span>` : ''}</li>`;
const UI = {
  portal: () => `<p class="t">What’s going back?</p><ul>${item(photo.front, 'Oatmeal sweater')}${item(photo.navy, 'Navy sweater')}${item(photo.rust, 'Rust sweater')}</ul><p class="go">Start a return</p>`,
  wms: () => `<p class="t">Arriving Tuesday</p><ul>${item(photo.front, 'Oatmeal, M', 'A')}${item(photo.sage, 'Sage, M', 'Not A')}${item(photo.navy, 'Navy, L', 'A')}${item(photo.rust, 'Rust, S', 'A')}</ul>`,
  points: () => `<p class="t">Handover points</p><ul class="pt3">${[['City centre', 1], ['Central station', 1], ['Harbour', 0], ['University', 1]].map(([n, on]) => `<li><span class="ic">${icon.shop()}</span><b>${n}</b>${sw(on)}</li>`).join('')}</ul>`,
};

export default async function join(sec) {
  await Promise.all([productCSS(), document.fonts.ready]);
  const obj = $$('.obj', sec), cv = $('.cord', sec), narrow = matchMedia('(max-width:820px)');
  const tags = obj.map(o => { const n = make(`<div class="hang"><div class="dev swing">${UI[o.dataset.j]()}</div></div>`); n.inert = true; o.append(n); return n; });
  const own = obj.map(o => { const c = document.createElement('canvas'); c.className = 'cord'; c.setAttribute('aria-hidden', 'true'); o.append(c); return c; });
  let S = [], W = 0, H = 0, top = 0, box = {}, small = 1;
  const measure = () => {
    const nw = narrow.matches; const col = obj[0].offsetWidth; small = nw ? 1 : Math.min(1.3, Math.min(col + 10, Math.max(286, col * .8)) / 286); put(sec, '--s', small.toFixed(3));   // the tags follow their column, they never touch
    const r = cv.parentElement.getBoundingClientRect(); W = document.documentElement.clientWidth; top = obj[0].getBoundingClientRect().top + scrollY; H = obj[0].offsetHeight;
    cv.hidden = nw; own.forEach(c => c.hidden = !nw);
    box = { left: -r.left, top: obj[0].getBoundingClientRect().top - r.top };
    S = tags.map(n => { const q = n.parentElement.getBoundingClientRect(), w = n.offsetWidth; return { x: q.left + q.width / 2, w, top: q.top + scrollY }; });
  };
  const KNOT = nw => nw ? [58, 58, 58] : [54, 84, 60], LOOP = 62, len = () => LOOP * small;
  const swing = (p, i) => calm.matches ? [.8, -1.1, .7][i] : [.8, -1.1, .7][i] + Math.exp(-3.1 * p) * Math.cos(p * 8.5 + i * .9) * [11, -9, 10][i];
  const loop = (g, x, y, a) => {                          // from the knot on the cord down through the hole of the tag
    const L = len(), r = a * Math.PI / 180, hx = x - Math.sin(r) * L, hy = y + Math.cos(r) * L, q = (o, m) => [[x, y], [x - Math.sin(r) * L * .4 + o, y + Math.cos(r) * L * .4], [x - Math.sin(r) * L * .75 + o * m, y + Math.cos(r) * L * .75], [hx, hy]];
    cord(g, q(5, 1), 3.4, { shadow: .16 }); cord(g, q(-5, 1), 3.4, { shadow: 0 });
    g.fillStyle = '#B23113'; g.beginPath(); g.ellipse(x, y, 7, 6, .4, 0, 7); g.fill(); g.fillStyle = '#E4684A'; g.beginPath(); g.ellipse(x - 1.5, y - 1.5, 3.6, 2.6, .4, 0, 7); g.fill();
  };
  const line = (pts, n = 26) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], sag = Math.min(26, Math.abs(b[0] - a[0]) * .045); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + sag * 4 * t * (1 - t)]); } } return o; };
  const m = { x: 0 };
  const sc = scene({ el: $('.three', sec), frame(now, dt) {
    const nw = narrow.matches, want = calm.matches ? 1 : map(scrollY + innerHeight * .9, top - 40, top + innerHeight * (nw ? 1.6 : .78)), d = want - m.x; m.x += d * (1 - Math.exp(-dt * 11)); const p = Math.abs(d) < .0006 ? m.x = want : m.x, K = KNOT(nw), pull = 1 - (1 - clamp(p * 1.5)) ** 3;
    tags.forEach((n, i) => { const q = nw ? clamp(p * 3 - i * .8) : p, off = nw ? (1 - (1 - clamp(q * 1.5)) ** 3 - 1) * W : (pull - 1) * W * 1.05; put(n, 'transform', `translate(${off.toFixed(1)}px,${K[i]}px) rotate(${swing(q * 1.3, i).toFixed(3)}deg) scale(${small.toFixed(3)})`); });
    if (nw) own.forEach((c, i) => { const w = W, [g] = fit(c, w, 150), q = clamp(p * 3 - i * .8), off = (1 - (1 - clamp(q * 1.5)) ** 3 - 1) * W; put(c, 'left', -S[i].x + obj[i].offsetWidth / 2 + 'px'); g.clearRect(0, 0, w, 150); cord(g, line([[-40 + off, 6], [w / 2 + off, K[i]], [w + 40, 14 - off * .02]]), 6); loop(g, w / 2 + off, K[i], swing(q * 1.3, i)); });
    else { const h = 190, [g] = fit(cv, W, h); put(cv, 'transform', `translate(${box.left}px,${box.top}px)`); g.clearRect(0, 0, W, h); const off = (pull - 1) * W * 1.05; cord(g, line([[-60 + off, 6], ...S.map((s, i) => [s.x + off, K[i]]), [Math.max(W + 60 + off, S[2].x + off + 60), 10]]), 7); S.forEach((s, i) => loop(g, s.x + off, K[i], swing(p * 1.3, i))); }
    return p !== want;
  } });
  measure(); new ResizeObserver(() => { measure(); wake(sc); }).observe(document.body); addEventListener('scroll', () => { if (sc.on) wake(sc); }, { passive: true }); wake(sc);
}
