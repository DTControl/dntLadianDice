# Shrink the generated dice faces so the single-file build stays under 16 MB.
# undead: 96px, 16-colour palette. edgar (generated ones only): 128px RGBA, 48-colour palette.
import glob, os
from PIL import Image
R = '/home/claude/dntladiandice/art/dice/'
for f in glob.glob(R + 'undead/*.png'):
    im = Image.open(f).convert('RGB')
    if im.size[0] != 96: im = im.resize((96, 96), Image.LANCZOS)
    im.quantize(16, method=Image.MEDIANCUT).save(f, optimize=True)
KEEP = {'blank.png', 'dodge.png', 'heal_2.png', 'recruit.png'}
for f in glob.glob(R + 'edgar/*.png'):
    if os.path.basename(f) in KEEP: continue
    Image.open(f).convert('RGBA').quantize(48, method=Image.FASTOCTREE).save(f, optimize=True)
print('compressed')
