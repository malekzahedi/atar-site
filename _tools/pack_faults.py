#!/usr/bin/env python3
"""The four garments that need work, for the end of the problem scene: a coffee ring, a hole, a pulled thread, make-up on the collar.

    <python with numpy, opencv, Pillow> _tools/pack_faults.py <studio/renders/site/box/garments>

Takes the rendered folded garments (480 x 480 = 46 cm) and puts one fault into each: dye in the wool, yarn with its own light and shade.
Writes assets/img/box/four-l.webp (4 x 480) and four-s.webp (4 x 300). Order: oat, blue, stripe, sage."""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'assets/img/box'
K = 3                                      # everything is drawn three times larger
CM = 480 / 46 * K                          # one centimetre in these pixels
rng = np.random.default_rng(5)

lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
enc = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055)
LUMA = np.array([.2126, .7152, .0722], np.float32)
blur = lambda m, s: cv2.GaussianBlur(m, (0, 0), s)
smooth = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))


def load(name):
    a = np.asarray(Image.open(SRC / name).convert('RGBa'), np.float32) / 255
    a = cv2.resize(a, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
    al = np.clip(a[..., 3:], 0, 1)
    return lin(np.clip(a[..., :3] / np.maximum(al, 1e-3), 0, 1)).astype(np.float32), al


def noise(h, w, cx, cy=None):
    cy = cy or cx
    n = cv2.resize(rng.normal(size=(int(h / cy) + 4, int(w / cx) + 4)).astype(np.float32), (w + int(2 * cx), h + int(2 * cy)), interpolation=cv2.INTER_CUBIC)
    return n[:h, :w]


def grid(x, x0, y0):
    h, w = x.shape[:2]
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    return X - x0, Y - y0


def valleys(x):
    """the wool drinks more between the stitches"""
    l = x @ LUMA
    return np.clip(1 + .6 * (1 - l / (blur(l, 5 * K / 3) + 1e-4)), .7, 1.5)


def ring(x):
    """a wet cup stood here: the same ring as in the parcel of the conflict scene (studio/blender/site_box.py, cup_ring), at the same place"""
    h, w = x.shape[:2]
    X, Y = grid(x, .600 * w, .640 * h)
    X, Y = X / CM * 10 / 1.62 * 1.085, -Y / CM * 10 / 1.62 * 1.085                # millimetres; 1.62 = drawn larger than there, it has to be seen from afar
    R, t0, g, p = 24.0, 2.1, 5.2, 2.0
    a, r = np.arctan2(Y, X), np.hypot(X, Y)
    th = np.maximum(t0 * (1 + .62 * np.cos(a - g) + .16 * np.sin(3 * a + p) + .10 * np.sin(5 * a + 2.1 * p) + .07 * np.sin(11 * a + p)), .62)
    k = th - np.abs(r - (R + .55 * np.sin(2 * a + p) + .30 * np.sin(5 * a + 1.7 * p)))
    for q, d, rad in ((g - .42, R + 8.6, 1.9), (g - .20, R + 12.8, .95), (g + .55, R + 7.2, .85)):
        dx, dy = X - d * np.cos(q), Y - d * np.sin(q); b = np.arctan2(dy, dx)
        k = np.maximum(k, rad * (1 + .16 * np.sin(2 * b + q) + .09 * np.sin(3 * b + d)) - np.hypot(dx, dy))
    film = np.clip((R - r) / 3, 0, 1) * np.clip((r / R - .35) * 1.4, 0, 1) * (.5 + .5 * np.cos(a - g))
    inside = smooth(k / .9 + .5)
    d = inside * (.92 + .34 * np.exp(-((k - .35) / .55) ** 2)) + (1 - inside) * .24 * np.exp(-np.maximum(-k, 0) / 1.3)
    d = np.maximum(d, .16 * film) * (1 + .09 * noise(h, w, .8 * CM))
    return x * np.power(np.array([.505, .325, .180], np.float32), (blur(d.astype(np.float32), 1.2) * valleys(x) * 1.22)[..., None])


def yarn(x, pts, thick, colour, light=1.0, drop=.35, soft=.16):
    """a loose piece of yarn on top: its shadow first, then the twisted yarn itself"""
    h, w = x.shape[:2]
    P = np.array(pts, np.float32) * CM
    t = np.linspace(0, 1, 420)
    n = len(P) - 1                                          # Bezier curve of any degree
    from math import comb
    C = sum(comb(n, i) * (1 - t)[:, None] ** (n - i) * t[:, None] ** i * P[i] for i in range(n + 1))
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    line = lambda off, th: cv2.polylines(np.zeros((h, w), np.float32), [np.round((C + off) * 16).astype(np.int32)], False, 1.0, max(1, int(round(th))), cv2.LINE_AA, 4)
    up = np.sin(np.pi * t)[:, None]                         # the middle of the loop stands highest, so its shadow falls furthest
    sh = np.zeros((h, w), np.float32)
    for k in range(0, 420 - 21, 14):
        q = C[k:k + 21] + np.array([.30, .42]) * CM * drop * (.35 + up[k])
        sh = np.maximum(sh, cv2.polylines(np.zeros((h, w), np.float32), [np.round(q * 16).astype(np.int32)], False, 1.0, int(thick * 1.1), cv2.LINE_AA, 4))
    x = x * (1 - .62 * blur(sh, soft * CM))[..., None]
    m = line(0, thick)
    # light from the upper left: one side brighter; the twist: slanting plies
    e = blur(m, thick * .28)
    gx, gy = cv2.Sobel(e, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(e, cv2.CV_32F, 0, 1, ksize=3)
    side = np.clip((gx + gy) / (np.abs(gx + gy).max() + 1e-6), -1, 1)
    ply = np.zeros((h, w), np.float32)
    T = np.gradient(C, axis=0); T /= np.hypot(*T.T)[:, None] + 1e-6
    for u in np.arange(0, s[-1], thick * .62):
        i = int(np.searchsorted(s, u)); i = min(i, 419)
        c, d, nn = C[i], T[i], np.array([-T[i][1], T[i][0]])
        a, b = c - nn * thick * .62 - d * thick * .34, c + nn * thick * .62 + d * thick * .34
        cv2.line(ply, tuple(np.round(a * 16).astype(int)), tuple(np.round(b * 16).astype(int)), 1.0, max(1, int(thick * .2)), cv2.LINE_AA, 4)
    col = np.array(colour, np.float32) * light
    body = col * (1 + .42 * side - .34 * blur(ply, .8))[..., None]
    fuzz = blur(line(0, thick * 1.7), thick * .5)[..., None] * .16       # loose fibres around it
    x = x * (1 - fuzz) + col * 1.1 * fuzz
    return x * (1 - m[..., None]) + np.clip(body, 0, 1) * m[..., None]


def hole(x):
    """moth or button: the knit has opened, one sees the darker layer below"""
    h, w = x.shape[:2]
    x0, y0 = .40 * w, .585 * h
    X, Y = grid(x, x0, y0)
    a = np.arctan2(Y, X)
    R = CM * (2.55 + .34 * np.sin(2 * a + .5) + .26 * np.sin(3 * a + 1.9) + .13 * np.sin(7 * a) + .10 * np.sin(11 * a + 1))
    r = np.hypot(X, Y * 1.14)
    m = smooth((R - r) / 4 + .5)
    # the knit around it is stretched and stands up a little: a light rim towards the light, a dark one away from it
    rim = np.exp(-((r - R - .16 * CM) / (.22 * CM)) ** 2)
    x = x * (1 + rim * (.32 * np.clip((X + Y) / (r + 1) * .9, -1, 1)))[..., None]
    under = np.roll(x, (int(1.7 * CM), int(.9 * CM)), (0, 1)) * np.array([.23, .24, .28], np.float32)
    shade = blur((1 - m).astype(np.float32), .34 * CM); shade = np.roll(shade, (int(.42 * CM), int(.34 * CM)), (0, 1))
    under = under * (1 - .82 * np.clip(shade * 1.25, 0, 1))[..., None]
    x = x * (1 - m[..., None]) + under * m[..., None]
    c = x[int(y0 - 5 * CM):int(y0 - 3.6 * CM), int(x0 - 2 * CM):int(x0 + 2 * CM)].reshape(-1, 3).mean(0) * 1.12
    # open loops along the edge
    for q in np.arange(0, 2 * np.pi, .21):
        if rng.random() < .42: continue
        q += rng.uniform(-.1, .1)
        Rq = CM * (2.55 + .34 * np.sin(2 * q + .5) + .26 * np.sin(3 * q + 1.9) + .13 * np.sin(7 * q) + .10 * np.sin(11 * q + 1))
        e, tn = np.array([np.cos(q), np.sin(q) / 1.14]), np.array([-np.sin(q), np.cos(q)]); e = e + tn * rng.uniform(-.5, .5)
        o = np.array([x0, y0]) + e * (Rq + .10 * CM); l, b = rng.uniform(.16, .62) * CM, rng.uniform(.10, .19) * CM
        x = yarn(x, np.array([o - tn * b, o - tn * b * 1.3 - e * l, o + tn * b * 1.3 - e * l, o + tn * b]) / CM, .125 * CM, c, 1.0, .35, .07)
    o = np.array([x0, y0]) / CM
    x = yarn(x, [o + [-2.2, .3], o + [-1.0, 1.0], o + [-.4, -.8], o + [.5, .5], o + [.7, 1.1]], .15 * CM, c, 1.05, .8, .1)
    return yarn(x, [o + [1.7, 1.5], o + [2.6, 2.6], o + [1.2, 3.6], o + [2.9, 4.4]], .15 * CM, c, 1.05, .7, .1)


def snag(x):
    """a thread has been pulled: a long loop, and the knit around it drawn together"""
    h, w = x.shape[:2]
    x0, y0 = .44 * w, .578 * h
    X, Y = grid(x, x0, y0)
    f = np.exp(-(Y / (.34 * CM)) ** 2) * np.exp(-(X / (6.5 * CM)) ** 2)                      # this one row is drawn towards the spot
    g = np.exp(-(np.hypot(X, Y * 1.3) / (1.9 * CM)) ** 2)
    mx, my = np.mgrid[0:h, 0:w][::-1].astype(np.float32)
    bend = .62 * CM * np.exp(-(X / (3.1 * CM)) ** 2) * np.exp(-(Y / (2.3 * CM)) ** 2)
    x = cv2.remap(x, (mx + np.sign(X) * f * .5 * CM).astype(np.float32), (my - bend * np.sign(Y + 1e-3) * (1 - np.exp(-(Y / (.5 * CM)) ** 2))).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    line = np.exp(-(Y / (.13 * CM)) ** 2) * np.exp(-(X / (6.2 * CM)) ** 2)
    x = x * (1 - .5 * line - .22 * g)[..., None]
    c, o = lin(np.array([44, 55, 92], np.float32) / 255), np.array([x0, y0]) / CM
    x = yarn(x, [o + [-.3, 0], o + [-6.2, 1.2], o + [-4.6, 10.2], o + [3.4, 13.2], o + [9.4, 9.4], o + [2.4, 3.2], o + [.4, 0]], .27 * CM, c, 1.0, 1.0, .17)
    return yarn(x, [o + [.5, -.1], o + [3.4, -2.6], o + [4.8, 1.8], o + [8.2, -2.8], o + [9.8, .6]], .25 * CM, c, 1.0, .9, .14)


def makeup(x):
    """foundation from getting dressed: a smear over the collar and the chest"""
    h, w = x.shape[:2]
    X, Y = grid(x, .585 * w, .268 * h)
    q = np.deg2rad(-17)
    u, v = X * np.cos(q) + Y * np.sin(q), -X * np.sin(q) + Y * np.cos(q)
    wav = (.42 * np.sin(u / (1.9 * CM)) + .2 * np.sin(u / (.8 * CM) + 1)) * CM
    base = np.exp(-(np.abs(u) / (4.7 * CM)) ** 3 - (np.abs(v + wav) / (1.75 * CM)) ** 2.6)
    st = noise(h, w, 4.2 * CM, .30 * CM); M = cv2.getRotationMatrix2D((.585 * w, .268 * h), 17, 1)
    st = cv2.warpAffine(st, M, (w, h), borderMode=cv2.BORDER_REFLECT)
    d = np.clip(base * (.86 + .38 * st + .16 * noise(h, w, .7 * CM)) - .2, 0, 1) / .8
    v2 = grid(x, .70 * w, .40 * h); d = np.maximum(d, np.clip(.8 * np.exp(-(np.hypot(v2[0], v2[1] * 1.5) / (1.15 * CM)) ** 2.4) * (.8 + .3 * st) - .1, 0, 1))
    l = x @ LUMA
    tex = np.clip(l / (blur(l, 7 * K / 3) + 1e-4), .35, 1.5)                                  # it sits on the crowns of the stitches
    k = np.clip(blur(d.astype(np.float32), 1.6) * (.55 + .5 * tex), 0, .94)[..., None]
    shade = (blur(l, 9 * K) / np.percentile(l[h // 2:h // 2 + 90, w // 3:w // 2], 60))[..., None]
    return x * (1 - k) + lin(np.array([216, 152, 126], np.float32) / 255) * np.clip(shade, .5, 1.2) * tex[..., None] ** .8 * k


cells = []
for f, fn in (('0_oat.png', ring), ('6_blue.png', hole), ('4_stripe.png', snag), ('3_sage.png', makeup)):
    x, al = load(f)
    y = np.clip(enc(np.clip(fn(x).astype(np.float32), 0, 1)), 0, 1)
    # what hangs over the garment's own edge would need alpha: nothing here does
    a = np.concatenate([y * al, al], 2).astype(np.float32)
    cells.append(a)
for tag, n, q in (('l', 480, 82), ('s', 300, 80)):
    s = np.concatenate([cv2.resize(c, (n, n), interpolation=cv2.INTER_AREA) for c in cells], 1)
    al = np.clip(s[..., 3:], 0, 1); rgb = np.where(al > 1e-3, s[..., :3] / np.maximum(al, 1e-3), 0)
    p = OUT / f'four-{tag}.webp'
    Image.fromarray((np.concatenate([np.clip(rgb, 0, 1), al], 2) * 255 + .5).astype(np.uint8), 'RGBA').save(p, 'WEBP', quality=q, alpha_quality=84, method=6)
    print(f'{p.name:14} {4 * n}x{n}  {p.stat().st_size / 1024:.0f} KB')
