# Edgar's die, ready for his passive (+1 per undead on the field, up to +14):
#   heal_3..16 (from his heal_2 face, new number in the notch), hammer_1..16 (Heavy: white hammer from the undead sheet).
# Run after tools/undead/cut_sheets.py.
import numpy as np
from PIL import Image, ImageDraw, ImageFont
D = '/home/claude/dntladiandice/art/dice/edgar/'
U = '/home/claude/dntladiandice/art/dice/undead/'
NOTCH_BG = (42, 1, 54)
base = Image.open(D + 'heal_2.png').convert('RGBA'); S = base.size[0]
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def number(im, n):
    a = np.asarray(im).copy(); box = (91, 89, 117, 116)
    sub = a[box[1]:box[3], box[0]:box[2]]; light = sub[:, :, :3].sum(2) > 300; sub[light, :3] = NOTCH_BG
    im = Image.fromarray(a); d = ImageDraw.Draw(im); txt = str(n)
    size = 24 if n < 10 else 17
    f = ImageFont.truetype(FONT, size)
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    w, h = r - l, b - t
    if n >= 10:  # squeeze two digits into the notch
        tmp = Image.new('RGBA', (w + 4, h + 4), (0, 0, 0, 0)); ImageDraw.Draw(tmp).text((2 - l, 2 - t), txt, font=f, fill=(255, 255, 255, 255))
        tmp = tmp.resize((min(23, w), h + 4), Image.LANCZOS); im.alpha_composite(tmp, (104 - tmp.size[0] // 2, 102 - tmp.size[1] // 2)); return im
    d.text((104 - w // 2 - l, 102 - h // 2 - t), txt, font=f, fill=(255, 255, 255, 255)); return im
# heal 3..16
for n in range(3, 17): number(base, n).save(D + f'heal_{n}.png', optimize=True)
# hammer: clear the heal icon, paste a white hammer
a = np.asarray(base).copy(); yy, xx = np.mgrid[0:S, 0:S]
inner = (xx > 14) & (xx < S - 14) & (yy > 14) & (yy < S - 14)
corner = ((xx < 29) | (xx > S - 29)) & ((yy < 29) | (yy > S - 29))
notch = (xx > 80) & (yy > 76)
bgpx = a[inner & ~corner & ~notch & (a[:, :, :3].sum(2) < 470)]
bg = np.median(bgpx[:, :3], axis=0).astype(np.uint8)
clear = inner & ~corner & ~notch; a[clear, :3] = bg  # wipe the heal icon and its glow
# rebuild the notch's inner corner that the clear cut (keep the original pixels there)
tpl = Image.fromarray(a)
ham = np.asarray(Image.open(U + 'hammer_5.png').convert('RGB'))[10:100, 10:100]
from scipy import ndimage
mask = (ham[:, :, 1] > 150) & (ham[:, :, 0] < 170)
lab, _ = ndimage.label(mask, structure=np.ones((3, 3))); sizes = np.bincount(lab.ravel()); sizes[0] = 0
mask = lab == sizes.argmax()  # the hammer only, not the die's corner marks
solid = ndimage.binary_fill_holes(mask)
icon = np.zeros((90, 90, 4), np.uint8); icon[solid] = (236, 206, 246, 255); icon[mask] = (255, 255, 255, 255)  # white outline, pale lilac body
glow = Image.fromarray(icon).resize((78, 78), Image.NEAREST)
for n in range(1, 17):
    im = tpl.copy(); im.alpha_composite(glow, (18, 16)); number(im, n).save(D + f'hammer_{n}.png', optimize=True)
print('edgar faces ok')
