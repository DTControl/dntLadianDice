# v145 symbol (user, Dec 10): Wind = three gusts, each curling at the end. One-colour mask, like the rest.
from PIL import Image, ImageDraw
import os, math
D = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'dice', 'sym')
W = (255, 255, 255, 255)
def bake(draw_fn, size, scale=4):
    big = Image.new('L', (size[0] * scale, size[1] * scale), 0)
    draw_fn(ImageDraw.Draw(big), scale)
    small = big.resize(size, Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    out = Image.new('RGBA', size, (0, 0, 0, 0)); out.paste(W, (0, 0), small); return out
def wind(d, k):
    for y0, x1, r, w in ((22, 40, 8, 5), (40, 50, 7, 5), (56, 32, 6, 5)):
        d.line([(6 * k, y0 * k), (x1 * k, y0 * k)], fill=255, width=w * k)   # the gust
        pts = []                                                                 # and its curl
        for i in range(0, 281, 10):  # from the bottom of a circle sitting on the line's end, round the right side, over the top
            a = math.radians(90 - i); pts.append(((x1 + r * math.cos(a)) * k, (y0 - r + r * math.sin(a)) * k))
        d.line(pts, fill=255, width=w * k, joint='curve')
save = lambda im, n: im.save(os.path.join(D, n + '.png'))
save(bake(wind, (64, 64)), 'wind')
print('ok')
