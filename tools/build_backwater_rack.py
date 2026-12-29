#!/usr/bin/env python3
"""Build the data for the Backwater clothing rack (demo/backwater/rack/).

Everything comes from the store itself: names, prices, colors, sizes and stock
from the variant data on the pages in tools/backwater_source/, and garments cut out of the store's own
photos. Only the white studio background is removed; artwork is never touched.
Original photos stay where they are. Needs: pip install pillow numpy scipy
Run: python3 tools/build_backwater_rack.py
Writes rack/catalog.json (products and which photo goes with each color and side),
rack/about.json (descriptions), rack/shape-*.bin (cloth shapes) and rack/g/*.webp
"""
import json, re, os, html
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'demo', 'backwater')
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backwater_source')
MEDIA = ROOT + '/media/products/'
OUT = ROOT + '/rack/'
FILES = sorted(os.listdir(MEDIA))
# garment blanks. kind = the 3D shape it hangs with; None = photo is cropped too
# tightly to hang (sleeves or legs cut off), so it shows in Grid view only
BLANK = {'C1717': ('Tees', 'tee'), 'SS4500': ('Hoodies', 'hoodie'), '1567': ('Hoodies', 'hoodie2'),
         'CT102208': ('Jackets', 'jacket'), 'NF0A3LGU': ('Jackets', 'jacketw'), 'NF0A3LGT': ('Jackets', None),
         'FOA402993': ('Polos', 'polo'), 'B7502': ('Crop tops', None), 'PRM11SRT': ('Shorts', None),
         '3727': ('Sweatpants', None), 'PC78J': ('Sweatpants', None), '4424': ('Baby', None)}
LIFT = {'jacket': .045, 'jacketw': .05}      # tall collars: raise them so the shoulders sit on the hanger
START = 'backwater-motorcycle-club'
# hats: extra angles of the same hat, checked by eye against the photos. The first
# word of each file name is enough to find it. Views nobody photographed are left out.
HATS = {
    'all-black-two-tone': ('Snapbacks', {'Black': [('Left', '18734'), ('Back', '16745'), ('Right', '12513')]}),
    'backwater-hat-co-snapback-trucker-cap-black': ('Truckers', {'Black / White': [('Back', '77924'), ('Worn', '18691'), ('Worn, back', '31384')]}),
    'backwater-hat-co-trucker-cap': ('Truckers', {
        'Charcoal / Black': [('Back', '61348'), ('Worn', '15031'), ('Worn, back', '26063')],
        'Heather Grey / Black': [('Back', '14836'), ('Worn', '14819'), ('Worn, back', '98271')],
        'Heather Grey / White': [('Back', '72150'), ('Worn', '62963'), ('Worn, back', '52614')],
        'Loden': [('Back', '50049'), ('Worn', '16236'), ('Worn, back', '49271')]}),
    'maryland-skyline-rope-hat': ('Rope hats', {'Black': [('Skyline guide', '20261')]}),
    'wisconsin-skyline-rope-hat-sunwashed-state-pride-cap-est-1848': ('Rope hats', {'Black': [('Skyline guide', '20261')]}),
    'tennessee-nashville-skyline-with-smokey-mountains-rope-cap': ('Rope hats', {}),
    'backwater-hat-co-rope-cap-vintage-snapback-hat': ('Rope hats', {}),
    'sunwashed-rope-cap': ('Rope hats', {}),
}
# the store points this color at a photo of someone wearing it; this is its plain front photo
FRONT = {'629636332183773455': '13418'}
COLLECTIONS = {'mens-clothing': 'm', 'womens-clothing': 'w', 'backwater-classics': 'c', 'hats': 'h'}
SIZES = ['NB', '0-3MOS', '3-6MOS', '6-12MOS', '12-18MOS', '18-24MOS', '2T', '3T', '4T', '5T', '5/6', '6M', '12M', '18M', '24M', 'XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', '4XL', '5XL', '6XL']
NAME = re.compile(r'_([fb])_([A-Z0-9]+)_([A-Za-z0-9]+)_[fb](?:_[0-9a-f-]+)?\.')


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


HOODY = ('SS4500', '_1567_', '_CT102208_', '_NF0A3LG')


