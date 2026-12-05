# Faces the undead sheets don't have: Blank (red X), Evil (the grasping hand + a number), Charge (horseshoe + speed lines + a number).
# Run after cut_sheets.py.
import numpy as np
from PIL import Image, ImageDraw
OUT = '/home/claude/dntladiandice/art/dice/undead/'
GREEN = (113, 248, 72)
src = np.asarray(Image.open(OUT + 'hand.png').convert('RGB')).copy(); S = src.shape[0]
yy, xx = np.mgrid[0:S, 0:S]
inner = (xx > 9) & (xx < S - 9) & (yy > 9) & (yy < S - 9)
corner = ((xx < 32) | (xx > S - 32)) & ((yy < 32) | (yy > S - 32))
bg = np.median(src[inner & (src[:, :, 1] < 120)], axis=0).astype(np.uint8)
tpl = src.copy(); tpl[inner & ~corner] = bg; TPL = Image.fromarray(tpl)
def digit(im, n):  # the sheet's own number, from the sword face of the same sheet
    sw = Image.open(OUT + f'sword_{n}.png').convert('RGB'); box = (96, 82, 122, 120); im.paste(sw.crop(box), box[:2])
def grid(im, rows, cell, ox, oy, col):
    d = ImageDraw.Draw(im)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == 'X': d.rectangle([ox + x * cell, oy + y * cell, ox + x * cell + cell - 1, oy + y * cell + cell - 1], fill=col)
def save(im, nm): im.save(OUT + nm + '.png', optimize=True)
# Blank: red pixel X with a dark outline
im = TPL.copy(); c = 4; cells = set()
for i in range(7, 25):
    for w in (0, 1): cells.add((i + w, i)); cells.add((31 - i - w, i))
d = ImageDraw.Draw(im)
for (x, y) in cells:
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if (x + dx, y + dy) not in cells: d.rectangle([(x + dx) * c, (y + dy) * c, (x + dx) * c + c - 1, (y + dy) * c + c - 1], fill=(70, 6, 12))
for (x, y) in cells: d.rectangle([x * c, y * c, x * c + c - 1, y * c + c - 1], fill=(220, 34, 40))
save(im, 'blank')
# Evil N: the hand, nudged up-left, plus the number
hand = Image.open(OUT + 'hand.png').convert('RGB')
for n in range(1, 6):
    im = TPL.copy(); h = hand.crop((14, 14, 114, 114)).resize((84, 84), Image.NEAREST)
    m = Image.fromarray(((np.asarray(h)[:, :, 1] > 150) * 255).astype(np.uint8)); im.paste(h, (14, 18), m); digit(im, n); save(im, f'evil_{n}')
# Charge N: a horseshoe kicking forward, with speed lines
SHOE = """
....XXXXXXXX....
..XXXXXXXXXXXX..
.XXXX......XXXX.
XXXX........XXXX
XXX..........XXX
XXX..........XXX
XXX..........XXX
XXX..........XXX
XXXX........XXXX
.XXX........XXX.
.XXXX......XXXX.
XXXXX......XXXXX
XXXXX......XXXXX""".strip('\n').split('\n')
for n in range(1, 6):
    im = TPL.copy(); grid(im, SHOE, 4, 44, 26, GREEN)
    d = ImageDraw.Draw(im)
    for i, (y, w) in enumerate([(38, 18), (54, 24), (70, 18)]): d.rectangle([40 - w, y, 40 - 6, y + 3], fill=GREEN)
    # nail holes
    for (x, y) in [(46, 50), (46, 62), (98, 50), (98, 62)]: d.rectangle([x, y, x + 3, y + 3], fill=tuple(bg))
    digit(im, n); save(im, f'charge_{n}')
print('faces ok')
