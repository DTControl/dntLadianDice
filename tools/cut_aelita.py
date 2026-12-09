"""Cut Aelita Braum's upload sheets into game art (pink dice, portraits, cards). One-off; inputs passed as args."""
import sys, os, numpy as np, scipy.ndimage as nd
from PIL import Image
U, R = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f = lambda n: os.path.join(U, [x for x in os.listdir(U) if n in x][0])
dice = os.path.join(R, 'art/dice/pink'); os.makedirs(dice, exist_ok=True)
mon = os.path.join(R, 'art/monsters'); cards = os.path.join(R, 'art/cards')
def faces(path, minw=240):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int)
    pink = (a[:, :, 0] > 150) & (a[:, :, 1] < 140) & (a[:, :, 2] > 80)
    lab, _ = nd.label(nd.binary_closing(pink, iterations=3))
    objs = [(s[0].start, s[1].start, s[0].stop, s[1].stop) for s in nd.find_objects(lab)]
    objs = [o for o in objs if o[2] - o[0] >= minw]
    objs.sort(key=lambda o: (round(o[0] / 100), o[1]))
    out = []
    for y0, x0, y1, x1 in objs:
        m = int((x1 - x0) * 0.045)
        out.append(im.crop((x0 - m, y0 - m, x1 + m, y1 + m)).resize((128, 128), Image.LANCZOS))
    return out
save = lambda im, n: im.convert('RGB').quantize(64 if n.startswith('seduce') else 24, method=Image.MEDIANCUT).save(os.path.join(dice, n + '.png'), optimize=True)
s = faces(f('1000220752'))
for i, n in enumerate(range(5, 0, -1)): save(s[i], f'sword_{n}'); save(s[5 + i], f'bow_{n}'); save(s[10 + i], f'hammer_{n}')
save(s[15], 'steal')
s = faces(f('1000220753'))
for i, n in enumerate(range(5, 0, -1)): save(s[i], f'shield_{n}'); save(s[5 + i], f'rally_{n}')
s = faces(f('1000220754'))
for i, n in enumerate(range(5, 0, -1)): save(s[i], f'wave_{n}'); save(s[5 + i], f'fire_{n}')
ref = np.asarray(Image.open(os.path.join(dice, 'sword_1.png')).convert('RGB')).astype(float)
pinkOf = lambda a: a[(a[:, :, 0] > 150) & (a[:, :, 1] < 140)].mean(0)
def match(im): # the single-face uploads are a lighter pink than the sheets: pull them onto the sheet's pink
    a = np.asarray(im).astype(float); m = (a[:, :, 0] > 150) & (a[:, :, 1] < 140)
    a[m] = a[m] + (pinkOf(ref) - pinkOf(a))
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
heart = match(faces(f('1000220755'), 400)[0])
save(heart, 'heart')
for n in range(1, 6): # the heart has no number: copy sword_N's digit (its white and outline pixels only)
    sw = Image.open(os.path.join(dice, f'sword_{n}.png')).convert('RGB'); box = (84, 80, 118, 118)
    c = np.asarray(sw.crop(box)).astype(float); hp = np.asarray(heart.crop(box)).astype(float)
    bg = (c[:, :, 0] > 150) & (c[:, :, 1] < 140) & (c.min(2) < 190)
    c[bg] = hp[bg] # keep the heart's own pink behind the digit
    h = heart.copy(); h.paste(Image.fromarray(c.astype('uint8')), box[:2]); save(h, f'heal_{n}')
save(match(faces(f('1000220756'), 400)[0]), 'summon')
# 4x4 portrait sheet: [Aelita, Kaho, Owa, Mano, then the 12 District Workers]; each portrait is also that unit's Seduce face
sheet = Image.open(f('1000220747')).convert('RGB')
xs = [(11, 310), (322, 621), (633, 932), (944, 1243)]; ys = [(0, 311), (321, 621), (632, 932), (943, 1245)]
keys = ['aelita', 'kaho', 'owa', 'mano'] + [f'worker_{i:02d}' for i in range(1, 13)]
for k, (r, c) in zip(keys, [(r, c) for r in range(4) for c in range(4)]):
    (x0, x1), (y0, y1) = xs[c], ys[r]
    cell = sheet.crop((x0, y0, x1, y1))
    save(cell.resize((128, 128), Image.LANCZOS), f'seduce_{k}')
    i = int((x1 - x0) * 0.075)
    cell.crop((i, i, cell.width - i, cell.height - i)).resize((320, 320), Image.LANCZOS).save(os.path.join(mon, f'district_{k}.jpg'), quality=80)
for k, n in [('aelita', '1000220751'), ('mano', '1000220748'), ('kaho', '1000220749'), ('owa', '1000220750'), ]:
    im = Image.open(f(n)).convert('RGB'); im.thumbnail((460, 820), Image.LANCZOS)
    im.save(os.path.join(cards, f'{k}.jpg'), quality=74)
im = Image.open(f('1000220769')).convert('RGB'); im.thumbnail((800, 1400), Image.LANCZOS); im.save(os.path.join(cards, 'aelita_call.jpg'), quality=78)  # near-fullscreen pan in the call
# Edgar's Necromancy art (cemetery + dig) is cut by hand: art/cards/cemetery.jpg 960w, art/cards/edgar_digs.jpg 680w
print('ok')
