"""Stone tablet texture (v121): pixel granite, 48x48 art pixels at 2x, tiles seamlessly (noise wraps)."""
import os, random
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
random.seed(11)
N = 48
base = [(84, 80, 74), (78, 74, 68), (90, 86, 79), (72, 68, 63)]
im = Image.new('RGB', (N, N))
for y in range(N):
    for x in range(N):
        c = random.choices(base, weights=[5, 4, 2, 1])[0]
        im.putpixel((x, y), c)
# speckles and a few hairline cracks
for _ in range(70):
    x, y = random.randrange(N), random.randrange(N)
    im.putpixel((x, y), random.choice([(104, 99, 91), (56, 53, 49)]))
for _ in range(4):
    x, y = random.randrange(N), random.randrange(N)
    for _ in range(random.randint(4, 9)):
        im.putpixel((x % N, y % N), (52, 49, 45)); im.putpixel(((x + 1) % N, y % N), (98, 93, 86))
        x += random.choice([1, 1, 0]); y += random.choice([1, 0, -1])
im.resize((N * 2, N * 2), Image.NEAREST).save(os.path.join(R, 'art/battle/stone.png'))
