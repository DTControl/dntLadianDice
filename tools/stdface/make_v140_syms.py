# v140 symbols (user, Dec 8): a knife = the standard for Targeted light attacks (the Thief's backstab),
# and an explosion for Ricardo Eduardo's fire 3x3. One-colour masks, like the rest.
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
def knife(d, k):  # a dagger pointing up-right: blade, guard, grip, pommel
    S = lambda *v: [x * k for x in v]
    d.polygon(S(26, 38, 58, 2, 60, 4, 34, 46), fill=255)       # blade edge (wide)
    d.polygon(S(26, 38, 34, 46, 30, 42), fill=255)
    d.line(S(30, 42, 56, 6), fill=0, width=2 * k)               # the fuller line
    d.polygon(S(16, 34, 22, 28, 40, 46, 34, 52), fill=255)      # cross guard
    d.polygon(S(10, 46, 22, 36, 28, 42, 16, 54), fill=255)      # grip
    d.ellipse(S(2, 50, 14, 62), fill=255)                       # pommel
save(bake(knife, (64, 64)), 'knife')
def boom(d, k):  # a spiky burst with a hot core ring
    cx, cy, pts = 32, 32, []
    for i in range(24):
        a = i * math.pi / 12 - math.pi / 2
        r = 31 if i % 2 == 0 else (17 if i % 4 == 1 else 21)
        pts += [(cx + r * math.cos(a)) * k, (cy + r * math.sin(a)) * k]
    d.polygon(pts, fill=255)
    d.ellipse([(cx - 11) * k, (cy - 11) * k, (cx + 11) * k, (cy + 11) * k], fill=0)
    d.ellipse([(cx - 6) * k, (cy - 6) * k, (cx + 6) * k, (cy + 6) * k], fill=255)
save(bake(boom, (64, 64)), 'explosion')
print('ok')
