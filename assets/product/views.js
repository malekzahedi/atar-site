// The customer's phone and the retailer's window. Same rule as the app: draw(state) paints one exact moment.
import { icon, qr } from '../js/icons.js';
import { clamp, lerp, put, show, make, $, $$ } from '../js/motion.js';
import { ckHTML as CK, tick, ITEM, SHOTS } from './app.js';

const im = s => `<img alt="" src="${s}">`;
// the record's four photos, cut exactly as in the app: both sides look at the same pictures
const shot = (photo, k, t) => { const { shows: [x, y, s], file: [l, o, w] } = SHOTS[k], z = w / s; return `<span class="${w === 1 ? 'all' : ''}"><img alt="" src="${photo[k]}" style="--z:${(z * 100).toFixed(1)}%;--x:${((x - l) / w * 100).toFixed(1)}%;--y:${((y - o) / w * 100).toFixed(1)}%"><b>${t}</b></span>`; };
export function customerPhone(host, { photo, item = ITEM, price = ['49', '95'], mini = false } = {}) {
  const n = make(`<div class="dev ${mini ? 'bare' : 'pho'}"><div class="scr">${mini ? '' : '<div class="isl"></div>'}
  <div class="pt" data-v="start"><p class="own">Your brand<i>Order 7816</i></p><p class="q" style="margin-top:44px">What’s going back?</p><p class="h">Free, and without a box.</p><ul class="pick"><li class="on"><span class="thumb">${im(photo.front)}</span><span><b>${item.name}</b><small>Size ${item.size}, too small</small></span>${CK}</li><li><span class="thumb">${im(photo.navy)}</span><span><b>Navy sweater</b><small>Size ${item.size}</small></span>${CK}</li><li><span class="thumb">${im(photo.rust)}</span><span><b>Rust sweater</b><small>Size ${item.size}</small></span>${CK}</li></ul><div class="ac"><button class="pb" type="button" tabindex="-1"><span>Return 1 item</span><i class="sh"></i></button></div></div>
  <div class="pt" data-v="code"><p class="q">Bring it as it is</p><p class="h">No box, no label. Just this code.</p><div class="pcard pass"><div class="up"><p><b>${item.name}</b><small>Size ${item.size}</small></p><span class="tag">${item.ret}</span>${im(photo.front)}</div><div class="cut"></div><div class="dn">${qr()}</div></div></div>
  <div class="pt" data-v="agree"><p class="q">Is this how you handed it in?</p><p class="h">Four photos. No marks found.</p><div class="four">${[['front', 'Front'], ['back', 'Back'], ['cuffs', 'Cuffs'], ['seams', 'Seams']].map(([k, t]) => shot(photo, k, t)).join('')}</div><div class="ac"><button class="pb" type="button" tabindex="-1"><span>Yes, that’s right</span><i class="sh"></i></button><button class="pb q2" type="button" tabindex="-1">Something’s off</button></div></div>
  <div class="pt" data-v="refund"><p class="q">Your refund is on its way</p><p class="amt">€${price[0]}<sup>${price[1]}</sup></p><div class="lie">${im(photo.front)}</div><ul class="pcard tl"><li>${CK}Handed in</li><li>${CK}Checked together</li><li>${CK}Refund approved</li></ul></div>
  </div></div>`);
  host.append(n); const V = Object.fromEntries($$('[data-v]', n).map(x => [x.dataset.v, x])), names = Object.keys(V), rows = $$('.tl .ck', n), pick = $$('.pick .ck', n);
  const api = { el: n, V, fit(h) { put(n, 'height', h + 'px'); n.classList.toggle('low', h < 478); }, draw({ a, b = a, k = 1, press = 0, pick: pk = 1, times = [1, 1, 1] }) {
    const fw = names.indexOf(b) >= names.indexOf(a) ? 1 : -1;
    for (const v in V) { const on = v === b ? 1 : v === a && k < 1 ? 1 : 0; show(V[v], on); if (!on) continue; put(V[v], 'zIndex', (v === b) === (fw > 0) ? '2' : '1'); const x = a === b || k >= 1 ? 0 : v === b ? (fw > 0 ? 100 * (1 - k) : -24 * (1 - k)) : (fw > 0 ? -24 * k : 100 * k); put(V[v], 'transform', x ? `translateX(${x.toFixed(2)}%)` : 'none'); }
    const p = $('.pb', V[k < .5 ? a : b]); if (p) { put(p, 'transform', press ? `scale(${(1 - .03 * press).toFixed(4)})` : 'none'); put($('.sh', p), 'opacity', (.3 * press).toFixed(3)); }
    tick(pick[0], pk); rows.forEach((r, i) => tick(r, times[i]));
  } }; api.draw({ a: 'start' }); return api;
}

