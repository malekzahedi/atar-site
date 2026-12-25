// A pinned scene: gives the progress from 0 to end. The stylesheet decides how many screens of scrolling the story gets (--len),
// so phones can have a shorter way through the same story. It follows the hand with an exact
// critically damped spring, runs backwards the same way, and comes to a complete rest.
// With reduced motion nothing flies: only the resting pictures (rests) are shown, and one dissolves into the next.
import { scene, wake, follow, clamp, calm } from './motion.js';

// Very low windows (a page zoomed to 400 %) and very large text get no pinned scene: the same words simply stand below each other.
const room = matchMedia('(min-height:470px),(min-width:821px) and (min-height:350px)');
export const fits = () => room.matches && parseFloat(getComputedStyle(document.documentElement).fontSize) < 23;
export const onFit = f => room.addEventListener('change', f);

export function pinned(tall, draw, rests, end) {
  const touch = matchMedia('(pointer:coarse)').matches, s = { x: 0, v: 0 }, m = { dirty: true };
  let top = 0, H = 1, len = 1, u = 1, first = true, still = null;
  const measure = () => {
    const r = tall.getBoundingClientRect();
    H = tall.querySelector('.pin').offsetHeight;
    top = r.top + scrollY;
    len = (r.height - H) / H;
    u = end / len;
    m.W = document.documentElement.clientWidth;
    m.H = H;
    m.phone = m.W <= 820;
    m.dirty = true;
  };
  const sc = scene({
    el: tall,
    frame(now, dt) {
      if (!tall.classList.contains('on')) return false;
      const t = clamp((scrollY - top) / H, -1.2, len + 1.2) * u;
      if (calm.matches && rests) {
        const to = rests.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a), go = () => { still = to; draw(to, m, now, dt); };
        if (still === null || to === still || !document.startViewTransition || t < -.5) go();
        else { still = to; document.startViewTransition(go).finished.catch(() => {}); }
        m.dirty = false;
        return false;
      }
      if (first || calm.matches || Math.abs(t - s.x / 1000) > 2.5 * u) { s.x = t * 1000; s.v = 0; first = false; }
      const more = follow(s, t * 1000, touch ? 34 : 15, dt), again = draw(s.x / 1000, m, now, dt);
      m.dirty = false;
      return more || again;
    },
    leave() { first = true; still = null; },
  });
  measure(); tall.classList.add('ready');
  addEventListener('scroll', () => { if (sc.on) wake(sc); }, { passive: true });
  let t;
  const again = () => { clearTimeout(t); t = setTimeout(() => { measure(); wake(sc); }, 60); };
  new ResizeObserver(again).observe(document.body);
  addEventListener('resize', again);
  return { sc, measure, wake: () => wake(sc) };
}
