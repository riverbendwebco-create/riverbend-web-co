#!/usr/bin/env python3
"""Cut the hats out of their photos and measure how each one sits on the wall.

The outlines are kept in tools/backwater_overrides/hats/<name>.png (white = hat). They
were made once with an open source background removal model (BiRefNet) and checked by
eye; repaint one by hand to correct a hat. Original photos are only read.
Writes rack/h/<VERSION>/<name>.webp and hats.json: ratio (width / height), size (how big
it shows next to the others) and foot (where its brim rests, 0 left to 1 right).
"""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from backwater_cutouts import FIX, MEDIA, ROOT

VERSION = 'v2'
OUT = f'{ROOT}/rack/h/{VERSION}/'


def name(f): return re.sub(r'\W+', '-', re.sub(r'\.\w+$', '', f)).strip('-').lower()


def lift(f):
    """The hat alone: its cloth (edges carried outward, so no white shows) and its outline."""
    n = name(f); c = np.asarray(Image.open(MEDIA + f).convert('RGB')).astype(float); h, w = c.shape[:2]
    a = np.asarray(Image.open(f'{FIX}hats/{n}.png').convert('L').resize((w, h), Image.LANCZOS)) / 255.
    a = np.clip((a - .08) / .84, 0, 1); l, k = nd.label(a > .3)
    if k > 1: keep = l == 1 + np.argmax(nd.sum(a, l, range(1, k + 1))); a = a * nd.binary_dilation(keep, iterations=3)
    # see-through mesh keeps its photo; only a real opening (the gap over the strap) stays clear
    holes, k = nd.label(nd.binary_fill_holes(a > .5) & (a < .98)); solid = a.copy()
    for i in range(1, k + 1):
        q = holes == i
        if np.median(a[q]) > .12: solid[q] = np.maximum(solid[q], 1) if not (nd.binary_dilation(q) & (a < .02)).any() else solid[q]
    a = solid
    i = nd.distance_transform_edt(nd.distance_transform_edt(a > .97) < 2, return_distances=False, return_indices=True); c = c[i[0], i[1]]
    ys, xs = np.where(a > .4); x0, x1, y0, y1 = max(0, xs.min() - 3), min(w, xs.max() + 4), max(0, ys.min() - 3), min(h, ys.max() + 4)
    return n, a[y0:y1, x0:x1], c[y0:y1, x0:x1]


def cut(f):
    n, a, c = lift(f); H, W = a.shape
    im = Image.fromarray(np.dstack([c, a * 255]).round().clip(0, 255).astype('uint8'), 'RGBA')
    im.save(OUT + n + '.webp', quality=88, method=6, exact=True); k = 420 / max(W, H)
    im.resize((round(W * k), round(H * k)), Image.LANCZOS).save(OUT + n + '-s.webp', quality=82, method=6, exact=True)
    m = a > .5; d = nd.distance_transform_edt(np.pad(m, 2))[2:-2, 2:-2]
    low = np.where(m[int(H * .955):].any(0))[0]
    return n, dict(hex='#%02x%02x%02x' % tuple(int(v) for v in np.median(c[d > 30], 0)), ratio=round(W / H, 3), size=round(float(np.sqrt(W * W / m.sum())), 3), foot=round(float(low.mean() / W), 3))


def run(files):
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor() as ex: return dict(ex.map(cut, files))


if __name__ == '__main__': print(run(sys.argv[1:]))
