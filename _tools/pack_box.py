#!/usr/bin/env python3
"""Packs the rendered parcels (studio/renders/site/box) into the small files the problem scene loads.

    <python with Pillow> _tools/pack_box.py <render folder> [only these sheets: folded,inside]

l = large screens, s = phones. Sheets are 6 columns x 4 rows, garments 4 x 2."""
import json, sys
from pathlib import Path
from PIL import Image
src = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / 'assets/img/box'; out.mkdir(parents=True, exist_ok=True)
J = json.loads((src / 'box.json').read_text())
def sheet(files, cols, size):
    rows = -(-len(files) // cols); s = Image.new('RGBA', (cols * size, rows * size))
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGBA')
        if im.width != size: im = im.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
        s.paste(im, (i % cols * size, i // cols * size))
    return s
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
def save(im, name, q):
    if only and name.split('-')[0] not in only: return
    p = out / f'{name}.webp'; im.save(p, 'WEBP', quality=q, alpha_quality=82, method=6); print(f'{p.name:22} {im.width}x{im.height}  {p.stat().st_size / 1024:.0f} KB')
fr = lambda d: [src / d / f'{i:04d}.png' for i in range(J['frames'])]
g = sorted((src / 'garments').glob('[0-9]_*.png')); ins = [src / 'inside' / f.name for f in g]
for tag, size, q in (('l', 480, 74), ('s', 256, 72)):
    save(sheet(fr('body'), 6, size), f'body-{tag}', q); save(sheet(fr('flaps'), 6, size), f'flaps-{tag}', q)
    save(sheet(ins, 4, min(size, 320)), f'inside-{tag}', q); save(sheet(g, 4, min(size, 320)), f'folded-{tag}', q + 4)
save(sheet([src / 'shadow_closed.png', src / 'shadow_open.png'], 2, 160), 'shadow', 60)
big = Image.open(src / 'closed_large.png').convert('RGBA')
for tag, w in (('l', min(big.width, 2400)), ('s', 1200)): save(big.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA') if w != big.width else big, f'closed-{tag}', 72)
# the opening of the parcel in the conflict scene fills half the window: single sharp pictures, unpacked when needed
cf = src / 'conflict'
if cf.is_dir() and not only:
    for tag, w in (('l', 1000), ('s', 560)):
        d = out / f'conflict-{tag}'; d.mkdir(exist_ok=True); n = 0
        for f in sorted(cf.glob('*.png')):
            im = Image.open(f).convert('RGBA'); im = im if im.width == w else im.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA')
            q = d / f'{f.stem[-3:]}.avif'; im.save(q, quality=54, speed=5, subsampling='4:4:4'); n += q.stat().st_size
            if f == sorted(cf.glob('*.png'))[-1]: im.save(q.with_suffix('.webp'), quality=70, alpha_quality=85, method=6)
        print(f'conflict-{tag}: {n / 1024:.0f} KB')
r = lambda v: round(v, 4)
json.dump({'n': J['frames'], 'colours': [f.stem[2:] for f in g], 'label': [r(J['label'][k]) for k in ('cx', 'cy', 'w', 'h', 'angle_deg')], 'labelLarge': [r(J['label_large'][k]) for k in ('cx', 'cy', 'w', 'h', 'angle_deg')], 'lid': [r(J['lid'][k]) for k in 'xywh'], 'lidLarge': [r(J['lid_large'][k]) for k in 'xywh'], 'light': J['inside_light'], 'conflict': cf.is_dir()}, open(out / 'box.json', 'w'), separators=(',', ':'))
print(open(out / 'box.json').read())
