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
