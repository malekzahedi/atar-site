#!/usr/bin/env python3
"""One rendered picture into the files a page needs: AVIF in several widths, and one WebP for old browsers.

    <python with Pillow> _tools/pack_still.py <render> <name> --w 1400,900 [--q 50] [--ground F1F3F2] [--feather .08] [--crop x,y,w,h]

Writes assets/img/<name>-<width>.avif and assets/img/<name>.webp (the biggest width). Alpha is kept unless --ground is given. --feather lets the edges melt into the ground."""
import argparse
from pathlib import Path
from PIL import Image
from ground import save
OUT = Path(__file__).resolve().parent.parent / 'assets/img'
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('name'); a.add_argument('--w', required=True); a.add_argument('--q', type=int, default=50); a.add_argument('--ground'); a.add_argument('--feather', type=float, default=0); a.add_argument('--crop'); a = a.parse_args()
im = Image.open(a.src); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'PA') else 'RGB')
if a.crop: x, y, w, h = map(int, a.crop.split(',')); im = im.crop((x, y, x + w, y + h))
if a.ground and im.mode == 'RGBA': g = Image.new('RGBA', im.size, tuple(int(a.ground[i:i + 2], 16) for i in (0, 2, 4)) + (255,)); g.alpha_composite(im); im = g.convert('RGB')
if a.ground and a.feather:                            # the outer share of the picture melts into the colour of the page, so no shadow ends at an edge
    g = Image.new('RGB', im.size, tuple(int(a.ground[i:i + 2], 16) for i in (0, 2, 4))); n = 64; r = Image.new('L', (n, n)); d = lambda v: min(1, min(v, n - 1 - v) / (n * a.feather))
    r.putdata([round(255 * (lambda t: t * t * (3 - 2 * t))(d(x) * d(y))) for y in range(n) for x in range(n)]); im = Image.composite(im.convert('RGB'), g, r.resize(im.size, Image.BICUBIC))
def size(w):
    h = round(im.height * w / im.width); return im if w == im.width else im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA') if im.mode == 'RGBA' else im.resize((w, h), Image.LANCZOS)
ws = sorted(map(int, a.w.split(',')), reverse=True)
for w in ws: p = OUT / f'{a.name}-{w}.avif'; s = size(w); save(s, p, a.ground, quality=a.q, speed=4); print(f'{p.name}  {s.width}x{s.height}  {p.stat().st_size / 1024:.0f} KB')
p = OUT / f'{a.name}.webp'; save(size(ws[0]), p, a.ground, quality=74, method=6); print(f'{p.name}  {p.stat().st_size / 1024:.0f} KB')
