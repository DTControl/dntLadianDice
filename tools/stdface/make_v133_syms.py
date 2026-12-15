"""v133 standard symbols (user, Dec 7): drawn as pixel art on a 24x24 grid, scaled x4, white on transparent.
firefist   melee fire  = a fist with a flame over the knuckles (Akuma's punches, simplified)
fireshield fire shield = a plain shield with a flame inside
watershield water shield = a plain shield with a wave inside
aegis      aegis       = a plain shield with a ring (a ball) around it
taunt      taunt       = a person with an exclamation mark beside them
evil       melee evil  = an open palm
evilorb    ranged evil = a pentagram in a circle, with speed lines (thrown)
divineheal Balasar's ultimate, simpler = a cross under a halo
Usage: python3 tools/stdface/make_v133_syms.py
"""
import os
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(R, 'art/dice/sym')
N, K = 24, 4

def canvas():
    im = Image.new('L', (N, N), 0); return im, ImageDraw.Draw(im)

def save(im, name):
    big = im.resize((N * K, N * K), Image.NEAREST)
    bbox = big.getbbox(); big = big.crop(bbox)
    rgba = Image.new('RGBA', big.size, (255, 255, 255, 0)); rgba.putalpha(big)
    w = Image.new('RGBA', big.size, (255, 255, 255, 255)); w.putalpha(big)
    w.save(os.path.join(OUT, name + '.png'))

SHIELD = [(4, 3), (19, 3), (19, 11), (17, 16), (12, 21), (7, 16), (4, 11)]
def shield(d, inset=0, fill=255):
    pts = [(x + (inset if x < 12 else -inset), y + (inset if y < 12 else -inset * 1.4 if y > 15 else 0)) for x, y in SHIELD]
    d.polygon(pts, fill=fill)

FLAME = ['....1....', '...11....', '...111...', '..1111.1.', '..111111.', '.11111111', '.11101111', '.11000111', '.11000111', '..10001..', '...111...']
WAVE = ['..........', '....111...', '..11...1..', '.1..11..1.', '1..1..1...', '1.1...11.1', '.1..11..11', '..11..11..']
def stamp(d, rows, x0, y0, fill):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c == '1': d.point((x0 + i, y0 + j), fill=fill)

# fire shield / water shield: shield outline 2px, symbol inside
for name, rows, ox, oy in (('fireshield', FLAME, 8, 6), ('watershield', WAVE, 7, 8)):
    im, d = canvas(); shield(d); shield(d, 2, 0); stamp(d, rows, ox, oy, 255); save(im, name)

# aegis: shield, then a ring around it
im, d = canvas()
d.ellipse((0, 0, 23, 23), outline=255, width=2)
d.polygon([(7, 6), (16, 6), (16, 11), (15, 14), (11.5, 18), (8, 14), (7, 11)], fill=255)
d.polygon([(9, 8), (14, 8), (14, 11), (13, 13), (11.5, 15), (10, 13), (9, 11)], fill=0)
d.point((11, 10), fill=255); d.point((12, 10), fill=255); d.point((11, 11), fill=255); d.point((12, 11), fill=255)
save(im, 'aegis')

# taunt: a person (head + shoulders) and a "!"
im, d = canvas()
d.ellipse((3, 3, 11, 11), fill=255)
d.pieslice((0, 13, 15, 30), 180, 360, fill=255)
d.rectangle((0, 21, 15, 22), fill=255)
d.rectangle((18, 2, 21, 14), fill=255); d.rectangle((18, 17, 21, 20), fill=255)
save(im, 'taunt')

# melee evil: an open palm
PALM = ['......11..........', '..11..11..11......', '..11..11..11......', '..11..11..11..11..', '..11..11..11..11..', '..11..11..11..11..',
        '..11..11..11..11..', '..11111111111111..', '..11111111111111..', '..1111111111111111', '..11111111111111.1', '..1111111111111..1',
        '..111111111111...1', '..11111111111111..', '...111111111111...', '....1111111111....', '.....11111111.....', '.....11111111.....']
