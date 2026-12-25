// Boot: header, controls, dialogs. Every scene is its own small module and is fetched shortly before it is needed.
import { $, $$, calm, plain } from './motion.js';
import { stitch } from './stitch.js';
import { fits, onFit } from './scroll.js';

const root = document.documentElement;

// This file came very late: the page already stands there in plain words. The scenes stay away, and the reader's place stays put.
clearTimeout(window.late);
if (!root.classList.contains('js')) {
  const here = $$('main>*').find(s => s.getBoundingClientRect().bottom > innerHeight / 2), y = here?.getBoundingClientRect().top;
  for (const s of $$('.prob,.sol,.how')) { s.classList.remove('on'); s.classList.add('plain'); }
  root.classList.add('js'); if (here) scrollBy({ top: here.getBoundingClientRect().top - y, behavior: 'instant' });
}

// ---- header: opens out at the top of the page, gathers into a plate after it ----
let back = () => {};                                                // after a jump, or when the page is shown again, the plate is there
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
  more.addEventListener('click', () => { nav.classList.add('used'); menu(!open); });
  go.addEventListener('click', () => menu(false));
  addEventListener('pointerdown', e => { if (open && !nav.contains(e.target)) menu(false); });
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { menu(false); more.focus(); } });
  nav.addEventListener('focusout', e => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) menu(false); });
  if (matchMedia('(max-width:640px)').matches && go.contains(document.activeElement)) menu(true);
  nav.classList.add('menu');                                        // until here the links stand open in the header, so they work without this file
  document.fonts.ready.then(measure);
  addEventListener('resize', () => { menu(false); measure(); });

  // on phones there is one main button at a time: the one in the first screen, and after it the one up here
  const main = $('.hero .btn'); if (main) new IntersectionObserver(([e]) => nav.classList.toggle('calm', e.isIntersecting), { rootMargin: '-72px 0px 0px' }).observe(main); else nav.classList.remove('calm');

  // while a product is being shown the plate leaves, and comes back with the first move upwards. At the end the large button takes over
  const shows = new Set(); let last = scrollY, way = 0, down = false, closing = false, stage;
  const rest = () => nav.classList.toggle('rest', closing || (down && shows.size > 0));
  const seen = es => { for (const e of es) shows[e.isIntersecting ? 'add' : 'delete'](e.target); if (!shows.size) { way = 0; down = false; } rest(); };
  back = () => { last = scrollY; way = 0; down = false; rest(); };
  addEventListener('pageshow', back); addEventListener('popstate', () => requestAnimationFrame(back));
  const end = $('#talk [data-open]'); if (end) new IntersectionObserver(([e]) => { closing = e.intersectionRatio > .74; rest(); }, { threshold: .75 }).observe(end);
  addEventListener('scroll', () => { const d = scrollY - last; last = scrollY; if (!d || !shows.size) return; if (Math.abs(d) > innerHeight * .7) { way = 0; down = false; } else { way = way * d < 0 ? d : way + d; if (way > 32) down = true; else if (way < -14) down = false; } rest(); }, { passive: true });   // a jump is no scrolling: after it the plate is there

  const links = $$('.go a', nav), part = { problem: 0, market: 0, 'the-solution': 1, handover: 1, benefits: 1, 'how-it-works': 1, integration: 1, team: 2 };
  const said = es => { for (const e of es) if (e.isIntersecting) links.forEach((a, j) => j === part[e.target.id] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  let io; const watch = () => { io?.disconnect(); io = new IntersectionObserver(said, { rootMargin: `-${Math.round(innerHeight * .45)}px 0px -${Math.round(innerHeight * .54)}px 0px` }); for (const s of $$('main>[id]')) io.observe(s);
    stage?.disconnect(); stage = new IntersectionObserver(seen, { rootMargin: `-${Math.round(innerHeight * .15)}px 0px -${Math.round(innerHeight * .35)}px 0px` }); for (const s of $$('#benefits,#how-it-works')) stage.observe(s); };   // in pixels: percentages would count the width
  watch(); addEventListener('resize', watch);
}

// ---- long jumps cross-dissolve instead of racing past everything ----
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.hash.slice(1), t = document.getElementById(id);
  if (!t) return;
  e.preventDefault();
  const jump = () => { if (id === 'top') scrollTo({ top: 0, behavior: 'instant' }); else t.scrollIntoView({ behavior: 'instant' }); back(); };
  history.pushState(null, '', a.hash);
  if (document.startViewTransition) document.startViewTransition(jump); else jump();
  if (!t.hasAttribute('tabindex')) t.tabIndex = -1;
  t.focus({ preventScroll: true });
});

for (const b of $$('.btn')) stitch(b);

// ---- dialogs ----
const dialogs = () => import('./dialog.js'), modal = typeof window.HTMLDialogElement?.prototype.showModal === 'function';
let opener;                                                         // one at a time, also while the file is still on its way
addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (!o || !modal || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (opener) return; opener = o;
  dialogs().then(m => m.open(o.dataset.open, o).addEventListener('close', () => { opener = null; }, { once: true })).catch(() => { opener = null; if (o.href) location.href = o.href; });
});
if (modal) for (const o of $$('[data-open]')) o.addEventListener('pointerenter', () => { dialogs().catch(() => {}); }, { once: true });

// ---- turning the phone or resizing the window keeps the reader's place ----
let place, width = innerWidth, wait;
const parts = $$('main>*,.foot');
addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== width) return; const y = innerHeight / 2; for (const s of parts) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { place = [s, (y - r.top) / r.height]; break; } } }, 140); }, { passive: true });
addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; if (place) requestAnimationFrame(() => requestAnimationFrame(() => { const r = place[0].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + place[1] * r.height - innerHeight / 2, behavior: 'instant' }); })); });

// ---- on paper all answers are open ----
let shut; addEventListener('beforeprint', () => { shut ||= $$('main details').map(d => { const was = [d, d.getAttribute('name'), d.open]; d.removeAttribute('name'); d.open = true; return was; }); });
addEventListener('afterprint', () => { for (const [d, name, open] of shut || []) { d.open = open; if (name) d.setAttribute('name', name); } shut = null; });

// ---- scenes ----
const tall = $$('.prob,.sol'), loaded = new WeakSet();
const fit = () => { const on = fits(); for (const s of tall) if (!s.classList.contains('plain') && s.classList.contains('on') !== on) { s.classList.toggle('on', on); if (!loaded.has(s)) { near.unobserve(s); near.observe(s); } } };
const near = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) {
    const el = e.target;
    if (el.matches('.prob,.sol') && !el.classList.contains('on')) continue;
    near.unobserve(el); loaded.add(el);
    // the words never wait for the pictures: a scene that is not ready after ten seconds stays away, and its words simply stand there
    if (el.matches('.prob,.sol,.how')) setTimeout(() => { if (!el.matches('.ready,.play')) plain(el); }, 10000);
    import(`./scenes/${el.dataset.scene}.js`).then(m => { if (!el.classList.contains('plain')) return m.default(el, { calm: calm.matches }); }).catch(err => { plain(el); console.error(err); });
  }
}, { rootMargin: '170% 0px' });
let begun; const start = () => { if (begun) return; begun = true; for (const s of $$('[data-scene]')) near.observe(s); };
if (!fits()) for (const s of tall) s.classList.remove('on');
onFit(fit);
if (document.readyState === 'complete') start(); else { addEventListener('load', start); setTimeout(start, 3000); }   // the first screen comes first, but not for ever
