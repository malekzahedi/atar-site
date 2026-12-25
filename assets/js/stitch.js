// The running stitch: sewn around a control when the hand or the keyboard focus arrives.
let n = 0;
const NS = 'http://www.w3.org/2000/svg';

export function stitch(btn) {
  if (btn.querySelector('svg.st')) return;
  const id = 'st' + ++n, i = 4.5, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'st');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<mask id="${id}" maskUnits="userSpaceOnUse"><rect pathLength="1"/></mask><g mask="url(#${id})"><rect/></g>`;
  btn.append(svg);
  const mask = svg.querySelector('mask'), [m, r] = svg.querySelectorAll('rect');
  const size = () => {
    const w = btn.offsetWidth, h = btn.offsetHeight;
    if (!w) return;
    const rad = Math.max(2, parseFloat(getComputedStyle(btn).borderRadius) * .62 - i);
    for (const e of [m, r]) for (const [k, v] of Object.entries({ x: i, y: i, width: w - 2 * i, height: h - 2 * i, rx: rad })) e.setAttribute(k, v);
    for (const [k, v] of Object.entries({ x: -9, y: -9, width: w + 18, height: h + 18 })) mask.setAttribute(k, v);
    // a whole number of stitches around the edge
    const per = 2 * (w + h - 4 * i) - rad * 1.72, k = Math.max(8, Math.round(per / 9.8));
    r.style.strokeDasharray = `${(per / k * .53).toFixed(2)} ${(per / k * .47).toFixed(2)}`;
  };
  new ResizeObserver(size).observe(btn);
}
