// The counter app. draw(state) paints one exact moment; run(t) is the choreography of one return.
// Nothing keeps its own time, so a web page, a visitor's finger or a film frame can all drive it.
import { icon, qr } from '../js/icons.js';
import { clamp, lerp, seg, glide, pulse, put, show, make, $, $$ } from '../js/motion.js';

const CK = '<span class="ck"><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.6l3.900 3.900 8.300-8.700"/></svg></span>'.replace(/(\.\d)00/g, '$1');
export const ckHTML = CK;
export const tick = (n, k) => { put(n, '--k', k >= 1 ? '1' : clamp(k * 1.25).toFixed(3)); put(n, '--d', clamp(k * 1.7 - .7).toFixed(3)); };

export const ITEM = { ret: 'RET-1042', name: 'Oatmeal sweater', size: 'M', colour: 'Oatmeal', code: 'KNIT-01' };
// Where the inspection looks, as shares of the garment photo: middle x, middle y, and the side of the square that the magnifier shows there.
export const ZONES = { label: [.4936, .262, .13], front: [.5, .53, .15], back: [.5, .5, .15], cuffs: [.1845, .7145, .098], seams: [.33, .4, .13] };
// how far the magnifier wanders while it looks: from, to
const WAY = { front: [[-.09, -.1], [.08, .06]], back: [[.09, -.1], [-.08, .06]], cuffs: [[0, -.022], [0, 0]], seams: [[.004, -.04], [-.004, .014]] };
// The photos of the record: the whole garment from both sides, and two places from close by. shows = middle and side, file = the part of the garment photo (left, top, side) that the picture is
const WHOLE = [0, 0, 1];
export const SHOTS = { front: { shows: [.5, .503, .76], file: WHOLE }, back: { shows: [.5, .503, .76], file: WHOLE }, cuffs: { shows: [.1865, .7145, .115], file: [.0943, .6423, .1714] }, seams: { shows: [.33, .405, .13], file: [.2423, .3193, .1714] } };
const LABEL = [.4079, .1763, .1714];

const TITLES = {
  scan: ['Scan the code', 'It’s on the customer’s phone.'],
  match: ['Is this the right one?', 'Compared with the order.'],
  front: ['Check the front', 'Any stains, holes or marks?'], back: ['Now the back', 'Turn it over, same check.'],
  cuffs: ['Look at the cuffs', 'Loose threads show here first.'], seams: ['And the seams', 'Any open stitches?'],
  flag: ['Is this a stain?', 'Left sleeve, above the cuff.'],
  record: ['One record, both sides', 'Shop and customer see the same photos.'],
};
const ACTS = { scan: [null, 'Type it in'], match: ['Yes, it is', 'No, it’s different'], front: ['Looks good', 'Found something'], flag: ['Yes, a stain', 'No, it’s fine'], record: ['Give it a grade', 'Add a photo'] };
ACTS.back = ACTS.cuffs = ACTS.seams = ACTS.front;
const BODY = { scan: '', match: 'match', front: 'insp', back: 'insp', cuffs: 'insp', seams: 'insp', flag: 'flag', record: 'record' };
export const STEP = { scan: 0, match: 1, front: 2, back: 2, cuffs: 2, seams: 2, flag: 2, record: 3 };

const seam = '<svg viewBox="0 0 344 4" preserveAspectRatio="none">' + Array.from({ length: 25 }, (_, i) => `<rect x="${(i * 13.96).toFixed(2)}" y=".5" width="8.6" height="3" rx="1.5"/>`).join('') + '</svg>';

