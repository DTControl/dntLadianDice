# v158: cut standalone symbols out of the concept sheet (navy background) -> art/dice/sym/c_*.png (64 px)
import os
from PIL import Image
from collections import deque
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SHEET = os.path.join(ROOT, 'design', 'symbols_v2b', '06 Shields', 'Concept sheet with fire and water shields.png')
im = Image.open(SHEET).convert('RGB')
BG = (3, 10, 32)
def cut(box, name):
    c = im.crop(box); w, h = c.size; px = c.load()
    a = Image.new('L', (w, h), 255); ap = a.load()
    near = lambda p: sum(abs(p[i] - BG[i]) for i in range(3)) < 46
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    seen = set()
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
        seen.add((x, y))
        if not near(px[x, y]): continue
        ap[x, y] = 0
        q.extend([(x+1, y), (x-1, y), (x, y+1), (x, y-1)])
    c = c.convert('RGBA'); c.putalpha(a)
    c = c.crop(a.getbbox())
    s = 58 / max(c.size); c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    out = Image.new('RGBA', (64, 64), (0, 0, 0, 0)); out.paste(c, ((64 - c.width) // 2, (64 - c.height) // 2), c)
    out.save(os.path.join(ROOT, 'art', 'dice', 'sym', name + '.png')); print(name, c.size)
cut((775, 690, 1050, 1000), 'c_shield_fire')
cut((1125, 690, 1400, 1000), 'c_shield_water')
# the knife keyword set on the same sheet (row 1: fire water wind poison; row 2: lifesteal curse ice lightning)
kw = [['fire', 'water', 'wind', 'poison'], ['lifesteal', 'curse', 'ice', 'lightning']]
for r, row in enumerate(kw):
    for i, k in enumerate(row):
        if k == 'curse' and os.path.exists(os.path.join(ROOT, 'art', 'dice', 'sym', 'c_knife_curse.png')): continue
        cut((i * 362 + 8, r * 340 + 15, i * 362 + 354, r * 340 + 340), 'c_knife_' + k)
