"""Make a die style: every face kind on one background material with one border colour.
Usage: python3 tools/make_die_style.py <kit folder> <style name> <material> <border>
  material: ivory | oak | iron | moss | plum | slate (the kit's backgrounds/), or white (ivory bleached cool white)
  border:   gold | navy | none
Writes art/dice/<style>/<face>.png (64 px) and art/dice/<style>/_sheet.png (a preview at 4x).
Face names: blank, untargetable, recruit, sword_1..6, bow_1..6, shield_1..6, heal_1..6.
A hero uses a style by setting dieStyle in HERO_LOOKS (js/data.js); faces it lacks fall back to the kit's."""
import os, sys
from PIL import Image, ImageDraw
K, NAME, MAT, BORDER = sys.argv[1:5]
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(R, 'art/dice', NAME); os.makedirs(OUT, exist_ok=True)
S = 64
base = Image.open(os.path.join(K, 'backgrounds', ('ivory' if MAT == 'white' else MAT) + '.png')).convert('RGBA')
if MAT == 'white':  # keep the kit's texture, bleach it to a cool white
    base = Image.blend(base, Image.new('RGBA', base.size, (238, 243, 252, 255)), 0.62)
icon = lambda n: Image.open(os.path.join(K, 'icons', n)).convert('RGBA')
ICONS = {'blank': 'utility/blank_x.png', 'untargetable': 'utility/glyph_U.png', 'recruit': 'utility/recruit.png',
         'sword': 'attacks/sword.png', 'bow': 'utility/bow.png', 'shield': 'shields/steel_shield.png', 'heal': 'utility/heart.png'}
def badge(n):  # the kit's little number box, bottom right
    return Image.open(os.path.join(K, f'faces/attack/sword_{n}.png')).convert('RGBA').crop((42, 41, 62, 62))
def frame(im):
    if BORDER == 'none': return im
    d = ImageDraw.Draw(im)
    hi, mid, lo, ink = {'gold': ((255, 226, 140), (217, 166, 64), (150, 104, 30), (40, 22, 6)),
                        'navy': ((120, 160, 230), (40, 72, 150), (18, 32, 80), (8, 12, 34))}[BORDER]
    d.rectangle((0, 0, S - 1, S - 1), outline=ink)
    for i in range(1, 5):  # bevelled gold: light top-left, dark bottom-right
        d.line((i, i, S - 1 - i, i), fill=hi if i < 3 else mid)
        d.line((i, i, i, S - 1 - i), fill=hi if i < 3 else mid)
        d.line((i, S - 1 - i, S - 1 - i, S - 1 - i), fill=lo if i < 3 else mid)
        d.line((S - 1 - i, i, S - 1 - i, S - 1 - i), fill=lo if i < 3 else mid)
    d.rectangle((5, 5, S - 6, S - 6), outline=ink)
    for x, y in [(2, 2), (S - 4, 2), (2, S - 4), (S - 4, S - 4)]:  # rivets
        d.rectangle((x, y, x + 1, y + 1), fill=(255, 245, 200) if BORDER == 'gold' else (240, 246, 255))
    return im
faces = {}
for kind in ['blank', 'untargetable', 'recruit']:
    faces[kind] = Image.alpha_composite(base, icon(ICONS[kind]))
for kind in ['sword', 'bow', 'shield', 'heal']:
    for n in range(1, 7):
        im = Image.alpha_composite(base, icon(ICONS[kind]))
        im.paste(badge(n), (42, 41))
        faces[f'{kind}_{n}'] = im
for k, im in faces.items():
    frame(im).convert('RGB').save(os.path.join(OUT, k + '.png'))
# preview sheet
keys = list(faces)
cols = 9; rows = (len(keys) + cols - 1) // cols
sheet = Image.new('RGB', (cols * 72 * 4 // 4 * 4, rows * 72 * 4 // 4 * 4), (30, 20, 16))
sheet = Image.new('RGB', (cols * 72, rows * 72), (30, 20, 16))
for i, k in enumerate(keys):
    sheet.paste(Image.open(os.path.join(OUT, k + '.png')), ((i % cols) * 72 + 4, (i // cols) * 72 + 4))
sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(os.path.join(OUT, '_sheet.png'))
print('wrote', len(faces), 'faces to', OUT)