def cut(f):
    n = re.sub(r'\.\w+$', '', f).replace('ninjapod_', '')
    if os.path.exists(OUT + 'g/' + n + '-s.webp'):          # already made: only read its color back
        a = np.asarray(Image.open(OUT + 'g/' + n + '-s.webp').convert('RGBA'))
        d = nd.distance_transform_edt(np.pad(a[..., 3] > 128, 1, mode='edge'))[1:-1, 1:-1]
        return n, '#%02x%02x%02x' % tuple(int(v) for v in np.median(a[d > 28][:, :3], 0))
    a = np.asarray(Image.open(MEDIA + f).convert('RGB'))
    m = np.pad(mask(a, any(k in f for k in HOODY)), 40, mode='edge')
    d = nd.distance_transform_edt(m)[40:-40, 40:-40]
    alpha = np.clip((d - 1.8) / 1.8, 0, 1)
    keep = d >= 7                     # color for the outer 7px comes from just inside: no white halo
    i = nd.distance_transform_edt(~keep, return_distances=False, return_indices=True)
    im = Image.fromarray(np.dstack([a[i[0], i[1]], (alpha * 255).astype('uint8')]), 'RGBA')
    im.save(OUT + 'g/' + n + '.webp', quality=84, method=5, exact=True)
    im.resize((448, 448), Image.LANCZOS).save(OUT + 'g/' + n + '-s.webp', quality=78, method=5, exact=True)
    rgb = a[(d > 60)].reshape(-1, 3)
    return n, '#%02x%02x%02x' % tuple(int(v) for v in np.median(rgb, 0))


def panel(f, side, kind):
    """Turn one flat photo silhouette into a padded, hanging cloth panel."""
    m = np.pad(mask(np.asarray(Image.open(MEDIA + f).convert('RGB')), kind != 'tee' and kind != 'polo'), 200, mode='edge')
    if kind != 'tee':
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
            if kind.startswith('hoodie'):       # a hood has some body to it
                z *= 1 + 1.1 * max(0, 1 - y / .17)
            if kind in ('tee', 'polo'):          # let the sleeves drop the way they do on a hanger
                s = 1 if x > 0 else -1
                w = np.clip((abs(x) - (.272 + .03 * np.clip((.42 - y) / .3, 0, 1)) + .015) / .13, 0, 1)
                w = w * w * (3 - 2 * w)
                if y > .5: w = 0
                a = w * .24
                rx, ry2 = abs(x) - .28, y - .1
                x, y = s * (.28 + rx * np.cos(a) - ry2 * np.sin(a)), .1 + ry2 * np.cos(a) + rx * np.sin(a)
                z *= 1 - .35 * w
            elif kind == 'hoodie':     # the photo crops the hood flat; round it back over
                y -= .035 * max(0, 1 - (x / .2) ** 2) * max(0, 1 - y / .16)
            idx[(i, j)] = len(P) // 3
            P += [round(x, 4), round(LIFT.get(kind, .015) - y, 4), round(z if side == 'f' else -z, 4)]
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


FAMILY = {'White': ['white', 'ivory', 'bone', 'white spot'], 'Black': ['black', 'blackout'], 'Gray': ['charcoal', 'grey heather', 'heather grey', 'grey', 'ash'],
          'Green': ['loden', 'moss', 'dusty sage', 'bay', 'forest camo heather'], 'Brown': ['khaki', 'heather dust'], 'Yellow': ['banana'],
          'Orange': ['peach', 'peachy', 'orange'], 'Blue': ['navy'], 'Pink': ['pink', 'blossom', 'watermelon'], 'Red': ['red']}


def fit(F, B):
    """Scale the back panel so its outline meets the front one."""
    used = [np.unique(g['t']) for g in (F, B)]
    pf, pb = (np.array(g['p']).reshape(-1, 3) for g in (F, B))
    bf, bb = ((p[u].min(0), p[u].max(0)) for p, u in ((pf, used[0]), (pb, used[1])))
    k = (bf[1] - bf[0]) / (bb[1] - bb[0])
    for a in (0, 1): pb[:, a] = (pb[:, a] - bb[0][a]) * k[a] + bf[0][a]
    print('   back panel scaled by', k[:2].round(3)); B['p'] = pb.reshape(-1).tolist()


