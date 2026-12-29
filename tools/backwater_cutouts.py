#!/usr/bin/env python3
"""Cut the Backwater garments out of their own product photos.

Why it works this way: a white shirt on a white studio background has almost no
edge to find, so any brightness cutoff eats into it (that is what broke the white
tees and the white hoodie). The store's photos of one blank and side are the same
picture in different fabric colors, so the outline is measured once from the
colors that do stand out, then used for every color of that blank. Colors that were
photographed separately are measured on their own.

- demo/backwater/media/ (the originals) is only read, never written.
- Cutouts go to demo/backwater/rack/cut/<VERSION>/. Raise VERSION when the pictures
  change, so no browser shows an old copy.
- tools/backwater_overrides/overrides.json fixes single photos by hand:
    "open":  {"<blank>_<side>": [[x, y], ...]}   a point inside each real see-through gap
    "keep":  {"<key>": [[[x, y], ...], ...]}      polygons that are always garment
    "drop":  {"<key>": [[[x, y], ...], ...]}      polygons that are always background
    "photo": ["<stem>", ...]                      cannot be cut well: show the clean photo
  <key> is a blank and side (C1717_f) or one photo (its file stem). A hand painted
  black and white PNG named <stem>.png in the same folder replaces the outline.
Run: python3 tools/backwater_cutouts.py [part of a file name ...]   (needs pillow numpy scipy)
"""
import json, os, re, sys
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), 'demo', 'backwater')
MEDIA = ROOT + '/media/products/'
VERSION = 'v2'
OUT = f'{ROOT}/rack/cut/{VERSION}/'
FIX = HERE + '/backwater_overrides/'
OV = json.load(open(FIX + 'overrides.json')) if os.path.exists(FIX + 'overrides.json') else {}
NAME = re.compile(r'_([fb])_([A-Z0-9]+)_([A-Za-z0-9]+)_[fb](?:_[0-9a-f-]+)?\.')
# colors of these were photographed one by one, so each color gets its own outline
SHOOT = {'13028946'}      # this shirt was photographed at a different size
OWN = {'CT102208', 'NF0A3LGU', 'NF0A3LGT', 'FOA402993', 'B7502', 'PC78J', 'PRM11SRT', '3727'}


def stem(f): return re.sub(r'\.\w+$', '', f).replace('ninjapod_', '')
def low(f): return np.asarray(Image.open(MEDIA + f).convert('RGB')).min(2)
def biggest(m):
    l, n = nd.label(m)
    return l == 1 + np.argmax(nd.sum(m, l, range(1, n + 1))) if n > 1 else m


def outline(files, key):
    """Soft outline (0 to 1) of one garment from the photos where it shows clearly."""
    pics = [low(f) for f in files]
    mid = [np.median(p[p < 235]) if (p < 235).sum() > 60000 else 255 for p in pics]
    best = [p for p, m in sorted(zip(pics, mid), key=lambda t: t[1]) if m < 190][:15] or pics
    M = np.median(best, 0) if len(best) > 2 else np.min(best, 0).astype(float)
    F0 = np.median(M[M < 235]) if (M < 235).any() else 235
    T = max((255 + F0) / 2, 247 if F0 > 190 else 0)         # pale cloth sits close to the white backdrop
    solid = biggest(nd.binary_opening(M < T, iterations=1))
    full = nd.binary_fill_holes(solid)
    holes, n = nd.label(full & ~solid)
    body = full.copy()
    for x, y in OV.get('open', {}).get(key, []):          # real gaps, marked by hand
        for i in set(np.unique(holes[max(0, y - 14):y + 15, max(0, x - 14):x + 15])) - {0}:
            if (holes == i).sum() > 900: body &= holes != i
    if len(best) > 4:                                      # printed art never lines up in every color; a real gap does
        for i in range(1, n + 1):
            h = holes == i
            if h.sum() > 60 and np.median(M[h]) > 246: body &= ~h
    pad = np.pad(body, 30, mode='edge')
    d = nd.distance_transform_edt(pad)[30:-30, 30:-30]
    i = nd.distance_transform_edt(d < 4, return_distances=False, return_indices=True)
    Fl = nd.gaussian_filter(M, 1.5)[i[0], i[1]]
    a = np.clip((255 - M) / np.maximum(12, 255 - Fl), 0, 1)
    a = np.clip((a - .1) / .8, 0, 1)
    a[d >= 3] = 1
    a[nd.distance_transform_edt(~body) > 2.5] = 0
    return a, body


