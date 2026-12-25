// Motion: a few pure functions and one shared clock. Nothing here overshoots.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const map = (x, a, b) => clamp((x - a) / (b - a));
// critically damped settle, 0 to 1, exact at both ends
const E9 = 1 - 10 * Math.exp(-9);
export const settle = x => x <= 0 ? 0 : x >= 1 ? 1 : (1 - (1 + 9 * x) * Math.exp(-9 * x)) / E9;
export const glide = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };   // even start and stop, for camera moves
export const seg = (t, a, d, f = settle) => f((t - a) / d);
export const pulse = (t, a, d = .34) => { const x = (t - a) / d; return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 1.4; };   // a press: down and up again

// write a style only when it changed
export const put = (n, k, v) => { const c = n._c || (n._c = {}); if (c[k] === v) return; c[k] = v; k.charCodeAt(0) === 45 ? n.style.setProperty(k, v) : n.style[k] = v; };
export const show = (n, k) => { put(n, 'opacity', k >= .999 ? '1' : k <= .001 ? '0' : k.toFixed(3)); put(n, 'visibility', k <= .001 ? 'hidden' : 'inherit'); };
// for words: they fade, but stay readable for screen readers
export const fade = (n, k) => put(n, 'opacity', k >= .999 ? '1' : k <= .001 ? '0' : k.toFixed(3));
// Lines that take turns in one place. The change runs by itself, quickly: first the old line goes, then the new one comes. So nobody ever
// stops at half-faded words, wherever the hand rests. cur = the line that belongs there now (-1 = none). Tells which line one sees, and how much of it.
export function turns(list, rise = 22) {
  const v = list.map(() => 0);
  return (cur, dt, now) => {
    if (now) v.fill(0);
    const old = v.findIndex((o, i) => i !== cur && o > 0);
    list.forEach((e, i) => {
      const me = i === cur;
      if (!me) v[i] = Math.max(0, v[i] - dt / .12); else if (now) v[i] = 1; else if (old < 0) { v[i] = 1 - (1 - v[i]) * Math.exp(-12 * dt); if (v[i] > .995) v[i] = 1; }
      fade(e, v[i]); put(e, 'transform', me && v[i] < 1 ? `translateY(${((1 - v[i]) * rise).toFixed(1)}px)` : 'none');
    });
    const i = old < 0 ? cur : old; return { i, o: i < 0 ? 0 : v[i], busy: old >= 0 || (cur >= 0 && v[cur] < 1) };
  };
}
export const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const $ = (q, n = document) => n.querySelector(q);
export const $$ = (q, n = document) => [...n.querySelectorAll(q)];

// exact critically damped follower; w = stiffness (1/s)
export const follow = (s, to, w, dt) => { const d = s.x - to, b = s.v + w * d, e = Math.exp(-w * dt); s.x = to + (d + b * dt) * e; s.v = (s.v - w * b * dt) * e; if (Math.abs(s.x - to) < .01 && Math.abs(s.v) < .5) { s.x = to; s.v = 0; return false; } return true; };

// Does the visitor want less motion? Everybody asks here, nobody asks the browser: Chrome loses the change
// if a script reads the query in the very same frame, and a running scene reads it in every frame.
const query = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null, told = [];
export const calm = { matches: !!query?.matches, addEventListener: (_, f) => { told.push(f); } };
query?.addEventListener?.('change', e => { calm.matches = e.matches; for (const f of told) f(e); });

// One clock for the page. A scene is { el, near?, frame(now, dt) -> true while it wants more frames }.
// It runs only while its element is on screen, and stops by itself when nothing moves.
const scenes = new Set(); let raf = 0, last = 0;
// A section goes back to its plain words. If the reader is already past it, the page stays where it is for the eye.
export const plain = el => {
  const r = el.getBoundingClientRect(), past = r.bottom < innerHeight / 2, h = document.documentElement;
  h.style.overflowAnchor = 'none'; el.classList.remove('on', 'play'); el.classList.add('plain');
  if (past) scrollBy({ top: el.getBoundingClientRect().bottom - r.bottom, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => { h.style.overflowAnchor = ''; }));
};
// one scene that fails must not stop the others: it leaves the clock
const run = (s, f, ...a) => { try { return f?.apply(s, a); } catch (err) { scenes.delete(s); s.on = false; io.unobserve(s.el); plain(s.el.closest('[data-scene]') || s.el); console.warn('Scene stopped', err); } };
const loop = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let more = false; for (const s of scenes) if (s.on) { if (s.dirty || s.busy) { s.dirty = false; s.busy = !!run(s, s.frame, now / 1000, dt); } more ||= s.on && (s.busy || s.dirty); } if (more && !raf) raf = requestAnimationFrame(loop); };
export const wake = s => { if (s) s.dirty = true; else for (const x of scenes) x.dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
let io;
export function scene(s) {
  scenes.add(s); s.on = false; s.dirty = true;
  io ||= new IntersectionObserver(es => { for (const e of es) { const x = e.target._scene; x.on = e.isIntersecting && scenes.has(x); if (x.on) { run(x, x.enter); wake(x); } else run(x, x.leave); } }, { rootMargin: '15% 0px' });
  s.el._scene = s; io.observe(s.el); return s;
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
calm.addEventListener('change', () => wake());                   // switched on while the page is open: everything goes to its resting state
