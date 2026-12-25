#!/usr/bin/env node
// Preview server for the website:  node _tools/serve.mjs [port]   then open http://127.0.0.1:4180/
// Serves like GitHub Pages does (gzip, ranges for video), but never caches.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.vtt': 'text/vtt', '.bin': 'application/octet-stream' };
export function serve(port = 0, root = ROOT) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, path.normalize(p));
    if (!f.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
      const type = MIME[path.extname(f)] || 'application/octet-stream', h = { 'content-type': type, 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
      const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (r) { const a = r[1] ? +r[1] : st.size - +r[2], b = r[1] && r[2] ? Math.min(+r[2], st.size - 1) : st.size - 1; res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
      if (/text|javascript|json|xml|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, { ...h, 'content-encoding': 'gzip' }); return fs.createReadStream(f).pipe(zlib.createGzip()).pipe(res); }
      res.writeHead(200, { ...h, 'content-length': st.size }); fs.createReadStream(f).pipe(res);
    });
  });
  return new Promise((ok, no) => { srv.on('error', no); srv.listen(port, '127.0.0.1', () => ok({ srv, port: srv.address().port })); });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const { port } = await serve(+process.argv[2] || 4180); console.log(`http://127.0.0.1:${port}/`); }
