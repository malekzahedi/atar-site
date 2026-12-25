// A sequence of pictures for a scroll scene. The files arrive in rounds, resting pictures first, then ever finer steps, and stay
// packed in memory. Only the pictures around the current position are unpacked: 150 sharp ones need no more memory than twenty.
// fine(i): the resting pictures once more with all their detail, for sharp screens. In motion nobody sees the difference, at rest everybody does.
export const saver = !!navigator.connection?.saveData;                 // the visitor asked for less data: every eighth picture is enough
export function frames({ n, url, rest, fine, keep = 22, ready }) {
  const file = new Array(n), pic = new Map(), busy = new Set(), best = { file: {}, at: -1, im: null };
  const every = s => Array.from({ length: Math.ceil(n / s) }, (_, i) => i * s), extra = i => fine ? [~i] : [];      // ~i: the fine one of picture i
  let order = [...new Set([...rest, ...every(8), ...extra(rest[0]), ...(saver ? [] : [...every(4), ...rest.flatMap(extra), ...every(2), ...every(1)])])], at = rest[0], dir = 1, q = 0, old = false;

  const get1 = async i => { const r = await fetch(i < 0 ? fine(~i) : url(i, old)); if (!r.ok) throw Error(r.status); return r.blob(); };
  const load = async () => { while (q < order.length) { const i = order[q++]; try { const b = await get1(i); if (i < 0) { best.file[~i] = b; detail(); } else { file[i] = b; unpack(); } } catch { /* one picture less */ } } };
  // of the fine ones only the nearest is unpacked
  const detail = () => {
    const i = rest.reduce((a, b) => Math.abs(b - at) < Math.abs(a - at) ? b : a);
    if (i === best.at || !best.file[i]) return;
    best.at = i;
    createImageBitmap(best.file[i]).then(im => { if (best.at !== i) return im.close(); best.im?.close(); best.im = im; best.of = i; ready(); }, () => { delete best.file[i]; best.at = -1; });
  };

  // what the scene will need next: this place, further on in the direction of travel, a little behind
  const plan = () => { const l = []; for (let d = 0; d < n && l.length < keep - 3; d++) { const a = at + dir * d, b = at - dir * d; if (file[a]) l.push(a); if (d && (d < 7 || !l.length) && file[b]) l.push(b); } return l; };
  const unpack = () => {
    const l = plan(), i = busy.size < 3 ? l.find(k => !pic.has(k) && !busy.has(k)) : undefined;
    if (i === undefined) return;
    busy.add(i);
    createImageBitmap(file[i]).then(im => {
      const was = near(at); pic.set(i, im);
      if (pic.size > keep) { const p = new Set(plan()); for (const k of [...pic.keys()].sort((x, y) => Math.abs(y - at) - Math.abs(x - at))) { if (pic.size <= keep) break; if (!p.has(k)) { pic.get(k).close(); pic.delete(k); } } }
      if (near(at) !== was) ready();
    }, () => { file[i] = undefined; }).finally(() => { busy.delete(i); unpack(); });
    unpack();
  };
  const near = i => { for (let d = 0; d < n; d++) { const p = pic.get(i - d) || pic.get(i + d); if (p) return p; } };

  // the first picture also shows whether this browser reads the new format; if not, it gets the resting pictures in the old one
  (async () => {
    const i = order[q++];
    try { file[i] = await get1(i); (await createImageBitmap(file[i])).close(); } catch { old = true; order = [...rest]; q = 0; file.fill(undefined); }
    unpack(); for (let k = 0; k < 6; k++) load();
  })();
  return {
    at(i) { if (i !== at) { dir = i > at ? 1 : -1; at = i; } unpack(); if (fine) detail(); return near(i); },
    fine: i => best.im && best.of === i ? best.im : null,
  };
}
