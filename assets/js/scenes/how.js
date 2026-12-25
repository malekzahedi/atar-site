// How it works: one continuous scene with the customer's phone, the counter app and the retailer's window.
// It plays by itself; the app's main button works too and jumps to the moment it is pressed.
import { clamp, lerp, seg, glide, pulse, put, show, make, $, $$, calm } from '../motion.js';
import { photo, productCSS } from '../photos.js';
import { player } from '../player.js';
import { counterApp, run, EV } from '../../product/app.js';
import { customerPhone, retailerWindow } from '../../product/views.js';

const LEN = [3.9, 4.8, 4.1, 8.5, 4.2, 7.4], AT = LEN.map((_, i) => LEN.slice(0, i).reduce((a, b) => a + b, 0)), LAG = AT[1] + 2.2;   // app time = T - LAG

export default async function how(sec) {
  await Promise.all([productCSS(), document.fonts.ready]);
  if (sec.classList.contains('plain')) return;
  const stage = $('.stage', sec), steps = $$('.steps li', sec), narrow = matchMedia('(max-width:820px)'), slim = matchMedia('(max-width:600px)'), names = steps.map(s => $('h3', s).textContent);
  const spot = c => { const n = make(`<div class="spot ${c}"></div>`); stage.append(n); return n; };
  const sw = spot('at-window'), st = spot('at-counter'), sp = spot('at-phone');
  // wide pages show the devices; phones show their bare screens, at nearly real size
  const win = retailerWindow(sw, { photo }), forms = [null, null], form = i => forms[i] ||= { app: counterApp(st, { photo, form: i ? 'mini' : 'mid' }), phone: customerPhone(sp, { photo, mini: !!i }) };
  let u = 1, big = 1, W = 0, H = 0, cur = null, phone = null;
  const layout = () => {
    W = stage.clientWidth; H = stage.clientHeight; const nw = slim.matches, F = form(+nw);
    for (const f of forms) if (f) f.app.el.hidden = f.phone.el.hidden = f !== F;
    cur = F.app; phone = F.phone; u = nw ? (W - 32) / 390 : Math.min(W / 1066, H / 728); if (nw) { cur.fit(H / u); phone.fit(H / u); }
    win.el.classList.toggle('slim', nw); win.el.classList.toggle('mid', !nw);
    big = nw ? u : Math.min(H / 872, 1);                                  // the phone fills the stage while it is alone
    cur.el.style.setProperty('--z', u); phone.el.style.setProperty('--z', big); win.el.style.setProperty('--z', 1); win.el.style.setProperty('--z', nw ? Math.min((W - 32) / 480, H / win.el.offsetHeight, 1) : Math.min(W / 1020, H / 780, 1));
    cur.pan.measure();
  };
  const place = (n, x, y, s, o) => { show(n, o); if (o) put(n, 'transform', `translate(-50%,-50%) translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`); };

  const draw = (T, ch, fade) => {
    const nw = slim.matches, a = clamp(T - LAG, 0, 26), k = (x, d = .9, f = glide) => f((T - x) / d);
    // phone: alone at first, beside the tablet for the scan, back again when both agree
    const side = k(AT[1] + 1, 1), gone = k(AT[2] - .25, .6), again = k(AT[4] + .15, .9), bye = k(AT[5] - .2, .5), D = nw ? 0 : u * 1;
    const px = nw ? lerp(0, -W * 1.1, k(AT[1] + 2, .7)) : lerp(0, -350 * D, side), inA = nw ? 0 : again * (1 - bye), small = nw ? 1 : u * .83 / big, both = side * (1 - gone) + inA;
    const pshow = nw ? 1 - k(AT[1] + 2, .7) : Math.max((1 - gone), inA);
    place(sp, inA ? -350 * D - (1 - inA) * 36 * D : px - gone * 36 * D, 0, nw ? 1 : lerp(1, small, side), nw ? (pshow > .01 ? 1 : 0) : pshow);
    if (T < AT[4]) phone.draw({ a: 'start', b: 'code', k: seg(T, AT[1] - .1, .7), pick: seg(T, 1, .5), press: pulse(T, AT[1] - .5) });
    else phone.draw({ a: 'agree', b: 'agree', same: seg(a, EV.cust - .1, .5) });
    // tablet
    const enter = nw ? k(AT[1] + 2, .7) : k(AT[1] + 1.1, 1), back = k(AT[5] + 2.7, 1), shift = nw ? 0 : 100 * D * both;
    place(st, nw ? lerp(W * 1.1, 0, enter) - back * W * 1.1 : lerp(W * .62, 0, enter) + shift, nw ? 0 : -back * 40 * D, nw ? 1 : lerp(.94, 1, enter) * lerp(1, .84, Math.max(back, both)), enter > .004 && back < .995 ? (nw ? 1 : clamp(enter * 2.5) * (1 - clamp(back * 2.4 - 1.4))) : 0);
    if (enter) cur.draw(run(a));
    // window
    place(sw, nw ? lerp(W * 1.1, 0, back) : 0, nw ? 0 : lerp(H * .5, 0, back), nw ? 1 : lerp(.97, 1, back), back > .004 ? (nw ? 1 : clamp(back * 3)) : 0);
    if (back) win.draw({ fill: seg(T, AT[5] + 3.3, 1.5, glide), rows: seg(T, AT[5] + 3.5, 1.7, x => clamp(x)) });
    put(stage, 'opacity', fade.toFixed(3));
    if (!narrow.matches) steps.forEach((s, i) => put(s, '--p', i < ch ? '1' : i > ch ? '0' : clamp((T - AT[i]) / LEN[i]).toFixed(3)));
  };
  layout();
  await Promise.all($$('img', stage).map(im => im.decode()));
  if (sec.classList.contains('plain')) return;
  layout();
  const P = player(stage, $('.pill', sec), { names, lengths: LEN, still: [2.2, 2.9, 2.2, 1.6, 3.6, 7.2], draw, onChapter: i => steps.forEach((s, j) => { s.classList.toggle('now', i === j); $('button', s).setAttribute('aria-current', i === j ? 'step' : 'false'); }) });
  // the list becomes the control only when the scene can play
  const buttons = steps.map((s, i) => {
    const h = $('h3', s), b = document.createElement('button'), d = document.createElement('div'); b.type = 'button'; b.textContent = h.textContent; h.replaceChildren(b); d.append($('p', s)); s.append(document.createElement('i'), d);
    b.addEventListener('click', () => P.go(i)); return b;
  });
  const keys = () => buttons.forEach(b => { b.tabIndex = narrow.matches ? -1 : 0; });   // on phones the bar above is the control
  keys();
  new ResizeObserver(() => { layout(); keys(); P.t = P.t; }).observe(stage);
  // a finger pushes the stage to the next step or back; up and down still scrolls the page
  let id = null, x0 = 0, y0 = 0, dx = 0; const drag = (x, s = '') => { stage.style.transition = s; stage.style.translate = x ? x + 'px 0' : ''; };
  stage.addEventListener('pointerdown', e => { if (narrow.matches && e.pointerType !== 'mouse') { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; } });
  stage.addEventListener('pointermove', e => { if (e.pointerId === id) drag(dx = (e.clientX - x0) * .36, 'none'); });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; drag(0); if (n === 'pointerup' && Math.abs(dx) > 14 && Math.abs(e.clientX - x0) > 1.3 * Math.abs(e.clientY - y0)) P.go(clamp(P.chapter + (dx < 0 ? 1 : -1), 0, LEN.length - 1)); });
  // a visitor's click on the app's main button counts
  const press = [EV.yes, EV.okFront, EV.okBack, EV.okCuffs, EV.okSeams, EV.grade];
  stage.addEventListener('click', e => { if (!e.target.closest('.pb:not(.q2)')) return; const a = P.t - LAG, nx = press.find(x => x > a + .15 && x - a < 4.2); if (nx) P.nudge(nx + LAG - .1); });
  calm.addEventListener('change', () => { if (calm.matches && id !== null) { id = null; drag(0); } });
  P.paint(); stage.inert = false; sec.classList.add('play');
  if (location.hostname === '127.0.0.1') window.__seek = x => { P.t = x; };
  return P;
}
