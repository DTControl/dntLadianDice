# The user's framed Ladian guard portraits -> art/heroes/<key>/face.jpg, and Euler Lolar's moods -> art/cards/euler_<mood>.jpg.
# Gold frame cropped off, small JPEGs so the single-file build stays under its cap.
import os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
S = R + 'tools/ladian/src/'
GUARDS = {  # source file -> pawn key (keyOf of the name in PAWN_ROWS)
  'ladian_bearded_sword_captain': 'bartoszkrol', 'ladian_harbor_marine_portrait': 'ruisalgado',
  'ladian_lancer_veteran_portrait': 'wojteklanca', 'ladian_marine_at_harbor_watch': 'inesmare',
  'ladian_marine_veteran_at_harbor': 'duartevelho', 'ladian_spear_guard_portrait': 'kubanowak',
  'ladian_spear_lancer': 'martaruda', 'ladian_swordsman_in_the_castle_courtyard': 'tomasferro',
  'ladian_swordswoman_portrait': 'zofiamieczyk',
}
def framed(f, px, q, out):
    im = Image.open(S + f + '.png').convert('RGB'); w, h = im.size; m = int(w * 0.025)
    im.crop((m, m, w - m, h - m)).resize((px, px), Image.LANCZOS).save(out, quality=q, optimize=True, progressive=True)
for f, k in GUARDS.items():
    os.makedirs(R + f'art/heroes/{k}', exist_ok=True); framed(f, 256, 74, R + f'art/heroes/{k}/face.jpg')
for mood in ['calm', 'thinking', 'stern', 'smile', 'sad']: framed('euler_' + mood, 420, 76, R + f'art/cards/euler_{mood}.jpg')
print('ok')
