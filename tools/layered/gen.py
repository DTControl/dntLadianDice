from PIL import Image, ImageDraw, ImageFilter, ImageFont
import base64, io, json
SYM = '/home/claude/repo/art/dice/sym/'
S = 4  # supersample
T = 128
def mask(name):
    m = Image.open(SYM + name + '.png').convert('RGBA').split()[3]
    return m
def orb():
    im = Image.new('L', (64, 64), 0); d = ImageDraw.Draw(im)
    d.ellipse((10, 10, 54, 54), outline=255, width=6); d.ellipse((24, 24, 40, 40), fill=255)
    for a in [(32, 2, 32, 9), (32, 55, 32, 62), (2, 32, 9, 32), (55, 32, 62, 32)]: d.line(a, fill=255, width=4)
    return im
def drop():
    im = Image.new('L', (40, 52), 0); d = ImageDraw.Draw(im)
    d.polygon([(20, 0), (36, 30), (4, 30)], fill=255); d.ellipse((4, 18, 36, 50), fill=255)
    return im
BASES = {  # name: (mask, anchor (x,y) as fraction of the symbol box)
    'sword': (lambda: mask('sword'), (0.86, 0.14)), 'hammer': (lambda: mask('hammer'), (0.72, 0.22)),
    'bow': (lambda: mask('bow'), (0.95, 0.52)), 'crossbow': (lambda: mask('bolt'), (0.5, 0.05)),
    'knife': (lambda: mask('knife'), (0.9, 0.1)), 'spell': (orb, (0.5, 0.5)),
    'shield': (lambda: mask('shield'), (0.5, 0.5)), 'heal': (lambda: mask('heal'), (0.5, 0.5)),
    'fist': (lambda: mask('fist'), (0.5, 0.5)),
}
BADGES = {'fire': (lambda: mask('fire'), '#ff8a1f'), 'water': (lambda: mask('water'), '#3fa9ff'), 'wind': (lambda: mask('wind'), '#bdf3ff'),
          'poison': (lambda: mask('poison'), '#5fdc4a'), 'lifesteal': (drop, '#ff3048'), 'curse': (lambda: mask('evil'), '#c070ff')}
