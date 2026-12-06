"""Operation Dice standardization (v112): cut every dice SYMBOL into a one-colour mask.

Each standard symbol comes from the face the user named as its source (Dundee's sword, Balasar's hammer,
the criminals' bow/shield/steal/fire/wave/rally, Vestia's bolt, Bianca's heal, the Stentor fist and poison,
Vod Blod's cleave, Baltus's hood, Rodrik's spear, Paleturquoise's move). Sides with no standard yet keep the
symbol of their current art, cut the same way. Output: art/dice/sym/<key>.png, white on transparent,
trimmed to the symbol. js/faces.js paints them in the owner's ink, on the standard frame, with the number.

Usage: python3 tools/stdface/make_syms.py [--sheet out.png]
"""
import os, sys
from PIL import Image, ImageDraw

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(R, 'art/dice')
OUT = os.path.join(D, 'sym')

# key: (source, mode, threshold, crop box on the 128px face, erase boxes, min component px)
#   mode light = brighter than threshold (luminance), dark = darker, far = colour distance from the
#   background (sampled inside the crop) above threshold, near:(r,g,b) = within threshold of that colour.
BODY = (14, 14, 114, 114)
NUM = [(80, 80, 128, 128)]          # the number box, bottom right
CORNERS = [(0, 0, 30, 30), (98, 0, 128, 30), (0, 98, 30, 128)]
C4 = [(0, 0, 34, 34), (94, 0, 128, 34), (0, 94, 34, 128), (94, 94, 128, 128)]  # all four corner marks
SPECS = {
    # ---- the user's standards ----
    'sword':    ('dundee/sword_2.png', 'light', 150, BODY, NUM + CORNERS, 12),
    'blank':    ('dundee/blank.png', 'near:(255,30,30)', 120, BODY, C4, 40),
    'hammer':   ('balasar/colossus.png', 'notred', 110, BODY, NUM + C4, 40),
    'bow':      ('foe/bow_2.png', 'light', 170, BODY, NUM + CORNERS, 12),
    'bolt':     ('zaza/bolt_2.png', 'near:(140,232,120)', 30, BODY, NUM + CORNERS, 12),
    'heal':     ('zaza/heal_2.png', 'near:(120,205,110)', 80, BODY, NUM + CORNERS, 12),
    'shield':   ('foe/shield_2.png', 'light', 170, BODY, NUM + CORNERS, 12),
    'steal':    ('foe/steal.png', 'light', 170, BODY, C4, 30),
    'fire':     ('foe/fire_2.png', 'light', 170, BODY, NUM + CORNERS, 12),
    'water':    ('foe/wave_2.png', 'light', 170, BODY, NUM + CORNERS, 12),
    'empower':  ('foe/rally_2.png', 'light', 170, BODY, NUM + CORNERS, 6),
    'fist':     ('stentor/crush_2.png', 'light', 120, (14, 40, 114, 114), NUM, 12),
    'cleave':   ('zaza/cleave_2.png', 'near:(250,255,246)', 14, (14, 36, 116, 100), [(84, 84, 128, 128)], 12),
    'poison':   ('stentor/poison_2.png', 'light', 120, BODY, NUM + CORNERS, 12),
    'dodge':    ('baltus/dodge.png', 'dark', 70, (18, 18, 110, 110), C4, 20),
    'spear':    ('rodrik/spear_1.png', 'light', 170, (18, 18, 110, 110), C4 + NUM, 6),
    'move':     ('sgex/move_2.png', 'dark', 110, BODY, NUM + CORNERS, 12),
    # ---- no standard yet: keep the current symbol ----
    'thickskin': ('dundee/thickskin_2.png', 'light', 150, BODY, NUM + CORNERS, 12),
    'chomp':     ('dundee/chomp.png', 'light', 150, BODY, [(78, 80, 128, 128)] + CORNERS, 12),
    'rage':      ('akuma/rage.png', 'light', 150, BODY, C4 + [], 20),
    'firefist':  ('akuma/sword_4.png', 'light', 150, BODY, C4 + NUM, 20),
    'fireshield':('akuma/shield_2.png', 'light', 150, BODY, C4 + NUM, 20),
    'confuse':   ('gideon/confuse.png', 'far', 60, (40, 40, 90, 92), [], 8),
    'evilorb':   ('gideon/bow_2.png', 'far', 60, (40, 40, 90, 84), [], 8),
    'retribution': ('stinger/retribution.png', 'light', 150, BODY, C4 + [], 20),
    'taunt':     ('stinger/taunt.png', 'light', 150, BODY, C4 + [], 20),
    'divineheal': ('balasar/divine_heal.png', 'light', 160, BODY, C4 + [(14, 80, 50, 114), (80, 80, 114, 114)], 20),
    'backline':  ('baltus/backline.png', 'dark', 70, (18, 18, 110, 110), C4, 20),
    'necromancy': ('edgar/recruit.png', 'light', 200, BODY, C4 + [], 12),
    'recruit':   ('laedina/recruit.png', 'light', 200, BODY, C4 + [], 12),
    'untargetable': ('laedina/untargetable.png', 'light', 200, BODY, C4 + [], 12),
    'tentacle':  ('rodrik/tentacle.png', 'light', 200, (18, 18, 110, 110), C4, 12),
    'boost':     ('kichiro/boost_1.png', 'dark', 90, (30, 18, 112, 112), C4 + NUM, 12),
    'rewrite':   ('kichiro/rewrite.png', 'dark', 90, BODY, C4 + [], 12),
    'grab':      ('ladian/grab_1.png', 'light', 150, BODY, C4 + NUM + CORNERS, 12),
    'stun':      ('foe/stun_2.png', 'light', 170, BODY, C4 + NUM + CORNERS, 3),
    'hide':      ('foe/hide.png', 'light', 170, BODY, C4 + CORNERS, 6),
    'silence':   ('foe/silence.png', 'light', 170, BODY, C4 + CORNERS, 6),
    'encore':    ('sgex/encore.png', 'dark', 110, BODY, C4 + CORNERS, 6),
    'operate':   ('sgex/operate.png', 'dark', 110, BODY, C4 + CORNERS, 6),
    'remedy':    ('sgex/remedy.png', 'dark', 110, BODY, C4 + CORNERS, 6),
    'stab':      ('sgex/stab_2.png', 'dark', 110, BODY, C4 + NUM + CORNERS, 6),
    'stealth':   ('sgex/stealth.png', 'dark', 110, BODY, C4 + CORNERS, 6),
    'trash':     ('sgex/silence.png', 'dark', 110, BODY, C4 + CORNERS, 6),
    'charge':    ('undead/charge_2.png', 'near:(110,255,90)', 110, BODY, C4 + NUM + CORNERS, 6),
    'evil':      ('undead/evil_2.png', 'near:(110,255,90)', 110, BODY, C4 + NUM + CORNERS, 6),
    'quake':     ('stentor/quake_2.png', 'light', 120, (14, 40, 114, 114), NUM, 6),
    'suit':      ('stentor/suit.png', 'light', 120, BODY, C4 + [], 6),
    'regenerate': ('zaza/regenerate_2.png', 'near:(250,255,250)', 30, BODY, C4 + NUM + CORNERS, 6),
    'venom':     ('zaza/venom_2.png', 'near:(250,255,250)', 30, BODY, C4 + NUM + CORNERS, 6),
    'summon':    ('pink/summon.png', 'light', 200, BODY, C4 + CORNERS, 6),
}


