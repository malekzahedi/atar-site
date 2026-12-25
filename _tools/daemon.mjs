#!/usr/bin/env node
// One shared headless Chrome plus preview server for all tools and testers:  node _tools/daemon.mjs   (leave it running)
// The tools find it through /tmp/atar_chrome.json and only open tabs of their own. Without it they start their own Chrome.
import fs from 'node:fs'; import { launch, sleep } from './cdp.mjs'; import { serve } from './serve.mjs';
const F = '/tmp/atar_chrome.json', { srv, port } = await serve(4180).catch(() => serve(0)), b = await launch({ fresh: true });
fs.writeFileSync(F, JSON.stringify({ ws: b.ws, port, pid: process.pid })); console.log(`site http://127.0.0.1:${port}/  chrome ${b.ws}`);
const end = async () => { try { fs.unlinkSync(F); } catch {} await b.close(); srv.close(); process.exit(0); };
process.on('SIGINT', end); process.on('SIGTERM', end); for (;;) await sleep(1e6);
