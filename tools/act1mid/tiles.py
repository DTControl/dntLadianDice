# Find the neon tiles (cyan frames) on each sheet and save them as numbered crops, row by row.
import sys, numpy as np
from PIL import Image
from scipy import ndimage
src = 'tools/act1mid/src/'
def tiles(name):
    im = Image.open(src + name + '.png').convert('RGB'); a = np.asarray(im).astype(int)
    m = (a[..., 1] > 140) & (a[..., 2] > 140) & (a[..., 0] < 140)
    lab, n = ndimage.label(m)
    out = []
    for sl in ndimage.find_objects(lab):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if h > 150 and w > 150: out.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop))
    out.sort(key=lambda b: (round(b[0] / 60), b[1]))
    return im, out
if __name__ == '__main__':
    for name in sys.argv[1:]:
        im, bs = tiles(name)
        print(name, len(bs), [(b[0], b[1], b[2]-b[0], b[3]-b[1]) for b in bs])