def lum(p):
    return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]


HOLE = 6  # enclosed gaps up to this many pixels get filled


def cut(src, mode, thr, box, erase, minpx):
    im = Image.open(os.path.join(D, src)).convert('RGBA')
    if im.size != (128, 128):
        im = im.resize((128, 128), Image.NEAREST)
    px = im.load()
    x0, y0, x1, y1 = box
    bg = None
    if mode == 'far':  # the most common colour inside the crop
        from collections import Counter
        bg = Counter(px[x, y][:3] for x in range(x0, x1) for y in range(y0, y1)).most_common(1)[0][0]
    near = eval(mode[5:]) if mode.startswith('near:') else None
    m = [[False] * 128 for _ in range(128)]
    for y in range(y0, y1):
        for x in range(x0, x1):
            if any(a <= x < c and b <= y < d for a, b, c, d in erase):
                continue
            p = px[x, y]
            if p[3] < 128:
                continue
            if mode == 'notred': on = lum(p) > thr and not (p[0] - p[2] > 60)  # light, but not the red swoosh
            elif mode == 'light': on = lum(p) > thr
            elif mode == 'dark': on = lum(p) < thr
            elif mode == 'far': on = sum((p[i] - bg[i]) ** 2 for i in range(3)) ** .5 > thr
            else: on = sum((p[i] - near[i]) ** 2 for i in range(3)) ** .5 < thr
            m[y][x] = on
    # drop specks (corner marks, stray number bits)
    seen = [[False] * 128 for _ in range(128)]
    for y in range(128):
        for x in range(128):
            if m[y][x] and not seen[y][x]:
                stack, comp = [(x, y)], []
                seen[y][x] = True
                while stack:
                    cx, cy = stack.pop(); comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < 128 and 0 <= ny < 128 and m[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True; stack.append((nx, ny))
                if len(comp) < minpx:
                    for cx, cy in comp: m[cy][cx] = False
    # fill small holes left by texture or shading inside the symbol (keying specks)
    bgseen = [[False] * 128 for _ in range(128)]
    for sy in range(128):
        for sx in range(128):
            if m[sy][sx] or bgseen[sy][sx]: continue
            stack, comp, edge = [(sx, sy)], [], False
            bgseen[sy][sx] = True
            while stack:
                cx, cy = stack.pop(); comp.append((cx, cy))
                if cx in (0, 127) or cy in (0, 127): edge = True
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < 128 and 0 <= ny < 128 and not m[ny][nx] and not bgseen[ny][nx]:
                        bgseen[ny][nx] = True; stack.append((nx, ny))
            if not edge and len(comp) <= HOLE:
                for cx, cy in comp: m[cy][cx] = True
    out = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    op = out.load()
    for y in range(128):
        for x in range(128):
            if m[y][x]: op[x, y] = (255, 255, 255, 255)
    bb = out.getbbox()
    return out.crop(bb) if bb else out


def x_shape(n=64, t=7):
    # the Blank: a clean, even X (user v114: 'a normal cross')
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); px = im.load()
    for y in range(n):
        for x in range(n):
            if abs(x - y) <= t or abs(x + y - (n - 1)) <= t: px[x, y] = (255, 255, 255, 255)
    return im


