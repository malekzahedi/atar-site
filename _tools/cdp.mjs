// A private headless Chrome over the DevTools protocol. No dependencies.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHARED = '/tmp/atar_chrome.json';
export function shared() { try { const d = JSON.parse(fs.readFileSync(SHARED, 'utf8')); process.kill(d.pid, 0); return d; } catch { return null; } }
export async function launch({ flags = [], fresh = false } = {}) {
  const sh = !fresh && !flags.length && shared(); if (sh) return connect(sh.ws, null, null);
  const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atar-site-'));
  const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${tmp}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--use-mock-keychain', '--password-store=basic', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--use-angle=metal', '--ignore-gpu-blocklist', ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = await new Promise((ok, no) => { let s = ''; const t = setTimeout(() => no(Error('Chrome did not start ' + s.slice(-400))), 45000); chrome.stderr.on('data', d => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) { clearTimeout(t); ok(m[0]); } }); chrome.on('exit', c => no(Error('Chrome exited ' + c))); });
  return connect(ws, chrome, tmp);
}
async function connect(ws, chrome, tmp) {
  const sock = new WebSocket(ws); await new Promise((ok, no) => { sock.onopen = ok; sock.onerror = no; });
  let id = 0; const wait = new Map(), subs = new Set();
  sock.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.no(Error(w.method + ': ' + d.error.message)) : w.ok(d.result); } else for (const f of subs) f(d); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; wait.set(i, { ok, no, method }); sock.send(JSON.stringify({ id: i, method, params, sessionId })); });
  let ctx; if (!chrome) ctx = (await send('Target.createBrowserContext', { disposeOnDetach: true })).browserContextId;
  const close = async () => { if (!chrome) { try { await send('Target.disposeBrowserContext', { browserContextId: ctx }); } catch {} sock.close(); return; } try { await Promise.race([send('Browser.close'), sleep(1500)]); } catch {} if (chrome.exitCode === null) chrome.kill('SIGTERM'); await Promise.race([new Promise(r => chrome.once('exit', r)), sleep(2500)]); if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill('SIGKILL'); for (let i = 0; i < 5; i++) try { fs.rmSync(tmp, { recursive: true, force: true }); break; } catch { await sleep(200); } };
  async function page({ w = 1440, h = 900, dpr = 1, phone = false, reduce = false, dark = false, js = true, net = null, cpu = 1 } = {}) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true, ...(ctx ? { browserContextId: ctx } : {}) }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true }), logs = [], reqs = new Map();
    const on = d => { if (d.sessionId !== s) return;
      if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
      if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(d.params.type.toUpperCase() + ' ' + d.params.args.map(x => x.value ?? x.description).join(' '));
      if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') logs.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
      if (d.method === 'Network.requestWillBeSent') reqs.set(d.params.requestId, { url: d.params.request.url, t0: d.params.timestamp, type: d.params.type });
      if (d.method === 'Network.responseReceived') Object.assign(reqs.get(d.params.requestId) || {}, { status: d.params.response.status });
      if (d.method === 'Network.loadingFinished') Object.assign(reqs.get(d.params.requestId) || {}, { size: d.params.encodedDataLength, t1: d.params.timestamp }); };
    subs.add(on);
    await send('Page.enable', {}, s); await send('Runtime.enable', {}, s); await send('Log.enable', {}, s); await send('Network.enable', {}, s); await send('Network.setCacheDisabled', { cacheDisabled: true }, s);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: phone, screenWidth: w, screenHeight: h }, s);
    if (phone) { await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, s); await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1' }, s); }
    await send('Emulation.setFocusEmulationEnabled', { enabled: true }, s);
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] }, s);
    if (!js) await send('Emulation.setScriptExecutionDisabled', { value: true }, s);
    if (cpu > 1) await send('Emulation.setCPUThrottlingRate', { rate: cpu }, s);
    if (net) await send('Network.emulateNetworkConditions', { offline: false, latency: net.rtt, downloadThroughput: net.down * 1024 / 8, uploadThroughput: (net.up || net.down / 3) * 1024 / 8 }, s);
    const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }, s); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const go = async (url, { idle = 350, max = 15000 } = {}) => { const loaded = new Promise(r => { const f = d => { if (d.sessionId === s && d.method === 'Page.loadEventFired') { subs.delete(f); r(); } }; subs.add(f); }); await send('Page.navigate', { url }, s); let tm; await Promise.race([loaded, new Promise(r => { tm = setTimeout(r, max); })]); clearTimeout(tm); const t = Date.now(); let last = -1, since = Date.now(); while (Date.now() - t < max) { const n = [...reqs.values()].filter(q => !q.t1 && !q.url.startsWith('data:') && q.type !== 'Media').length + reqs.size * 1e4; if (n !== last) { last = n; since = Date.now(); } if (Date.now() - since > idle) break; await sleep(40); } };
    const shot = async (file, { clip, quality = 82, full = false } = {}) => { const o = { format: file.endsWith('.png') ? 'png' : 'jpeg', ...(file.endsWith('.png') ? {} : { quality }), captureBeyondViewport: full }; if (clip) o.clip = { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: clip[4] || 1 }; const r = await send('Page.captureScreenshot', o, s); fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); return file; };
    const wheel = async (x, y, dy, dx = 0) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: dx, deltaY: dy, pointerType: 'mouse' }, s);
    const mouse = async (type, x, y, o = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1, ...o }, s);
    const click = async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
    const key = async (k, o = {}) => { const m = { Tab: 9, Enter: 13, Escape: 27, ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, ' ': 32 }; for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: m[k] || k.toUpperCase().charCodeAt(0), ...(type === 'keyDown' && k === 'Enter' ? { text: '\r' } : type === 'keyDown' && k === ' ' ? { text: ' ' } : {}), ...o }, s); };
    return { s, send: (m, p) => send(m, p, s), ev, go, shot, wheel, mouse, click, key, logs, reqs, on: f => { const g = d => d.sessionId === s && f(d); subs.add(g); return () => subs.delete(g); } };
  }
  return { send, page, close, subs, ws };
}
export const NET = { slow4g: { rtt: 150, down: 1600, up: 750 }, fast4g: { rtt: 60, down: 9000, up: 1500 }, cable: { rtt: 20, down: 40000 } };