export function panelHTML(it, photo) {
  const row = (k, v, cd) => `<div class="rw"><span class="k">${k}</span><span class="v${cd ? ' cd' : ''}">${v}</span>${CK}</div>`;
  return `<div class="pn"><div class="top"><div class="sm" aria-hidden="true">${seam}<div>${seam}</div></div>
    <div class="ts">${Object.entries(TITLES).map(([k, [q, h]]) => `<div data-t="${k}"><p class="q">${q}</p><p class="h">${h}</p></div>`).join('')}</div>
    <div class="bs"><div data-b="match">${row('Size', it.size)}${row('Code', it.code, 1)}${row('Colour', it.colour)}</div>
      <div data-b="insp">${['Front', 'Back', 'Cuffs', 'Seams'].map(z => row(z, '')).join('')}</div>
      <div data-b="flag"><div class="crop"><img alt="" src="${photo.stain}"></div></div>
      <div data-b="record"><div class="who"><span class="av">${icon.shop()}</span><span><b>Parcel shop</b><small>Checked and photographed</small></span>${CK}</div><div class="who"><span class="av">${icon.person()}</span><span><b>Customer</b><small>Has the same record</small></span>${CK}</div></div></div></div>
    <div class="ac"><button class="pb" type="button" tabindex="-1"></button><button class="pb q2" type="button" tabindex="-1"></button></div></div>`;
}

// the white panel on its own (films use it next to real pictures)
export function panel(host, { item = ITEM, photo, width = 400, mini = false } = {}) {
  const M = mini ? { top: 42, gap: 14, foot: 14, two: 56, one: 56, pad: 10 } : { top: 58, gap: 24, foot: 24, two: 148, one: 70, pad: 12 };
  const n = make(panelHTML(item, photo)); host.append(n); put(n, 'width', width + 'px');
  const T = Object.fromEntries($$('[data-t]', n).map(x => [x.dataset.t, x])), B = Object.fromEntries($$('[data-b]', n).map(x => [x.dataset.b, x])), [p1, p2] = $$('.pb', n), sm = $('.sm>div', n), bs = $('.bs', n);
  for (const [b, i] of [[p1, 0], [p2, 1]]) b.innerHTML = [...new Set(Object.values(ACTS).map(a => a[i]).filter(Boolean))].map(s => `<span>${s}</span>`).join('') + '<i class="sh"></i>';
  const L = [p1, p2].map(b => Object.fromEntries($$('span', b).map(s => [s.textContent, s]))), th = {}, bh = { '': 0 };
  const rows = { match: $$('.ck', B.match), insp: $$('.ck', B.insp), record: $$('.ck', B.record) }, izone = $$('.rw', B.insp);
  // heights in the panel's own pixels, whatever zoom or scale it is shown in
  const measure = () => { const f = n.getBoundingClientRect().width / width || 1, h = x => x.getBoundingClientRect().height / f; for (const k in T) th[k] = h(T[k]); for (const k in B) bh[k] = h(B[k]); }; measure();
  const H = k => M.top + th[k] + (BODY[k] ? M.gap + bh[BODY[k]] : 0) + M.foot + (ACTS[k][0] ? M.two : M.one) + M.pad, act = (k, i) => i && mini && ACTS[k][0] ? null : ACTS[k][i];
  return {
    el: n, measure, primary: p1, second: p2, H, h: 0,
    // s: { a, b, k (a becomes b), match:[3], insp:[4], record:[2], zone, press:[p, q], step }
    draw(s) {
      const { a, b = a, k = 1 } = s, out = clamp(1 - k * 3.2), inn = b === a ? 1 : clamp(k * 1.9 - .5), kk = b === a ? 1 : k;
      for (const x in T) { const o = x === b ? inn : x === a ? out : 0; show(T[x], o); if (o) put(T[x], 'transform', x === b && inn < 1 ? `translateY(${((1 - inn) * 12).toFixed(2)}px)` : 'none'); }
      const A = BODY[a], C = BODY[b]; for (const x in B) show(B[x], A === C && x === C ? 1 : x === C ? inn : x === A ? out : 0);
      put(bs, 'transform', `translateY(${(M.top + lerp(th[a], th[b], kk) + M.gap).toFixed(2)}px)`);
      this.h = lerp(H(a), H(b), kk); put(n, 'height', this.h.toFixed(2) + 'px');
      for (const i of [0, 1]) { const from = act(a, i), to = act(b, i), N = i ? p2 : p1; for (const l in L[i]) show(L[i][l], from === to && l === to ? 1 : l === to ? inn : l === from ? out : 0); show(N, from && to ? 1 : to ? inn : from ? out : 0); }
      const red = lerp(a === 'flag' ? 1 : 0, b === 'flag' ? 1 : 0, kk); put(p1, 'backgroundColor', red ? `color-mix(in srgb, var(--thread) ${(red * 100).toFixed(1)}%, var(--forest))` : 'var(--forest)');
      (s.press || [0, 0]).forEach((v, i) => { const N = i ? p2 : p1; put(N, 'transform', v ? `scale(${(1 - .03 * v).toFixed(4)})` : 'none'); put(N.lastChild, 'opacity', (v * (i ? .1 : .3)).toFixed(3)); });
      for (const g in rows) if (s[g]) rows[g].forEach((c, i) => tick(c, s[g][i] || 0));
      if (s.insp) izone.forEach((r, i) => put(r, '--on', clamp(1 - Math.abs((s.zone ?? 0) - i)) || (s.insp[i] ? 1 : 0)));
      put(sm, 'clipPath', `inset(-1px ${(100 - clamp(s.step ?? 0) * 100).toFixed(2)}% -1px 0)`);
    },
  };
}