im, d = canvas(); stamp(d, PALM, 3, 3, 255)
d.ellipse((9, 12, 14, 17), fill=0); d.point((11, 14), fill=255); d.point((12, 14), fill=255)
save(im, 'evil')

# ranged evil: pentagram in a ring, with speed lines on the left
import math
im, d = canvas()
cx, cy, r = 14, 12, 9
d.ellipse((cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1), outline=255, width=2)
pts = [(cx + (r - 1) * math.sin(math.radians(a)), cy - (r - 1) * math.cos(math.radians(a))) for a in range(0, 360, 72)]
for k in range(5): d.line([pts[k], pts[(k + 2) % 5]], fill=255, width=1)
for y, x1 in ((7, 0), (12, 0), (17, 0)): d.line((x1, y, x1 + 3, y), fill=255)
save(im, 'evilorb')

# melee fire: a fist with a flame above it
FIST = ['..111111111111..', '.11.11.11.11.11.', '.11111111111111.', '.11111111111111.', '111111111111111.', '11.11111111111..', '11111111111111..',
        '.111111111111...', '..1111111111....', '...11111111.....', '...11111111.....']
im, d = canvas(); stamp(d, FIST, 4, 12, 255)
stamp(d, ['....1....', '...11..1.', '..111.11.', '.1111111.', '.11111111', '.11101111', '..110111.', '...111...'], 7, 2, 255)
save(im, 'firefist')

# Balasar's ultimate, simpler: a cross under a halo
im, d = canvas()
d.ellipse((5, 1, 18, 6), outline=255, width=2)
d.rectangle((9, 8, 14, 23), fill=255); d.rectangle((3, 12, 20, 17), fill=255)
save(im, 'divineheal')
print('ok')

# ---- second pass (cleaner): built at 96px from the existing standard masks ----
def mask(name, size):
    m = Image.open(os.path.join(OUT, name + '.png')).getchannel('A')
    m.thumbnail(size, Image.LANCZOS); return m.point(lambda v: 255 if v > 110 else 0)
def finish(im, name):
    bbox = im.getbbox(); im = im.crop(bbox)
    w = Image.new('RGBA', im.size, (255, 255, 255, 255)); w.putalpha(im); w.save(os.path.join(OUT, name + '.png'))
S = 96
SH = [(10, 8), (86, 8), (86, 46), (78, 66), (48, 90), (18, 66), (10, 46)]
def shield_outline(d, w=8):
    d.polygon(SH, fill=255)
    inner = [(x + (w if x < 48 else -w), y + (w if y < 40 else 0) - (w * 1.5 if y > 80 else 0)) for x, y in SH]
    d.polygon(inner, fill=0)
for name, src, box, at in (('fireshield', 'fire', (40, 44), (28, 22)), ('watershield', 'water', (50, 38), (23, 28))):
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im); shield_outline(d)
    m = mask(src, box); im.paste(255, (at[0] + (box[0] - m.width) // 2, at[1] + (box[1] - m.height) // 2), m)
    finish(im, name)
# melee fire: the standard sword with a flame on its blade
im = Image.new('L', (S, S), 0)
sw = mask('sword', (70, 70)); im.paste(255, (0, S - sw.height), sw)
fl = mask('fire', (44, 50))
gap = fl.resize((fl.width + 8, fl.height + 8)); im.paste(0, (S - fl.width - 6, 0), gap)
im.paste(255, (S - fl.width - 2, 4), fl)
finish(im, 'firefist')
print('ok2')
# aegis, cleaner: a solid shield inside a ring (the ball around it)
im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
d.ellipse((2, 2, S - 3, S - 3), outline=255, width=7)
k, ox, oy = 0.52, 23, 22
d.polygon([(ox + x * k, oy + y * k) for x, y in SH], fill=255)
finish(im, 'aegis')
print('ok3')
