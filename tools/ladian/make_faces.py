# Faces the Ladian sheets don't have: Blank (empty green face with a dark dash) and Grab N (the hand + the sheet's own number).
# Run after cut_sheets.py.
import os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
OUT = R + 'art/dice/ladian/'
src = np.asarray(Image.open(OUT + 'grab.png').convert('RGB')).copy(); S = src.shape[0]
yy, xx = np.mgrid[0:S, 0:S]
inner = (xx > 7) & (xx < S - 6) & (yy > 7) & (yy < S - 7)
corner = ((xx < 20) | (xx > S - 20)) & ((yy < 20) | (yy > S - 20))
g = src[inner & (src[:, :, 1] > 60) & (src[:, :, 0] < 60)]
bg = np.median(g, axis=0).astype(np.uint8)
tpl = src.copy(); tpl[inner & ~corner] = bg; TPL = Image.fromarray(tpl)
BOX = (70, 60, 90, 90)  # where the sheet prints the number
def save(im, nm): im.quantize(16, method=Image.MEDIANCUT).save(OUT + nm + '.png', optimize=True)
im = TPL.copy(); d = ImageDraw.Draw(im)
d.rectangle([30, 45, 66, 51], fill=(10, 40, 12)); d.rectangle([30, 45, 66, 46], fill=(4, 22, 6))
save(im, 'blank')
hand = Image.open(OUT + 'grab.png').convert('RGB')
for n in (1, 2, 3):
    im = TPL.copy(); h = hand.crop((10, 10, 86, 86)).resize((64, 64), Image.NEAREST)
    mk = np.asarray(h).min(2) > 150; lab, k = ndimage.label(mk)  # keep the hand, drop the corner studs that came along
    sizes = ndimage.sum(mk, lab, range(1, k + 1)); mk = np.isin(lab, [i + 1 for i, z in enumerate(sizes) if z >= 30])
    im.paste(h, (12, 14), Image.fromarray((mk * 255).astype(np.uint8)))
    sw = Image.open(OUT + f'sword_{n}.png').convert('RGB'); im.paste(sw.crop(BOX), BOX[:2]); save(im, f'grab_{n}')
print('faces ok')
