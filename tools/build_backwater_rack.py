#!/usr/bin/env python3
"""Build the data for the Backwater clothing rack (demo/backwater/rack/).

Everything comes from the store itself: names, prices, colors, sizes and stock
from the variant data on the pages in tools/backwater_source/, and garments cut out of the store's own
photos. Only the white studio background is removed; artwork is never touched.
Original photos stay where they are. Needs: pip install pillow numpy scipy
Run: python3 tools/build_backwater_rack.py
Writes rack/catalog.json (products and which photo goes with each color and side),
rack/about.json (descriptions), rack/shape/ (cloth shapes) and rack/cut/
"""
import json, re, os, html
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import backwater_cutouts as cutouts
from backwater_cutouts import stem

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'demo', 'backwater')
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backwater_source')
MEDIA = ROOT + '/media/products/'
OUT = ROOT + '/rack/'
CUT = f'cut/{cutouts.VERSION}/'
FILES = sorted(os.listdir(MEDIA))
# garment blanks. kind = the 3D shape it hangs with; None = photo is cropped too
# tightly to hang (sleeves or legs cut off), so it shows in Grid view only
BLANK = {'C1717': ('Tees', 'tee'), 'SS4500': ('Hoodies', 'hoodie'), '1567': ('Hoodies', 'hoodie2'),
         'CT102208': ('Jackets', 'jacket'), 'NF0A3LGU': ('Jackets', 'jacketw'), 'NF0A3LGT': ('Jackets', None),
         'FOA402993': ('Polos', 'polo'), 'B7502': ('Crop tops', None), 'PRM11SRT': ('Shorts', None),
         '3727': ('Sweatpants', None), 'PC78J': ('Sweatpants', None), '4424': ('Baby', None)}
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
    'tennessee-nashville-skyline-with-smokey-mountains-rope-cap': ('Rope hats', {'Black': [('Side', 'tennessee-rope-cap-black-2')], 'Granite': [('Side', 'tennessee-rope-cap-granite-2')], 'Ivory': [('Side', 'tennessee-rope-cap-ivory-2')]}),
    'backwater-hat-co-rope-cap-vintage-snapback-hat': ('Rope hats', {'Black': [('Side', 'black-rope-cap-2'), ('Straight', 'black-rope-cap-3'), ('Top', 'black-rope-cap-4')]}),
    'sunwashed-rope-cap': ('Rope hats', {'Blue Jean': [('Side', 'vintage-rope-cap-blue-jean-2')], 'Granite': [('Side', 'vintage-rope-cap-granite-2')], 'Peachy': [('Side', 'vintage-rope-cap-peachy-2')], 'Chambray': [('Side', 'vintage-rope-cap-chambray-2')], 'Ivory': [('Side', 'vintage-rope-cap-ivory-2')]}),
    # added by Ray Dec 29, 2026 (tools/backwater_new_hats.py)
    'black-camo-mini-cow-hat': ('Truckers', {'Black Camo': [('Side', 'black-camo-mini-cow-2'), ('Patch', 'black-camo-mini-cow-3'), ('Top', 'black-camo-mini-cow-4')]}),
    'royal-blue-mini-cow-two-tone-trucker-hat': ('Truckers', {'Royal Blue / White': [('Side', 'royal-blue-mini-cow-2'), ('Patch', 'royal-blue-mini-cow-3'), ('Top', 'royal-blue-mini-cow-4')]}),
    'mini-cow-two-tone-hat': ('Snapbacks', {'Ivory / Olive': [('Side', 'two-tone-mini-cow-2'), ('Patch', 'two-tone-mini-cow-3'), ('Top', 'two-tone-mini-cow-4')]}),
    'compass-hat': ('Truckers', {'Gray / White': [('Side', 'gray-compass-2'), ('Patch', 'gray-compass-3'), ('Top', 'gray-compass-4')]}),
    'two-tone-circle-patch-hat': ('Snapbacks', {'Ivory / Olive': [('Side', 'two-tone-circle-patch-2')]}),
}
# the store points this color at a photo of someone wearing it; this is its plain front photo
FRONT = {'629636332183773455': '13418'}
COLLECTIONS = {'mens-clothing': 'm', 'womens-clothing': 'w', 'backwater-classics': 'c', 'hats': 'h'}
SIZES = ['NB', '0-3MOS', '3-6MOS', '6-12MOS', '12-18MOS', '18-24MOS', '2T', '3T', '4T', '5T', '5/6', '6M', '12M', '18M', '24M', 'XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', 'XXL', '3XL', '4XL', '5XL', '6XL']
NAME = re.compile(r'_([fb])_([A-Z0-9]+)_([A-Za-z0-9]+)_[fb](?:_[0-9a-f-]+)?\.')


