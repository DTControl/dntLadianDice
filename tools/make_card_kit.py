"""Slice the hero-card UI sheet (art/kit/_card_ui_sheet.png) into reusable, text-free pieces.
Usage: python3 tools/make_card_kit.py
Writes:
  art/ui/      generic pieces every hero card uses (frame, banners, title plaque, blank ribbon, blank plates, level tabs, divider...)
  art/dice/laedina_card/   Laedina's purple card faces (shown on her card's die net)
  art/heroes/laedina/      Laedina-only pieces (emblem hex, small badge, die emblem) + art.jpg (clean 9:16 art)
The game writes the text (name, role, HP, die, L1-L3) on top, so a new hero only needs:
  art/heroes/<name>/art.jpg (9:16, no text), emblem.png, badge.png, die.png (optional; falls back to Laedina's shape tinted)."""
import os
import numpy as np, cv2
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(R, *a)
sheet = Image.open(P('art/kit/_card_ui_sheet.png')).convert('RGBA')
a = np.array(sheet)
a[..., 3] = np.where(a[..., 3] > 140, 255, 0)  # drop the red halo, keep hard pixel edges
sheet = Image.fromarray(a)

def crop(box): return sheet.crop(box)
def save(im, path, size=None):
    os.makedirs(os.path.dirname(P(path)), exist_ok=True)
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(P(path))

def erase_text(im, rect, light=False):
    """Blank a plate: fill the inner rectangle (l, t, r, b insets from each edge) with the plate's own
    colour, a faint pixel grain on top. light=True for gold plates with dark lettering."""
    x = np.array(im); h, w = x.shape[:2]
    l, t, r, b = rect
    inner = x[t:h - b, l:w - r, :3].astype(int)
    keep = inner.sum(2) > 360 if light else inner.sum(2) < 300
    fill = np.median(inner[keep], axis=0)
    grain = np.random.default_rng(1).integers(-4, 5, size=inner.shape[:2] + (1,))
    x[t:h - b, l:w - r, :3] = np.clip(fill + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(x)

# --- generic pieces
save(crop((116, 42, 310, 232)), 'art/ui/banner_ld.png')
save(crop((376, 16, 1072, 213)), 'art/ui/plaque_title.png')
rib = crop((288, 195, 1038, 414))
save(erase_text(rib.crop((175, 0, 750, 219)), (24, 72, 112, 52)), 'art/ui/ribbon.png')    # ribbon without emblem/text
save(rib.crop((0, 0, 190, 219)), 'art/heroes/laedina/emblem.png')                       # hero emblem hex
save(crop((1073, 265, 1184, 378)), 'art/heroes/laedina/badge.png')
save(erase_text(crop((192, 423, 631, 497)), (22, 13, 22, 13)), 'art/ui/plate_wide.png')
save(crop((686, 432, 756, 493)), 'art/ui/heart.png')
save(erase_text(crop((772, 424, 1028, 497)), (22, 13, 22, 13)), 'art/ui/plate_mid.png')
save(crop((1059, 420, 1134, 504)), 'art/ui/die_icon.png')
save(erase_text(crop((1140, 423, 1256, 493)), (20, 13, 20, 13)), 'art/ui/plate_small.png')
on = crop((60, 532, 263, 612)); off = crop((291, 533, 484, 613))
save(erase_text(on, (24, 14, 24, 14), light=True), 'art/ui/tab_on.png')
save(erase_text(off, (24, 14, 24, 14)), 'art/ui/tab_off.png')
save(crop((309, 630, 1138, 689)), 'art/ui/divider.png')
dp = crop((135, 714, 524, 828))
save(erase_text(dp, (118, 30, 22, 24)), 'art/ui/dice_plate.png')
save(crop((653, 694, 841, 884)), 'art/heroes/laedina/die.png')
save(crop((1093, 753, 1138, 797)), 'art/ui/dot.png')
# --- Laedina's purple card faces
for name, box in zip(['bow_2', 'recruit', 'untargetable', 'blank', 'bow_3'],
                     [(82, 887, 259, 1057), (309, 887, 485, 1057), (529, 887, 705, 1057), (748, 887, 924, 1057), (971, 887, 1145, 1057)]):
    save(crop(box), f'art/dice/laedina_card/{name}.png', (128, 124))
# --- frame + clean art
save(Image.open(P('art/kit/_card_frame_src.png')).convert('RGBA'), 'art/ui/card_frame.png', (720, 1280))
Image.open(P('art/kit/_laedina_art_src.png')).convert('RGB').resize((720, 1280), Image.LANCZOS).save(P('art/heroes/laedina/art.jpg'), quality=88)
# keep the inlined build small: shrink the big pieces, palette the frame
from PIL import Image as _I
for f, w in [('art/ui/plaque_title.png', 360), ('art/ui/divider.png', 420), ('art/ui/ribbon.png', 380), ('art/ui/plate_wide.png', 260), ('art/ui/dice_plate.png', 240), ('art/ui/banner_ld.png', 120)]:
    im = _I.open(P(f)); im.resize((w, round(im.height * w / im.width)), _I.LANCZOS).save(P(f))
for f in ['emblem.png', 'badge.png', 'die.png']:
    im = _I.open(P('art/heroes/laedina', f)); im.resize((im.width * 2 // 3, im.height * 2 // 3), _I.LANCZOS).save(P('art/heroes/laedina', f))
fr = _I.open(P('art/ui/card_frame.png')).convert('RGBA'); fr.quantize(64, method=_I.Quantize.FASTOCTREE).save(P('art/ui/card_frame.png'), optimize=True)
Image.open(P('art/kit/_laedina_art_src.png')).convert('RGB').resize((720, 1280), Image.LANCZOS).save(P('art/heroes/laedina/art.jpg'), quality=80)
print('ok')
