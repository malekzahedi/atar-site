#!/usr/bin/env python3
"""Pictures for the pilot overview (_tools/pilot/pilot.html), flattened and small, so that the PDF stays under a megabyte.
    <python with Pillow> _tools/pilot/pictures.py <studio/renders>"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
R = Path(sys.argv[1]); O = Path(__file__).resolve().parent; DEEP, DAY = (18, 51, 39), (241, 243, 242)
def shadow(im, s=26, k=.5, dx=16, dy=22):
    pad = s * 3; c = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad)); a = Image.new('L', c.size); a.paste(im.getchannel('A'), (pad + dx, pad + dy)); a = a.filter(ImageFilter.GaussianBlur(s)).point(lambda v: int(v * k))
    c.paste((0, 0, 0, 255), (0, 0), a); c.alpha_composite(im, (pad, pad)); return c
def label(im):                                                  # the rendered parcel has an empty label: print one on it
    L = Image.new('RGBA', (440, 262), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x = 34
    for y, w in ((34, 170), (56, 120), (78, 150)): d.rounded_rectangle((34, y, 34 + w, y + 9), 4, fill=(20, 28, 24, 210))
    d.rounded_rectangle((330, 30, 404, 86), 8, fill=(20, 28, 24, 235)); i = 0
    while x < 400: w = (3, 5, 2, 7, 3, 2, 4)[i % 7]; d.rectangle((x, 124, x + w, 226), fill=(20, 28, 24, 235)); x += w + (4, 3, 6, 3, 5)[i % 5]; i += 1
    return L
def parcel(w):
    im = Image.open(R / 'site/box/closed_large.png').convert('RGBA'); b = im.getchannel('A').getbbox(); im = im.crop(b); k = 1000 / im.width; im = im.resize((1000, round(im.height * k)), Image.LANCZOS)
    lx, ly = round(im.width * .235), round(im.height * .372); L = label(im).resize((round(im.width * .53), round(im.width * .53 * 262 / 440)), Image.LANCZOS); im.alpha_composite(L, (lx, ly)); return im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
def put(c, im, x, y, rot=0): im = shadow(im.rotate(rot, Image.BICUBIC, expand=True)); c.paste(im, (round(x - im.width / 2), round(y - im.height / 2)), im)
def save(c, n, q=84): c.convert('RGB').save(O / n, quality=q, subsampling=0, optimize=True); print(n, c.size, round((O / n).stat().st_size / 1024), 'KB')
W, H = 660, 400
c = Image.new('RGB', (W, H), DEEP); put(c, parcel(226), W / 2, H / 2, -7); save(c, 'today-1.jpg')
c = Image.new('RGB', (W, H), DEEP); put(c, parcel(150), 140, 214, 6); put(c, parcel(174), 340, 188, -5); put(c, parcel(140), 526, 226, 9); save(c, 'today-2.jpg')
c = Image.new('RGB', (W, H), DEEP); o = Image.open(R / 'site/box/conflict/0023.png').convert('RGBA'); o = o.crop(o.getchannel('A').point(lambda v: 255 * (v > 200)).getbbox()); o.thumbnail((370, 370), Image.LANCZOS); put(c, o, W / 2, H / 2 + 4, 4); save(c, 'today-3.jpg')
c = Image.open(R / 'ui/counter_site.png').convert('RGB').crop((70, 200, 1770, 200 + round(1700 * H / W))).resize((W, H), Image.LANCZOS); save(c, 'atar-1.jpg')
c = Image.open(R / 'site/walk_one/0118.png').convert('RGB'); x0, y0, w = 546, 398, 560; c = c.crop((x0, y0, x0 + w, y0 + round(w * H / W))).resize((W, H), Image.LANCZOS); save(c, 'atar-2.jpg')
s = next(p for p in (R / 'plates/rail_return/h/0059.jpg', R / 'plates_new/rail_return/h/0059.jpg') if p.exists() and p.stat().st_mtime > 1798154000)   # back on sale: last picture of film 1
c = Image.open(s).convert('RGB').crop((430, 84, 1510, 84 + round(1080 * H / W))); save(c.resize((W, H), Image.LANCZOS), 'atar-3.jpg')
c = Image.open(R / 'ui/sage_stain.png').convert('RGB'); c = c.crop((60, 120, 1140, 960)); save(c.resize((900, 700), Image.LANCZOS), 'stain.jpg', 82)
e = Image.open(R / 'site/knit/two-euro.png').convert('RGBA'); g = Image.new('RGBA', e.size, DAY + (255,)); g.alpha_composite(e); q = g.convert('L').point(lambda v: 255 * (v < 200)).filter(ImageFilter.MinFilter(9)).getbbox(); g = g.crop((q[0] - 16, q[1] - 16, q[2] + 40, q[3] + 40)); g.thumbnail((1200, 1200), Image.LANCZOS); save(g, 'two-euro.jpg', 78)
e = Image.open(R / 'site/station/station.png').convert('RGBA'); g = Image.new('RGBA', e.size, DAY + (255,)); g.alpha_composite(e); g = g.crop((180, 60, 1600, 1960)); g.thumbnail((1000, 1000), Image.LANCZOS); save(g, 'station.jpg', 84)
