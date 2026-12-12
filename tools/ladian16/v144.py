# v144 (user, Dec 9): the final boss trio, the 6 recruits, Tops, Clyde Magnus and two locations, from the user's update.zip.
# Full cards get the Ladian16 tag (stamp.py's rule); face crops are cut from the untagged originals.
#   python3 tools/ladian16/v144.py [--untag]
import os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v144src')
TAG = '--untag' not in sys.argv
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
# card file: (full art path, face path, face x, y, half-size as a fraction of width)
CARDS = {
  'Infinite': ('art/monsters/full/infinite.jpg', 'art/monsters/infinite.jpg', .5, .36, .2),
  'Catastrophe': ('art/monsters/full/catastrophe.jpg', 'art/monsters/catastrophe.jpg', .24, .44, .17),
  'Penumbra': ('art/monsters/full/penumbra.jpg', 'art/monsters/penumbra.jpg', .52, .13, .1),
  'Geopolitical': ('art/monsters/full/geopolitical.jpg', 'art/monsters/geopolitical.jpg', .35, .39, .13),
  'Stratosphere': ('art/monsters/full/stratosphere.jpg', 'art/monsters/stratosphere.jpg', .51, .31, .13),
  'Armored Stentor': ('art/monsters/full/armored_stentor.jpg', 'art/monsters/armored_stentor.jpg', .51, .27, .12),
  'Steve': ('art/monsters/full/steve.jpg', 'art/monsters/steve.jpg', .47, .19, .1),
  'Tops': ('art/monsters/full/tops.jpg', 'art/monsters/tops.jpg', .46, .18, .12),
  'Regicide': ('art/heroes/regicide/art.jpg', 'art/heroes/regicide/face.jpg', .51, .18, .11),
  'Lancerion': ('art/heroes/lancerionjackhaid/art.jpg', 'art/heroes/lancerionjackhaid/face.jpg', .74, .35, .11),
  'Mercurius Aurelius': ('art/heroes/mercuriusaurelius/art.jpg', 'art/heroes/mercuriusaurelius/face.jpg', .36, .27, .09),
  'Rika Thatcher': ('art/heroes/rikathatcher/art.jpg', 'art/heroes/rikathatcher/face.jpg', .59, .15, .09),
  'Spikestorm': ('art/heroes/acepikestorm/art.jpg', None, 0, 0, 0),
  'Thermodynamics': ('art/heroes/thermodynamics/art.jpg', 'art/heroes/thermodynamics/face.jpg', .5, .15, .1),
}
for name, (full, face, fx, fy, r) in CARDS.items():
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    os.makedirs(os.path.dirname(os.path.join(ROOT, full)), exist_ok=True)
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, full), quality=86)
    if face:
        R = int(src.width * r); cx, cy = int(src.width * fx), int(src.height * fy)
        src.crop((cx - R, cy - R, cx + R, cy + R)).resize((320, 320), Image.LANCZOS).save(os.path.join(ROOT, face), quality=88)
Image.open(os.path.join(SRC, 'Spikestorm_portrait.png')).convert('RGB').resize((320, 320), Image.NEAREST).save(os.path.join(ROOT, 'art/heroes/acepikestorm/face.jpg'), quality=90)
for f, out in [('Clyde Magnus - Calm', 'clyde_calm'), ('Clyde Magnus - Happy', 'clyde_happy')]:
    Image.open(os.path.join(SRC, f + '.png')).convert('RGB').resize((320, 320), Image.NEAREST).save(os.path.join(ROOT, 'art/places', out + '.jpg'), quality=90)
for f, out in [('Actia Jungle', 'actia_jungle'), ('Red Light District', 'red_light_district')]:
    src = Image.open(os.path.join(SRC, f + '.png')).convert('RGB')
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, 'art/places', out + '.jpg'), quality=86)
print('v144 art', 'tagged' if TAG else 'untagged')
# The final boss line-up (Claude's composite, v144): Catastrophe | Infinite | Penumbra, three slanted strips of their cards.
def trio():
    W, H = 720, 1280
    out = Image.new('RGB', (W, H), (6, 7, 13))
    parts = [('Catastrophe', .24), ('Infinite', .5), ('Penumbra', .52)]
    for i, (n, fx) in enumerate(parts):
        src = Image.open(os.path.join(SRC, n + '.png')).convert('RGB').resize((720, 1280), Image.LANCZOS)
        cx = int(720 * fx); x0 = max(0, min(720 - 300, cx - 150))
        strip = src.crop((x0, 0, x0 + 300, 1280))
        mask = Image.new('L', (300, 1280), 0); d = ImageDraw.Draw(mask)
        # a slanted parallelogram so the cuts lean like a slash
        L = 0 if i == 0 else 30; R = 300 if i == 2 else 270
        d.polygon([(L + 30, 0), (R + 30 if i < 2 else 300, 0), (R - 30 if i < 2 else 300, 1280), (L - 30 if i else 0, 1280)], fill=255)
        out.paste(strip, (i * 240 - 30 if i else 0, 0), mask)
    d = ImageDraw.Draw(out)
    for x in (240, 480):
        d.line([(x + 30, 0), (x - 30, 1280)], fill=(6, 7, 13), width=8)
        d.line([(x + 30, 0), (x - 30, 1280)], fill=(25, 217, 255), width=2)
    (stamp(out) if TAG else out).save(os.path.join(ROOT, 'art/monsters/full/final_trio.jpg'), quality=86)
trio()
