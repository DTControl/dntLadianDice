# Ladian16 tag (user, Dec 8): every artwork added from Dec 8 on carries a small "Ladian16" tag at the bottom, so the
# user knows it was audited and made with the new method. It's only for the user and must be easy to delete:
#   python3 tools/ladian16/stamp.py            builds the tagged full arts from tools/ladian16/src
#   python3 tools/ladian16/stamp.py --untag    rebuilds them with no tag
# Face crops are cut from the untagged originals, so they never show it.
import sys, os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
# name: (full art path, face crop path, face centre x, y as fractions, crop half-size as a fraction of width)
ARTS = {
  'rogart':          ('art/arena/rogart_full.jpg', 'art/arena/rogart.jpg', .45, .355, .15),
  'riegar':          ('art/arena/riegar_full.jpg', 'art/arena/riegar.jpg', .49, .36, .15),
  'ricardo_eduardo': ('art/arena/ricardo_eduardo_full.jpg', 'art/arena/ricardo_eduardo.jpg', .53, .31, .15),
  'transmogar':      ('art/arena/transmogar_full.jpg', 'art/arena/transmogar.jpg', .48, .375, .2),
}
TAG = '--untag' not in sys.argv
GL = {'L': ['1000','1000','1000','1000','1111'], 'a': ['0000','0110','1010','1010','0111'], 'd': ['0010','0010','0110','1010','0110'],
      'i': ['1','0','1','1','1'], 'n': ['0000','1100','1010','1010','1010'], '1': ['010','110','010','010','111'], '6': ['0110','1000','1110','1001','0110']}
def stamp(im):
    W, H = im.size; s = max(2, W // 240)
    text = 'Ladian16'; w = sum((len(GL[c][0]) + 1) * s for c in text) - s
    pad = 2 * s; x0 = (W - w) // 2; y0 = H - 5 * s - pad * 2 - 3 * s
    d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle([x0 - pad * 2, y0 - pad, x0 + w + pad * 2, y0 + 5 * s + pad], fill=(8, 10, 18, 190))
    x = x0
    for c in text:
        for j, row in enumerate(GL[c]):
            for i, b in enumerate(row):
                if b == '1': d.rectangle([x + i * s, y0 + j * s, x + i * s + s - 1, y0 + j * s + s - 1], fill=(255, 215, 110, 255))
        x += (len(GL[c][0]) + 1) * s
    return im
for name, (full, face, fx, fy, r) in ARTS.items():
    src = Image.open(os.path.join(HERE, 'src', name + '.png')).convert('RGB')
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, full), quality=86)
    R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
    src.crop((cx - R, cy - R, cx + R, cy + R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, face), quality=88)
print('tagged' if TAG else 'untagged', len(ARTS))

# Ladian 16 Codex (user, Dec 9): every hero's L1/L2/L3 card art + their portraits. Cards are tagged, portraits never.
# The old cards and faces stay as art/heroes/<key>/pre_*.{jpg,png}: Settings > Hero art > Pre-Ladian 16 shows them.
CODEX = os.path.join(HERE, 'src', 'codex')
if os.path.isdir(CODEX):
    n = 0
    for f in sorted(os.listdir(CODEX)):
        if not f.endswith('.png'): continue
        name, lv = f[:-4].rsplit(' L', 1); key = name.lower()
        src = Image.open(os.path.join(CODEX, f)).convert('RGB').resize((720, 1280), Image.LANCZOS)
        (stamp(src) if TAG else src).save(os.path.join(ROOT, 'art/heroes', key, 'art.jpg' if lv == '1' else f'art_l{lv}.jpg'), quality=86)
        por = Image.open(os.path.join(CODEX, 'portraits', f)).convert('RGBA')
        por.save(os.path.join(ROOT, 'art', key + '.png') if lv == '1' else os.path.join(ROOT, 'art/heroes', key, f'face_l{lv}.png'))
        n += 1
    print('codex', n)
