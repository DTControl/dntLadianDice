# Luke Simitar's two new monster faces (user v109), in the standard red foe look (art/dice/foe): Hide and Silence.
# The icon shapes are the existing ones (Grey's Stealth eye, the SGE Silence face), redrawn in the foe cream.
import numpy as np
from PIL import Image
S = 128
yy, xx = np.mgrid[0:S, 0:S]
def rgb(p): return np.asarray(Image.open(p).convert('RGB').resize((S, S), Image.NEAREST)).astype(float)
def lum(a): return a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
src = rgb('art/dice/foe/steal.png'); tile = src[64, 14].copy()
INNER = (xx > 10) & (xx < S - 11) & (yy > 10) & (yy < S - 11)
CORNER = ((xx < 26) | (xx > S - 27)) & ((yy < 26) | (yy > S - 27))
base = src.copy(); base[INNER & ~CORNER] = tile
cream = rgb('art/dice/foe/sword_2.png'); cream = cream[lum(cream) > lum(cream).max() - 20].mean(0)
def icon(path):
    a = rgb(path); L = lum(a); bg = np.median(L[INNER & ~CORNER])
    m = (L < bg - 90) if bg > 128 else (L > bg + 80)
    m &= INNER & ~CORNER & ~((xx > 84) & (yy > 84)) & (xx > 17) & (xx < 108) & (yy > 17) & (yy < 108)
    ys, xs = np.nonzero(m); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
    m = np.roll(np.roll(m, int(64 - cy), 0), int(64 - cx), 1)  # centred
    m[:, 106:] = False; m[:, :20] = False  # stray frame bits
    return m
for name, path in (('hide', 'art/dice/sgex/stealth.png'), ('silence', 'art/dice/sgex/silence.png')):
    a = base.copy(); m = icon(path)
    ring = np.zeros_like(m)
    for dy in (-2, -1, 0, 1, 2):
        for dx in (-2, -1, 0, 1, 2): ring |= np.roll(np.roll(m, dy, 0), dx, 1)
    a[ring & ~m] = tile * .45  # a dark outline like the other foe icons
    a[m] = cream
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'art/dice/foe/{name}.png')
sh = Image.new('RGB', (S * 4, S))
for i, f in enumerate(['hide', 'silence', 'hammer_4', 'sword_2']): sh.paste(Image.open(f'art/dice/foe/{f}.png').convert('RGB').resize((S, S)), (i * S, 0))
sh.save('/tmp/claude-0/luke_faces.png'); print('ok')
