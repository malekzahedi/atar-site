// The bar of the film: one part per chapter, they fill up one after the other, a play and pause button beside them.
import { make, $, $$, put, clamp, scene, wake, calm } from './motion.js';
import { icon } from './icons.js';

// still: the moment that stands for a chapter when the visitor wants less motion
export function player(el, host, { names, lengths, draw, onChapter, loop = true, rest = 1.6, still = [] }) {
  const start = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0)), total = start.at(-1) + lengths.at(-1);
  const n = make(`<div class="filmpill" role="group" aria-label="Playback"><button type="button" class="pp"></button><div class="dots">${names.map((t, i) => `<button type="button" aria-label="Step ${i + 1}: ${t}"><i><b></b></i></button>`).join('')}</div></div>`);
  host.replaceChildren(n); host.hidden = false;
  const pp = $('.pp', n), dots = $$('.dots button', n), bars = $$('.dots b', n);
  let t = calm.matches ? still[0] ?? 0 : 0, on = !calm.matches, ch = -1, fade = 1, jump = null, seen = false;

  const face = () => { const end = t >= total; pp.innerHTML = on && !end ? icon.pause() : icon.play(); pp.setAttribute('aria-label', on && !end ? 'Pause' : 'Play'); };
  const chapter = x => { let i = start.length - 1; while (i && x < start[i]) i--; return i; };
  const paint = () => {
    const i = chapter(Math.min(t, total));
    if (i !== ch) { ch = i; dots.forEach((d, j) => d.setAttribute('aria-current', j === i ? 'step' : 'false')); onChapter?.(i); }
    bars.forEach((b, j) => put(b, 'transform', `scaleX(${j < i ? 1 : j > i ? 0 : clamp((t - start[i]) / lengths[i]).toFixed(4)})`));
    draw(Math.min(t, total), i, fade);
  };
  const sc = scene({
    el,
    enter() { seen = true; },
    frame(now, dt) {
      if (jump !== null) { fade = Math.max(0, fade - dt / .16); if (!fade) { t = jump; jump = null; } }
      else if (fade < 1) fade = Math.min(1, fade + dt / .26);
      const run = on && seen && jump === null && watched;
      if (run) { t += dt; if (t > total + rest) t = loop ? 0 : total; if (t < dt * 1.5) fade = 0; }
      paint();
      return run || jump !== null || fade < 1;
    },
  });
  // it plays only while most of it can be seen
  let watched = false;
  new IntersectionObserver(([e]) => { watched = e.isIntersecting; wake(sc); }, { threshold: .45 }).observe(el);
  const api = { sc, start, total, paint, get t() { return t; }, set t(x) { t = x; wake(sc); }, get chapter() { return ch; }, go(i, at = 0) { if (calm.matches) { t = start[i] + (at || still[i] || 0); paint(); } else { jump = start[i] + at; on = true; face(); wake(sc); } }, nudge(x) { t = x; if (calm.matches) paint(); else { on = true; face(); wake(sc); } } };
  pp.addEventListener('click', () => { if (t >= total) { t = 0; on = true; } else on = !on; face(); wake(sc); });
  dots.forEach((d, i) => d.addEventListener('click', () => api.go(i)));
  face();
  calm.addEventListener('change', () => {
    if (calm.matches) { const i = chapter(Math.min(t, total)); on = false; t = start[i] + (still[i] || 0); jump = null; fade = 1; face(); paint(); }
  });
  return api;
}
