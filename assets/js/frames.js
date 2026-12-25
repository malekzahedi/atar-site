// A sequence of pictures for a scroll scene. The files arrive in rounds, resting pictures first, then ever finer steps, and stay
// packed in memory. Only the pictures around the current position are unpacked: 150 sharp ones need no more memory than twenty.
// fine(i): the resting pictures once more with all their detail, for sharp screens. In motion nobody sees the difference, at rest everybody does.
export const saver = !!navigator.connection?.saveData;                 // the visitor asked for less data: every eighth picture is enough
// a request that hangs is given up after ten seconds, so it never holds up the others
const get = async (src, test) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
  try { const r = await fetch(src, { signal: c.signal }); if (!r.ok) throw Error(r.status); const b = await r.blob(); if (test) (await createImageBitmap(b)).close(); return b; } finally { clearTimeout(t); }
};
// can this browser read the new format? A picture of two by two dots in the file itself answers that
let reads; const modern = () => reads ||= fetch('data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAcAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAkbWRhdAoJAgAABUAxq+QBMg8QAJeAEECCAAAQAPrrk60=').then(r => r.blob()).then(createImageBitmap).then(() => true, () => false);

export function frames({ n, url, rest, fine, keep = 22, ready }) {
  const file = new Array(n), pic = new Map(), busy = new Set(), best = { file: {}, at: -1, im: null };
  const every = s => Array.from({ length: Math.ceil(n / s) }, (_, i) => i * s), extra = i => fine ? [~i] : [];      // ~i: the fine one of picture i
  const order = [...new Set([...every(8), ...extra(rest[0]), ...(saver ? [] : [...every(4), ...rest.flatMap(extra), ...every(2), ...every(1)])])].filter(i => !rest.includes(i));
  const part = Array.from({ length: n }, (_, i) => rest.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a));   // the chapter a picture belongs to
  let at = rest[0], dir = 1, q = 0;

  const load = async () => { while (q < order.length) { const i = order[q++]; try { const b = await get(i < 0 ? fine(~i) : url(i, false)); if (i < 0) { best.file[~i] = b; detail(); } else { file[i] = b; unpack(); } } catch { /* one picture less */ } } };
  // the resting pictures carry the story: each one is fetched by itself, checked, and if need be fetched again in the old format
  const resting = async (i, old) => { try { file[i] = await get(url(i, old), true); } catch { try { file[i] = await get(url(i, true), true); } catch { /* the nearest one of its chapter stands in */ } } unpack(); };
  // of the fine ones only the nearest is unpacked
  const detail = () => {
    const i = part[at];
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
  // never a picture from another chapter while its own has one
  const near = i => { let far; for (let d = 0; d < n; d++) for (const k of d ? [i - d, i + d] : [i]) { const p = pic.get(k); if (!p) continue; if (part[k] === part[i]) return p; far ||= p; } return far; };

  modern().then(ok => { for (const i of rest) resting(i, !ok); if (ok) for (let k = 0; k < 6; k++) load(); });
  return {
    at(i) { if (i !== at) { dir = i > at ? 1 : -1; at = i; } unpack(); if (fine) detail(); return near(i); },
    fine: i => best.im && best.of === i ? best.im : null,
  };
}
