# v144 symbols (user, Dec 9): Slice = an attack that applies Bleeding (three slash marks and a drop),
# Bloodsuck = Lancerion's ult (a drop with a fang bite), Toxic dart. One-colour masks, like the rest.
from PIL import Image, ImageDraw
import os, math
D = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'dice', 'sym')
W = (255, 255, 255, 255)
def save(im, n): im.save(os.path.join(D, n + '.png'))
def bake(draw_fn, size, scale=4):
    big = Image.new('L', (size[0] * scale, size[1] * scale), 0)
    draw_fn(ImageDraw.Draw(big), scale)
    small = big.resize(size, Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    out = Image.new('RGBA', size, (0, 0, 0, 0)); out.paste(W, (0, 0), small); return out
def drop(d, k, cx, cy, r):
    d.ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k], fill=255)
    d.polygon([(cx - r * .9) * k, (cy - r * .4) * k, cx * k, (cy - r * 2.4) * k, (cx + r * .9) * k, (cy - r * .4) * k], fill=255)
def slice_(d, k):  # three diagonal slash crescents, a blood drop below
    for o in (-12, 0, 12):
        pts = []
        for i in range(21):
            t = i / 20
            x = 10 + o + t * 40; y = 46 - t * 40
            pts.append((x, y))
        for i in range(20, -1, -1):
            t = i / 20; w = math.sin(t * math.pi) * 4.2
            x = 10 + o + t * 40 + w; y = 46 - t * 40 + w
            pts.append((x, y))
        d.polygon([v * k for p in pts for v in p], fill=255)
    drop(d, k, 48, 54, 6)
save(bake(slice_, (64, 64)), 'slice')
def suck(d, k):  # a big drop with two fangs biting into it
    d.rectangle([6 * k, 2 * k, 58 * k, 7 * k], fill=255)                  # the jaw line
    d.polygon([v * k for v in (8, 6, 20, 6, 14, 26)], fill=255)          # left fang
    d.polygon([v * k for v in (44, 6, 56, 6, 50, 26)], fill=255)         # right fang
    drop(d, k, 32, 47, 13)
save(bake(suck, (64, 64)), 'bloodsuck')
print('ok')
