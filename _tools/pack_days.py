#!/usr/bin/env python3
"""Packs the calendar for the market section.

    <python with Pillow, numpy> _tools/pack_days.py <folder with base.png one.png two.png cal.json>

base  the page without yarn, one: the first strand on all sixteen days, two: the second strand on the twelve certain days as well.
All three come from the same camera, so a day can be cut out of `one` or `two` and laid over `base`.
Result: one picture with the page on top and the cut-out strands below it (days.avif, days.webp; days-s for phones) and days.json:
w, h: size of the page; days: [{ at: [x, y, w, h], s: [[u, v, ax, ay, bx, by], …] }], u v: where the strand lies in the picture, a b: its two ends"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'assets/img'
base, one, two = (Image.open(src / f'{n}.png').convert('RGBA') for n in ('base', 'one', 'two'))
cal = json.loads((src / 'cal.json').read_text())
days = cal['days'] if isinstance(cal, dict) else cal
if isinstance(days, dict): days = [days[k] for k in sorted(days, key=int)]
W, H = base.size


def ends(d, k):
    """The two ends of strand k (0 the first, 1 the second), whatever the renderer called them."""
    s = d.get('strands') or d.get('s') or d.get('ends')
    if s is None: s = [d.get('one') or d.get('a'), d.get('two') or d.get('b')]
    s = s[k] if k < len(s) else None
    return None if not s else [float(v) for p in s for v in p]


def pack(width, name, q, webp):
    k = width / W
    size = (width, round(H * k))
    ims = [im.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA') if k != 1 else im for im in (base, one, two)]
    cells = []
    for d in days:
        x, y, w, h = (d.get('box') or d.get('at'))[:4]
        x0, y0, x1, y1 = int(x * k), int(y * k), int(np.ceil((x + w) * k)), int(np.ceil((y + h) * k))
        cells.append(((x0, y0, x1 - x0, y1 - y0), [e for e in (ends(d, 0), ends(d, 1)) if e]))
    u = v = row = 0
    place = []
    for (x, y, w, h), s in cells:
        for j, e in enumerate(s):
            if u + w > width: u, v, row = 0, v + row + 2, 0
            place.append((j, x, y, w, h, u, v, e)); u += w + 2; row = max(row, h)
    atlas = Image.new('RGBA', (width, size[1] + 2 + v + row))
    atlas.paste(ims[0], (0, 0))
    res, n = [], 0
    for (x, y, w, h), s in cells:
        t = []
        for _ in s:
            j, *_r, u, v, e = place[n]; n += 1
            atlas.paste(ims[1 + j].crop((x, y, x + w, y + h)), (u, size[1] + 2 + v))
            t.append([u, size[1] + 2 + v] + [round(c * k, 1) for c in e])
        res.append({'at': [x, y, w, h], 's': t})
    a, b = out / f'{name}.avif', out / f'{name}.webp'
    atlas.save(a, quality=q, speed=4); atlas.save(b, quality=webp, alpha_quality=88, method=6)
    (out / f'{name}.json').write_text(json.dumps({'w': size[0], 'h': size[1], 'days': res}, separators=(',', ':')))
    print(f'{name:8} {atlas.width}x{atlas.height}  avif {a.stat().st_size / 1024:.0f} KB, webp {b.stat().st_size / 1024:.0f} KB')


pack(W, 'days', 54, 80)
pack(840, 'days-s', 54, 80)