const LIST = [['front', 'Oatmeal sweater', 'M', 'RET-1042', 'Refund sent', 'A'], ['sage', 'Sage sweater', 'M', 'RET-1043', 'You decide', 'N'], ['navy', 'Navy sweater', 'L', 'RET-1044', 'Refund sent', 'A'], ['rust', 'Rust sweater', 'S', 'RET-1045', 'Refund sent', 'A']];
export function retailerWindow(host, { photo } = {}) {
  const n = make(`<div class="dev win"><div class="bar"><b>Returns</b><span>Orders</span><span>Stock</span><i class="me">Y</i></div>
  <div class="hd"><p class="q"><span class="c">50</span> garments<br>on the way</p><p class="h">One shipment, two cartons<br>Arrives Tuesday</p></div>
  <div class="stk">${Array.from({ length: 50 }, (_, i) => `<i${i > 47 ? ' class="n"' : ''}></i>`).join('')}</div>
  <div class="lg"><span class="a"><b>48</b> ready to sell</span><span class="n"><b>2</b> need a closer look</span></div>
  <ul class="ls">${LIST.map(r => `<li><span class="thumb">${im(photo[r[0]])}</span><span><b>${r[1]}</b><small>Size ${r[2]}</small></span><span class="cd">${r[3]}</span><span class="rf">${r[4]}</span><span class="tag soft ${r[5] === 'A' ? 'a' : 'n'}">${r[5] === 'A' ? 'A' : 'Not A'}</span></li>`).join('')}</ul>
  <div class="rec"><div class="big">${im(photo.sage)}<div class="lk2"></div><span class="tag n">Not A</span></div><div class="in"><p class="q">Coffee stain above the left cuff</p><p class="h">Sage sweater, size M. Shop and customer agree.</p><div class="mini">${[['sage'], ['sage', '50% 46%', 2.5], ['stain'], ['sage', '27% 36%', 3]].map(([k, at, z]) => `<span class="shot"${at ? ` style="--at:${at};--in:${z}"` : ''}>${im(photo[k] || photo.sage)}</span>`).join('')}</div><div class="ac"><button class="pb" type="button" tabindex="-1">Approve refund</button><button class="pb q2" type="button" tabindex="-1">Hold</button></div></div></div></div>`);
  host.append(n); const st = $$('.stk i', n), li = $$('.ls li', n), rec = $('.rec', n), [ap] = $$('.rec .pb', n);
  // s: { fill 0..1 the bar grows, rows 0..1, rec 0..1 the record opens beside the list (in the middle size the list makes room), press }
  const api = { el: n, draw({ fill = 1, rows = 1, rec: r = 0, press = 0 }) {
    const f = fill * 50; st.forEach((e, i) => { const k = clamp(f - i); put(e, '--k', k.toFixed(3)); });
    li.forEach((e, i) => { const k = clamp(rows * 2.2 - i * .3); show(e, k); put(e, 'transform', k < 1 ? `translateY(${((1 - k) * 18).toFixed(1)}px)` : 'none'); }); put(li[1], 'backgroundColor', r ? `rgba(230,234,232,${(.55 * r).toFixed(3)})` : 'transparent');
    put(n, '--r', r.toFixed(4)); show(rec, r ? 1 : 0); put(rec, 'transform', `translateX(${((1 - r) * 104).toFixed(2)}%)`); put(ap, 'transform', press ? `scale(${1 - .03 * press})` : 'none');
  } }; api.draw({}); return api;
}
