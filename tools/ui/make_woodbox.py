"""v149: the wooden dice boxes (user: "real wooden boxes where the dice are thrown into").
Draws, pixel by pixel, a 9-slice frame (art/battle/woodbox_frame.png, slice 12 px at 1x, saved 2x) and a tileable
plank floor (art/battle/woodbox_floor.png). Nearest-neighbour 2x so it stays crisp."""
import random
from PIL import Image
random.seed(149)
S = 2

def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)

def save(img, path):
    img.resize((img.width * S, img.height * S), Image.NEAREST).save(path)

# ---- floor: horizontal planks, 48 x 40 logical, tiles both ways ----
W, H, PH = 48, 40, 8
floor = Image.new('RGB', (W, H))
px = floor.load()
base = [(98, 62, 36), (90, 57, 33), (104, 66, 38), (86, 54, 31), (95, 60, 35)]
for r in range(H // PH):
    col = base[r % len(base)]
    cut = random.randrange(8, W - 8)  # plank joint
    for y in range(PH):
        for x in range(W):
            c = col
            n = random.random()
            if n < .18: c = shade(col, .9)
            elif n < .24: c = shade(col, 1.08)
            if y == 0: c = shade(col, 1.12)            # top lit edge
            if y == PH - 1: c = (38, 22, 13)           # seam
            if x == cut and y < PH - 1: c = (44, 26, 15)
            px[x, r * PH + y] = c
    # grain streaks
    for _ in range(3):
        gy = r * PH + random.randrange(2, PH - 2); gx = random.randrange(W); ln = random.randrange(6, 16)
        for i in range(ln): px[(gx + i) % W, gy] = shade(col, .78)
    if random.random() < .6:  # a knot
        kx, ky = random.randrange(2, W - 3), r * PH + random.randrange(2, PH - 3)
        for dx, dy in [(0, 0), (1, 0), (0, 1), (1, 1)]: px[kx + dx, ky + dy] = shade(col, .6)
save(floor, 'art/battle/woodbox_floor.png')

# ---- frame: 64 x 64 logical, 12 px border ----
F, B = 64, 12
fr = Image.new('RGBA', (F, F), (0, 0, 0, 0))
p = fr.load()
wood = (150, 98, 54)
for y in range(F):
    for x in range(F):
        d = min(x, y, F - 1 - x, F - 1 - y)
        if d >= B: continue
        horiz = min(y, F - 1 - y) <= min(x, F - 1 - x)  # top/bottom rails vs side rails
        c = wood
        g = (x if horiz else y)
        if random.random() < .2: c = shade(c, .88)
        if (g * 7 + (y if horiz else x) * 3) % 23 == 0: c = shade(c, .8)  # grain
        if d == 0: c = (28, 16, 8)                        # outer black line
        elif d == 1: c = shade(wood, 1.25)                # outer bevel light
        elif d == B - 1: c = (24, 13, 6)                  # inner black line
        elif d == B - 2: c = shade(wood, .55)             # inner bevel shadow
        elif d == B - 3: c = shade(wood, .75)
        p[x, y] = c + (255,)
# mitred corners: a dark diagonal joint
for i in range(1, B - 1):
    for (x, y) in [(i, i), (F - 1 - i, i), (i, F - 1 - i), (F - 1 - i, F - 1 - i)]: p[x, y] = (60, 36, 18, 255)
# iron corner brackets with rivets
iron, ironl, irond = (92, 96, 104), (150, 156, 166), (40, 42, 48)
for cx, cy in [(0, 0), (F - 10, 0), (0, F - 10), (F - 10, F - 10)]:
    for y in range(10):
        for x in range(10):
            p[cx + x, cy + y] = (irond if x in (0, 9) or y in (0, 9) else ironl if x == 1 or y == 1 else iron) + (255,)
    for rx, ry in [(3, 3), (6, 6)]:
        p[cx + rx, cy + ry] = (210, 214, 222, 255); p[cx + rx + 1, cy + ry + 1] = (30, 30, 34, 255)
# a nail in the middle of each rail
for (x, y) in [(F // 2, 5), (F // 2, F - 6), (5, F // 2), (F - 6, F // 2)]:
    p[x, y] = (200, 200, 210, 255); p[x + 1, y + 1] = (30, 30, 34, 255)
save(fr, 'art/battle/woodbox_frame.png')
print('ok')
