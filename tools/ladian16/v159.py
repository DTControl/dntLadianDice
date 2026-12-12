# v159 (user, Dec 11): Rika Thatcher's new portrait + the act title-card posters (Act 1 The Battle for Tops, Act 1.5 Aquitar Invasion).
# Rika's full card gets the Ladian16 tag (stamp.py's rule); the face is cut from the untagged original. Posters stay untagged.
#   python3 tools/ladian16/v159.py
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v159src')
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
src = Image.open(os.path.join(SRC, 'Rika Thatcher.png')).convert('RGB')
big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
stamp(big.copy()).save(os.path.join(ROOT, 'art/heroes/rikathatcher/art.jpg'), quality=86)
fx, fy, r = .57, .222, .15
R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
src.crop((cx - R, cy - R, cx + R, cy + R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, 'art/heroes/rikathatcher/face.jpg'), quality=88)
for f in ('act1_tops', 'act15_aquitar'):
    p = Image.open(os.path.join(SRC, f + '.png')).convert('RGB')
    p.resize((720, int(720 * p.height / p.width)), Image.LANCZOS).save(os.path.join(ROOT, 'art/posters', f + '.jpg'), quality=84)
print('v159 art')
# v159f (user): the purple dialogue box (Coconia's reinforcement dock) and her two cut-out poses (already transparent).
box = Image.open(os.path.join(SRC, 'dialogue_box.png')).convert('RGBA'); box = box.crop(box.split()[3].point(lambda v: 255 if v > 60 else 0).getbbox())
box.resize((box.width // 2, box.height // 2), Image.LANCZOS).save(os.path.join(ROOT, 'art/battle/dialogue_purple.png'))
for f in ('coconia_present', 'coconia_info'):
    im = Image.open(os.path.join(SRC, f + '.png')).convert('RGBA'); im = im.crop(im.getbbox())
    im.resize((int(im.width * 640 / im.height), 640), Image.LANCZOS).save(os.path.join(ROOT, 'art/heroes/coconia', f.split('_')[1] + '.png'))
print('v159f art')