def plus_shape(n=60, w=20):
    # Heal: a plain, even plus
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    a = (n - w) // 2
    d.rectangle((a, 0, a + w - 1, n - 1), fill=(255, 255, 255, 255)); d.rectangle((0, a, n - 1, a + w - 1), fill=(255, 255, 255, 255))
    return im


SHAPES = {'blank': x_shape, 'heal': plus_shape}


def main():
    os.makedirs(OUT, exist_ok=True)
    made = {}
    for key, spec in SPECS.items():
        global HOLE
        HOLE = {'hammer': 30}.get(key, 6)
        s = SHAPES[key]() if key in SHAPES else cut(*spec)
        s.save(os.path.join(OUT, key + '.png'))
        made[key] = s
    if '--sheet' in sys.argv:
        path = sys.argv[sys.argv.index('--sheet') + 1]
        W = 10; n = len(made)
        sheet = Image.new('RGB', (W * 110, ((n + W - 1) // W) * 120), '#20242a')
        d = ImageDraw.Draw(sheet)
        for i, (k, s) in enumerate(made.items()):
            x, y = (i % W) * 110, (i // W) * 120
            sheet.paste(s, (x + 5 + (100 - s.size[0]) // 2, y + 2 + (100 - s.size[1]) // 2), s)
            d.text((x + 4, y + 106), k, fill='#ffcc66')
        sheet.save(path)
    print('symbols', len(made))


if __name__ == '__main__':
    main()