// four forms: the tablet, a smaller tablet with larger words (web page), the phone, and the bare screen that a small web page shows at nearly real size.
// scan: where the code is held (centre x, y, size, side it comes from)
const LAND = { w: 1194, h: 834, cx: 392, cy: 421, base: 900, lens: 250, side: 1, scan: [392, 421, 360, 1] }, MID = { w: 1000, h: 700, cx: 292, cy: 352, base: 730, lens: 196, side: 1, scan: [377, 352, 330, -1] }, PORT = { w: 390, h: 832, cx: 195, cy: 176, base: 430, lens: 140, side: 0, scan: [195, 236, 250, 1] };
export function counterApp(host, { photo, item = ITEM, form = 'tab', live = false } = {}) {
  const mini = form === 'mini', G = mini ? { w: 390, h: 520, cx: 195, cy: 110, base: 300, lens: 118, side: 0, scan: [195, 150, 200, 1] } : { tab: LAND, mid: MID }[form] || PORT, SH = [['front', 'Front'], ['back', 'Back'], ['cuffs', 'Cuffs'], ['seams', 'Seams']];
  const n = make(`<div class="dev ${G.side ? 'tab' + (form === 'mid' ? ' mid' : '') : mini ? 'bare' : 'pho app'}"><div class="scr">${G.side || mini ? '' : '<div class="isl"></div>'}<div class="stg"><div class="cam"><img alt="" src="${photo.front}"><img alt="" src="${photo.back}"></div><div class="veil"></div><div class="cust"></div><div class="lk"><div class="in">${[photo.front, photo.back, photo.label, photo.cuffs, photo.seams].map(x => `<img alt="" src="${x}">`).join('')}</div></div><p class="ai">${CK}<span></span></p>${SH.map(([k, t]) => `<div class="ph" data-s="${k}"><img alt="" src="${photo[k]}"><span>${t}</span></div>`).join('')}<div class="tag ret">${item.ret}</div></div><div class="vd"><p class="tx"></p><div class="gr"></div><img alt="" src="${photo.front}"></div><div class="tp"></div></div></div>`);
  host.append(n); const scr = $('.scr', n), cam = $('.cam', n), [im, imB] = $$('.cam img', n), lk = $('.lk', n), glass = $$('.lk img', n), veil = $('.veil', n), sh = $$('.ph', n), tag = $('.ret', n), vd = $('.vd', n), tp = $('.tp', n), cust = $('.cust', n), ai = $('.ai', n), aiT = $('span:last-child', ai);
  const pan = panel(scr, { item, photo, width: G.side ? 400 : 374, mini }); vd.before(pan.el); cust.innerHTML = `<div class="pcard">${qr()}</div>`;
  let verdict = '';
  // puts a picture that is the part [left, top, side] of the garment photo into a box, so that the point c of the photo lies in its middle; w = width of the whole photo at this size
  const lay = (q, f, c, w, bw, bh) => { put(q, 'width', (f[2] * w).toFixed(2) + 'px'); put(q, 'transform', `translate(${(bw / 2 - (c[0] - f[0]) * w).toFixed(2)}px,${(bh / 2 - (c[1] - f[1]) * w).toFixed(2)}px)`); };
  const api = {
    el: n, pan, G,
    // the bare screen takes the height it is given; the photo gets what the panel leaves
    fit(h) { G.h = h; put(n, 'height', h + 'px'); },
    draw(s) {
      pan.draw(s.panel); const free = G.h - 8 - pan.h; if (mini) { G.cy = 4 + (free - 42 * (s.room || 0)) / 2; G.base = free * 1.42; G.lens = clamp(free * .5, 84, 140); G.scan = [195, 4 + free / 2, Math.min(free * .84, 236), 1]; }
      // camera: centre u,v on the photo, zoom z
      const [u, v, z] = s.cam || [.5, .5, 1], S = G.base * z, X = G.cx - u * S, Y = G.cy + (s.dy || 0) - v * S; put(cam, 'transform', `translate(${X.toFixed(2)}px,${Y.toFixed(2)}px) scale(${(S / 900).toFixed(5)})`);
      const turn = s.turn || 0; show(im, turn < .5 ? 1 : 0); show(imB, turn < .5 ? 0 : 1); put(im, 'transform', turn && turn < 1 ? `rotateY(${(-180 * turn).toFixed(2)}deg)` : 'none'); put(imB, 'transform', turn && turn < 1 ? `rotateY(${(180 - 180 * turn).toFixed(2)}deg)` : 'none');
      show(cam, s.item ?? 1); show(veil, s.veil || 0);
      const [sx, sy, ss, dir] = G.scan, f = ss / 360, sq = q => { const e = ss * (1 - q / 9); return [sx - e / 2, sy + 3 * f - e / 2, e, e]; };
      // the frame: first around the customer's code, then a magnifier over the garment
      const m = s.look?.m && [...s.look.m], L = G.lens, lim = (mini ? free : G.h) - 6; if (m && mini && s.room) m[1] = Math.min(m[1], (lim - 47 - L / 2 - Y) / S);
      const over = c => [X + c[0] * S - L / 2, Y + c[1] * S - L / 2, L, L], R = m ? over(m) : s.look?.scan >= 0 ? sq(s.look.scan) : null;
      show(lk, s.look?.on ?? (R ? 1 : 0)); lk.classList.toggle('g', !!m);
      if (R) { put(lk, 'transform', `translate(${R[0].toFixed(2)}px,${R[1].toFixed(2)}px)`); put(lk, 'width', R[2].toFixed(2) + 'px'); put(lk, 'height', R[3].toFixed(2) + 'px'); put(lk, 'borderRadius', (R[2] * .24).toFixed(1) + 'px'); put(lk, '--lc', s.look.c || '#fff'); }
      if (m) [WHOLE, WHOLE, LABEL, SHOTS.cuffs.file, SHOTS.seams.file].forEach((p, i) => { const on = i < 2 ? (turn < .5) === !i : turn < .5 && m[0] - m[2] / 2 > p[0] && m[1] - m[2] / 2 > p[1] && m[0] + m[2] / 2 < p[0] + p[2] && m[1] + m[2] / 2 < p[1] + p[2]; show(glass[i], on ? 1 : 0); if (on) lay(glass[i], p, m, L / m[2], L, L); });
      show(cust, s.cust?.k || 0); if (s.cust?.k) put(cust, 'transform', `translate(${(sx + s.cust.x * dir * f).toFixed(1)}px,${(sy + s.cust.y * f).toFixed(1)}px) rotate(${((s.cust.r || 0) * dir).toFixed(2)}deg) scale(${f.toFixed(4)})`);
      // what the AI found, under the frame it looked at (inside it where there is no room)
      const w0 = R && s.ai?.k || 0; show(ai, w0); if (w0) { if (aiT.textContent !== s.ai.t) aiT.textContent = s.ai.t; const by = R[1] + R[3]; put(ai, 'transform', `translate(-50%,0) translate(${clamp(R[0] + R[2] / 2, mini ? 122 : 128, mini ? 268 : 456).toFixed(1)}px,${Math.min(by + (mini ? 8 : 14), lim - 40).toFixed(1)}px)`); put(ai.firstChild, '--k', '1'); put(ai.firstChild, '--d', clamp(s.ai.k * 1.4 - .4).toFixed(3)); }
      // the photos: born where the inspection looked, kept in the tray, laid out as the record
      const g = s.grid || 0, W = G.side ? G.w - 416 : 390, tH = G.side ? 82 : mini ? 38 : 52, pad = G.side ? 26 : mini ? 12 : 16, gp = G.side ? 10 : 6, gx = G.side ? 26 : 8, gw = (W - gx * 2 + (G.side ? 12 : 0) - gp) / 2, gh = G.side ? (G.h - 32 - gp) / 2 : mini ? (free - 16 - gp) / 2 : 91, gy = G.side ? 16 : mini ? 8 : 58;
      sh.forEach((e, i) => { const k = s.shots?.[i] || 0; show(e, k ? 1 : 0); if (!k) return; const o = SHOTS[e.dataset.s], c = o.shows, all = o.file === WHOLE, side = c[2] * S, from = all ? [X + c[0] * S - side / 2, Y + c[1] * S - side / 2, side, side] : over(ZONES[e.dataset.s]), tray = mini ? [pad, pad + i * (tH + 6), tH, tH] : [pad + i * (tH + 8), G.side ? G.h - pad - tH : 470 - tH, tH, tH], cell = [G.side ? 16 + (i % 2) * (gw + gp) : gx + (i % 2) * (gw + gp), gy + (i >> 1) * (gh + gp), gw, gh]; let r = from.map((x, j) => lerp(x, tray[j], k)); if (g) r = r.map((x, j) => lerp(x, cell[j], g)); put(e, 'transform', `translate(${r[0].toFixed(2)}px,${r[1].toFixed(2)}px)`); put(e, 'width', r[2].toFixed(2) + 'px'); put(e, 'height', r[3].toFixed(2) + 'px'); put(e, 'borderRadius', lerp(Math.min(r[2], r[3]) * .24, G.side ? 24 : mini ? 26 : 18, g).toFixed(1) + 'px');
        lay(e.firstChild, o.file, all && mini ? [c[0] - .2 * g, c[1]] : c, Math[all ? 'min' : 'max'](r[2], r[3]) / c[2], r[2], r[3]); show(e.lastChild, clamp(g * 2 - 1)); });
      show(tag, s.tag ?? 1); put(tag, 'transform', (s.tag ?? 1) < 1 ? `scale(${lerp(.8, 1, s.tag).toFixed(3)})` : 'none');
      show(pan.el, s.pk ?? 1); if ((s.pk ?? 1) < 1) put(pan.el, 'transform', `translateY(${((1 - s.pk) * 40).toFixed(1)}px)`); else put(pan.el, 'transform', 'none');
      // the verdict grows out of the button that was pressed
      const w = s.verdict?.k || 0; show(vd, w ? 1 : 0); if (w) { const g2 = s.verdict.grade; if (verdict !== g2) { verdict = g2; vd.className = 'vd ' + (g2 === 'A' ? 'a' : 'n'); $('.gr', vd).textContent = g2 === 'A' ? 'A' : 'Not A'; $('.tx', vd).innerHTML = g2 === 'A' ? 'Ready to sell<small>Goes in the green tote</small>' : 'Needs a closer look<small>Goes in the red tote</small>'; }
        const B = G.side ? [G.h - 16 - 12 - 148, 16 + 12, 16 + 12 + 78, G.w - 16 - 400 + 12] : mini ? [G.h - 74, 18, 18, 18] : [G.h - 8 - 12 - 148, 20, 8 + 12 + 78, 20], c = B.map(x => (x * (1 - w)).toFixed(2) + 'px').join(' '); put(vd, 'clipPath', w >= 1 ? 'none' : `inset(${c} round ${lerp(18, G.side || mini ? 38 : 54, w).toFixed(1)}px)`);
        const q = s.verdict.t ?? 1; show($('.tx', vd), q); show($('.gr', vd), q); put($('.gr', vd), 'transform', `translateY(${((1 - q) * 60).toFixed(1)}px)`); const im2 = vd.lastChild; show(im2, q); put(im2, 'transform', `translateY(${((1 - q) * 34).toFixed(1)}px)`); }
      const t = s.touch; show(tp, t?.k || 0); if (t?.k) { const r = t.b ? [G.side ? G.w - 216 : G.w / 2, mini ? G.h - 46 : G.h - (G.side ? 28 : 20) - (t.b === 1 ? 113 : 35)] : [t.x, t.y]; put(tp, 'transform', `translate(${r[0]}px,${r[1]}px) scale(${(1.15 - .25 * (t.p || 0)).toFixed(3)})`); }
    },
  };
  api.draw(run(0)); return api;
}

