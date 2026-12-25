#!/usr/bin/env python3
"""Packs the knitted charts for the market section.

    <python with Pillow, numpy, scipy> _tools/pack_knit.py <folder with patch.png patch-red.png patch.json [patch-index.png] scarf.png>

patch  ten layers, one per knitted row, cut along the real edge of the stitches (each row can be knitted on by itself),
       and the twenty red stitches as single cuts; one atlas (AVIF, WebP for old browsers) and patch.json with the places
scarf  one long picture, two sizes"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'assets/img'


def save(im, name, q=52, webp=78):
    a, b = out / f'{name}.avif', out / f'{name}.webp'
    im.save(a, quality=q, speed=4); im.save(b, quality=webp, alpha_quality=88, method=6)
    print(f'{name:12} {im.width}x{im.height}  avif {a.stat().st_size / 1024:.0f} KB, webp {b.stat().st_size / 1024:.0f} KB')


def fit(im, w): return im if im.width == w else im.convert('RGBa').resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert('RGBA')


def cut(im, mask, pad=0):
    a = np.asarray(im).copy(); m = ndi.gaussian_filter(ndi.binary_dilation(mask, iterations=2).astype(float), .8)
    a[..., 3] = (a[..., 3] * m).round().astype(np.uint8); y, x = np.where(a[..., 3] > 2)
    b = (x.min(), y.min(), x.max() + 1, y.max() + 1); return Image.fromarray(a).crop(b), b


def chart(name, SIZE, q):
    oat, red = (fit(Image.open(src / f).convert('RGBA'), SIZE) for f in ('patch.png', 'patch-red.png'))
    J = json.loads((src / 'patch.json').read_text())
    H = oat.height
    A, R = np.asarray(oat).astype(float), np.asarray(red).astype(float)
    diff = np.abs(A[..., :3] - R[..., :3]).max(2) * (A[..., 3] > 40) > 26                     # where the red stitches are
    idx = next((src / f for f in ('patch-index.png', 'patch_index.png', 'index.png') if (src / f).exists()), None)
    if idx:
        lab = np.asarray(Image.open(idx).convert('L').resize((SIZE, H), Image.NEAREST)).astype(int)     # 0 nothing, stitch number + 1
    else:                                                                                              # a test render without index picture: an even grid
        y, x = np.where(ndi.binary_opening(diff, iterations=3)); step = {}
        c = [int(r) * 10 + int(k) for r, k in J['red']]; print('no index picture, using an even grid')
        ys, xs = np.sort(y), np.sort(x); y0, y1, x0, x1 = ys[0], ys[-1], xs[0], xs[-1]; yy, xx = np.mgrid[0:H, 0:SIZE]
        row = np.clip(((yy - y0) / (y1 - y0) * 10).astype(int), 0, 9); col = np.clip(((xx - x0) / (x1 - x0) * 10).astype(int), 0, 9)
        lab = np.where(A[..., 3] > 200, row * 10 + col + 1, 0)
    near = ndi.distance_transform_edt(lab == 0, return_distances=False, return_indices=True)
    full = lab[near[0], near[1]] - 1                                                                    # every pixel belongs to its nearest stitch
    # where the ten rows and the ten columns lie; yarn far away from its row (the rolled edge) goes to the row next to it
    yy, xx = np.mgrid[0:H, 0:SIZE]; cy = [np.median(yy[(lab - 1) // 10 == r]) for r in range(10)]; cx = [np.median(xx[(lab > 0) & ((lab - 1) % 10 == c)]) for c in range(10)]
    dy, dx = (cy[9] - cy[0]) / 9, (cx[9] - cx[0]) / 9; at = (yy - cy[0]) / dy; rows = full // 10; rows = np.where(np.abs(at - rows) > .95, np.clip(np.round(at), 0, 9), rows).astype(int)
    # the dark gaps above a row come with the row above them, so that a row being knitted has clean tips
    up = np.full((H, SIZE), 99); gaps = lab == 0
    for r in range(9): up = np.where(gaps & (ndi.distance_transform_edt((lab - 1) // 10 != r) < dy * .2) & (rows == r + 1), r, up)
    rows = np.where(up < 99, up, rows)
    # the soft shadow beside the yarn is a layer of its own (black, smooth, so a quarter of the size is enough)
    yarn = ~((A[..., 3] < 225) & (A[..., :3].mean(2) < 45)); near = ndi.distance_transform_edt(yarn, return_distances=False, return_indices=True)
    shade = np.zeros((H, SIZE, 4), np.uint8); shade[..., 3] = ndi.gaussian_filter(np.where(yarn, 0, A[..., 3])[near[0], near[1]], 2).round()
    shade = Image.fromarray(shade); shade = shade.resize((SIZE // 4, H // 4), Image.LANCZOS)
    parts, places = [], []

    for r in range(9, -1, -1): parts.append(cut(oat, (rows == r) & yarn))                                        # knitting grows from the bottom
    grown = ndi.binary_dilation(diff, iterations=2)
    for r, c in J['red']:
        m, n = ndi.label((full == r * 10 + c) & grown); parts.append(cut(red, m == 1 + np.argmax(np.bincount(m.ravel())[1:])))      # the stitch itself, no loose ends
    parts.append((shade, (0, 0, SIZE, H)))
    x = y = h = 0; pos = []; W = SIZE + 8
    for im, b in parts:
        if x + im.width + 4 > W: x, y, h = 0, y + h + 4, 0
        pos.append((x, y)); x += im.width + 4; h = max(h, im.height)
    atlas = Image.new('RGBA', (W, y + h + 4), (0, 0, 0, 0))
    for (im, b), p in zip(parts, pos): atlas.paste(im, p); places.append([int(v) for v in (*p, im.width, im.height, b[0], b[1])])
    save(atlas, name, q)
    (out / f'{name}.json').write_text(json.dumps({'w': SIZE, 'h': H, 'dx': round(dx, 2), 'shade': places[-1][:4], 'rows': places[:10], 'reds': places[10:-1]}, separators=(',', ':')))


only = sys.argv[2:]                                         # nothing, or: chart scarf
if not only or 'chart' in only: chart('patch', 1240, 44); chart('patch-s', 760, 46)      # laptops, phones
if (src / 'scarf.png').exists() and (not only or 'scarf' in only):
    s = Image.open(src / 'scarf.png').convert('RGBA')
    save(fit(s, min(s.width, 3200)), 'scarf'); save(fit(s, 1700), 'scarf-s')
