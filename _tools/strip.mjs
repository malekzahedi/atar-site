#!/usr/bin/env node
// Contact sheet of a scroll scene, positions in screens from the top of the section:
//   node _tools/strip.mjs --id problem --at 0,.7,1.2 --size 1440x900 --out /tmp/look/x.jpg
//   --from 0 --to 7 --n 12 instead of --at; size ending in p = phone; --reduce 1 = reduced motion
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { launch, sleep, shared } from './cdp.mjs';
import { serve } from './serve.mjs';

const a = process.argv.slice(2), o = { path: '/index.html', id: 'problem', from: '0', to: '7', n: '12', size: '1440x900', out: '/tmp/look/strip.jpg', cols: '4', tw: '480', wait: '260', dpr: '1' };
for (let i = 0; i < a.length; i += 2) o[a[i].slice(2)] = a[i + 1];
const s = shared() ? { port: shared().port } : await serve(0), b = await launch(), phone = o.size.endsWith('p'), [w, h] = o.size.replace('p', '').split('x').map(Number), files = [];
const dir = `${o.out.replace(/\.\w+$/, '')}_strip`;                 // one folder per output, so runs can go side by side
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.page({ w, h, dpr: +o.dpr, phone, reduce: !!o.reduce });
  await p.go(`http://127.0.0.1:${s.port}${o.path}`);
  const pos = o.at ? o.at.split(',').map(Number) : Array.from({ length: +o.n }, (_, i) => +o.from + (o.to - o.from) * i / (o.n - 1));
  const top = () => p.ev(`(()=>{const e=document.getElementById(${JSON.stringify(o.id)});return Math.round(e.getBoundingClientRect().top+scrollY)})()`);
  await p.ev(`scrollTo({top:${await top()},behavior:'instant'})`);
  await sleep(700);
  for (const [i, y] of pos.entries()) {
    await p.ev(`scrollTo({top:${Math.round(await top() + y * h)},behavior:'instant'})`);
    await sleep(+o.wait);
    const f = `${dir}/${i}.jpg`;
    await p.shot(f, { quality: 85 });
    files.push(f);
  }
  const bad = [...new Set(p.logs)].filter(x => !/404/.test(x));
  if (bad.length) console.log(bad.slice(0, 6).join('\n'));
} finally { await b.close(); s.srv?.close(); }
const n = files.length, c = Math.min(+o.cols, n), sum = (k, l, m = 1) => k ? Array.from({ length: k }, (_, i) => l + i * m).join('+') : '0';
const lay = files.map((_, i) => `${sum(i % c, 'w').replace(/w(\d+)/g, 'w$1')}_${sum(Math.floor(i / c), 'h').replace(/h(\d+)/g, (_, k) => 'h' + k * c)}`).join('|');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${o.tw}:-2[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + (n > 1 ? `xstack=inputs=${n}:fill=white:layout=${lay}` : 'null'), '-q:v', '4', o.out]);
console.log(o.out);