def family(hexv, name):
    """A plain color word for the filter, read from the photo."""
    import colorsys
    n = name.lower().split(' / ')[0]
    for k, words in FAMILY.items():
        if any(w == n or (' ' in w and w in n) or n.endswith(' ' + w) for w in words): return k
    r, g, b = (int(hexv[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, sat = colorsys.rgb_to_hls(r, g, b); h *= 360
    if l < .2: return 'Black'
    if l > .9 or (l > .84 and sat < .25): return 'White'
    if max(r, g, b) - min(r, g, b) < .09: return 'Gray'
    if h < 14 or h >= 330: return 'Pink' if l > .62 else 'Red'
    if h < 42: return 'Orange' if sat > .6 else 'Brown'
    if h < 68: return 'Yellow' if sat > .5 else 'Brown'
    if h < 165: return 'Green'
    return 'Blue' if h < 262 else 'Purple'


def member():
    """Which store collections each product is in, from the collection pages."""
    got = {}
    for c, k in COLLECTIONS.items():
        base = f'{SRC}/collections/{c}'
        for d in [base] + sorted(f'{base}/{x}' for x in os.listdir(base) if x.startswith('page-')):
            for h in re.findall(r'class="card"><a href="/demo/backwater/products/([^"]+)"', open(d + '/index.html').read()):
                got.setdefault(html.unescape(h), set()).add(k)
    return got


def order():
    base, out = f'{SRC}/collections/all', []
    for d in [base] + [f'{base}/page-{n}' for n in range(2, 99) if os.path.exists(f'{base}/page-{n}')]:
        out += re.findall(r'class="card"><a href="/demo/backwater/products/([^"]+)"', open(d + '/index.html').read())
    return [html.unescape(h) for h in dict.fromkeys(out)]


def other(f, m):
    """The photo of the other side of the same garment and color."""
    o = 'b' if m[1] == 'f' else 'f'
    stem = f[:m.start()] + f'_{o}_{m[2]}_{m[3]}_{o}'
    return next((x for x in FILES if x.startswith(stem) and x[len(stem)] in '._'), None)


def product(h):
    s = open(f'{SRC}/products/{h}/index.html').read()
    V = json.loads(re.search(r'id="vdata">(.*?)</script>', s, re.S).group(1))['variants']
    leg = [x.strip() for x in re.findall(r'<legend>([^:<]+)', s)]
    ci, si = (leg.index(k) if k in leg else None for k in ('Color', 'Size'))
    imgs = list(dict.fromkeys(re.findall(r'data-src="[^"]*/media/products/([^"]+)"', s))) or re.findall(r'id="mainimg" src="[^"]*/media/products/([^"]+)"', s)
    imgs = [html.unescape(x) for x in imgs]
    text = html.unescape(re.sub(r'<[^>]+>', ' ', re.search(r'<div class="rte">(.*?)</div>', s, re.S).group(1).replace('</p>', '\n').replace('<br>', '\n')))
    text = re.sub(r'[^\x00-\x7f\u2019\u2022]', '', text)
    lines = [x for x in (re.sub(r'\s+', ' ', x).strip() for x in text.split('\n')) if x]
    title = re.sub(r'\s*[\u2700-\u27bf\ufe0f\U0001f000-\U0001ffff]+', '', html.unescape(re.search(r'<h1>(.*?)</h1>', s, re.S).group(1))).strip()
    title = re.sub(r'\s*[\u2013\u2014]\s*', ', ', title)
    col = lambda v: v['o'][ci] if ci is not None else 'One color'
    p = dict(h=h, t=title)
    first = NAME.search(imgs[0]) if imgs else None
    if first:
        p['type'], kind = BLANK[first[2]]
        if kind: p['kind'] = kind
        p['lead'] = first[1]
    elif 'gift-card' in h: p['type'] = 'Gift cards'
    elif 'subscription' in h: p['type'] = 'Hat Club'
    else: p['type'], p['hat'] = HATS.get(h, ('Snapbacks', {}))[0], 1
    colors, gaps = [], []
    for v in V:
        c = col(v)
        if any(x['n'] == c for x in colors) or c in gaps: continue
        f = html.unescape((v['img'] or '').split('/')[-1]) or imgs[0]
        if first:
            m = NAME.search(f)
            mate = m and other(f, m)
            if not mate or not os.path.exists(MEDIA + f): gaps.append(c); continue
            a, b = (f, mate) if m[1] == 'f' else (mate, f)
            colors.append(dict(n=c, f=a, b=b))
        elif p.get('hat'):
            f = next((x for k, v in FRONT.items() if f.startswith(k) for x in imgs if x.startswith(v)), f)
            more = HATS.get(h, (0, {}))[1].get(c, [])
            colors.append(dict(n=c, views=[('Front', f)] + [(k, next(x for x in imgs if x.startswith(q))) for k, q in more]))
        else: colors.append(dict(n=c, img=f))
    if first:
        lead = re.search(r'_[fb]_([A-Z0-9]+_[A-Za-z0-9]+)_', imgs[0])[1]
        colors.sort(key=lambda c: lead not in c['f'])     # hang the color the store leads with
    names = [c['n'] for c in colors]
    size = lambda v: v['o'][si] if si is not None else (v['o'][0] if p['type'] == 'Gift cards' else 'One size')
    sizes = sorted({size(v) for v in V}, key=lambda x: (SIZES.index(x) if x in SIZES else 99, x))
    if p['type'] == 'Gift cards': sizes = list(dict.fromkeys(size(v) for v in V))
    p.update(colors=colors, sizes=sizes, v=[[v['id'], names.index(col(v)), sizes.index(size(v)), v['price'], int(v['avail'])] for v in V if col(v) in names])
    about = dict(about=[x if x[-1] in '.!?' else x + '.' for x in lines if not x.startswith('\u2022') and x != title and x.lower() != 'details'][:2],
                 specs=[x.lstrip('\u2022 ') for x in lines if x.startswith('\u2022')])
    return p, about, gaps


def hat(f):
    """Hat cutouts were made once with an outline model and trimmed by hand, so they
    are kept as finished files in rack/h/. This reads size and color back from them."""
    n = re.sub(r'\W+', '-', re.sub(r'\.\w+$', '', f)).strip('-').lower()
    a = np.asarray(Image.open(OUT + 'h/' + n + '.webp').convert('RGBA'))
    d = nd.distance_transform_edt(a[..., 3] > 128)
    return n, '#%02x%02x%02x' % tuple(int(v) for v in np.median(a[d > 30][:, :3], 0)), round(a.shape[1] / a.shape[0], 3)


if __name__ == '__main__':
    mem = member()
    got = [product(h) for h in order()]
    P = [g[0] for g in got]
    files = sorted({c[k] for p in P for c in p['colors'] if 'f' in c for k in 'fb'})
    os.makedirs(OUT + 'g', exist_ok=True)
    with ProcessPoolExecutor() as ex:
        done = dict(zip(files, ex.map(cut, files, chunksize=4)))
    src = {}
    for p in P:
        p['in'] = ''.join(sorted(mem.get(p['h'], '')))
        for c in p['colors']:
            if 'f' in c:
                if p.get('kind'): src.setdefault(p['kind'], (c['f'], c['b']))
                c['hex'] = done[c['f']][1]
                for k in 'fb': c[k] = done[c[k]][0]
            elif 'views' in c:
                hs = [(k,) + hat(f) for k, f in c['views']]
                c['hex'] = hs[0][2]; c['views'] = [[k, n, r] for k, n, _, r in hs]
            if 'hex' in c: c['fam'] = family(c['hex'], c['n'])
    dump = lambda o, f: json.dump(o, open(OUT + f, 'w'), separators=(',', ':'), ensure_ascii=False)
    dump(dict(start=START, products=P), 'catalog.json')
    dump({g[0]['h']: g[1] for g in got}, 'about.json')
    for k, (f, b) in src.items():      # small binary shapes: counts, points x 10000, triangles
        G = [panel(f, 'f', k), panel(b, 'b', k)]
        if k not in ('tee', 'hoodie'):  # these fronts and backs were photographed at different sizes
            fit(G[0], G[1])
        with open(OUT + f'shape-{k}.bin', 'wb') as o:
            np.array([len(G[0]['t']), len(G[1]['t'])], 'uint32').tofile(o)
            for g in G: (np.array(g['p']) * 10000).round().astype('int16').tofile(o)
            for g in G: np.array(g['t'], 'uint16').tofile(o)
    for p, _, gaps in got:
        if gaps: print('no photo pair, colors left out:', p['h'], gaps)
    print(len(P), 'products,', sum('kind' in p for p in P), 'on the rack,', sum('hat' in p for p in P), 'hats,', len(files), 'cutouts')
