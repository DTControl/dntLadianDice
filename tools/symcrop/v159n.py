"""v159n: two missing colour symbols, built from the user's approved pack (art/dice/sym).
c_hammer_fire = the hammer with the flames lifted off the fire axe (c_axe_fire minus c_axe).
c_vial_poison = the glass vial filled with bubbling green poison."""
from PIL import Image
from collections import deque
import os
D = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'dice', 'sym')
L = lambda n: Image.open(os.path.join(D, n + '.png')).convert('RGBA')

# --- fire hammer
axe, fire, ham = L('c_axe'), L('c_axe_fire'), L('c_hammer')
fl = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
for y in range(64):
    for x in range(64):
        a, b = axe.getpixel((x, y)), fire.getpixel((x, y))
        r, g, bl, al = b
        if al > 40 and (a[3] < 40 or abs(a[0] - r) + abs(a[1] - g) + abs(a[2] - bl) > 60) and r > 140 and bl < 120:
            fl.putpixel((x, y), b)
bb = fl.getbbox(); flame = fl.crop(bb)
hb = ham.getbbox()
# the hammer head's top edge: first opaque row
out = ham.copy()
fx = 34 - (bb[2] - bb[0]) // 2 + 8; fy = hb[1] - (bb[3] - bb[1]) + 7
out.alpha_composite(flame, (max(0, fx), max(0, fy)))
out.save(os.path.join(D, 'c_hammer_fire.png'))

# --- poison vial: flood the inside of the glass, liquid below the neck
v = L('c_vial'); px = v.load()
seen, q, inside = set(), deque([(32, 44)]), []
while q:
    x, y = q.popleft()
    if (x, y) in seen or not (0 <= x < 64 and 0 <= y < 64): continue
    seen.add((x, y))
    if px[x, y][3] > 40: continue
    inside.append((x, y)); q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
assert len(inside) < 1500, 'leak'
top = min(y for _, y in inside); bot = max(y for _, y in inside)
lvl = top + (bot - top) * 0.32
for x, y in inside:
    if y < lvl: continue
    shade = (52, 150, 40, 255) if x < 24 or y > bot - 4 else (110, 210, 60, 255)
    if abs(y - lvl) < 1.5: shade = (180, 245, 110, 255)
    px[x, y] = shade
for (bx, by, r) in ((28, 44, 2), (37, 40, 1), (33, 50, 1)):
    for x in range(bx - r, bx + r + 1):
        for y in range(by - r, by + r + 1):
            if (x - bx) ** 2 + (y - by) ** 2 <= r * r + .5 and (x, y) in seen and px[x, y][3] > 200: px[x, y] = (215, 255, 170, 255)
v.save(os.path.join(D, 'c_vial_poison.png'))
print('ok', bb, len(inside))
