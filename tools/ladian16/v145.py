# v145 (user, Dec 10): new Thermodynamics and Penumbra (the sources were swapped into v144src, so v144.py stays right),
# the Armored Stentor as the Stentor suit (Stentor L2), the Stentor convo picture, Lucia Nancia, the Aquitar landing
# (Yota Nua, Lala Langie, 3 warriors, an archer) and Doctor Apple Door. Full cards get the Ladian16 tag.
#   python3 tools/ladian16/v144.py && python3 tools/ladian16/v145.py [--untag]
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v145src')
TAG = '--untag' not in sys.argv
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
CARDS = {  # source: (full, face, face x, y, half-size as a fraction of width)
  ('v144src', 'Armored Stentor'): ('art/monsters/full/stentor_l2.jpg', 'art/monsters/stentor_l2.jpg', .53, .2, .12),
  ('v145src', 'Stentor Convo'): ('art/cards/stentor_convo.jpg', None, 0, 0, 0),
  ('v145src', 'Lucia Nancia'): ('art/heroes/lucianancia/art.jpg', 'art/heroes/lucianancia/face.jpg', .47, .25, .11),
  ('v145src', 'Yota Nua'): ('art/monsters/full/yota_nua.jpg', 'art/monsters/yota_nua.jpg', .53, .14, .12),
  ('v145src', 'Lala Langie'): ('art/heroes/lalalangie/art.jpg', 'art/heroes/lalalangie/face.jpg', .44, .28, .11),
  ('v145src', 'Aquitar Warrior 1'): ('art/monsters/full/aquitar_warrior_1.jpg', 'art/monsters/aquitar_warrior_1.jpg', .58, .16, .1),
  ('v145src', 'Aquitar Warrior 2'): ('art/monsters/full/aquitar_warrior_2.jpg', 'art/monsters/aquitar_warrior_2.jpg', .5, .14, .1),
  ('v145src', 'Aquitar Warrior 3'): ('art/monsters/full/aquitar_warrior_3.jpg', 'art/monsters/aquitar_warrior_3.jpg', .5, .16, .1),
  ('v145src', 'Aquitar Archer'): ('art/monsters/full/aquitar_archer.jpg', 'art/monsters/aquitar_archer.jpg', .44, .25, .1),
  ('v145src', 'Apple Door'): ('art/heroes/appledoor/art.jpg', 'art/heroes/appledoor/face.jpg', .52, .34, .11),
}
for (d, name), (full, face, fx, fy, r) in CARDS.items():
    src = Image.open(os.path.join(HERE, d, name + '.png')).convert('RGB')
    os.makedirs(os.path.dirname(os.path.join(ROOT, full)), exist_ok=True)
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, full), quality=86)
    if face:
        R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
        src.crop((cx - R, max(0, cy - R), cx + R, max(0, cy - R) + 2 * R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, face), quality=88)
print('v145 art', 'tagged' if TAG else 'untagged')
