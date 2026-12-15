# v139 symbols (user, Dec 8): water melee (sword + water, like the melee fire), Bless (a muscly arm),
# Lifesteal (two fangs and a drop), Cleanse (a heart with a ring cut in it). One-colour masks, like the rest.
from PIL import Image, ImageDraw, ImageChops
import os
D = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'dice', 'sym')
W = (255, 255, 255, 255)
def load(n): return Image.open(os.path.join(D, n + '.png')).convert('RGBA')
def save(im, n): im.save(os.path.join(D, n + '.png'))
def bake(draw_fn, size, scale=4):
    big = Image.new('L', (size[0] * scale, size[1] * scale), 0)
    draw_fn(ImageDraw.Draw(big), scale)
    small = big.resize(size, Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    out = Image.new('RGBA', size, (0, 0, 0, 0)); out.paste(W, (0, 0), small); return out
# 1. water sword: the sword bottom left, waves top right (the firefist layout)
sw, wa = load('sword'), load('water')
ws = Image.new('RGBA', (94, 92), (0, 0, 0, 0))
s2 = sw.resize((int(sw.width * .95), int(sw.height * .95)), Image.NEAREST); ws.paste(s2, (0, 92 - s2.height), s2)
w2 = wa.resize((int(wa.width * .78), int(wa.height * .78)), Image.NEAREST)
# a gap around the waves so they read apart from the blade
gap = Image.new('RGBA', ws.size, (0, 0, 0, 0)); gap.paste(w2, (94 - w2.width, 2), w2)
m = gap.split()[3].resize((94, 92)).point(lambda v: 255 if v else 0)
from PIL import ImageFilter
halo = m.filter(ImageFilter.MaxFilter(7))
a = ImageChops.subtract(ws.split()[3], halo); ws.putalpha(a)
ws.paste(w2, (94 - w2.width, 2), w2)
save(ws, 'watersword')
# 2. bless: a flexed arm
def arm(d, k):
    S = lambda *v: [x * k for x in v]
    d.polygon(S(2, 59, 2, 42, 28, 34, 42, 46, 38, 59), fill=255)   # upper arm and elbow
    d.ellipse(S(8, 20, 40, 48), fill=255)                          # the bicep, bulging
    d.polygon(S(30, 44, 46, 50, 58, 20, 42, 14), fill=255)         # forearm up
    d.ellipse(S(36, 0, 60, 24), fill=255)                          # the fist
    for y in (8, 14): d.line(S(40, y, 56, y), fill=0, width=2 * k) # knuckles
    d.arc(S(14, 26, 34, 46), 200, 320, fill=0, width=2 * k)        # the bicep's line
save(bake(arm, (60, 60)), 'bless')
# 3. lifesteal: two fangs dripping
def fangs(d, k):
    S = lambda *v: [x * k for x in v]
    d.rectangle(S(2, 4, 58, 14), fill=255)
    d.polygon(S(8, 14, 24, 14, 16, 44), fill=255)
    d.polygon(S(36, 14, 52, 14, 44, 44), fill=255)
    d.ellipse(S(38, 46, 50, 58), fill=255); d.polygon(S(39, 50, 49, 50, 44, 42), fill=255)
save(bake(fangs, (60, 60)), 'drain')
# 4. cleanse: a heart with a ring cut through it
def heart(d, k):
    S = lambda *v: [x * k for x in v]
    d.ellipse(S(2, 4, 32, 34), fill=255); d.ellipse(S(28, 4, 58, 34), fill=255)
    d.polygon(S(4, 24, 56, 24, 30, 58), fill=255)
    d.ellipse(S(16, 14, 44, 42), outline=0, width=4 * k)
save(bake(heart, (60, 60)), 'cleanse')
print('ok')
