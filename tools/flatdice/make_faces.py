# v109 (user: "make Edgar's and Laedina's dice look like the rest, they stand out too much").
# The rest of the heroes (Rodrik, Dundee, Akuma...) share one flat look: a solid tile, the orange bevel frame, light corner
# brackets, a white flat icon, the number in a dark notch bottom right. This rebuilds Edgar's and Laedina's faces in that
# look: Rodrik's frame recoloured to each hero's tile colour, with white icon shapes lifted from existing faces.
import os, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFont
S = 128
SRC = '/tmp/claude-0/flat_src/'  # the old faces, copied aside first (this script overwrites Edgar's)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
if not os.path.isdir(SRC + 'edgar'): shutil.copytree('art/dice/edgar', SRC + 'edgar')
yy, xx = np.mgrid[0:S, 0:S]
INNER = (xx > 13) & (xx < S - 14) & (yy > 13) & (yy < S - 14)
CORNER = ((xx < 30) | (xx > S - 31)) & ((yy < 30) | (yy > S - 31))
NOTCH = (xx > 84) & (yy > 80)
def rgb(p): return np.asarray(Image.open(p).convert('RGB').resize((S, S), Image.NEAREST)).astype(float)
def lum(a): return a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
TPL = rgb('art/dice/rodrik/spear_1.png'); BLANK = rgb('art/dice/rodrik/blank.png')
TILE = BLANK[20, 64]; TL = lum(TILE[None, None])[0, 0]
def base(tile, numbered):
    a = TPL.copy()
    clear = INNER & ~CORNER & (~NOTCH if numbered else np.ones_like(INNER))
    a[clear] = TILE
    if not numbered: a[INNER & NOTCH & ~CORNER] = TILE
    # recolour everything inside the frame from Rodrik's blue to this tile colour, by brightness
    L = lum(a); r = (L / TL)[..., None]; t = np.array(tile, float)
    lo = t * np.clip(r, 0, 1); hi = t + (255 - t) * np.clip((r - 1) / (255 / TL - 1), 0, 1)
    out = np.where(r <= 1, lo, hi)
    blu = (TPL[..., 2] > TPL[..., 0] + 20) | INNER  # everything of Rodrik's blue, the frame's inner edge too
    a[blu] = out[blu]
    if numbered:  # wipe the old number in the notch
        box = (xx > 90) & (xx < 118) & (yy > 88) & (yy < 117); notch_bg = a[100, 95].copy()
        a[box & (lum(a) > lum(notch_bg[None, None])[0, 0] + 40)] = notch_bg
    return a
def number(im, n):
    d = ImageDraw.Draw(im); txt = str(n); f = ImageFont.truetype(FONT, 24 if n < 10 else 17)
    l, t, r, b = d.textbbox((0, 0), txt, font=f); d.text((104 - (r - l) // 2 - l, 102 - (b - t) // 2 - t), txt, font=f, fill=(255, 255, 255))
    return im
def mask_from(path, thresh=70, keep_notch=False):
    a = rgb(path); L = lum(a); tile = np.median(L[INNER & ~CORNER & ~NOTCH])
    if thresh == 'dark': m = INNER & ~CORNER & (L < tile - 90)  # a dark icon on a light tile
    elif thresh == 'warm': m = INNER & ~CORNER & (a[..., 0] - a[..., 2] > 50)  # the tan figure and gold plus
    else: m = INNER & ~CORNER & (L > tile + thresh)
    if not keep_notch: m &= ~NOTCH
    return m
def face(tile, mask, n=None, color=(255, 255, 255)):
    a = base(tile, n is not None); a[mask] = color
    im = Image.fromarray(a.clip(0, 255).astype('uint8'))
    return number(im, n) if n is not None else im
def blank(tile):  # Rodrik's red X, on this tile
    a = base(tile, False); red = (BLANK[..., 0] > 150) & (BLANK[..., 2] < 90) & INNER; a[red] = BLANK[red]
    return Image.fromarray(a.clip(0, 255).astype('uint8'))
def run(out, tile, faces):
    os.makedirs(out, exist_ok=True)
    blank(tile).save(out + 'blank.png')
    for name, (src, nums, th) in faces.items():
        m = mask_from(src, th)
        if nums: [face(tile, m, n).save(f'{out}{name}_{n}.png') for n in nums]
        else: face(tile, m).save(f'{out}{name}.png')
# Edgar: his own purple, darker and solid (his heal and dodge were glowing magenta, his skull and hammer two other purples)
EP = (104, 44, 140)
run(SRC + 'edgar/', EP, {
    'heal': (SRC + 'edgar/heal_2.png', range(2, 17), 60),
    'hammer': (SRC + 'edgar/hammer_2.png', range(1, 17), 25),
    'dodge': (SRC + 'edgar/dodge.png', None, 60),
    'recruit': (SRC + 'edgar/recruit.png', None, 60),
})
# Laedina: her green (was painted icons on a gold-framed dark green)
LG = (38, 122, 66)
run('art/dice/laedina/', LG, {
    'bow': ('art/dice/ladian/bow_2.png', range(1, 7), 60),
    'sword': ('art/dice/dundee/sword_2.png', range(1, 7), 60),
    'shield': ('art/dice/ladian/shield_2.png', range(1, 7), 60),
    'heal': (SRC + 'edgar/heal_2.png', range(1, 7), 60),
    'untargetable': ('art/dice/sgex/stealth.png', None, 'dark'),
    'recruit': ('art/dice/sge/recruit.png', None, 'warm'),
})
print('ok')