FAMILY = {'White': ['white', 'ivory', 'bone', 'white spot'], 'Black': ['black', 'blackout'], 'Gray': ['charcoal', 'grey heather', 'heather grey', 'grey', 'ash'],
          'Green': ['loden', 'moss', 'dusty sage', 'bay', 'forest camo heather'], 'Brown': ['khaki', 'heather dust'], 'Yellow': ['banana'],
          'Orange': ['peach', 'peachy', 'orange'], 'Blue': ['navy'], 'Pink': ['pink', 'blossom', 'watermelon'], 'Red': ['red']}


SWATCH = {'White': '#d1d1d1', 'Grey Heather': '#a1a0a0'}        # read from this blank's other photos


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
    p.update(colors=colors, sizes=sizes, v=[[v['id'], names.index(col(v)), sizes.index(size(v)), v['price'], int(v['avail'])] + ([v['stock']] if 'stock' in v else []) for v in V if col(v) in names])
    about = dict(about=[x if x[-1] in '.!?' else x + '.' for x in lines if not x.startswith('\u2022') and x != title and x.lower() != 'details'][:2],
                 specs=[x.lstrip('\u2022 ') for x in lines if x.startswith('\u2022')])
    return p, about, gaps


if __name__ == '__main__':
    mem = member()
    got = [product(h) for h in order()]
    P = [g[0] for g in got]
    files = sorted({c[k] for p in P for c in p['colors'] if 'f' in c for k in 'fb'})
    old = OUT + CUT + 'made.json'          # delete this file (or raise VERSION) to cut everything again
    made = json.load(open(old)) if os.path.exists(old) else {}
    new = [f for f in files if stem(f) not in made]
    if new: made.update(cutouts.run(files)[0]); json.dump(made, open(old, 'w'), separators=(',', ':'), sort_keys=True)
    import backwater_shapes as shapes, backwater_hats as hats
    where = OUT + f'h/{hats.VERSION}/hats.json'; H = json.load(open(where)) if os.path.exists(where) else {}
    new = sorted({f for p in P for c in p['colors'] for _, f in c.get('views', []) if hats.name(f) not in H})
    if new: H.update(hats.run(new)); json.dump(H, open(where, 'w'), separators=(',', ':'), sort_keys=True)
    where = OUT + f'shape/{shapes.VERSION}/shapes.json'; src = {}
    S = json.load(open(where)) if os.path.exists(where) else {}
    for p in P:
        p['in'] = ''.join(sorted(mem.get(p['h'], '')))
        for c in p['colors']:
            if 'f' in c:
                if p.get('kind'):
                    c['s'] = made[stem(c['f'])]['key']
                    if c['s'] not in S: S[c['s']] = shapes.build(c['s'], p['kind'], stem(c['f']), stem(c['b']))
                c['hex'] = made[stem(c['f'])]['hex']
                for k in 'fb': c[k] = stem(c[k])
            elif 'views' in c:
                hs = [(k, hats.name(f)) for k, f in c['views']]
                c['hex'] = H[hs[0][1]]['hex']; c['views'] = [[k, n, H[n]['ratio'], H[n]['size'], H[n]['foot']] for k, n in hs]
            if 'hex' in c: c['fam'] = family(c['hex'], c['n'])
        # the store can use one photo for several color names: say so instead of showing a wrong color
        for c in p['colors']:
            twin = [k for k in p['colors'] if 'f' in c and k.get('f') == c['f']]
            if len(twin) < 2: continue
            real = next((k['n'] for k in twin if k['fam'] == family(c['hex'], '')), twin[0]['n'])
            if c['n'] != real: c['as'] = real; c['sw'] = SWATCH.get(c['n'], c['hex'])
    dump = lambda o, f: json.dump(o, open(OUT + f, 'w'), separators=(',', ':'), ensure_ascii=False)
    dump(S, f'shape/{shapes.VERSION}/shapes.json')
    open(OUT + 'js/assets.js', 'w').write(f"// Written by tools/build_backwater_rack.py. New pictures get a new folder, so no browser keeps an old one.\nexport const CUT = '{CUT}', SHAPE = 'shape/{shapes.VERSION}/', HATS = 'h/{hats.VERSION}/', TEX = 'tex/';\n")
    dump(dict(start=START, shapes={k: v['wood'] for k, v in S.items()}, box={k: v['box'] for k, v in S.items()}, products=P), 'catalog.json')
    dump({g[0]['h']: g[1] for g in got}, 'about.json')
    for p, _, gaps in got:
        if gaps: print('no photo pair, colors left out:', p['h'], gaps)
    print(len(P), 'products,', sum('kind' in p for p in P), 'on the rack,', sum('hat' in p for p in P), 'hats,', len(files), 'cutouts')
