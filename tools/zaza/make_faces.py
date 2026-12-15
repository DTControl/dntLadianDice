# Team Zaza's dice (Vod Blod, Vestia, Bianca): light green and white, drawn here as pixel art -> art/dice/zaza/.
# Normal faces: white tile, light green icon with a dark green outline, clover corners (their card frames have clovers).
# Ultimate faces: the tile flips to light green with a white glowing icon and a gold-free white double frame.
import os
from PIL import Image, ImageDraw, ImageFilter, ImageChops
OUT = 'art/dice/zaza/'; os.makedirs(OUT, exist_ok=True)
S = 128
WHITE, MINT, LG, MID, DARK = (250, 255, 246), (226, 250, 222), (140, 232, 120), (78, 186, 84), (30, 96, 44)
GLYPH = {
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
}
def text_mask(t, s):
    w = len(t) * 6 * s; m = Image.new('L', (w, 7 * s), 0); d = ImageDraw.Draw(m)
    for k, ch in enumerate(t):
        for r, line in enumerate(GLYPH[ch]):
            for c, v in enumerate(line):
                if v == '1': d.rectangle([(k * 6 + c) * s, r * s, (k * 6 + c) * s + s - 1, r * s + s - 1], fill=255)
    return m
def clover(d, cx, cy, col):  # 4 pixel petals (the clover on their card frames)
    for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0)): d.rectangle([cx + dx * 2 - 2, cy + dy * 2 - 2, cx + dx * 2 + 1, cy + dy * 2 + 1], fill=col)
    d.rectangle([cx - 1, cy - 1, cx, cy], fill=col)
def tile(ult):
    t = Image.new('RGB', (S, S), LG if ult else WHITE); d = ImageDraw.Draw(t)
    edge = WHITE if ult else MID
    d.rectangle([2, 2, S - 3, S - 3], outline=DARK, width=3)
    d.rectangle([7, 7, S - 8, S - 8], outline=edge, width=2)
    if ult: d.rectangle([11, 11, S - 12, S - 12], outline=WHITE, width=1)
    for cx, cy in ((16, 16), (S - 17, 16), (16, S - 17), (S - 17, S - 17)): clover(d, cx, cy, WHITE if ult else LG)
    return t
