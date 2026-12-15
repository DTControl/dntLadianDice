"""Pixel grid cell (v120): dotted edges, bright L corners with a dark drop pixel, faint dark fill.
12x12 art pixels drawn at 3x so the browser never rescales it (border-image slice = width = 15px)."""
import os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, S = 12, 3
px = {}
for y in range(N):
    for x in range(N):
        px[x, y] = (0, 0, 0, 30)                     # fill
        if x in (0, N - 1) or y in (0, N - 1):
            px[x, y] = (255, 246, 214, 46) if (x + y) % 2 == 0 else (0, 0, 0, 0)   # dotted edge
def corner(cx, cy, dx, dy):
    for i in range(3):
        px[cx + dx * i, cy] = (255, 236, 170, 150); px[cx, cy + dy * i] = (255, 236, 170, 150)
    for i in range(1, 3):                              # dark drop pixel inside the L
        px[cx + dx * i, cy + dy] = (10, 8, 4, 110); px[cx + dx, cy + dy * i] = (10, 8, 4, 110)
corner(0, 0, 1, 1); corner(N - 1, 0, -1, 1); corner(0, N - 1, 1, -1); corner(N - 1, N - 1, -1, -1)
im = Image.new('RGBA', (N, N))
for (x, y), c in px.items(): im.putpixel((x, y), c)
im.resize((N * S, N * S), Image.NEAREST).save(os.path.join(R, 'art/battle/cell_px.png'))