// ---- one return, start to finish. Times in seconds; EV are the moments a finger acts (a visitor's click jumps there). ----
export const EV = { scan: 0, read: 1.7, match: 2.6, yes: 6.3, front: 6.7, okFront: 8.3, back: 8.7, okBack: 10.5, cuffs: 10.9, okCuffs: 12.7, seams: 13.1, okSeams: 14.7, record: 15.2, shop: 16.4, cust: 17.9, grade: 19.4, end: 23 };
const cams = [[0, [.5, .5, 1]], [EV.match + .1, [.4936, .37, 1.3]], [4.55, [.5, .5, 1]], [EV.front, [.5, .5, 1.08]], [EV.cuffs, [.263, .7, 1.4]], [EV.seams, [.37, .43, 1.4]], [EV.record, [.5, .5, 1]]];
const track = (list, t, d, f = glide) => { let v = list[0][1]; for (let i = 1; i < list.length; i++) { const k = f((t - list[i][0]) / d); if (k <= 0) break; v = v.map((x, j) => lerp(x, list[i][1][j], k)); } return v; };
export function run(t, { grade = 'A' } = {}) {
  const E = EV, order = [['scan', E.scan], ['match', E.match], ['front', E.front], ['back', E.back], ['cuffs', E.cuffs], ['seams', E.seams], ['record', E.record]]; let i = 0; while (i < order.length - 1 && t >= order[i + 1][1]) i++;
  const b = order[i][0], a = order[Math.max(0, i - 1)][0], k = i ? seg(t, order[i][1], .62) : 1, sw = (at, on = 1) => clamp((t - at) / .28) * on;
  const press = [E.yes, E.okFront, E.okBack, E.okCuffs, E.okSeams, E.grade], p = press.reduce((m, x) => Math.max(m, pulse(t, x - .12)), 0);
  const near = press.reduce((m, x) => { const d = t - x; return Math.max(m, d < -.55 || d > .4 ? 0 : d < -.25 ? (d + .55) / .3 : d < .12 ? 1 : 1 - (d - .12) / .28); }, 0);
  // the look frame
  let look; const P = 'var(--pass)', mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), spot = (z, k) => { const c = ZONES[z], w = WAY[z]; return [c[0] + lerp(w[0][0], w[1][0], k), c[1] + lerp(w[0][1], w[1][1], k), c[2]]; };
  if (t < E.match) { const q = seg(t, E.read, .5); look = { scan: q, c: t > E.read ? P : 'var(--ink)', on: 1 - seg(t, 2.35, .3) }; }
  else if (t < E.front) look = { m: mix(ZONES.label, ZONES.front, seg(t, 4.55, .9, glide)), on: seg(t, 2.95, .3) * (1 - seg(t, E.yes + .1, .3)) };
  else if (t < E.record) {
    const zs = [['front', E.front], ['back', E.back], ['cuffs', E.cuffs], ['seams', E.seams]]; let j = 0; while (j < 3 && t >= zs[j + 1][1]) j++;
    const here = spot(zs[j][0], glide((t - zs[j][1] - .35) / .95)), turning = x => seg(t, x - .04, .16) * (1 - seg(t, x + .56, .3));      // while the garment is turned over nobody looks closer
    look = { m: j ? mix(spot(zs[j - 1][0], 1), here, seg(t, zs[j][1], .8, glide)) : here, on: seg(t, E.front + .1, .4) * (1 - turning(E.back)) * (1 - turning(E.cuffs)) * (1 - seg(t, E.okSeams + .1, .35)) };
  }
  // at every check the AI has looked before the hand decides
  const F = [[E.front, E.okFront, 'AI found no marks'], [E.back, E.okBack, 'AI found no marks'], [E.cuffs, E.okCuffs, 'AI found no loose threads'], [E.seams, E.okSeams, 'AI found no open stitches']].find(([a0, b0]) => t > a0 && t < b0 + .3), ai = F ? { k: seg(t, F[1] - .95, .4) * (1 - seg(t, F[1] + .02, .2)), t: F[2] } : null;
  const cx = lerp(300, 0, seg(t, .25, .95)), leave = seg(t, 2.3, .55, x => glide(x));
  return {
    cam: track(cams, t, .95), room: seg(t, E.front, .8, glide) * (1 - seg(t, E.record, .6, glide)), turn: seg(t, E.back, .8, glide) * (1 - seg(t, E.cuffs - .05, .7, glide)), item: seg(t, 2.35, .5) * (1 - seg(t, E.record + .1, .6)), look, ai,
    cust: { k: t < 3 ? 1 - leave : 0, x: cx - leave * 60, y: lerp(70, 0, seg(t, .25, .95)) - leave * 10, r: lerp(14, -3, seg(t, .25, 1.1)) },
    shots: [E.okFront, E.okBack, E.okCuffs, E.okSeams].map(x => seg(t, x + .04, .62)), grid: seg(t, E.record + .05, .85),
    tag: seg(t, E.read + .1, .5), panel: { a, b, k, match: [sw(3.55), sw(3.95), sw(5.45)], insp: [sw(E.okFront), sw(E.okBack), sw(E.okCuffs), sw(E.okSeams)], record: [sw(E.shop), sw(E.cust)], zone: t < E.back ? 0 : t < E.cuffs ? seg(t, E.back, .4) : t < E.seams ? 1 + seg(t, E.cuffs, .4) : 2 + seg(t, E.seams, .4), press: [p, 0], step: lerp(0, .2, seg(t, E.read, .6)) + .2 * seg(t, E.yes, .6) + .1 * [E.okFront, E.okBack, E.okCuffs, E.okSeams].reduce((m, x) => m + seg(t, x, .6), 0) + .1 * (seg(t, E.shop, .6) + seg(t, E.cust, .6)) },
    verdict: { k: seg(t, E.grade + .08, .8), t: seg(t, E.grade + .34, .8), grade }, touch: { k: near, b: 1, p },
  };
}
