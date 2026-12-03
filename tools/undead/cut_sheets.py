# Cut the user's green-on-purple undead dice sheets into art/dice/undead/<face>.png (128x128).
import numpy as np
from PIL import Image
from scipy import ndimage
D = '/home/claude/dntladiandice/tools/undead/'
OUT = '/home/claude/dntladiandice/art/dice/undead/'
SHEETS = {
  'sheet_weapons.png': ['sword_5', 'sword_4', 'sword_3', 'sword_2', 'sword_1', 'bow_5', 'bow_4', 'bow_3', 'bow_2', 'bow_1', 'hammer_5', 'hammer_4', 'hammer_3', 'hammer_2', 'hammer_1', 'hand'],
  'sheet_shield_empower.png': ['shield_5', 'shield_4', 'shield_3', 'shield_2', 'shield_1', 'empower_5', 'empower_4', 'empower_3', 'empower_2', 'empower_1'],
  'sheet_water_fire.png': ['water_5', 'water_4', 'water_3', 'water_2', 'water_1', 'fire_5', 'fire_4', 'fire_3', 'fire_2', 'fire_1'],
}
def boxes(im):
    a = np.asarray(im).astype(int); lab, n = ndimage.label(~(a.sum(2) < 120))
    bs = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndimage.find_objects(lab)]
    bs = [b for b in bs if b[2] - b[0] > 150 and b[3] - b[1] > 150]
    bs = [b for b in bs if not any(o != b and o[0] <= b[0] and o[1] <= b[1] and o[2] >= b[2] and o[3] >= b[3] for o in bs)]  # drop inner boxes
    rows = sorted(bs, key=lambda b: b[1]); out, cur = [], []
    for b in rows:
        if cur and abs(b[1] - cur[0][1]) > 60: out += sorted(cur); cur = []
        cur.append(b)
    return out + sorted(cur)
for f, names in SHEETS.items():
    im = Image.open(D + f).convert('RGB'); bs = boxes(im)
    assert len(bs) == len(names), (f, len(bs))
    for b, nm in zip(bs, names):
        im.crop(b).resize((128, 128), Image.LANCZOS).save(OUT + nm + '.png', optimize=True)
print('cut', sum(len(v) for v in SHEETS.values()))
