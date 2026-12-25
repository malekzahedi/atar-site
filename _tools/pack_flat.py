#!/usr/bin/env python3
"""The inspected sweater of the product screens: the same garment, light and stitches as the walkthrough above it (studio/renders/site/flat).

    <python with Pillow, numpy and OpenCV> _tools/pack_flat.py <folder with flat_oat.png and flat_oat_back.png>

oat.webp, back.webp    cut out, with their own soft shadow, so they lie on the page, on a white card and on the green verdict alike
label, cuff, seam      the places the inspection looks at, cut out of the large render pixel for pixel (DETAIL is the same in assets/product/app.js)"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'assets/product/img'
GROUND = np.array([241, 243, 242], np.float32)
DETAIL, SIDE = dict(label=(.4936, .262), cuff=(.180, .728), seam=(.328, .405)), 480           # middle of the place as shares of the picture; pixels


def read(name): return np.asarray(Image.open(src / f'{name}.png').convert('RGB')).astype(np.float32)


def cut(a):
    """wool is warm, ground and shadow are neutral: that finds the edge; whatever it encloses (label, dark gaps) belongs to the garment"""
    h, w = a.shape[:2]; k = max(1, w // 1400)
    warm = np.clip((a[..., 0] - a[..., 2] - 3) / 16, 0, 1); m = (warm > .55).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6 * k + 1,) * 2))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    hole = np.zeros((h + 2, w + 2), np.uint8); f = m.copy(); cv2.floodFill(f, hole, (0, 0), 1); m |= (f == 0).astype(np.uint8)
    core = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (4 * k + 1,) * 2)); near = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (8 * k + 1,) * 2))
    al = np.where(core > 0, 1, np.where(near > 0, warm, 0)).astype(np.float32)
    # what lies behind the edge: ground and shadow, carried inwards a little
    free = (al < .02).astype(np.float32); s = 3. * k; den = cv2.GaussianBlur(free, (0, 0), s) + 1e-4; back = cv2.GaussianBlur(a * free[..., None], (0, 0), s) / den[..., None]; back = np.where(free[..., None] > 0, a, back)
    shade = np.clip(1 - back.mean(2) / GROUND.mean(), 0, 1); shade[shade < .006] = 0
    A = al[..., None]; wool = np.where(A > .02, (a - (1 - A) * back) / np.maximum(A, .02), a); wool = np.clip(wool, 0, 255)
    total = al + (1 - al) * shade; rgb = wool * (al / np.maximum(total, 1e-4))[..., None]
    return np.dstack([rgb, total * 255]).round().clip(0, 255).astype(np.uint8)


def save(x, to, size, q, **kw):
    im = Image.fromarray(x, 'RGBA').convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA'); p = out / to
    im.save(p, quality=q, alpha_quality=86, method=6, **kw); print(f'{to:12} {size}  {p.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    front = read('flat_oat'); save(cut(front), 'oat.webp', 1600, 70); save(cut(read('flat_oat_back')), 'back.webp', 1400, 70)
    n = front.shape[1]
    for to, (x, y) in DETAIL.items():
        l, t = round(x * n) - SIDE // 2, round(y * n) - SIDE // 2; p = out / f'{to}.webp'
        Image.fromarray(front[t:t + SIDE, l:l + SIDE].astype(np.uint8)).save(p, quality=74, method=6); print(f'{p.name:12} {SIDE}  {p.stat().st_size / 1024:.0f} KB   side {SIDE / n:.4f} of the picture')
