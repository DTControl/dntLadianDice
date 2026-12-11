# v158 (user, Dec 11): Karibo, the three SGE lieutenants (Smacker, Golden Dig, Bruh), Kitan and Katara. Full cards get the Ladian16 tag.
#   python3 tools/ladian16/v158.py [--untag]
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v158src')
TAG = '--untag' not in sys.argv
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
CARDS = {  # source: (full, face, face x, y, half-size as a fraction of width)
  'karibo': ('art/heroes/karibo/art.jpg', 'art/heroes/karibo/face.jpg', .55, .115, .12),
  'smacker': ('art/heroes/ltsmacker/art.jpg', 'art/heroes/ltsmacker/face.jpg', .52, .165, .13),
  'goldendig': ('art/heroes/ltgoldendig/art.jpg', 'art/heroes/ltgoldendig/face.jpg', .48, .145, .11),
  'bruh': ('art/heroes/ltbruh/art.jpg', 'art/heroes/ltbruh/face.jpg', .47, .18, .12),
  'kitan': ('art/monsters/full/kitan.jpg', 'art/monsters/kitan.jpg', .5, .15, .12),
  'katara': ('art/monsters/full/katara.jpg', 'art/monsters/katara.jpg', .47, .2, .12),
}
for name, (full, face, fx, fy, r) in CARDS.items():
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    os.makedirs(os.path.dirname(os.path.join(ROOT, full)), exist_ok=True)
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, full), quality=86)
    R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
    src.crop((cx - R, max(0, cy - R), cx + R, max(0, cy - R) + 2 * R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, face), quality=88)
print('v158 art', 'tagged' if TAG else 'untagged')
