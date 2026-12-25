#!/usr/bin/env node
// Fault and fallback checks. Requires the same Node and Chrome as cdp.mjs.
import { parseArgs } from 'node:util';
import { launch, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';

const DEFAULT = 'http://127.0.0.1:4180/';
const PHONE = { w: 390, h: 844, phone: true };
const LAPTOP = { w: 1440, h: 900 };
const LINKS = '.nav .go a';
const MENU = '.nav .more';
const FILM = '.hero [data-open="film"]';
const CALL = '.hero [data-open="call"]';
const HERO = '[data-scene="hero"]';
const COPY = 'h1,h2,h3,h4,h5,h6,p';

function assert(ok, facts) {
  if (!ok) throw Error(facts);
}

function line(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

async function until(label, probe, ms = 5000) {
  const end = Date.now() + ms;
  do {
    const value = await probe();
    if (value) return value;
    await sleep(50);
  } while (Date.now() < end);
  throw Error(label + ' timed out');
}

// These functions run in the inspected document, including on pages with scripting disabled.
function rendered(el) {
  return !!el?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
}

function reachable(el, inside = false) {
  if (!rendered(el)) return false;
  const r = el.getBoundingClientRect();
  if (inside && (r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5)) return false;
  return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
}

function visibleCopy(root, selector) {
  const elements = [...root.querySelectorAll(selector)].filter(el => !el.closest('[aria-hidden="true"],.sr'));
  const opened = new Set();
  const boxes = [];
  const problems = [];
  for (const el of elements) {
    // Use the disclosure's native summary so the answer can be read with scripting disabled.
    const disclosure = el.closest('details');
    if (disclosure && !disclosure.open) {
      disclosure.style.setProperty('--t-panel', '0s'); disclosure.style.setProperty('--t-micro', '0s');
      disclosure.querySelector('summary').click();       // the answer opens softly, the check does not wait for it
      opened.add(disclosure);
    }
    const label = el.textContent.trim().slice(0, 60);
    if (!rendered(el)) {
      problems.push(label + ' hidden');
      continue;
    }
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const pointer = el.style.getPropertyValue('pointer-events');
    const priority = el.style.getPropertyPriority('pointer-events');
    el.style.setProperty('pointer-events', 'auto', 'important');
    let hasText = false;
    let covered = false;
    for (let node = walker.nextNode(); node && !covered; node = walker.nextNode()) {
      if (!node.textContent.trim() || node.parentElement.closest('[aria-hidden="true"],.sr')) continue;
      range.selectNodeContents(node);
      const from = scrollY;
      const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
      if (!rects.length || !rendered(node.parentElement)) covered = true;
      for (const [i, rect] of rects.entries()) {
        if (covered) break;
        const y = rect.top + rect.height / 2 + from;       // measured before this check scrolled
        const viewportY = y - scrollY;
        if (viewportY < 96 || viewportY > innerHeight - 24) scrollTo({ top: y - innerHeight / 2, behavior: 'instant' });
        const text = [...range.getClientRects()].filter(q => q.width > 0 && q.height > 0)[i];
        hasText = true;
        covered = !text || text.left < -1 || text.right > innerWidth + 1 || [.15, .5, .85].some(x =>
          !el.contains(document.elementFromPoint(text.left + text.width * x, text.top + text.height / 2)));
        if (text && root !== document.body) boxes.push({
          el, left: text.left, right: text.right, top: text.top + scrollY,
          bottom: text.bottom + scrollY, height: text.height,
        });
      }
    }
    if (pointer) el.style.setProperty('pointer-events', pointer, priority);
    else el.style.removeProperty('pointer-events');
    if (!hasText || covered) problems.push(label + ' clipped or covered');
  }
  for (const d of opened) d.open = false;
  const collision = boxes.find((a, i) => boxes.slice(0, i).some(b => a.el !== b.el &&
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .2 * Math.min(a.height, b.height)));
  if (collision) problems.push(collision.el.textContent.trim().slice(0, 60) + ' overlaps other copy');
  return { count: elements.length, problems };
}

const helpers = [rendered, reachable, visibleCopy].map(fn => fn.toString()).join('\n');
const read = (p, fn, ...args) => p.ev(`(() => { ${helpers}\n return (${fn})(...${JSON.stringify(args)}); })()`);
const beforeLoad = (p, fn) => p.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${fn})()` });

async function navigate(p, path = '', { load = true, ms = 30000 } = {}) {
  const url = new URL(path, base).href;
  const result = await p.send('Page.navigate', { url });
  assert(!result.errorText, `${path || '/'} ${result.errorText}`);
  await until(`document ${path || '/'}`, () => read(p, complete => location.href !== 'about:blank' &&
    (complete ? document.readyState === 'complete' : document.querySelector('main') &&
      [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet)), load), ms);
}

function clickPoint(p, selector) {
  return until(`click target ${selector}`, () => read(p, selector => {
    const el = document.querySelector(selector);
    if (!reachable(el)) return null;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, selector), 2500);
}

const click = async (p, selector) => p.click(...await clickPoint(p, selector));

async function scrollTo(p, selector, offset = .2) {
  return read(p, (selector, offset) => {
    const el = document.querySelector(selector);
    if (!el) throw Error('missing ' + selector);
    scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * offset, behavior: 'instant' });
    return scrollY;
  }, selector, offset);
}

async function intercept(p, globs, reply = () => {}) {
  const hits = [];
  const errors = [];
  p.on(({ method, params }) => {
    if (method !== 'Fetch.requestPaused') return;
    hits.push(params.request.url);
    Promise.resolve().then(() => reply(params, hits.length)).catch(err => errors.push(line(err.message)));
  });
  await p.send('Fetch.enable', { patterns: globs.map(urlPattern => ({ urlPattern })) });
  return { hits, verify() {
    assert(!errors.length && hits.length, errors[0] || 'no request intercepted');
    return hits.length;
  } };
}

function fulfill(p, requestId, responseCode, responseHeaders = [], body = '') {
  return p.send('Fetch.fulfillRequest', {
    requestId, responseCode, responseHeaders, body: Buffer.from(body).toString('base64'),
  });
}

async function menuLate(p) {
  const fault = await intercept(p, ['*/assets/js/site.js*']);
  await navigate(p, '', { load: false });
  // Counted from the first paint: the waiting time is a CSS animation, it cannot start earlier.
  await until('4.5 s after the first paint', () => p.ev(`performance.now() >= 4500 +
    (performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Infinity)`), 30000);
  const state = await read(p, selector => ({
    viewport: innerWidth + '×' + innerHeight,
    links: [...document.querySelectorAll(selector)].map(a => [a.textContent.trim(), reachable(a, true)]),
  }), LINKS);
  fault.verify();
  assert(state.viewport === '390×844' && state.links.length >= 3 && state.links.every(([, ok]) => ok),
    `${state.viewport}, links inside viewport ${JSON.stringify(state.links)}`);
  return `${state.viewport}, ${state.links.length} usable links 4.5 s after the first paint with site.js held`;
}

async function menuOk(p) {
  await beforeLoad(p, () => {
    window.robustMenu = { frames: 0, flash: null, done: false };
    const watch = () => {
      const t = performance.now();
      if (t >= 4000) {
        window.robustMenu.done = true;
        return;
      }
      const links = [...document.querySelectorAll('.nav .go a')];
      if (links.length && document.querySelector('link[href$="site.css"]')?.sheet) {
        window.robustMenu.frames++;
        if (links.some(a => a.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          a.getBoundingClientRect().right > 0 && a.getBoundingClientRect().left < innerWidth &&
          a.getBoundingClientRect().bottom > 0 && a.getBoundingClientRect().top < innerHeight)) {
          window.robustMenu.flash ??= Math.round(t);
        }
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await navigate(p, '', { load: false });
  const watch = await until('first four seconds', () => p.ev('window.robustMenu?.done && window.robustMenu'));
  assert(watch.frames > 0 && watch.flash === null, `${watch.frames} samples, first link flash at ${watch.flash} ms`);
  const state = open => until(`menu ${open ? 'open' : 'closed'}`, () => read(p, (menu, links, open) => {
    const a = [...document.querySelectorAll(links)];
    return document.querySelector(menu)?.getAttribute('aria-expanded') === String(open) &&
      a.length >= 3 && a.every(el => open ? reachable(el, true) : !rendered(el));
  }, MENU, LINKS, open), 1800);
  await state(false);
  await click(p, MENU);
  await state(true);
  await click(p, MENU);
  await state(false);
  await click(p, MENU);
  await state(true);
  await p.key('Tab');
  assert(await p.ev(`document.activeElement.matches(${JSON.stringify(LINKS)})`), 'Tab did not enter the menu links');
  await p.key('Escape');
  await state(false);
  assert(await p.ev(`document.activeElement.matches(${JSON.stringify(MENU)})`), 'Escape did not restore Menu focus');
  return `${watch.frames} frames without a link flash, two toggles, Escape restored focus`;
}

async function noScript(p, path) {
  await navigate(p, path);
  assert(await p.ev('!document.documentElement.classList.contains("js")'), 'page scripting ran');
  const copy = await read(p, selector => visibleCopy(document.body, selector), COPY);
  const destinations = await read(p, links => [...document.querySelectorAll(links)].map(a => a.href), LINKS);
  const problems = [];
  if (!copy.count || copy.problems.length) {
    problems.push(`${copy.problems.length}/${copy.count} copy issues: ${copy.problems.slice(0, 4).join(', ')}`);
  }
  if (destinations.length < 3) problems.push(`only ${destinations.length} navigation links`);
  let followed = 0;
  const top = () => p.ev('scrollTo({top:0,behavior:"instant"})');
  for (const [i, href] of destinations.entries()) {
    try {
      if (i && path === 'faq.html') await navigate(p, path);
      await top();
      await click(p, `${LINKS}:nth-of-type(${i + 1})`);
      await until(`native link ${new URL(href).hash}`, () => read(p, href => {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        return location.href === href && target && Math.abs(target.getBoundingClientRect().top) < 160;
      }, href), 1800);
      followed++;
    } catch (err) {
      problems.push(err.message);
    }
  }
  // A mailto destination is inspected without opening the desktop mail client.
  if (path === 'faq.html') await navigate(p, path);
  await top();
  const contact = await read(p, () => {
    // on phones the header gives its room to the links; the button below or at the end of the page does the same
    const all = [...document.querySelectorAll('[data-open="call"]')];
    return all.length > 0 && all.every(el => el.protocol === 'mailto:') && all.some(rendered);
  });
  if (!contact) problems.push('no discovery-call link');
  try {
    const brand = await p.ev('document.querySelector(".nav .brand").href');
    await click(p, '.nav .brand');
    await until('native home link', () => read(p, href => location.href === href && scrollY < 2, brand), 1800);
    followed++;
  } catch (err) {
    problems.push(err.message);
  }
  assert(!problems.length, `${followed}/${destinations.length + 1} native links followed, ${problems.join('; ')}`);
  return `${copy.count} headings/paragraphs, ${followed} native links, usable contact link`;
}

const STALLS = {
  problem: ['*/assets/img/box/*.webp*'],
  solution: ['*/assets/img/walk/*.avif*', '*/assets/img/walk/*.webp*', '*/assets/product/img/*.webp*'],
  how: ['*/assets/product/img/*'],
};

async function sceneStalled(p, scene) {
  const fault = await intercept(p, STALLS[scene]);
  await navigate(p);
  const section = `[data-scene="${scene}"]`;
  await scrollTo(p, section, -.35);
  const from = Date.now();
  await until('plain words', () => p.ev(`document.querySelector('${section}').classList.contains('plain')`), 30000);
  const waited = Math.round((Date.now() - from) / 1000);
  await sleep(600);
  const count = fault.verify();
  const state = await read(p, (section, scene, paths, copy) => {
    const el = document.querySelector(section);
    return {
      plain: el.classList.contains('plain') && !el.matches('.on,.play'),
      art: [...el.querySelectorAll('canvas,.stage,.pill')].filter(rendered).length,
      pictureHeld: scene !== 'how' || [...el.querySelectorAll('.stage img')].some(img => paths.includes(img.currentSrc || img.src)),
      ...visibleCopy(el, copy),
    };
  }, section, scene, fault.hits, COPY);
  assert(state.pictureHeld && state.plain && !state.art && state.count && !state.problems.length,
    `${count} held, scene picture held=${state.pictureHeld}, plain=${state.plain}, visible scene layers=${state.art}, copy issues=${state.problems.length}/${state.count} ${state.problems.slice(0, 2).join(', ')}`);
  return `${count} pictures held, ${state.count} unobstructed headings/paragraphs after ${waited} s`;
}

async function sceneError(p) {
  const fault = await intercept(p, ['*/assets/js/scenes/problem.js*'],
    ({ requestId }) => fulfill(p, requestId, 500));
  await navigate(p);
  await until('problem fallback', () => p.ev('!!document.querySelector("#problem.plain")'));
  fault.verify();
  const scenes = [
    ['hero', HERO, () => {
      const v = document.querySelector('[data-scene="hero"] video');
      return v && !v.paused && v.currentTime > .1;
    }],
    ['market', '.mkt .s1', () => !!document.querySelector('.mkt .s1 canvas')?.style.width],
    ['solution', '[data-scene="solution"]', () => {
      const source = document.querySelector('.sol.ready canvas');
      if (!source?.style.width) return false;
      const sample = document.createElement('canvas');
      sample.width = sample.height = 24;
      const ctx = sample.getContext('2d');
      ctx.drawImage(source, 0, 0, 24, 24);
      return ctx.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 === 3 && v > 0);
    }],
    ['gain', '.gain .g2', () => !!document.querySelector('.gain .five [aria-pressed="true"]')],
    ['how', '.how .stage', () => !!document.querySelector('.how.play .pp')],
    ['join', '.join .three', () => !!document.querySelector('.join .shell > canvas.cord')?.style.width],
  ];
  const ran = [];
  const failed = [];
  for (const [name, selector, probe] of scenes) {
    await scrollTo(p, selector, name === 'solution' ? -1 : .15);
    try {
      await until(name + ' running', () => read(p, probe), 4000);
      ran.push(name);
    } catch (err) {
      failed.push(err.message);
    }
  }
  assert(!failed.length, `problem.js HTTP 500, ran ${ran.join('/') || 'none'}, ${failed.join(', ')}`);
  return `problem.js HTTP 500, fallback active, ${ran.join('/')} ran`;
}

async function dialogs(p) {
  const fault = await intercept(p, ['*/assets/js/dialog.js*'], async ({ requestId }) => {
    await sleep(1500);
    await p.send('Fetch.continueRequest', { requestId });
  });
  await navigate(p);
  await scrollTo(p, '.hero .act', .45);
  await p.ev(`window.robustDialogs = { clicks: [], opened: [] };
    document.addEventListener('click', e => {
      const opener = e.target.closest('.hero [data-open]');
      if (opener) robustDialogs.clicks.push([opener.dataset.open, performance.now(), document.querySelectorAll('dialog[open]').length]);
    }, true);
    document.addEventListener('toggle', e => {
      if (e.target.matches('dialog') && e.newState === 'open') robustDialogs.opened.push(e.target.getAttribute('aria-label'));
    }, true)`);
  await Promise.all([clickPoint(p, FILM), clickPoint(p, CALL)]);
  // Both clicks in one task of the page: a busy computer must not stretch the gap between them.
  await p.ev(`document.querySelector('${FILM}').focus(); document.querySelector('${FILM}').click(); document.querySelector('${CALL}').click()`);
  await until('film dialog', () => p.ev('!!document.querySelector("dialog.film[open]")'), 20000);
  fault.verify();
  const wheel = () => p.wheel(4, 420, 480);
  const at = await p.ev('scrollY');
  await wheel();
  await sleep(350);
  const open = await p.ev('({ ...robustDialogs, live: document.querySelectorAll("dialog[open]").length, y: scrollY })');
  const gap = Math.round(open.clicks[1]?.[1] - open.clicks[0]?.[1]);
  assert(open.clicks.map(c => c[0]).join('/') === 'film/call' && gap <= 100 && open.clicks.every(c => c[2] === 0),
    `clicks ${JSON.stringify(open.clicks)}, gap ${gap} ms`);
  assert(open.live === 1 && open.opened.length === 1, `opened ${open.opened.join('/')}, ${open.live} still open`);
  assert(Math.abs(open.y - at) < 2, `background scrolled ${Math.round(open.y - at)} px with dialog open`);
  await p.key('Escape');
  await until('Escape and film button focus', () => read(p,
    selector => !document.querySelector('dialog[open]') && document.activeElement.matches(selector), FILM), 2000);
  await wheel();
  const delta = await until('background scroll restored', async () => {
    const dy = (await p.ev('scrollY')) - at;
    return dy > 20 && Math.round(dy);
  }, 2000);
  return `clicks ${gap} ms apart, one film dialog, Escape restored first focus and scrolling (+${delta} px)`;
}

async function filmBroken(p, corrupt) {
  let partial = 0;
  let missing = 0;
  const fault = await intercept(p, ['*/assets/film/atar-film-*.mp4*'], ({ request, requestId }, hit) => {
    if (!corrupt || hit > 1) {
      missing++;
      return fulfill(p, requestId, 404);
    }
    partial++;
    const bytes = 'x'.repeat(1024);
    const range = Object.entries(request.headers).find(([name]) => name.toLowerCase() === 'range')?.[1];
    const start = Number(/^bytes=(\d+)-/.exec(range || '')?.[1] || 0);
    return fulfill(p, requestId, 206, [
      { name: 'Content-Type', value: 'video/mp4' },
      { name: 'Accept-Ranges', value: 'bytes' },
      { name: 'Content-Range', value: `bytes ${start}-${start + bytes.length - 1}/${start + bytes.length}` },
      { name: 'Content-Length', value: String(bytes.length) },
    ], bytes);
  });
  await navigate(p);
  await scrollTo(p, '.hero .act', .45);
  await click(p, FILM);
  const fallback = await until('visible MP4 fallback', () => read(p, () => {
    const a = document.querySelector('dialog[open] p a[href$=".mp4"]');
    const p = a?.closest('p');
    return reachable(a, true) && rendered(p) && p.textContent.trim().length > a.textContent.trim().length &&
      new URL(a.href).pathname.split('/').pop();
  }), 14500);
  fault.verify();
  assert(corrupt ? partial === 1 : missing > 0 && !partial, `${partial} corrupt HTTP 206, ${missing} HTTP 404`);
  return `${partial} corrupt HTTP 206, ${missing} HTTP 404, visible link to ${fallback}`;
}

async function heroAutoplayRefused(p) {
  await beforeLoad(p, () => {
    const play = HTMLMediaElement.prototype.play;
    window.robustPlay = { calls: 0, refused: false };
    HTMLMediaElement.prototype.play = function (...args) {
      if (++window.robustPlay.calls === 1) {
        window.robustPlay.refused = this.matches('[data-scene="hero"] video');
        return Promise.reject(new DOMException('Autoplay refused by test', 'NotAllowedError'));
      }
      return play.apply(this, args);
    };
  });
  await navigate(p);
  const control = await until('visible hero Play button', () => read(p, hero => {
    const button = document.querySelector(hero + ' button.hold');
    if (!reachable(button, true) || !/^play\b/i.test(button.getAttribute('aria-label'))) return null;
    const { width, height } = button.getBoundingClientRect();
    const radius = getComputedStyle(button).borderTopLeftRadius;
    const round = parseFloat(radius) >= (radius.endsWith('%') ? 50 : Math.min(width, height) / 2 - 1);
    return { width, height, round, refused: window.robustPlay.refused };
  }, HERO));
  assert(control.refused && control.round && Math.abs(control.width - control.height) < 2, JSON.stringify(control));
  const first = await p.ev(`document.querySelector('${HERO} video').currentTime`);
  await click(p, HERO + ' button.hold');
  const time = await until('hero playback advanced after click', () => read(p, (hero, first) => {
    const v = document.querySelector(hero + ' video');
    return v && !v.paused && v.currentTime > first + .12 && v.currentTime;
  }, HERO, first));
  return `first play refused, round Play control started video at ${time.toFixed(2)} s`;
}

async function calmSwitch(p, scene) {
  await beforeLoad(p, () => {
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const pending = new Set();
    window.robustFrames = { pending, count: 0 };
    window.requestAnimationFrame = callback => {
      const id = request(now => {
        pending.delete(id);
        window.robustFrames.count++;
        callback(now);
      });
      pending.add(id);
      return id;
    };
    window.cancelAnimationFrame = id => {
      pending.delete(id);
      cancel(id);
    };
  });
  const probes = {
    hero: [HERO, 'video,figcaption span', () => {
      const v = document.querySelector('[data-scene="hero"] video');
      return v && !v.paused && v.currentTime > .2 && v.currentTime;
    }],
    how: ['.how .stage', '.stage,.stage [style*="opacity"],.steps li>div', () => {
      if (!document.querySelector('.how.play .pp[aria-label="Pause"]')) return false;
      return [...document.querySelectorAll('.how .dots b')].map(bar => bar.style.transform).join('/');
    }],
    gain: ['.gain .g2', '.hand .pt,.hand .ck', () => {
      if (!document.querySelector('.gain .five [aria-pressed="true"]')) return false;
      return [...document.querySelectorAll('.gain .hand .pt')].map(view => view.style.transform).join('/');
    }],
  };
  const [target, fades, active] = probes[scene];
  await navigate(p);
  if (scene !== 'hero') await scrollTo(p, target, .13);
  await until(scene + ' ready', () => read(p, active));
  if (scene === 'gain') {
    await scrollTo(p, '.gain .five', .3);
    await click(p, '.gain .five button:not([aria-pressed="true"])');
  }
  const pose = await read(p, active);
  const start = await p.ev('robustFrames.count');
  await until(scene + ' animating', async () => {
    const next = await read(p, active);
    return next && next !== pose && p.ev(`robustFrames.count >= ${start + 3} && robustFrames.pending.size > 0`);
  }, 2000);
  await p.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'reduce' },
    { name: 'prefers-color-scheme', value: 'light' },
  ] });
  await sleep(1000);
  const state = await read(p, (scene, fades) => {
    const area = document.querySelector(`[data-scene="${scene}"]`);
    return {
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      count: window.robustFrames.count,
      queued: window.robustFrames.pending.size,
      playing: !!area.querySelector('video:not([controls])') && !area.querySelector('video').paused,
      partial: [...area.querySelectorAll(fades)].filter(el => {
        const alpha = Number(getComputedStyle(el).opacity);
        return rendered(el) && alpha > .005 && alpha < .995;
      }).length,
    };
  }, scene, fades);
  await sleep(150);
  const after = await p.ev('robustFrames.count');
  assert(state.reduced && !state.queued && state.count === after && !state.playing && !state.partial,
    `at 1 s queued=${state.queued}, subsequent callbacks=${after - state.count}, half-faded=${state.partial}, video playing=${state.playing}, reduce=${state.reduced}`);
  return '0 queued or subsequent animation callbacks, 0 half-faded layers at 1 s';
}

async function wide(p) {
  await navigate(p);
  const seen = [];
  let last = 0;
  for (const [id, label] of [['problem', 'Problem'], ['the-solution', 'Solution'], ['team', 'Team']]) {
    const y = await scrollTo(p, '#' + id);
    assert(y > last, `${label}: scroll position ${y} after ${last}`);
    last = y;
    let marked;
    await until(`wide header marks ${label}`, async () => {
      marked = await read(p, links => [...document.querySelectorAll(links)]
        .filter(a => a.hasAttribute('aria-current') && a.getAttribute('aria-current') !== 'false')
        .map(a => a.textContent.trim()).join('/'), LINKS);
      return marked === label;
    }, 2000).catch(err => { throw Error(`${err.message}, saw ${marked || '(none)'} after ${seen.join(' → ') || '(start)'}`); });
    seen.push(marked);
  }
  const size = await p.ev('innerWidth + "×" + innerHeight');
  assert(size === '3840×1080', `viewport ${size}`);
  return size + ', ' + seen.join(' → ');
}

// While a product is being shown the header makes room for it. It is back with the first move upwards, after a jump, and for the keyboard.
async function headerRests(p) {
  await navigate(p);
  const away = () => read(p, () => document.querySelector('.nav .plate').getBoundingClientRect().bottom <= 0);
  const back = async () => !await away();
  const move = async (by, times) => {
    for (let i = 0; i < times; i++) {
      await p.ev(`scrollBy({top: ${by}, behavior: 'instant'})`);
      await sleep(40);
    }
  };
  await scrollTo(p, '#benefits');
  await sleep(500);
  assert(await back(), 'header missing right after a jump');
  await move(60, 14);
  await until('header leaves while scrolling down', away);
  await move(-20, 2);
  await until('header back with the first move upwards', back);
  await move(60, 6);
  await until('header leaves again', away);
  await p.ev("document.querySelector('.nav .btn').focus({preventScroll: true})");
  await until('header back for the keyboard', back);
  await p.ev('document.activeElement.blur()');
  await scrollTo(p, '#team');
  await until('header back outside the scenes', back);
  await p.ev("document.querySelector('#talk [data-open]').scrollIntoView({block: 'center', behavior: 'instant'})");
  await until('header leaves the closing button alone', away);
  return 'leaves and comes back as described';
}

async function deepLink(p, path) {
  await navigate(p, path);
  await sleep(2000);
  const result = await read(p, () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    return {
      y: target?.getBoundingClientRect().top ?? null,
      limit: innerHeight / 3,
      first: !location.pathname.endsWith('/faq.html') || target === document.querySelector('.groups details[id]'),
    };
  });
  const facts = `target top ${result.y === null ? 'missing' : result.y.toFixed(1) + ' px'}, first third ends at ${Math.round(result.limit)} px`;
  assert(result.first && result.y !== null && result.y >= -40 && result.y <= result.limit, facts);
  return facts;
}

async function consoleWalk(p, path) {
  const errors = [];
  const pending = new Set();
  p.on(({ method, params }) => {
    if (method === 'Network.requestWillBeSent' && params.type !== 'Media') pending.add(params.requestId);
    if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') pending.delete(params.requestId);
    if (method === 'Network.loadingFailed') {
      const url = p.reqs.get(params.requestId)?.url || params.type;
      errors.push(`${params.errorText} ${url}`);
    }
    if (method === 'Network.responseReceived' && params.response.status >= 400) {
      errors.push(`HTTP ${params.response.status} ${params.response.url}`);
    }
  });
  await navigate(p, path);
  const size = await p.ev('innerWidth + "×" + innerHeight');
  let steps = 0;
  while (await p.ev(`(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 1) return false;
    scrollTo({top: Math.min(max, scrollY + Math.floor(innerHeight * .82)), behavior: 'instant'});
    return true;
  })()`)) {
    assert(++steps <= 99, 'scroll never reached the bottom');
    await sleep(95);
  }
  await sleep(900);
  const end = Date.now() + 2500;
  while (pending.size && Date.now() < end) await sleep(100);
  const issues = [...new Set([...errors, ...p.logs.filter(s => /^(ERROR|EXCEPTION|LOG) /.test(s)).map(line)])];
  assert(!issues.length, `${size}, ${issues.length} issues: ${issues.slice(0, 3).map(s => s.slice(0, 230)).join(' | ')}`);
  assert(!pending.size, `${size}, ${pending.size} requests still pending after the bottom of the page`);
  return `${size}, ${steps} scrolls, ${p.reqs.size} requests, 0 errors`;
}

const spec = (label, run, options = LAPTOP) => ({ label, run, options });
const checks = [
  ['menu-late', [spec('', menuLate, PHONE)]],
  ['menu-ok', [spec('', menuOk, PHONE)]],
  ['no-script', ['index.html', 'faq.html'].map(path => spec(path, p => noScript(p, path), { ...PHONE, js: false }))],
  ['scene-stalled', Object.keys(STALLS).map(name => spec(name, p => sceneStalled(p, name)))],
  ['scene-error', [spec('', sceneError)]],
  ['dialogs', [spec('', dialogs)]],
  ['film-broken', [spec('404', p => filmBroken(p, false)), spec('206', p => filmBroken(p, true))]],
  ['hero-autoplay-refused', [spec('', heroAutoplayRefused)]],
  ['calm-switch', ['hero', 'how', 'gain'].map(name => spec(name === 'gain' ? 'benefits' : name, p => calmSwitch(p, name)))],
  ['wide', [spec('', wide, { w: 3840, h: 1080 })]],
  ['header-rests', [spec('phone', headerRests, PHONE), spec('laptop', headerRests)]],
  ['deep links', ['index.html#team', 'index.html#solution', 'index.html#benefits', 'index.html#how-it-works',
    'faq.html#returns-portal'].map(path => spec(path, p => deepLink(p, path)))],
  ['console', ['index.html', 'faq.html', '404.html'].flatMap(path => [
    spec(path + ' phone', p => consoleWalk(p, path), PHONE),
    spec(path + ' laptop', p => consoleWalk(p, path)),
  ])],
];

let base;
let browser;
let server;
let selected = [];

function report(name, cases) {
  const failed = cases.some(c => !c.result?.ok);
  if (failed) process.exitCode = 1;
  console.log(`${failed ? 'FAIL' : 'PASS'} ${name}  ${cases.map(c =>
    (c.label ? c.label + ' ' : '') + (c.result?.facts || 'unfinished')).join(' | ')}`);
}

async function runCase(task) {
  const p = await browser.page(task.options);
  const { targetInfo: { targetId } } = await p.send('Target.getTargetInfo');
  try {
    task.result = { ok: true, facts: line(await task.run(p)) };
  } catch (err) {
    task.result = { ok: false, facts: 'failed, ' + line(err.message) };
  } finally {
    const closed = await browser.send('Target.closeTarget', { targetId });
    assert(closed.success, 'Chrome could not close a test page');
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    only: { type: 'string' }, seconds: { type: 'string' },
    url: { type: 'string' },
    help: { type: 'boolean' },
  } });
  if (values.help) {
    console.log('node _tools/robust.mjs [--only <name part>] [--url <base address>]');
    console.log(checks.map(([name]) => name).join(', '));
    return;
  }
  const address = new URL(values.url ?? DEFAULT);
  assert(['http:', 'https:'].includes(address.protocol) && !address.search && !address.hash, 'expected an HTTP(S) base address');
  if (!address.pathname.endsWith('/')) address.pathname += '/';
  base = address.href;
  const only = (values.only || '').trim().toLowerCase();
  selected = checks.filter(([name]) => name.includes(only) || name.replaceAll(' ', '-').includes(only));
  assert(selected.length, `no check matches "${only}"`);

  let stopping = false;
  let closing;
  const cleanup = () => {
    if (server) {
      server.close();
      server.closeAllConnections();
      server = undefined;
    }
    if (browser) closing ??= browser.close();
    return closing;
  };
  const budget = Number(values.seconds) || 81;                     // --seconds 300 on a busy computer
  // Reserve the last few seconds for CDP and server cleanup even if a command stops replying.
  const stop = setTimeout(() => {
    stopping = true;
    console.error(`FAIL run  ${budget} s test budget exhausted`);
    process.exitCode = 1;
    for (const [name, cases] of selected) report(name, cases);
    cleanup()?.catch(() => {});
    setTimeout(() => process.exit(1), 6500).unref();
  }, budget * 1000);

  try {
    if (base === DEFAULT) {
      try {
        ({ srv: server } = await serve(4180));
      } catch (err) {
        if (err.code !== 'EADDRINUSE') throw err;
      }
    }
    browser = await launch();
    // Start the long, fixed waits early. A worker closes its page before taking another case.
    const queue = [...selected].sort(([name], [other]) =>
      Number(other === 'scene-stalled') - Number(name === 'scene-stalled')).flatMap(([, cases]) => cases);
    const worker = async () => {
      try {
        while (queue.length && !stopping) await runCase(queue.shift());
      } catch (err) {
        stopping = true;
        throw err;
      }
    };
    await Promise.all([worker(), worker()]);
    if (!stopping) for (const [name, cases] of selected) report(name, cases);
  } finally {
    try {
      await cleanup();
    } finally {
      clearTimeout(stop);
    }
  }
}

main().catch(err => {
  console.error('FAIL run  ' + line(err.message));
  process.exitCode = 1;
});
