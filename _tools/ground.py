"""AVIF and WebP round colours, so the empty ground of a picture lands one or two levels beside the colour of the page, and a faint box shows.
save() shifts the whole picture by the one level that makes its ground exactly the page's colour after decoding."""
import itertools
import numpy as np
from PIL import Image
TRY = sorted(itertools.product((0, 1, -1, 2, -2), repeat=3), key=lambda o: (sum(map(abs, o)), min(o) < 0))
_good = {}


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) if isinstance(h, str) else tuple(h)


def corners(im):
    a = np.asarray(im.convert('RGB')).astype(int); n = max(4, min(a.shape[:2]) // 100)
    return tuple(int(v) for v in np.median(np.concatenate([a[y, x].reshape(-1, 3) for y in (slice(0, n), slice(-n, None)) for x in (slice(0, n), slice(-n, None))]), 0))


def save(im, path, ground=None, **opt):
    """like Image.save. With a ground: exact ground, if the corners of the picture show it. Returns the shift, or None if nothing was done."""
    if ground is None or max(abs(a - b) for a, b in zip(corners(im), rgb(ground))) > 1: im.save(path, **opt); return None
    ground, key, a = rgb(ground), (rgb(ground), str(path).rsplit('.', 1)[-1], opt.get('quality')), np.asarray(im.convert('RGB')).astype(np.int16)
    for o in ([_good[key]] if key in _good else []) + TRY[:40]:
        Image.fromarray(np.clip(a + np.array(o, np.int16), 0, 255).astype(np.uint8)).save(path, **opt)
        if corners(Image.open(path)) == ground: _good[key] = o; return o
    im.save(path, **opt); print('no exact ground for', path); return None
