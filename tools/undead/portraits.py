# The user's framed undead portraits -> art/heroes/undead_<kind>/face.jpg (frame cropped off, 512px).
from PIL import Image
import os
D = '/home/claude/dntladiandice/'
for k in ['rogue', 'knight', 'horse', 'caster']:
    im = Image.open(D + f'tools/undead/src/{k}.png').convert('RGB'); w, h = im.size; m = int(w * 0.09)
    os.makedirs(D + f'art/heroes/undead_{k}', exist_ok=True)
    im.crop((m, m, w - m, h - m)).resize((384, 384), Image.LANCZOS).save(D + f"art/heroes/undead_{k}/face.jpg", quality=82)
print('ok')
