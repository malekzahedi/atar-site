#!/usr/bin/env node
// Contact sheet of a playing scene at given seconds:  node _tools/play.mjs --id how-it-works --t 1,3,5 --size 1440x900 --out /tmp/look/how.jpg
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import { launch, sleep, shared } from './cdp.mjs';
const a = process.argv.slice(2), o = { id: 'how-it-works', t: '1,3,5', size: '1440x900', out: '/tmp/look/play.jpg', cols: '4', tw: '480', y: '0' }; for (let i = 0; i < a.length; i += 2) o[a[i].slice(2)] = a[i + 1];
const b = await launch(), phone = o.size.endsWith('p'), [w, h] = o.size.replace('p', '').split('x').map(Number), dir = `/tmp/look/play_${o.id}`, files = []; fs.mkdirSync(dir, { recursive: true });
try { const p = await b.page({ w, h, phone }); await p.go(`http://127.0.0.1:${shared().port}/index.html`);
  await p.ev(`(async()=>{const e=document.getElementById('${o.id}');scrollTo({top:e.getBoundingClientRect().top+scrollY+${+o.y},behavior:'instant'});const m=await import('/assets/js/scenes/'+e.dataset.scene+'.js');for(let i=0;i<80&&!e.querySelector('.filmpill');i++)await new Promise(r=>setTimeout(r,50));e.scrollIntoView({behavior:'instant'});scrollBy({top:${+o.y},behavior:'instant'})})()`); await sleep(400); await p.ev(`document.querySelector('#${o.id} .pp[aria-label=Pause]')?.click()`);
  for (const [i, t] of o.t.split(',').entries()) { await p.ev(`window.__seek&&window.__seek(${t})`); await sleep(160); const f = `${dir}/${i}.jpg`; await p.shot(f, { quality: 85 }); files.push(f); }
  if (p.logs.length) console.log([...new Set(p.logs)].filter(x => !/404/.test(x)).slice(0, 5).join('\n')); } finally { await b.close(); }
const n = files.length, c = Math.min(+o.cols, n), sum = (k, l) => k ? Array.from({ length: k }, (_, i) => l(i)).join('+') : '0';
execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${o.tw}:-2[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + (n > 1 ? `xstack=inputs=${n}:fill=white:layout=${files.map((_, i) => `${sum(i % c, k => 'w' + k)}_${sum(Math.floor(i / c), k => 'h' + k * c)}`).join('|')}` : 'null'), '-q:v', '4', o.out]); console.log(o.out);