# --- icons on a 24x24 grid (255 = body, 128 = detail in the dark colour) ---
def icon(kind):
    g = Image.new('L', (24, 24), 0); d = ImageDraw.Draw(g)
    if kind == 'sword':  # a broad scimitar like Vod Blod's
        d.polygon([(19, 2), (21, 4), (9, 16), (7, 14)], fill=255); d.line([(18, 3), (8, 13)], fill=128)
        d.rectangle([4, 14, 10, 15], fill=255); d.polygon([(5, 13), (6, 12), (11, 17), (10, 18)], fill=255)
        d.line([(6, 17), (3, 20)], fill=255, width=2); d.rectangle([1, 20, 3, 22], fill=255)
    elif kind in ('bolt', 'venom'):  # a crossbow seen from the front, bolt loaded
        d.polygon([(1, 11), (4, 6), (12, 4), (20, 6), (23, 11), (21, 12), (19, 8), (12, 7), (5, 8), (3, 12)], fill=255)  # the bow limbs
        d.line([(2, 12), (12, 15), (22, 12)], fill=255)  # the string, drawn back
        d.rectangle([10, 5, 14, 22], fill=255); d.line([(12, 7), (12, 21)], fill=128)  # the stock
        d.polygon([(12, 0), (15, 4), (9, 4)], fill=255)  # bolt tip
        if kind == 'venom':  # a fat poison drop beside it
            d.ellipse([15, 15, 23, 23], fill=255); d.polygon([(16, 17), (19, 11), (22, 17)], fill=255)
            d.point([(18, 18), (20, 18)], fill=128); d.line([(18, 21), (20, 21)], fill=128)
    elif kind == 'cleave':  # a sweeping crescent slash
        d.arc([2, 3, 22, 23], 190, 350, fill=255, width=4)
        d.arc([5, 6, 19, 20], 200, 340, fill=128, width=1)
        d.polygon([(19, 9), (23, 6), (21, 12)], fill=255)
    elif kind == 'regenerate':  # a sprout springing up, ringed by a circling arrow of life
        for cx, cy in ((3, 3), (20, 14)): d.rectangle([cx - 1, cy - 3, cx + 1, cy + 3], fill=255); d.rectangle([cx - 3, cy - 1, cx + 3, cy + 1], fill=255)
        d.line([(12, 20), (12, 9)], fill=255, width=3)
        d.polygon([(11, 13), (4, 11), (3, 5), (8, 6), (12, 11)], fill=255)
        d.polygon([(13, 10), (20, 7), (21, 2), (15, 3), (12, 8)], fill=255)
        d.line([(5, 7), (10, 11)], fill=128); d.line([(19, 4), (14, 8)], fill=128)
        d.rectangle([8, 19, 16, 21], fill=255)
    elif kind == 'heal':
        d.rectangle([9, 3, 14, 20], fill=255); d.rectangle([3, 9, 20, 14], fill=255); d.rectangle([11, 5, 12, 18], fill=128)
    elif kind == 'shield':
        d.polygon([(4, 3), (19, 3), (19, 12), (12, 21), (4, 12)], fill=255); d.line([(11, 5), (11, 17)], fill=128, width=2)
        clover(d, 12, 10, 128)
    elif kind == 'rally':  # three rising chevrons
        for y in (4, 10, 16): d.line([(4, y + 6), (12, y), (20, y + 6)], fill=255, width=3)
    elif kind == 'fire':  # the same flame as the other fire dice (copied from art/dice/sgex/fire_2.png, user v107)
        src = Image.open('art/dice/sgex/fire_2.png').convert('L')
        dark = src.point(lambda v: 255 if v < 120 else 0).crop((14, 12, 70, 84))
        box = dark.getbbox(); dark = dark.crop(box)
        fl = dark.resize((dark.width // 3, dark.height // 3), Image.NEAREST)  # back to its own pixel grid
        k = min(66 // fl.width, 68 // fl.height)
        fl = fl.resize((fl.width * k, fl.height * k), Image.NEAREST)
        g = Image.new('L', (72, 72), 0); g.paste(255, ((72 - fl.width) // 2, (72 - fl.height) // 2), fl)
        return g
    elif kind == 'spark':  # Bianca's golden spell, here in green: a 4-point star in a rune ring
        d.ellipse([2, 2, 21, 21], outline=128); d.polygon([(12, 1), (14, 10), (23, 12), (14, 14), (12, 23), (10, 14), (1, 12), (10, 10)], fill=255)
    return g
def outlined(mask, body, line):
    big = mask.resize((72, 72), Image.NEAREST)
    solid = big.point(lambda v: 255 if v else 0); det = big.point(lambda v: 255 if v == 128 else 0)
    ring = solid.filter(ImageFilter.MaxFilter(7))
    lay = Image.new('RGBA', (72, 72), (0, 0, 0, 0))
    lay.paste(line + (255,), (0, 0), ring); lay.paste(body + (255,), (0, 0), solid); lay.paste(line + (255,), (0, 0), det)
    return lay
def face(kind, n=None, ult=False, label=None):
    t = tile(ult).convert('RGBA')
    if ult:  # a soft white glow behind the icon
        m = icon(kind).resize((72, 72), Image.NEAREST).point(lambda v: 255 if v else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * 0.55)
        t.paste(WHITE + (255,), (24, 22), m)
    t.alpha_composite(outlined(icon(kind), WHITE if ult else LG, DARK), (24, 22))
    if label:
        lm = text_mask(label, 2); t.paste(DARK + (255,), (16, 22), lm)
    if n is not None:
        nm = text_mask(str(n), 4); ring = nm.filter(ImageFilter.MaxFilter(5))
        x, y = S - 14 - nm.width + 4, S - 14 - nm.height
        t.paste((WHITE if not ult else DARK) + (255,), (x, y), ring); t.paste((DARK if not ult else WHITE) + (255,), (x, y), nm)
    return t.convert('RGB')
for n in range(1, 7):
    face('sword', n).save(f'{OUT}sword_{n}.png')
    face('bolt', n).save(f'{OUT}bolt_{n}.png')
    face('heal', n).save(f'{OUT}heal_{n}.png')
    face('shield', n).save(f'{OUT}shield_{n}.png')
    face('rally', n).save(f'{OUT}rally_{n}.png')
    face('fire', n).save(f'{OUT}fire_{n}.png')
    face('cleave', n, True, '2x2').save(f'{OUT}cleave_{n}.png')
    face('venom', n, True).save(f'{OUT}venom_{n}.png')
    face('regenerate', n, True).save(f'{OUT}regenerate_{n}.png')
tile(False).save(f'{OUT}blank.png')
sheet = Image.new('RGB', (128 * 10, 128), 'black')
for i, f in enumerate(['sword_4', 'cleave_2', 'bolt_3', 'venom_5', 'regenerate_3', 'heal_3', 'shield_2', 'rally_1', 'fire_2', 'blank']):
    sheet.paste(Image.open(f'{OUT}{f}.png'), (i * 128, 0))
sheet.save('/tmp/claude-0/zaza_dice.png'); print('ok')
