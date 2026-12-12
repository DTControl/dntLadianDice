# v157 (user, Dec 11): the Plague of Shadow remnants. Full cards get the Ladian16 tag, face crops never.
#   python3 tools/ladian16/v157.py [--untag]
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v157src')
TAG = '--untag' not in sys.argv
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
# name: face centre x, y (fractions), crop half-size (fraction of width)
FACES = {'standard': (.72, .29, .15), 'flying': (.56, .29, .15), 'cyclops': (.59, .17, .15), 'mammoth': (.62, .27, .18),
         'boar': (.76, .46, .17), 'scorpion': (.55, .53, .17), 'snake': (.8, .3, .13), 'boneman': (.43, .21, .15)}
for name, (fx, fy, r) in FACES.items():
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, 'art', 'monsters', 'full', f'beast_{name}.jpg'), quality=86)
    R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
    src.crop((cx - R, cy - R, cx + R, cy + R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, 'art', 'monsters', f'beast_{name}.jpg'), quality=88)
print('v157 beasts', 'tagged' if TAG else 'untagged')
