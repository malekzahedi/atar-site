// Benefits: the phone answers the four promises, the retailer's window fills up when it comes into view.
import { clamp, seg, glide, put, $, $$, scene, wake, calm } from '../motion.js';
import { photo, productCSS } from '../photos.js';
import { customerPhone, retailerWindow } from '../../product/views.js';

const HOLD = 3.6;                                                  // seconds a promise stays before the next one

export default async function gain(sec) {
  await Promise.all([productCSS(), document.fonts.ready]);
  const ph = $('.g2 .hand', sec), wn = $('.g4 .desk', sec), tabs = $$('.five button', sec), narrow = matchMedia('(max-width:820px)'), tiny = matchMedia('(max-width:640px)');
  const phone = customerPhone(ph, { photo }), win = retailerWindow(wn, { photo }); phone.el.inert = win.el.inert = true;   // pictures of the product, not controls
  const size = () => {
    const slim = tiny.matches; win.el.classList.toggle('slim', slim); win.el.classList.toggle('mid', !slim);
    win.el.style.setProperty('--z', wn.clientWidth / (slim ? 480 : 1010));
    phone.el.style.setProperty('--z', Math.min(ph.clientWidth / 414, ph.clientHeight / 856));   // the stylesheet decides the height
  };
  size(); const ro = new ResizeObserver(size); ro.observe(wn); ro.observe(ph);

  // four promises, four screens; they take turns once, or until somebody chooses
  const order = tabs.map(b => b.dataset.v), rows = tabs.map(b => b.parentElement); let cur = 0, prev = 0, t = 9, hold = 0, chosen = calm.matches; const g2 = $('.g2', sec);
  const says = { start: 'one of three items is picked to go back, free and without a box', code: 'the code to show at the parcel shop, no box and no label', agree: 'this is how you handed it in, four photos, no marks found, and the shop has the same record', refund: 'handed in, checked together, the refund is on its way' };
  const mark = () => { tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === cur))); ph.setAttribute('aria-label', `The customer’s phone: ${says[order[cur]]}.`); };
  const to = i => { if (i === cur) return; prev = cur; cur = i; t = 0; hold = 0; mark(); wake(s1); };
  tabs.forEach((b, i) => b.addEventListener('click', () => { chosen = true; to(i); }));
  const s1 = scene({ el: ph, frame(now, dt) {
    if (calm.matches) { chosen = true; t = 9; }
    t += dt; hold += dt; const k = seg(t, 0, .7), v = order[cur];
    phone.draw({ a: order[prev], b: v, k, pick: v === 'start' ? seg(t, .9, .5) : 1, same: v === 'agree' ? seg(t, .9, .5) : 1, times: v === 'refund' ? [seg(t, .7, .5), seg(t, 1.05, .5), seg(t, 1.4, .5)] : [1, 1, 1] });
    // the thread beside the promises: sewn as far as the return has come
    const sewn = chosen ? seg(t, 0, .5) : clamp(hold / HOLD); rows.forEach((r, i) => put(r, '--p', i < cur ? '1' : i > cur ? '0' : sewn.toFixed(3)));
    if (!chosen && hold > HOLD && !g2.matches(':hover,:focus-within')) { const nx = (cur + 1) % 4; to(nx); if (!nx) chosen = true; }
    return t < 2.2 || !chosen;
  } });
  mark();

  // the window plays by itself as soon as its head can be seen: the bars, the list, then the one garment that needs a decision.
  // The sums stand there from the start, so wherever the reader stops, they are right
  let t2 = calm.matches ? 9 : 0, seen = calm.matches;
  const s2 = scene({ el: wn, frame(now, dt) {
    if (seen) t2 += dt;
    win.draw({ fill: seg(t2, 0, 1.1, glide), rows: seg(t2, .25, 1.2, x => clamp(x)), rec: tiny.matches ? 0 : seg(t2, 1.9, .8) });
    return seen && t2 < 3;
  } });
  const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eye.disconnect(); seen = true; wake(s2); } }, { threshold: .4 }); eye.observe(wn);
}
