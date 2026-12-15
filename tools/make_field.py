"""Placeholder continuous fight background (v117): one grass field built from the battle pack's grass tiles,
hills along the top. The user's own art replaces it: drop art/battle/field_act<N>.jpg (9:16, e.g. 1080x1920)."""
import os, random
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(R, 'art/battle')
random.seed(7)
T = 156; cols, rows = 6, 12
W, H = cols * T, rows * T
tiles = [Image.open(os.path.join(B, f'grass_tile_{i}.png')).convert('RGBA') for i in range(1, 7)]
img = Image.new('RGBA', (W, H), (40, 60, 25, 255))
for y in range(rows):
    for x in range(cols):
        img.alpha_composite(random.choice(tiles), (x * T, y * T))
# then scatter feathered tiles at random spots so no grid of seams shows
feather = Image.new('L', (T, T), 0); fd = ImageDraw.Draw(feather)
fd.ellipse([10, 10, T - 10, T - 10], fill=255); feather = feather.filter(ImageFilter.GaussianBlur(18))
for _ in range(cols * rows * 4):
    t = random.choice(tiles)
    if random.random() < .5: t = t.transpose(Image.FLIP_LEFT_RIGHT)
    t = t.copy(); a = Image.composite(t.getchannel('A'), Image.new('L', (T, T), 0), feather); t.putalpha(a)
    img.alpha_composite(t, (random.randint(-T // 2, W - T // 2), random.randint(-T // 2, H - T // 2)))
hills = Image.open(os.path.join(B, 'backline_hills.png')).convert('RGBA')
hills = hills.resize((W, round(hills.height * W / hills.width)), Image.NEAREST)
img.alpha_composite(hills, (0, 0))
img = img.convert('RGB')
# soften the tile seams a touch and darken the edges so units and dice read on top
img = img.filter(ImageFilter.GaussianBlur(0.6))
img = ImageEnhance.Brightness(img).enhance(0.82)
v = Image.new('L', (W, H), 0); d = ImageDraw.Draw(v)
for i in range(60):
    d.rectangle([i * 3, i * 3, W - i * 3, H - i * 3], fill=int(255 * i / 60))
img = Image.composite(img, Image.new('RGB', (W, H), (8, 14, 6)), v.filter(ImageFilter.GaussianBlur(40)))
img.save(os.path.join(B, 'field_act1.jpg'), quality=84)
print(W, H)
