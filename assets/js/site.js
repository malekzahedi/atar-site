// Boot: header, controls, dialogs. Every scene is its own small module and is fetched shortly before it is needed.
import { $, $$, calm } from './motion.js';
import { stitch } from './stitch.js';
import { fits, onFit } from './scroll.js';

const root = document.documentElement;

// ---- header: opens out at the top of the page, gathers into a plate after it ----
const nav = $('.nav');
if (nav) {
  const brand = $('.brand', nav), go = $('.go', nav), btn = $('.btn', nav), plate = $('.plate', nav), more = $('.more', nav);
  const measure = () => {
    const W = root.clientWidth, small = more.offsetWidth > 0, wide = small ? 0 : go.offsetWidth, end = small ? more : btn;
    const pw = wide ? Math.min(W - 24, brand.offsetWidth + wide + btn.offsetWidth + 78) : W - 16, L = (W - pw) / 2;
    plate.style.width = wide ? pw + 'px' : '';
    plate.style.marginLeft = wide ? -pw / 2 + 'px' : '';
    nav.style.setProperty('--bx', L + 22 - brand.offsetLeft + 'px');
    if (wide) nav.style.setProperty('--gx', L + 22 + brand.offsetWidth + 22 - go.offsetLeft + 'px');
    nav.style.setProperty('--cx', L + pw - (wide ? 10 : 6) - end.offsetWidth - end.offsetLeft + 'px');
  };
  const mark = document.createElement('i');
  mark.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
  document.body.prepend(mark);
  // on phones the plate itself opens and holds the links
  let away = false, open = false;
  const state = () => { nav.classList.toggle('up', away || open); nav.classList.toggle('open', open); more.setAttribute('aria-expanded', open); }, menu = on => { if (open !== on) { open = on; state(); } };
  new IntersectionObserver(([e]) => { away = !e.isIntersecting; state(); }).observe(mark);
  more.addEventListener('click', () => menu(!open));
  go.addEventListener('click', () => menu(false));
  addEventListener('pointerdown', e => { if (open && !nav.contains(e.target)) menu(false); });
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { menu(false); more.focus(); } });
  nav.addEventListener('focusout', e => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) menu(false); });
  document.fonts.ready.then(measure);
  addEventListener('resize', () => { menu(false); measure(); });

  // on phones there is one main button at a time: the one in the first screen, and after it the one up here
  const main = $('.hero .btn'); if (main) new IntersectionObserver(([e]) => nav.classList.toggle('calm', e.isIntersecting), { rootMargin: '-72px 0px 0px' }).observe(main); else nav.classList.remove('calm');

  const links = $$('.go a', nav), part = { problem: 0, market: 0, 'the-solution': 1, handover: 1, benefits: 1, 'how-it-works': 1, integration: 1, team: 2 };
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) links.forEach((a, j) => j === part[e.target.id] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }, { rootMargin: '-45% 0px -54% 0px' });
  for (const s of $$('main>*')) if (s.id) io.observe(s);
}

// ---- long jumps cross-dissolve instead of racing past everything ----
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.hash.slice(1), t = document.getElementById(id);
  if (!t) return;
  e.preventDefault();
  const jump = () => id === 'top' ? scrollTo({ top: 0, behavior: 'instant' }) : t.scrollIntoView({ behavior: 'instant' });
  history.pushState(null, '', a.hash);
  if (document.startViewTransition) document.startViewTransition(jump); else jump();
  if (!t.hasAttribute('tabindex')) t.tabIndex = -1;
  t.focus({ preventScroll: true });
});

for (const b of $$('.btn')) stitch(b);

// ---- dialogs ----
const dialogs = () => import('./dialog.js');
addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (!o || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  dialogs().then(m => m.open(o.dataset.open, o)).catch(() => { if (o.href) location.href = o.href; });
});
for (const o of $$('[data-open]')) o.addEventListener('pointerenter', dialogs, { once: true });

// ---- turning the phone or resizing the window keeps the reader's place ----
let place, width = innerWidth, wait;
const parts = $$('main>*,.foot');
addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== width) return; const y = innerHeight / 2; for (const s of parts) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { place = [s, (y - r.top) / r.height]; break; } } }, 140); }, { passive: true });
addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; if (place) requestAnimationFrame(() => requestAnimationFrame(() => { const r = place[0].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + place[1] * r.height - innerHeight / 2, behavior: 'instant' }); })); });

// ---- scenes ----
const tall = $$('.prob,.sol'), loaded = new WeakSet();
const fit = () => { const on = fits(); for (const s of tall) if (!s.classList.contains('plain') && s.classList.contains('on') !== on) { s.classList.toggle('on', on); if (!loaded.has(s)) { near.unobserve(s); near.observe(s); } } };
const near = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) {
    const el = e.target;
    if (el.matches('.prob,.sol') && !el.classList.contains('on')) continue;
    near.unobserve(el); loaded.add(el);
    import(`./scenes/${el.dataset.scene}.js`).then(m => m.default(el, { calm: calm.matches })).catch(err => { el.classList.remove('on'); el.classList.add('plain'); console.error(err); });
  }
}, { rootMargin: '170% 0px' });
const start = () => { for (const s of $$('[data-scene]')) near.observe(s); };
if (!fits()) for (const s of tall) s.classList.remove('on');
onFit(fit);
if (document.readyState === 'complete') start(); else addEventListener('load', start);
