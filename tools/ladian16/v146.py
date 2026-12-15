# v146 (user, Dec 10): the Typhon ladies' Ladian16 cards (Aelita x2, Owa, Kaho, Mano) replace the old framed ones.
# The small heart-framed district faces stay. Full cards get the Ladian16 tag.  python3 tools/ladian16/v146.py [--untag]
import os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = os.path.join(HERE, 'v146src')
TAG = '--untag' not in sys.argv
exec(open(os.path.join(HERE, 'stamp.py')).read().split('for name, (full, face')[0].split('TAG =')[1].split('\n', 1)[1])  # GL + stamp()
for name in ['aelita', 'aelita_call', 'owa', 'kaho', 'mano']:
    src = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    big = src.resize((720, int(720 * src.height / src.width)), Image.LANCZOS)
    (stamp(big.copy()) if TAG else big).save(os.path.join(ROOT, 'art', 'cards', name + '.jpg'), quality=86)
print('v146 art', 'tagged' if TAG else 'untagged')
