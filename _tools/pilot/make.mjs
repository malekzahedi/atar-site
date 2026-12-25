#!/usr/bin/env node
// Prints _tools/pilot/pilot.html to atar-pilot-overview.pdf:  node _tools/pilot/make.mjs [other output]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { launch, sleep } from '../cdp.mjs'; import { serve } from '../serve.mjs';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = process.argv[2] || path.join(R, 'atar-pilot-overview.pdf'), { srv, port } = await serve(0), b = await launch({ fresh: true });
try { const p = await b.page({ w: 794, h: 1123, dpr: 1 }); await p.go(`http://127.0.0.1:${port}/_tools/pilot/pilot.html`); await p.ev('document.fonts.ready.then(()=>1)'); await sleep(400);
  const over = await p.ev(`JSON.stringify([...document.querySelectorAll('.page')].map(s=>[s.scrollHeight-s.clientHeight,s.scrollWidth-s.clientWidth]))`); console.log('overflow', over);
  const r = await p.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true, generateDocumentOutline: false }); fs.writeFileSync(out, Buffer.from(r.data, 'base64')); console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB');
} finally { await b.close(); srv.close(); srv.closeAllConnections?.(); }
