#!/usr/bin/env python3
"""The garment pictures of the product screens, from the 3D sweater (studio/renders/ui). Films and website show the same garment.

    <python with Pillow> _tools/pack_products.py <folder with sage.png navy.png ...>

Every garment fills the same share of its square, so the look frames in assets/product/app.js (ZONES) fit all of them.
The sweaters lie a little askew in the 3D scene (turn: degrees that bring the hem level), and pale wool gets more depth (deep: contrast of the
brightness, about the mean of the wool)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'assets/product/img'
SHARE = .74                                                     # width of the garment in the square


def deeper(im, k, down=0):
    a = np.asarray(im).astype(np.float32); l = a[..., :3] @ np.array([.2126, .7152, .0722], np.float32); m = l[a[..., 3] > 250].mean()
    a[..., :3] = np.clip(a[..., :3] + ((l - m) * (k - 1) - down)[..., None], 0, 255); return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def garment(name, to, size, q=80, turn=0, deep=1, down=0):
    f = src / f'{name}.png'
    if not f.exists(): return print('missing', f.name)
    im = Image.open(f).convert('RGBA')
    if turn: im = im.convert('RGBa').rotate(turn, Image.BICUBIC, expand=True).convert('RGBA')
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox(); w = (x1 - x0) / SHARE; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    sq = Image.new('RGBA', (round(w),) * 2, (0, 0, 0, 0)); sq.paste(im, (round(w / 2 - cx), round(w / 2 - cy)))
    s = sq.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA'); s = deeper(s, deep, down) if deep != 1 else s; p = out / f'{to}.webp'; s.save(p, quality=q, alpha_quality=90, method=6)
    k = im.width / w; print(f'{p.name:14} {size}  {p.stat().st_size / 1024:.0f} KB   picture (x, y) -> square: {k:.4f} * (x - {cx / im.width:.4f}) + .5, {k:.4f} * (y - {cy / im.width:.4f}) + .5')


def close(name, to, box, size, q=78):                            # box: left, top, width as shares of the picture
    f = src / f'{name}.png'
    if not f.exists(): return print('missing', f.name)
    im = Image.open(f).convert('RGB'); l, t, w = (round(v * im.width) for v in box); h = round(w * size[1] / size[0]); p = out / to
    im.crop((l, t, l + w, t + h)).resize(size, Image.LANCZOS).save(p, quality=q, **({'method': 6} if to.endswith('webp') else {'optimize': True, 'progressive': True})); print(f'{p.name:14} {size[0]}x{size[1]}  {p.stat().st_size / 1024:.0f} KB')


# the oat sweater (front, back and its four close-ups) comes from pack_flat.py: the same garment as on the rest of the page
garment('sage_marked_right', 'sage', 1200, 80, -3.38, 1.12)                         # the stain sits above the cuff that is left for the wearer, as on the counter in the films
for c in ('navy', 'rust', 'cream', 'charcoal', 'blue', 'forest'): garment(c, c, 800, 80, 4.2, 1.25 if c == 'cream' else 1.12, 4 if c == 'cream' else 0)
close('sage_stain', 'stain.webp', (0, .13, 1), (720, 480))
