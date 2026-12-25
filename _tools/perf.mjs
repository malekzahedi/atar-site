#!/usr/bin/env node
// Speed test, about half a minute:  node _tools/perf.mjs [--path /] [--only load|scroll]
//   load    first visit without cache: a phone on slow 4G with a slow processor, and a laptop on cable
//   scroll  the whole page at reading speed: time between pictures, and how long our own code needs for one picture
import { launch, sleep, shared, NET } from './cdp.mjs';
import { serve } from './serve.mjs';

const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const path = arg('path', '/'), only = arg('only', ''), s = shared() ? { port: shared().port } : await serve(0), b = await launch();
const U = `http://127.0.0.1:${s.port}${path}`, r1 = v => Math.round(v * 10) / 10;
const WATCH = `window.__v={cls:0,lcp:0,fcp:0,tbt:0,el:'',shift:[]};
new PerformanceObserver(l=>{for(const e of l.getEntries()){__v.lcp=e.startTime;__v.el=(e.element?.tagName||'')+' '+(e.url||e.element?.textContent||'').slice(-46)}}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')__v.fcp=e.startTime}).observe({type:'paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput){__v.cls+=e.value;__v.shift.push(e.value.toFixed(4)+' '+e.sources.map(x=>x.node?.className||x.node?.nodeName).join(','))}}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__v.tbt+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});
const R=requestAnimationFrame;window.__c=[];window.requestAnimationFrame=f=>R(t=>{const x=performance.now();f(t);__c.push(performance.now()-x)});`;

async function load(name, o) {
  const p = await b.page(o); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  await p.go(U, { idle: 900, max: 25000 }); await sleep(500);
  const v = await p.ev('__v'), q = [...p.reqs.values()], kb = f => Math.round(q.filter(f).reduce((n, x) => n + (x.size || 0), 0) / 1024);
  console.log(`\n${name}\n  first picture ${Math.round(v.fcp)} ms   largest ${Math.round(v.lcp)} ms (${v.el.trim()})   blocked ${Math.round(v.tbt)} ms   layout shift ${v.cls.toFixed(3)}${v.shift.length ? '  ' + v.shift.slice(0, 3).join(' | ') : ''}`);
  console.log(`  ${q.length} requests, ${kb(() => 1)} KB: script ${kb(x => x.type === 'Script')}, style ${kb(x => x.type === 'Stylesheet')}, font ${kb(x => x.type === 'Font')}, pictures ${kb(x => x.type === 'Image')}, film ${kb(x => x.type === 'Media')}, other ${kb(x => /Fetch|XHR|Document/.test(x.type))}`);
  const slow = q.filter(x => x.size > 60000).sort((x, y) => y.size - x.size).slice(0, 5).map(x => `${x.url.split('/').pop()} ${Math.round(x.size / 1024)}`); if (slow.length) console.log('  biggest: ' + slow.join(', '));
}
async function scroll(name, o) {
  const p = await b.page(o); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH }); await p.go(U);
  // once through quickly, so that every scene is loaded; then the measured run
  const H = await p.ev('document.documentElement.scrollHeight-innerHeight'); for (let y = 0; y <= H; y += o.h) { await p.ev(`scrollTo({top:${y},behavior:'instant'})`); await sleep(110); } await sleep(1500);
  const res = await p.ev(`(async()=>{const S=[...document.querySelectorAll('main>*')].map(e=>({n:e.id||e.className.split(' ')[0],a:e.getBoundingClientRect().top+scrollY,d:[],c:[]})),H=document.documentElement.scrollHeight-innerHeight;
    scrollTo({top:0,behavior:'instant'});await new Promise(r=>setTimeout(r,300));__c.length=0;let last=performance.now(),y=0;const v=innerHeight*${o.v || 1.5};
    await new Promise(done=>{const f=now=>{const dt=now-last;last=now;const s=[...S].reverse().find(q=>q.a<=y+innerHeight*.5)||S[0];s.d.push(dt);s.c.push(__c.splice(0).reduce((m,x)=>m+x,0));y+=v*Math.min(dt,50)/1000;scrollTo({top:y,behavior:'instant'});y>=H?done():R(f)};R(f)});
    const pc=(l,q)=>{l=[...l].sort((a,b)=>a-b);return l[Math.min(l.length-1,Math.floor(l.length*q))]||0};
    return S.filter(s=>s.d.length>5).map(s=>({n:s.n,k:s.d.length,p50:pc(s.d,.5),p95:pc(s.d,.95),max:Math.max(...s.d),late:s.d.filter(x=>x>25).length,c50:pc(s.c,.5),c95:pc(s.c,.95),cm:Math.max(...s.c)}))})()`);
  console.log(`\n${name}\n  section        pictures  late   between, middle / 95 % / worst     our code, middle / 95 % / worst (ms)`);
  for (const q of res) console.log(`  ${q.n.padEnd(14)} ${String(q.k).padStart(6)} ${String(q.late).padStart(6)}   ${[q.p50, q.p95, q.max].map(r1).join(' / ').padEnd(28)}     ${[q.c50, q.c95, q.cm].map(r1).join(' / ')}`);
}
try {
  if (only !== 'scroll') await Promise.all([load('Phone, slow 4G, processor 4 times slower', { w: 390, h: 844, dpr: 3, phone: true, net: NET.slow4g, cpu: 4 }), load('Laptop, cable', { w: 1440, h: 900, dpr: 2, net: NET.cable })]);
  if (only !== 'load') { await scroll('Scrolling, laptop with a sharp screen', { w: 1440, h: 900, dpr: 2 }); await scroll('Scrolling, phone, processor 4 times slower', { w: 390, h: 844, dpr: 3, phone: true, cpu: 4 }); }
} finally { await b.close(); s.srv?.close(); }
