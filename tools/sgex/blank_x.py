# The SGE-navy Blank face gets a red pixel X (empty side), like the old SGE dice. Run after make_faces.py.
from PIL import Image, ImageDraw
p = '/home/claude/dntladiandice/art/dice/sgex/blank.png'
im = Image.open(p).convert('RGB'); S = im.size[0]; c = S // 24; d = ImageDraw.Draw(im)
def px(x, y, col): d.rectangle([x * c, y * c, x * c + c - 1, y * c + c - 1], fill=col)
cells = set()
for i in range(6, 18):
    for w in (0, 1): cells.add((i + w, i)); cells.add((23 - i - w, i))
for (x, y) in cells:  # dark outline first
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            if (x + dx, y + dy) not in cells: px(x + dx, y + dy, (90, 10, 14))
for (x, y) in cells: px(x, y, (220, 34, 40))
for (x, y) in cells:
    if (x - 1, y - 1) not in cells: px(x, y, (255, 96, 90))  # top-left highlight
im.quantize(16).save(p, optimize=True)