def hexc(h, a=255): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)
def face(base=None, badge=None, self_=False, area=None, num=None, ult=False, rim='#e3201b', bg='#0d1410', ink='#ffffff', badge_mode='anchor', extra=None):
    N = T * S
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = 14 * S
    d.rounded_rectangle((0, 0, N - 1, N - 1), r, fill=hexc(rim))
    d.rounded_rectangle((7 * S, 7 * S, N - 7 * S, N - 7 * S), r - 6 * S, fill=hexc(bg))
    if ult: d.rounded_rectangle((10 * S, 10 * S, N - 10 * S, N - 10 * S), r - 8 * S, outline=hexc('#e8c25a'), width=2 * S)
    box = 74 if not self_ else 58
    cx, cy = N // 2, N // 2 + 2 * S
    if self_:
        R = 46 * S; d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=hexc(ink), width=5 * S)
    if base:
        mk, (ax, ay) = BASES[base]; m = mk(); m = m.resize((m.width * box * S // max(m.size), m.height * box * S // max(m.size)), Image.NEAREST)
        ox, oy = cx - m.width // 2, cy - m.height // 2
        anc = (ox + int(ax * m.width), oy + int(ay * m.height))
        layer = Image.new('RGBA', (N, N), (0, 0, 0, 0)); fill = Image.new('RGBA', m.size, hexc(ink)); layer.paste(fill, (ox, oy), m)
        im.alpha_composite(layer)
        for bd in [badge] + ([extra] if extra else []):
            if not bd: continue
            bmk, col = BADGES[bd]; b = bmk()
            bs = (44 if base in ('spell',) else 40 if base in ('shield', 'heal', 'fist') else 38) * S
            if base in ('shield', 'heal', 'fist'): bs = 30 * S
            b = b.resize((b.width * bs // max(b.size), b.height * bs // max(b.size)), Image.NEAREST)
            pos = anc if (badge_mode == 'anchor' and bd == badge) else (N - 34 * S, 30 * S)
            bx, by = pos[0] - b.width // 2, pos[1] - b.height // 2
            bx = max(9 * S, min(N - 9 * S - b.width, bx)); by = max(9 * S, min(N - 9 * S - b.height, by))
            # dark outline: cut the base around the badge
            halo = Image.new('L', (N, N), 0); halo.paste(b, (bx, by)); halo = halo.filter(ImageFilter.MaxFilter(4 * S + 1))
            cut = Image.new('RGBA', (N, N), hexc(bg)); im.paste(cut, (0, 0), Image.composite(halo, Image.new('L', (N, N), 0), im.split()[3].point(lambda v: 255 if v else 0)) if False else halo)
            # restore rim (the halo may touch the rim)
            ring = Image.new('L', (N, N), 0); ImageDraw.Draw(ring).rounded_rectangle((0, 0, N - 1, N - 1), r, outline=255, width=7 * S); im.paste(Image.new('RGBA', (N, N), hexc(rim)), (0, 0), ring)
            bl = Image.new('RGBA', b.size, hexc(col)); im.paste(bl, (bx, by), b)
    if area:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17 * S)
        d = ImageDraw.Draw(im); d.text((14 * S, 11 * S), area, font=f, fill=hexc(ink))
    if num is not None:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22 * S)
        d = ImageDraw.Draw(im); w = d.textlength(str(num), font=f)
        x1, y1 = N - 12 * S, N - 11 * S; x0, y0 = x1 - int(w) - 10 * S, y1 - 28 * S
        d.rectangle((x0, y0, x1, y1), fill=hexc(bg), outline=hexc(ink), width=2 * S); d.text((x0 + 5 * S, y0 + 1 * S), str(num), font=f, fill=hexc(ink))
    return im.resize((T, T), Image.LANCZOS)
def uri(im, size=None):
    if size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
out = {}
def add(key, **kw): out[key] = uri(face(**kw))
# parts
for b in BASES: add('base_' + b, base=b)
for k in BADGES:
    bmk, col = BADGES[k]; m = bmk(); m = m.resize((m.width * 80 // max(m.size), m.height * 80 // max(m.size)), Image.NEAREST)
    im = Image.new('RGBA', (128, 128), (0, 0, 0, 0)); im.paste(Image.new('RGBA', m.size, hexc(col)), ((128 - m.width) // 2, (128 - m.height) // 2), m); out['badge_' + k] = uri(im)
# one flame, many bases
for b in ['sword', 'hammer', 'bow', 'crossbow', 'knife', 'spell', 'shield']: add('fire_' + b, base=b, badge='fire', num=2)
# one base, many badges
for k in BADGES: add('sword_' + k, base='sword', badge=k, num=2)
# self frame
add('shield_plain', base='shield', num=2); add('shield_self', base='shield', self_=True, num=2)
add('heal_plain', base='heal', num=2); add('heal_self', base='heal', self_=True, num=2)
add('fireshield_self', base='shield', badge='fire', self_=True, num=2)
# area + ult
add('hammer_fire_2x2', base='hammer', badge='fire', area='2x2', num=2)
add('spell_fire_3x3', base='spell', badge='fire', area='3x3', num=2, ult=True)
add('fist_water_1x2', base='fist', badge='water', area='1x2', num=3)
# too much
add('too_much', base='sword', badge='fire', extra='poison', self_=True, area='2x2', num=2)
# corner vs anchor
add('corner_sword', base='sword', badge='fire', badge_mode='corner', num=2); add('corner_bow', base='bow', badge='fire', badge_mode='corner', num=2)
add('anchor_bow', base='bow', badge='fire', num=2)
# phone size strip (64px)
small = {}
for k in ['fire_sword', 'fire_bow', 'sword_poison', 'shield_self', 'hammer_fire_2x2', 'too_much']: small[k] = True
json.dump(out, open('/tmp/lay/faces.json', 'w'))
# preview sheet
keys = list(out)
sheet = Image.new('RGBA', (8 * 136, ((len(keys) + 7) // 8) * 136), (40, 40, 50, 255))
for i, k in enumerate(keys):
    im = Image.open(io.BytesIO(base64.b64decode(out[k].split(',')[1]))); sheet.alpha_composite(im.convert('RGBA'), ((i % 8) * 136 + 4, (i // 8) * 136 + 4))
sheet.save('/tmp/lay/sheet.png'); print(len(keys))
