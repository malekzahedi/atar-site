// Two dialogs: the discovery call and the film. Loaded when a hand comes near one of the buttons.
import { make, $, $$, calm } from './motion.js';
import { icon } from './icons.js';
import { stitch } from './stitch.js';
import { onFail } from './video.js';

const MAIL = 'parham@atarrobotics.com';
const mailto = (s, b) => `mailto:${MAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
const BODY = 'Hello Atar,\n\nWe would like to talk about our fashion returns.\n\nCompany:\nReturns per month:\nGood times for a call:\n\n';
const css = `
.dlg{width:min(560px,100vw - 24px);max-width:none;max-height:calc(100dvh - 24px);margin:auto;padding:0;border:0;border-radius:34px;background:#fff;color:var(--ink);overflow:auto;overscroll-behavior:contain;box-shadow:0 60px 120px -40px rgba(6,20,14,.6);opacity:0;transform:translateY(16px) scale(.965);transition:opacity 180ms var(--ease),transform 340ms var(--settle),overlay 340ms allow-discrete,display 340ms allow-discrete}
@supports (corner-shape:squircle){.dlg{corner-shape:squircle;border-radius:56px}.dlg input,.dlg select,.dlg textarea,.dlg .way{corner-shape:squircle}}
.dlg::backdrop{background:rgba(8,26,19,0);transition:background-color 340ms,overlay 340ms allow-discrete,display 340ms allow-discrete}
.dlg[open]{opacity:1;transform:none}.dlg[open]::backdrop{background:rgba(8,26,19,.62)}
@starting-style{.dlg[open]{opacity:0;transform:translateY(16px) scale(.965)}.dlg[open]::backdrop{background:rgba(8,26,19,0)}}
.dlg .x{position:absolute;z-index:3;right:16px;top:16px;display:grid;place-items:center;width:46px;height:46px;border:0;border-radius:50%;background:rgba(15,26,21,.065);font-size:1.4375rem;cursor:pointer}
.dlg .in{padding:clamp(28px,6vw,46px)}.dlg h2{font-weight:600;font-size:clamp(2rem,6vw,2.75rem);line-height:1.02;letter-spacing:-.042em;margin-right:50px;text-wrap:balance;outline:none}.dlg .in>p{margin-top:14px;font-size:1.125rem;color:var(--ink-2);text-wrap:pretty}
.dlg .acts{display:grid;gap:10px;margin:28px -12px -12px}.dlg .way{display:flex;align-items:center;gap:16px;width:100%;min-height:76px;padding:12px 20px;border:0;border-radius:24px;background:var(--day);color:var(--ink);text-align:left;text-decoration:none;cursor:pointer;transition:background-color 180ms}
.dlg .way.main{background:var(--forest);color:#fff}.dlg .way svg{flex:none;font-size:1.6875rem}.dlg .way b{display:block;font-weight:600;font-size:1.1875rem;letter-spacing:-.02em}.dlg .way small{display:block;font-size:0.9688rem;opacity:.75}
@media (hover:hover){.dlg .way:hover{background:#E6EAE8}.dlg .way.main:hover{background:var(--forest-2)}.dlg .x:hover{background:rgba(15,26,21,.12)}}
.dlg form{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:26px}.dlg label{display:grid;gap:6px;font-weight:600;font-size:0.9688rem;letter-spacing:-.012em}.dlg .full{grid-column:1/-1}
.dlg input,.dlg select,.dlg textarea{width:100%;min-height:52px;padding:12px 15px;border:0;border-radius:15px;background:var(--day);box-shadow:inset 0 0 0 1px #C9D1CD;font-size:1.0625rem;font-weight:400}.dlg textarea{min-height:92px;resize:vertical}.dlg select{appearance:none;-webkit-appearance:none;padding-right:44px;background:var(--day) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2355605B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E") no-repeat right 12px center/22px}.dlg input:focus,.dlg select:focus,.dlg textarea:focus{outline:2px dashed var(--thread);outline-offset:2px}
.dlg fieldset{border:0;margin:0;padding:0;display:flex;gap:8px}.dlg .pick{position:relative;flex:1}.dlg .pick input{position:absolute;inset:0;opacity:0;cursor:pointer;min-height:0}.dlg .pick span{display:grid;place-items:center;min-height:52px;padding:8px 10px;border-radius:15px;background:var(--day);text-align:center;line-height:1.2}.dlg .pick input:checked+span{background:var(--forest);color:#fff}.dlg .pick input:focus-visible+span{outline:2px dashed var(--thread);outline-offset:2px}
.dlg summary{min-height:58px;padding:8px 2px 8px 0;font-size:1.0625rem}.dlg details>div{display:grid;gap:14px;padding:4px 0 18px}
@media (max-width:560px){.dlg form{grid-template-columns:1fr}}
@media (max-height:480px) and (min-width:600px){.dlg{width:min(720px,100vw - 24px)}.dlg .in{padding:26px 34px 30px}.dlg h2 br{display:none}.dlg .acts{grid-template-columns:1fr 1fr;margin-top:20px}}
.dlg.film{width:min(1180px,100vw - 24px,(100dvh - 24px)*1.777);background:#06120D;aspect-ratio:16/9;overflow:hidden}.dlg.film video{display:block;width:100%;height:100%;object-fit:contain}.dlg.film.bad[open]{display:grid;grid-template-rows:minmax(0,1fr) auto}.dlg.film p{padding:8px 16px;color:#fff;text-align:center;text-wrap:balance}.dlg.film p a{color:inherit;text-underline-offset:.22em}.dlg.film .x{background:rgba(6,18,13,.55);color:#fff}
@media (max-width:700px){.dlg.film{width:calc(100vw - 12px);border-radius:26px}}
/* Keep the station captions clear of the close button on portrait screens. */
@media (max-width:900px) and (orientation:portrait){
  .dlg.film:not(.bad){overflow:visible}
  .dlg.film video{border-radius:inherit;corner-shape:inherit}
  .dlg.film:not(.bad) .x{top:-60px;right:6px}
}
`;
let styled;
const cache = {};

export function open(kind, from) {
  if (!styled) { styled = make(`<style>${css}</style>`); document.head.append(styled); }
  const d = cache[kind] ||= build[kind]();
  if (!d.isConnected) document.body.append(d);
  const r = from?.getBoundingClientRect(); if (r) d.style.transformOrigin = `${r.left + r.width / 2 - (innerWidth - d.offsetWidth) / 2}px ${r.top < innerHeight / 2 ? '0%' : '100%'}`;
  const y = document.documentElement.style, { overflow, scrollbarGutter } = y;
  d.showModal();
  y.overflow = 'hidden'; y.scrollbarGutter = 'stable';
  d.addEventListener('close', () => { y.overflow = overflow; y.scrollbarGutter = scrollbarGutter; from?.focus({ preventScroll: true }); }, { once: true });
  d.dispatchEvent(new Event('shown'));
  return d;
}

function shell(cls, label, inner) {
  const d = make(`<dialog class="dlg ${cls}" aria-label="${label}"><button class="x" type="button" aria-label="Close">${icon.close()}</button>${inner}</dialog>`);
  $('.x', d).addEventListener('click', () => d.close());
  let down = false; d.addEventListener('pointerdown', e => { down = e.target === d && e.detail < 2; });
  d.addEventListener('click', e => { if (e.target !== d || !down || e.detail > 1) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
  return d;
}

const build = {
  call() {
    const url = $('[data-inquiry-endpoint]')?.dataset.inquiryEndpoint.trim() || '', live = /^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[\w.-]+)\/s\/[\w-]+\/exec$/.test(url);
    const d = shell('call', 'Book a discovery call', `<div class="in"><h2 tabindex="-1" autofocus>Let’s talk about your returns.</h2><p>${live ? 'Tell us who you are, and we’ll get back to you to arrange a short call.' : 'Write us a short email and we’ll arrange a first conversation.'}</p>${live ? form(url) : `<div class="acts"><a class="way main" href="${mailto('Atar discovery call', BODY)}">${icon.mail()}<span><b>Write the email</b><small>Subject and text are ready</small></span></a><button class="way" type="button" data-copy>${icon.copy()}<span><b aria-live="polite">Copy the address</b><small>${MAIL}</small></span></button></div>`}</div>`);
    const c = $('[data-copy]', d); if (c) c.addEventListener('click', async () => { const b = $('b', c); try { await navigator.clipboard.writeText(MAIL); b.textContent = 'Address copied'; } catch { b.textContent = 'Please copy it by hand'; getSelection().selectAllChildren($('small', c)); } $('svg', c).outerHTML = icon.check(2.2); setTimeout(() => { b.textContent = 'Copy the address'; $('svg', c).outerHTML = icon.copy(); }, 2600); });
    const f = $('form', d); if (f) { for (const b of $$('.btn', f)) stitch(b); f.addEventListener('submit', () => { const b = $('button[type=submit]', f); b.disabled = true; $('[role=status]', f).textContent = 'Sending…'; }); addEventListener('pageshow', () => { $('button[type=submit]', f).disabled = false; $('[role=status]', f).textContent = ''; }); }
    return d;
  },
  film() {
    const d = shell('film', 'The Atar film', `<video controls playsinline preload="none" poster="assets/film/atar-film.webp"><source src="assets/film/atar-film-1080.mp4" type="video/mp4"><track kind="captions" srclang="en" label="English" src="assets/film/atar-film.vtt"></video><p hidden role="status">The film can’t be played here. <a href="assets/film/atar-film-1080.mp4">Open the file</a></p>`), v = $('video', d);
    let timer;
    const stop = () => { clearTimeout(timer); timer = null; };
    const fail = () => { stop(); d.classList.add('bad'); $('p', d).hidden = false; };
    const wait = () => {
      if (timer || !d.open || d.classList.contains('bad') || (v.paused && !v.seeking) || v.readyState >= 3) return;
      timer = setTimeout(() => { stop(); if (d.open && (!v.paused || v.seeking) && v.readyState < 3) fail(); }, 12000);
    };
    onFail(v, fail);
    for (const n of ['play', 'waiting', 'stalled', 'seeking']) v.addEventListener(n, wait);
    for (const n of ['playing', 'canplay', 'pause', 'ended']) v.addEventListener(n, stop);
    v.addEventListener('progress', () => { if (timer) { stop(); wait(); } });
    let others = [];   // one film at a time: the page's own loop rests while this one runs
    d.addEventListener('shown', () => { others = $$('video').filter(x => x !== v && !x.paused); for (const x of others) x.pause(); v.play().catch(() => {}); });
    d.addEventListener('close', () => { stop(); v.pause(); if (!calm.matches) for (const x of others) x.play().catch(() => {}); });
    return d;
  },
};

// the client's own inquiry form; it appears as soon as an endpoint is entered in index.html
const form = url => `<form method="post" action="${url}">
<fieldset class="full"><legend class="sr">What would you like to do?</legend><label class="pick"><input type="radio" name="inquiry_type" value="discovery_call" checked><span>Discovery call</span></label><label class="pick"><input type="radio" name="inquiry_type" value="pilot_information"><span>About a pilot</span></label></fieldset>
<label>Full name<input name="full_name" autocomplete="name" maxlength="120" pattern=".*\\S.*" required></label><label>Work email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
<label class="full">Company<input name="company" autocomplete="organization" maxlength="160" pattern=".*\\S.*" required></label>
<details class="full"><summary>Add details about your returns<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path class="v" d="M12 5v14"/></svg></summary><div><label>Company website<input name="website" type="url" autocomplete="url" placeholder="https://" maxlength="300"></label><label>Returns per month<select name="monthly_returns"><option value="">Select a range</option><option>Under 500</option><option>500–1,999</option><option>2,000–4,999</option><option>5,000–19,999</option><option>20,000 or more</option></select></label><label>Current returns solution<input name="returns_solution" maxlength="160"></label><label>Biggest returns problem<textarea name="challenge" rows="3" maxlength="600"></textarea></label></div></details>
<div hidden><label>Leave this field empty<input name="office_address" autocomplete="off" tabindex="-1"></label></div>
<p class="full small" id="priv">We use these details only to answer you and to discuss a possible pilot.</p>
<button class="btn full" type="submit" aria-describedby="priv">Send</button><p class="full small" role="status"></p></form>`;
