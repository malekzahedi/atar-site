#!/usr/bin/env node
// Screenshots of the site, small and quick.
//   node _tools/shot.mjs --path /kit.html --size 1440x900 --at 0,900,1800 --out /tmp/k      -> /tmp/k_0.jpg …
//   --size may be repeated by commas (1440x900,390x844p  p = phone)  --dpr 2 (also look at laptops this way, most are sharp)  --full  --eval "js"  --wait 500  --reduce  --clip x,y,w,h  --sheet (one contact sheet)
//   --at accepts scroll positions in px, or "#id" / "#id+0.5" (section id plus a share of its scroll length)
import { execFileSync } from 'node:child_process';
import { launch, sleep, shared } from './cdp.mjs'; import { serve } from './serve.mjs';
const a = process.argv.slice(2), o = { path: '/', size: '1440x900', at: '0', out: '/tmp/shot', dpr: '', wait: '350' };   // phones: density 2, like the real ones
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (['full', 'reduce', 'sheet', 'nojs', 'dark'].includes(k)) o[k] = true; else o[k] = a[++i]; }
const { srv, port } = o.port ? { port: o.port } : shared() ? { port: shared().port } : await serve(0), b = await launch(), files = [];
try {
  await Promise.all(o.size.split(',').map(async sz => {
    const phone = sz.endsWith('p'), [w, h] = sz.replace('p', '').split('x').map(Number), p = await b.page({ w, h, dpr: +o.dpr || (phone ? 2 : 1), phone, reduce: o.reduce, dark: o.dark, js: !o.nojs });
    await p.go(`http://127.0.0.1:${port}${o.path}`); if (o.eval) { await p.ev(o.eval); }
    for (const at of o.at.split(',')) {
      const y = /^\d+$/.test(at) ? +at : await p.ev(`(()=>{const [q,k]=${JSON.stringify(at)}.split('+');const e=document.querySelector(q);if(!e)return 0;const r=e.getBoundingClientRect();return Math.round(r.top+scrollY+(k?Math.max(0,r.height-innerHeight)*(+k):0))})()`);
      if (!o.nojs) await p.ev(`window.scrollTo({top:${y},behavior:'instant'})`); await sleep(+o.wait);
      const f = `${o.out}_${sz}_${at.replace(/[^\w.+-]/g, '')}.jpg`; await p.shot(f, { full: !!o.full, clip: o.clip?.split(',').map(Number) }); files.push([sz, f]);
    }
    if (p.logs.length) console.log(sz, 'console:', [...new Set(p.logs)].slice(0, 6).join('\n   '));
  }));
} finally { await b.close(); srv?.close(); srv?.closeAllConnections?.(); }
if (o.sheet) { const by = {}; for (const [s, f] of files) (by[s] ||= []).push(f); for (const s in by) { const n = by[s].length, cols = Math.min(+(o.cols || 4), n), out = `${o.out}_${s}_sheet.jpg`, W = +(o.tw || 460); execFileSync('ffmpeg', ['-v', 'error', '-y', ...by[s].flatMap(f => ['-i', f]), '-filter_complex', by[s].map((_, i) => `[${i}]scale=${W}:-2[v${i}]`).join(';') + ';' + (n > 1 ? by[s].map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${n}:fill=gray:layout=${by[s].map((_, i) => { const c = i % cols, r = Math.floor(i / cols); return `${c ? Array.from({ length: c }, (_, k) => 'w' + k).join('+') : 0}_${r ? Array.from({ length: r }, (_, k) => 'h' + k * cols).join('+') : 0}`; }).join('|')}` : '[v0]null'), '-q:v', '4', out]); console.log(out); } } else console.log(files.map(f => f[1]).join('\n'));