def paint(a, key):
    for k, v in (('keep', 1.), ('drop', 0.)):
        for poly in OV.get(k, {}).get(key, []):
            S = 4; im = Image.new('L', (900 * S, 900 * S)); ImageDraw.Draw(im).polygon([(x * S, y * S) for x, y in poly], fill=255)
            p = np.asarray(im.resize((900, 900), Image.BOX)) / 255
            a = np.maximum(a, p) if v else np.minimum(a, 1 - p)
    return a


def cut(job):
    f, a, key = job
    n = stem(f); c = np.asarray(Image.open(MEDIA + f).convert('RGB')).astype(float)
    if os.path.exists(FIX + n + '.png'): a = np.asarray(Image.open(FIX + n + '.png').convert('L').resize((900, 900), Image.LANCZOS)) / 255
    a = paint(a, n)
    # how much garment lies outside this outline: catches a photo that does not line up
    far = nd.binary_dilation(a > 0, iterations=3)
    miss = int(biggest((c.min(2) < 236) & ~far).sum()) if ((c.min(2) < 236) & ~far).any() else 0
    d = nd.distance_transform_edt(np.pad(a > .98, 20, mode='edge'))[20:-20, 20:-20]
    i = nd.distance_transform_edt(d < 2.6, return_distances=False, return_indices=True)
    rgb = c[i[0], i[1]]                                    # edge pixels take the cloth color beside them: no white fringe
    out = nd.distance_transform_edt(a < .5); near = c[i[0], i[1]]; M = (d >= 2.6).astype(float); W = nd.gaussian_filter(M, 6)
    soft = np.dstack([nd.gaussian_filter(rgb[..., k] * M, 6) / np.maximum(W, 1e-6) for k in range(3)])      # past the edge the cloth fades on smoothly
    soft = np.where(W[..., None] > .02, soft, np.dstack([nd.gaussian_filter(near[..., k], 8) for k in range(3)]))
    row = np.maximum.accumulate(a > .5, 1) & np.maximum.accumulate((a > .5)[:, ::-1], 1)[:, ::-1]; row[:300] = False      # between sleeve and body: a soft crease
    soft *= 1 - .3 * (row * np.clip(out / 5, 0, 1))[..., None]; k = np.clip(out / 2, 0, 1)[..., None]; rgb = rgb * (1 - k) + soft * k
    im = Image.fromarray(np.dstack([rgb, a * 255]).round().clip(0, 255).astype('uint8'), 'RGBA')
    im.save(OUT + n + '.webp', quality=86, method=5, exact=True)
    im.resize((448, 448), Image.LANCZOS).save(OUT + n + '-s.webp', quality=80, method=5, exact=True)
    return n, dict(hex='#%02x%02x%02x' % tuple(int(v) for v in np.median(c[d > 28], 0)), miss=miss, key=key)


def run(files):
    """Cut every photo in files. Returns {stem: {hex, miss, key}} and the outlines by key."""
    os.makedirs(OUT, exist_ok=True)
    G = defaultdict(list)
    for f in files:
        m = NAME.search(f); G[f'{m[2]}_{m[1]}' + (f'_{m[3]}' if m[2] in OWN else '') + next((f'_{x}' for x in SHOOT if x in f), '')].append(f)
    jobs, lines = [], {}
    for k, fs in sorted(G.items()):
        side = '_'.join(k.split('_')[:2]); pick = fs
        if len(fs) > 40: pick = sorted(fs, key=lambda f: NAME.search(f)[3])[::max(1, len(fs) // 40)]
        a, _ = outline(pick, side); a = paint(a, side)
        lines[k] = a; jobs += [(f, a, k) for f in fs]
    with ProcessPoolExecutor() as ex: got = dict(ex.map(cut, jobs, chunksize=4))
    return got, lines


if __name__ == '__main__':
    sys.path.insert(0, HERE)
    cat = json.load(open(ROOT + '/rack/catalog.json'))
    have = {stem(f): f for f in os.listdir(MEDIA)}
    want = sys.argv[1:]
    files = sorted({have[c[k]] for p in cat['products'] for c in p['colors'] if 'f' in c for k in 'fb'})
    files = [f for f in files if not want or any(w in f for w in want)]
    got, lines = run(files)
    json.dump({**(json.load(open('/tmp/cut.json')) if want else {}), **got}, open('/tmp/cut.json', 'w')); np.savez_compressed('/tmp/lines.npz', **lines)
    print(len(got), 'cut;', [(k, v['miss'], v['key']) for k, v in got.items() if v['miss'] > 150][:20])
