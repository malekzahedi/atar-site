// The top of the page: the page is the inspection table. A silent loop tells the whole story; the captions are page text.
import { $, make, scene, wake, put, calm } from '../motion.js';
import { icon } from '../icons.js';
import { sources, onFail } from '../video.js';

// seconds in the loop (30 pictures a second)
const LINES = [[0, 'A perfect sweater comes back.'], [2.7, 'It travels alone, in its own parcel.'], [4.7, 'You pay for every single one.'], [8, 'The warehouse finds it perfect.'], [9.6, 'Now look first.'], [10.9, 'Checked where it’s handed over.'], [14, 'Shipped together, at a much lower cost.']];
// Before and after these moments nothing moves, and the film shows exactly the still picture. There the still itself is shown: it is sharper than any film.
const MOVES = [1.24, 16.5];

export default function hero(fig) {
  const cap = $('figcaption', fig), pic = $('img', fig), small = matchMedia('(max-width:820px)').matches || navigator.connection?.saveData;
  cap.innerHTML = '<span></span>'; const line = cap.firstChild; let cur = -1, timer;
  const say = i => { if (i === cur) return; cur = i; line.style.opacity = 0; clearTimeout(timer); timer = setTimeout(() => { line.textContent = LINES[i][1]; line.style.opacity = 1; }, 240); };
  if (calm.matches || navigator.connection?.saveData) return;
  const fine = !small && fig.offsetWidth * devicePixelRatio > 1500;
  const v = make(`<video muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1">${sources('hero', small ? 960 : fine ? 1600 : 1200, small ? 960 : 1200)}</video>`);
  v.muted = true; put(v, 'opacity', '0');
  // whatever moves by itself can be stopped
  let held = false, moving = false; const pp = make('<button class="hold" type="button"></button>'), face = () => { pp.innerHTML = held ? icon.play() : icon.pause(); pp.setAttribute('aria-label', held ? 'Play the animation' : 'Pause the animation'); };
  const play = () => v.play().catch(err => { if (err.name !== 'AbortError' && v.paused && v.isConnected && !calm.matches) { held = true; face(); if (!pp.isConnected) fig.append(pp); } });
  pp.addEventListener('click', () => { held = !held; held ? v.pause() : play(); face(); }); face();
  onFail(v, () => { v.remove(); pp.remove(); clearTimeout(timer); line.textContent = ''; });
  pic.closest('picture').after(v);
  const sc = scene({ el: fig, enter() { if (!held && !calm.matches && v.isConnected) play(); }, leave() { v.pause(); }, frame() {
    if (calm.matches || !v.isConnected) return false;
    const t = v.currentTime; put(v, 'opacity', t > MOVES[0] && t < MOVES[1] ? '1' : '0');
    let i = LINES.length - 1; while (i && t < LINES[i][0]) i--;
    const playing = moving && !v.paused && v.readyState > 2; if (playing) say(i); return playing;
  } });
  for (const n of ['waiting', 'pause']) v.addEventListener(n, () => { moving = false; });
  v.addEventListener('playing', () => { if (calm.matches) { v.pause(); return; } moving = true; if (!pp.isConnected) fig.append(pp); wake(sc); });
  calm.addEventListener('change', () => {
    pp.hidden = calm.matches;
    if (calm.matches) { v.pause(); v.currentTime = 0; put(v, 'opacity', '0'); clearTimeout(timer); line.textContent = ''; cur = -1; }
    else if (sc.on && !held && v.isConnected) play();
  });
}
