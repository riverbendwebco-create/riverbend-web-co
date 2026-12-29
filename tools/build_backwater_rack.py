#!/usr/bin/env python3
"""Build the data for the Backwater clothing rack (demo/backwater/rack/).

Everything comes from the store itself: names, prices, colors, sizes and stock
from each product page's variant data, and garments cut out of the store's own
photos. Only the white studio background is removed; artwork is never touched.
Original photos stay where they are. Needs: pip install pillow numpy scipy
Run: python3 tools/build_backwater_rack.py
Writes rack/rack.json (the asset manifest), rack/geo.json and rack/g/*.webp
"""
import json, re, os, html
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'demo', 'backwater')
MEDIA = ROOT + '/media/products/'
OUT = ROOT + '/rack/'
# order on the rack; add any product here whose photos have a front and a back
RACK = ['backwater-fishing-club-light', 'backwater-classic-white-logo-hoodie', 'backwater-cowgirl-club-orange',
        'backwater-license-plate', 'backwater-moonshine-white', 'pink-camo', 'backwater-motorcycle-club',
        'camo-collection', 'backwater-outlaw', 'backwater-shot-guns', 'backwater-motorcycle-club-sweatshirt',
        'boots-on-the-ground', 'backwater-garage', 'backwater-logo-white', 'backwater-fishing-badge-hoodie',
        'backwater-moonshine']
START = 'backwater-motorcycle-club'
KIND = {'C1717': 'tee', 'SS4500': 'hoodie'}
NAME = re.compile(r'_([fb])_([A-Z0-9]+)_([A-Za-z0-9]+)_[fb]\.')


def mask(a, hoodie=False):
    lab, _ = nd.label(a.min(2) >= 251)
    edge = set(np.unique(np.r_[lab[0], lab[:, 0], lab[:, -1], lab[-1]])) - {0}
    fg = nd.binary_opening(~np.isin(lab, list(edge)), iterations=2)
    l, n = nd.label(fg)
    if n > 1:
        fg = l == 1 + np.argmax(nd.sum(fg, l, range(1, n + 1)))
    full = nd.binary_fill_holes(fg)
    if hoodie:                        # keep the daylight between the arms and the body open
        gap = nd.binary_opening(full & (a.min(2) >= 250), iterations=1)
        gap[:480] = False
        gap[:, 270:630] = False
        full &= ~nd.binary_dilation(gap, iterations=2)
    fg = full
    return nd.gaussian_filter(np.pad(fg.astype(float), 12, mode='edge'), 2.2)[12:-12, 12:-12] > .5


def cut(f):
    a = np.asarray(Image.open(MEDIA + f).convert('RGB'))
    m = np.pad(mask(a, 'SS4500' in f), 40, mode='edge')
    d = nd.distance_transform_edt(m)[40:-40, 40:-40]
    alpha = np.clip((d - 1.8) / 1.8, 0, 1)
    keep = d >= 7                     # color for the outer 7px comes from just inside: no white halo
    i = nd.distance_transform_edt(~keep, return_distances=False, return_indices=True)
    im = Image.fromarray(np.dstack([a[i[0], i[1]], (alpha * 255).astype('uint8')]), 'RGBA')
    n = re.sub(r'\.\w+$', '', f).replace('ninjapod_', '')
    im.save(OUT + 'g/' + n + '.webp', quality=88, method=5, exact=True)
    im.resize((448, 448), Image.LANCZOS).save(OUT + 'g/' + n + '-s.webp', quality=80, method=5, exact=True)
    rgb = a[(d > 60)].reshape(-1, 3)
    return n, '#%02x%02x%02x' % tuple(int(v) for v in np.median(rgb, 0))


