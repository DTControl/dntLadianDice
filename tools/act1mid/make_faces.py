# Stentor neon dice faces (Geopolitical, Stratosphere, Stentor L2) cut from the user's neon sheets -> art/dice/stentor/.
import sys, os, numpy as np
sys.path.insert(0, 'tools/act1mid')
from tiles import tiles
from PIL import Image
OUT = 'art/dice/stentor/'; os.makedirs(OUT, exist_ok=True)
def sheet(name):
    im, bs = tiles(name)
    bs = [b for b in bs if not any(o != b and o[0] <= b[0] and o[1] <= b[1] and o[2] >= b[2] and o[3] >= b[3] for o in bs)]
    return [im.crop((b[1], b[0], b[3], b[2])).resize((128, 128), Image.LANCZOS) for b in bs]
sb, php, grid, atlas, wf = sheet('neon_sword_bow_hammer'), sheet('neon_plant_hammer_poison'), sheet('neon_grid'), sheet('neon_atlas'), sheet('neon_wave_fire')
BOX = (84, 72, 120, 120)  # where the number sits, bottom right
def digit(n): return sb[5 - n].crop(BOX)  # the sword tiles carry 5..1
def numbered(tile, n):
    t = tile.copy(); t.paste(Image.new('RGB', (BOX[2] - BOX[0], BOX[3] - BOX[1]), 'black'), BOX[:2]); t.paste(digit(n), BOX[:2]); return t
def save(t, name): t.convert('RGB').save(OUT + name + '.png')
for n in range(1, 6):
    save(sb[5 - n], f'sword_{n}')        # Slam (front row) and Katana (anyone)
    save(wf[5 - n], f'wave_{n}')         # Wave: the whole front row
    save(sb[15 - n], f'stun_{n}')        # the hammer bonk: Stun
    save(php[15 - n], f'poison_{n}')     # Poison: one square of gas
    save(php[10 - n], f'smash_{n}')      # Smash: 2x2 (Stentor L2)
    save(numbered(grid[16], n), f'crush_{n}')   # Crush: 2x2, the cracking fist
    save(numbered(grid[17], n), f'gas_{n}')     # Gas: the whole 3x3 board turns to poison
    save(numbered(atlas[23], n), f'quake_{n}')  # Quake: the whole board takes a hit
save(grid[15], 'suit')                   # the button: suit up into Stentor L2
save(Image.new('RGB', (128, 128), 'black'), 'blank')
print(sorted(os.listdir(OUT)))

# --- v98 (user): the fist faces carry their area (1x2, 2x2, 3x3), Stun gets its own dizzy-stars icon
# (the hammer means a heavy hit everywhere), and the Suit is the blue button.
from PIL import ImageDraw, ImageFilter, ImageChops
CY = (4, 246, 255)
GLYPH = {  # 5x7 pixel digits
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
}
def glow(layer):  # neon: the shape plus a soft halo
    halo = layer.filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * .8))
    return ImageChops.lighter(layer, halo)
def label(t, text, x, y, s=3):
    lay = Image.new('RGB', t.size, 'black'); d = ImageDraw.Draw(lay)
    for k, ch in enumerate(text):
        for r, line in enumerate(GLYPH[ch]):
            for c, v in enumerate(line):
                if v == '1': d.rectangle([x + (k * 6 + c) * s, y + r * s, x + (k * 6 + c) * s + s - 1, y + r * s + s - 1], fill=CY)
    return ImageChops.lighter(t, glow(lay))
def fist_face(src, area, n, size=68):
    t = src.copy().convert('RGB')
    inner = t.crop((19, 19, 109, 109)); t.paste((0, 0, 0), (7, 7, 121, 121))
    t.paste(inner.resize((size, size), Image.LANCZOS), (12, 128 - 12 - size))  # icon bottom left, area top left, number bottom right
    t = label(t, area, 13, 13)
    return numbered(t, n)
fist = grid[16]
for n in range(1, 6):
    save(fist_face(fist, '1x2', n), f'bash_{n}')    # Bash: 1x2 (the square and the one beside it)
    save(fist_face(fist, '2x2', n), f'crush_{n}')   # Crush: 2x2
    save(fist_face(fist, '2x2', n), f'smash_{n}')   # Stentor L2's Smash: also a 2x2 fist (the hammer means a heavy hit)
    save(fist_face(atlas[23], '3x3', n), f'quake_{n}')  # Quake: whole board
    save(fist_face(grid[17], '3x3', n), f'gas_{n}')
# Stun: dizzy stars circling a spiral, drawn on a 32px grid so it stays pixel art
def stun_icon():
    g = Image.new('L', (24, 24), 0); d = ImageDraw.Draw(g)
    d.ellipse([1, 7, 22, 18], outline=150)  # the orbit
    STAR = ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '##...##']
    def star(cx, cy):
        for r, line in enumerate(STAR):
            for c, v in enumerate(line):
                if v == '#': d.point((cx - 3 + c, cy - 3 + r), fill=255)
    for cx, cy in ((4, 8), (20, 8), (12, 19)): star(cx, cy)
    d.point([(11, 10), (12, 10), (13, 11), (13, 12), (12, 13), (11, 13), (10, 12), (10, 11), (9, 10), (10, 9), (11, 8), (13, 8), (14, 9), (15, 10), (15, 12)], fill=255)  # spiral
    return g.resize((96, 96), Image.NEAREST)
def stun_face(n):
    t = sb[0].copy().convert('RGB'); t.paste((0, 0, 0), (7, 7, 121, 121))
    m = stun_icon(); lay = Image.new('RGB', (128, 128), 'black')
    col = Image.new('RGB', (96, 96), CY); lay.paste(col, (10, 4), m)
    return numbered(ImageChops.lighter(t, glow(lay)), n)
for n in range(1, 6): save(stun_face(n), f'stun_{n}')
save(atlas[15], 'suit')  # the blue button (user's pick)
print('v98 faces done')
