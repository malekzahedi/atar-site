#!/usr/bin/env python3
"""Packs the rendered walkthrough (one garment, one take) into the small pictures the solution scene loads.

    <python with Pillow> _tools/pack_walk.py <folder with 0000.png ...> --rest 0,40,80,120,149 [--step 1] [--fine <folder with the resting pictures at 2400 px>]
    <python with Pillow> _tools/pack_walk.py --only-fine <folder> --rest 0,40,80,120,149        (the others stay as they are)

l = 1400 px for sharp and large screens, s = 800 px for phones, both AVIF; the resting pictures also as WebP for old browsers.
x = the resting pictures at 2400 px: sharp screens lay them on top wherever the scene rests.
Pictures with alpha are laid on the ground colour of the page. Existing files are written over, nothing is deleted."""
import argparse, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image
from ground import save
OUT = Path(__file__).resolve().parent.parent / 'assets/img/walk'
DAY = (0xF1, 0xF3, 0xF2)
SETS = (('l', 1400, 46), ('s', 800, 46))
Q_REST = {'l': 60, 's': 54, 'x': 52}                    # the eye rests on these


def one(job):
    i, src, rest = job
    im = Image.open(src)
    if im.mode == 'RGBA': g = Image.new('RGBA', im.size, DAY + (255,)); g.alpha_composite(im); im = g
    im = im.convert('RGB'); n = {}
    for d, w, q in SETS:
        p = im if im.width == w else im.resize((w, w), Image.LANCZOS)
        f = OUT / d / f'{i:03d}.avif'; save(p, f, DAY, quality=Q_REST[d] if rest else q, speed=6); n[d] = f.stat().st_size
        if rest: save(p, f.with_suffix('.webp'), DAY, quality=64, method=6)
    return n


def box(src):
    """Where the things lie in a resting picture (left, top, right, bottom as shares), soft shadows left out."""
    import numpy as np
    im = Image.open(src)
    if im.mode == 'RGBA': g = Image.new('RGBA', im.size, DAY + (255,)); g.alpha_composite(im); im = g
    d = np.abs(np.asarray(im.convert('RGB').resize((400, 400), Image.LANCZOS)).astype(int) - DAY).max(2) > 26
    x, y = np.where(d.sum(0) > 2)[0], np.where(d.sum(1) > 2)[0]
    return [round(float(v) / 400, 3) for v in (x[0], y[0], x[-1] + 1, y[-1] + 1)] if len(x) and len(y) else [0, 0, 1, 1]


def fine(job):
    k, src = job
    im = Image.open(src)
    if im.mode == 'RGBA': g = Image.new('RGBA', im.size, DAY + (255,)); g.alpha_composite(im); im = g
    f = OUT / 'x' / f'{k:03d}.avif'; save(im.convert('RGB'), f, DAY, quality=Q_REST['x'], speed=5); return f.stat().st_size


def pack_fine(folder, use, rest):
    (OUT / 'x').mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(3) as ex: s = list(ex.map(fine, [(use.index(r), Path(folder) / f'{r:04d}.png') for r in rest]))
    print('x:', len(s), 'pictures,', ', '.join(f'{v // 1024} KB' for v in s))


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('src', nargs='?'); a.add_argument('--fine'); a.add_argument('--only-fine'); a.add_argument('--rest', required=True); a.add_argument('--step', type=int, default=1); a.add_argument('--jobs', type=int, default=4); a = a.parse_args()
    rest = [int(x) for x in a.rest.split(',')]
    if a.only_fine:
        J = json.load(open(OUT / 'walk.json')); assert a.step == 1 and J['rest'] == rest, 'other resting pictures than in walk.json'
        pack_fine(a.only_fine, list(range(J['n'])), rest); J['fine'] = True; json.dump(J, open(OUT / 'walk.json', 'w'), separators=(',', ':')); sys.exit()
    fr = sorted(p for p in Path(a.src).iterdir() if p.suffix in ('.png', '.jpg') and p.stem.isdigit())
    use = sorted(set(range(0, len(fr), a.step)) | set(rest))
    for d, *_ in SETS: (OUT / d).mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(a.jobs) as ex: sizes = list(ex.map(one, [(k, fr[i], i in rest) for k, i in enumerate(use)]))
    if a.fine: pack_fine(a.fine, use, rest)
    json.dump({'n': len(use), 'ext': 'avif', **({'fine': True} if a.fine else {}), 'rest': [use.index(r) for r in rest], 'box': [box(fr[r]) for r in rest]}, open(OUT / 'walk.json', 'w'), separators=(',', ':'))
    for d, *_ in SETS: print(f'{d}: {len(use)} pictures, {sum(s[d] for s in sizes) / 1e6:.1f} MB, biggest {max(s[d] for s in sizes) // 1024} KB')
    old = [p for d, *_ in SETS for p in (OUT / d).iterdir() if int(p.stem) >= len(use)]
    if old: print(f'{len(old)} older files are no longer used, for example {old[0]}')