def panel(f, side, kind):
    """Turn one flat photo silhouette into a padded, hanging cloth panel."""
    m = np.pad(mask(np.asarray(Image.open(MEDIA + f).convert('RGB')), kind == 'hoodie'), 200, mode='edge')
    if kind == 'hoodie':
        m[:, :200] = m[:, -200:] = False
        m[-200:] = False
        m[:200] = False
    D = nd.distance_transform_edt(m)[200:-200, 200:-200] / 900
    D = np.maximum(0, D - .002)
    xs = np.where((D > 0).any(0))[0]
    mid = (xs[0] + xs[-1]) / 1800     # line the two photos up on their own centers
    near = nd.binary_dilation(D > 0, iterations=6)
    N = 56
    P, U, idx = [], [], {}
    for j in range(N + 1):
        for i in range(N + 1):
            px, py = min(899, i * 900 // N), min(899, j * 900 // N)
            x, y, d = px / 900 - mid, py / 900, D[py, px]
            low = np.clip((y - .1) / .7, 0, 1)
            z = (.05 + .03 * low) * (1 - np.exp(-d / .032)) - .006   # panels cross at the seam
            if side == 'f' and kind == 'tee':      # the front collar sits lower than the back one
                y += .014 * max(0, 1 - y / .16)
            if side == 'b' and kind == 'tee':      # the back collar passes behind the hanger
                z += .018 * max(0, 1 - y / .1) * max(0, 1 - (x / .16) ** 2)
            if kind == 'hoodie':       # a hood has some body to it
                z *= 1 + 1.1 * max(0, 1 - y / .17)
            if kind == 'tee':          # let the sleeves drop the way they do on a hanger
                s = 1 if x > 0 else -1
                w = np.clip((abs(x) - (.272 + .03 * np.clip((.42 - y) / .3, 0, 1)) + .015) / .13, 0, 1)
                w = w * w * (3 - 2 * w)
                if y > .5: w = 0
                a = w * .24
                rx, ry2 = abs(x) - .28, y - .1
                x, y = s * (.28 + rx * np.cos(a) - ry2 * np.sin(a)), .1 + ry2 * np.cos(a) + rx * np.sin(a)
                z *= 1 - .35 * w
            else:                      # the photo crops the hood flat; round it back over
                y -= .035 * max(0, 1 - (x / .2) ** 2) * max(0, 1 - y / .16)
            idx[(i, j)] = len(P) // 3
            P += [round(x, 4), round(.015 - y, 4), round(z if side == 'f' else -z, 4)]
            U += [round(px / 900, 4), round(1 - py / 900, 4)]
    T = []
    for j in range(N):
        for i in range(N):
            a, b, c, d = idx[(i, j)], idx[(i + 1, j)], idx[(i, j + 1)], idx[(i + 1, j + 1)]
            x0, x1 = i * 900 // N, min(899, (i + 1) * 900 // N)
            y0, y1 = j * 900 // N, min(899, (j + 1) * 900 // N)
            if near[y0:y1 + 1, x0:x1 + 1].any():
                T += [a, c, b, b, c, d]
    # the back photo was taken from behind, so it turns over to sit on the back
    if side == 'b':
        P[0::3] = [round(-v, 4) for v in P[0::3]]
    return dict(p=P, u=U, t=T)


def product(h):
    s = open(f'{ROOT}/products/{h}/index.html').read()
    V = json.loads(re.search(r'id="vdata">(.*?)</script>', s, re.S).group(1))['variants']
    leg = re.findall(r'<legend>([^:<]+)', s)
    ci, si = leg.index('Color'), leg.index('Size')
    imgs = list(dict.fromkeys(re.findall(r'data-src="[^"]*/media/products/([^"]+)"', s)))
    text = html.unescape(re.sub(r'<[^>]+>', ' ', re.search(r'<div class="rte">(.*?)</div>', s, re.S).group(1).replace('</p>', '\n').replace('<br>', '\n')))
    text = re.sub(r'[^\x00-\x7f\u2019\u2022]', '', text)
    lines = [re.sub(r'\s+', ' ', x).strip() for x in text.split('\n')]
    lines = [x for x in lines if x]
    title = html.unescape(re.search(r'<h1>(.*?)</h1>', s, re.S).group(1)).strip()
    colors, gaps = [], []
    for v in V:
        c = v['o'][ci]
        if any(x['n'] == c for x in colors) or c in gaps: continue
        f = (v['img'] or '').split('/')[-1]
        m = NAME.search(f)
        mate = re.sub(r'_f_(.*)_f\.', r'_b_\1_b.', f) if m and m[1] == 'f' else re.sub(r'_b_(.*)_b\.', r'_f_\1_f.', f)
        if not m or not os.path.exists(MEDIA + f) or not os.path.exists(MEDIA + mate):
            gaps.append(c); continue
        a, b = (f, mate) if m[1] == 'f' else (mate, f)
        colors.append(dict(n=c, f=a, b=b))
    first = NAME.search(imgs[0])
    lead = re.search(r'_[fb]_([A-Z0-9]+_[A-Za-z0-9]+)_', imgs[0])[1]
    colors.sort(key=lambda c: lead not in c['f'])     # hang the color the store leads with
    return dict(h=h, t=title, kind=KIND[first[2]], lead=first[1], colors=colors, gaps=gaps,
                about=[x if x[-1] in '.!?' else x + '.' for x in lines if not x.startswith('\u2022') and x != title and x.lower() != 'details'][:2],
                specs=[x.lstrip('\u2022 ') for x in lines if x.startswith('\u2022')],
                v=[dict(id=v['id'], c=v['o'][ci], s=v['o'][si], p=v['price'], a=v['avail']) for v in V])


if __name__ == '__main__':
    P = [product(h) for h in RACK]
    files = sorted({c[k] for p in P for c in p['colors'] for k in 'fb'})
    with ProcessPoolExecutor() as ex:
        got = dict(zip(files, ex.map(cut, files)))
    for p in P:
        for c in p['colors']:
            c['hex'] = got[c['f']][1]
            c['src'] = {k: c[k] for k in 'fb'}
            for k in 'fb': c[k] = got[c[k]][0]
    json.dump(dict(start=START, products=P), open(OUT + 'rack.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    pick = {}
    for p in P: pick.setdefault(p['kind'], p['colors'][0]['src'])
    json.dump({k: {s: panel(v[s], s, k) for s in 'fb'} for k, v in pick.items()}, open(OUT + 'geo.json', 'w'), separators=(',', ':'))
    for p in P: print(p['h'], p['kind'], p['lead'], [c['n'] for c in p['colors']], 'NO PHOTOS:' if p['gaps'] else '', p['gaps'] or '')
    print(len(files), 'cutouts')
