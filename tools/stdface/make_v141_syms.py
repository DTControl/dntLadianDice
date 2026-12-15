# v141 symbols (user, Dec 9): the L2/L3 sides. One-colour masks like the rest (white = ink), painted by js/faces.js.
from PIL import Image, ImageDraw
import os, math
D = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'dice', 'sym')
W = (255, 255, 255, 255)
def save(im, n): im.save(os.path.join(D, n + '.png'))
def bake(fn, size=(64, 64), k=4):
    big = Image.new('L', (size[0] * k, size[1] * k), 0)
    fn(ImageDraw.Draw(big), lambda *v: [x * k for x in v], k)
    small = big.resize(size, Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    out = Image.new('RGBA', size, (0, 0, 0, 0)); out.paste(W, (0, 0), small); return out
def arrow(d, S, k, x0, y0, x1, y1, w=3):
    d.line(S(x0, y0, x1, y1), fill=255, width=w * k)
    a = math.atan2(y1 - y0, x1 - x0); L = 9
    for s in (-1, 1):
        d.line(S(x1, y1, x1 - L * math.cos(a + s * .5), y1 - L * math.sin(a + s * .5)), fill=255, width=w * k)
def volley(d, S, k):  # three arrows raining down-right
    for (x, y) in [(4, 4), (22, 0), (8, 24)]:
        arrow(d, S, k, x, y, x + 30, y + 30)
        d.line(S(x, y + 4, x + 4, y), fill=255, width=2 * k)
def shield_shape(d, S, x0, y0, w, h, fill=255):
    d.polygon(S(x0, y0, x0 + w, y0, x0 + w, y0 + h * .55, x0 + w / 2, y0 + h, x0, y0 + h * .55), fill=fill)
def shieldbash(d, S, k):  # a shield charging right, with speed lines
    shield_shape(d, S, 22, 8, 36, 50)
    shield_shape(d, S, 28, 14, 24, 34, 0); shield_shape(d, S, 33, 19, 14, 22)
    for y in (16, 30, 44): d.line(S(2, y, 16, y), fill=255, width=4 * k)
def card(d, S, k):  # a thrown playing card with a diamond
    d.polygon(S(14, 4, 52, 10, 46, 60, 8, 54), fill=255)
    d.polygon(S(31, 18, 40, 32, 30, 46, 21, 32), fill=0)
def bite(d, S, k):  # jaws: two rows of teeth, and a drop of blood
    d.rectangle(S(4, 6, 50, 14), fill=255); d.rectangle(S(4, 44, 50, 52), fill=255)
    for x in range(4, 50, 11):
        d.polygon(S(x, 14, x + 11, 14, x + 5.5, 26), fill=255); d.polygon(S(x, 44, x + 11, 44, x + 5.5, 32), fill=255)
    d.polygon(S(56, 26, 62, 38, 50, 38), fill=255); d.ellipse(S(50, 33, 62, 45), fill=255)
def smite(d, S, k):  # the heavy hammer with a holy cross on its head
    d.rectangle(S(8, 6, 56, 30), fill=255); d.rectangle(S(28, 28, 36, 62), fill=255)
    d.rectangle(S(29, 10, 35, 26), fill=0); d.rectangle(S(22, 15, 42, 21), fill=0)
def mark(d, S, k):  # a crosshair
    d.ellipse(S(8, 8, 56, 56), outline=255, width=6 * k); d.ellipse(S(26, 26, 38, 38), fill=255)
    for a in ((32, 0, 32, 18), (32, 46, 32, 64), (0, 32, 18, 32), (46, 32, 64, 32)): d.line(S(*a), fill=255, width=6 * k)
def doom(d, S, k):  # an hourglass
    d.rectangle(S(10, 2, 54, 9), fill=255); d.rectangle(S(10, 55, 54, 62), fill=255)
    d.polygon(S(14, 9, 50, 9, 35, 32, 50, 55, 14, 55, 29, 32), fill=255)
    d.polygon(S(20, 13, 44, 13, 32, 28), fill=0); d.polygon(S(32, 38, 22, 51, 42, 51), fill=0)
    d.polygon(S(26, 51, 38, 51, 32, 44), fill=255)
def undertow(d, S, k):  # a curling wave dragging an arrow down-left
    d.arc(S(10, 4, 58, 52), 180, 90, fill=255, width=7 * k)
    d.ellipse(S(30, 22, 42, 34), fill=255)
    arrow(d, S, k, 34, 46, 6, 58, 5)
def guard(d, S, k):  # a tower shield standing in front of a little figure
    d.ellipse(S(40, 6, 56, 22), fill=255); d.polygon(S(36, 30, 60, 30, 62, 58, 34, 58), fill=255)
    d.rectangle(S(4, 8, 38, 60), fill=0); d.rectangle(S(6, 10, 36, 58), fill=255)
    d.rectangle(S(11, 15, 31, 53), fill=0); d.rectangle(S(18, 20, 24, 48), fill=255); d.rectangle(S(13, 30, 29, 36), fill=255)
def prayer(d, S, k):  # praying hands under a halo
    d.ellipse(S(18, 0, 46, 10), outline=255, width=3 * k)
    d.polygon(S(31, 14, 31, 58, 12, 58, 16, 36), fill=255); d.polygon(S(33, 14, 33, 58, 52, 58, 48, 36), fill=255)
    d.rectangle(S(8, 56, 56, 63), fill=255)
def echo(d, S, k):  # a die face and its echoes
    d.rectangle(S(4, 18, 30, 44), fill=255); d.ellipse(S(14, 28, 20, 34), fill=0)
    for r in (12, 22): d.arc(S(30 - r + 6, 31 - r - 6, 30 + r + 12, 31 + r + 6), -60, 60, fill=255, width=5 * k)
def antidote(d, S, k):  # a round flask with a cross
    d.rectangle(S(25, 2, 39, 16), fill=255); d.ellipse(S(8, 14, 56, 62), fill=255)
    d.rectangle(S(29, 24, 35, 52), fill=0); d.rectangle(S(18, 35, 46, 41), fill=0)
def riposte(d, S, k):  # a sword and the curved arrow of the counter
    d.line(S(8, 56, 44, 20), fill=255, width=6 * k); d.polygon(S(40, 14, 56, 8, 50, 24), fill=255)
    d.line(S(4, 44, 20, 60), fill=255, width=5 * k)
    d.arc(S(20, 26, 60, 66), 270, 90, fill=255, width=5 * k); arrow(d, S, k, 44, 64, 30, 60, 4)
def lastrites(d, S, k):  # a candle with its flame
    d.rectangle(S(22, 28, 42, 60), fill=255); d.rectangle(S(12, 58, 52, 63), fill=255)
    d.polygon(S(32, 2, 42, 16, 38, 24, 26, 24, 22, 16), fill=255); d.polygon(S(32, 12, 35, 20, 29, 20), fill=0)
def shadow(d, S, k):  # a figure and the shadow partner behind him
    d.ellipse(S(30, 4, 46, 20), fill=255); d.polygon(S(24, 26, 52, 26, 56, 62, 20, 62), fill=255)
    d.ellipse(S(8, 10, 22, 24), outline=255, width=3 * k); d.polygon(S(4, 30, 22, 30, 20, 60, 2, 60), outline=255, width=3 * k)
for n, f in [('volley', volley), ('shieldbash', shieldbash), ('card', card), ('bite', bite), ('smite', smite), ('mark', mark), ('doom', doom),
             ('undertow', undertow), ('guard', guard), ('prayer', prayer), ('echo', echo), ('antidote', antidote), ('riposte', riposte),
             ('lastrites', lastrites), ('shadow', shadow)]:
    save(bake(f), n)
print('ok')
