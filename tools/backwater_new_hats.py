#!/usr/bin/env python3
"""Add new hats to the Backwater store. The list is HATS_NEW below.

For each hat: its photos are in demo/backwater/media/products/<file>-<n>_2048.jpg and its
outlines in tools/backwater_overrides/hats/. This writes its page and its cards in
tools/backwater_source/, cuts the hat out for the Hats page and puts it in catalog.json and
about.json. Safe to run again: a hat already there is replaced, and a hat taken off the
store (retired.json) stays off. Then run build_backwater_site.py.
Words describe only what the photos show; Ray gives the names and prices.
"""
import html, json, os, re
import build_backwater_rack as rack, backwater_hats as hats

SRC, OUT = rack.SRC, rack.OUT
LIKE = 'backwater-hat-co-snapback-trucker-cap-black'      # the page the new pages are modeled on
M = '/demo/backwater/media/products/'
COW = 'The round front patch shows the Backwater mini cow in a cowboy hat, chewing on a stem of wheat.'
SIDE = 'A Backwater Hat Co. patch sits on the side.'
# handle, title, color, first word of the photo files, views, price in cents, variant id, words
HATS_NEW = [
    # Ray, Dec 30, 2026: the hat in the homepage hero. One photo so far; price and count match the store's other rope caps
    ('black-rope-cap-blue-script-hat', 'Blue Script Rope Cap', 'Black / Light Blue', 'black-rope-cap-blue-script', ['Front'], 3119, 2406,
     'A black cap with the Backwater Hat Co. script across the front in light blue, outlined in white, and a white rope across the bill. Backwater Hat Co. is stitched in white on the side.'),
    ('black-camo-mini-cow-hat', 'Black Camo Mini Cow Hat', 'Black Camo', 'black-camo-mini-cow', ['Front', 'Side', 'Patch', 'Top'], 3046, 2401,
     f'Black camo on the front and bill with black mesh behind. {COW} {SIDE}'),
    ('royal-blue-mini-cow-two-tone-trucker-hat', 'Royal Blue Mini Cow Two Tone Trucker Hat', 'Royal Blue / White', 'royal-blue-mini-cow', ['Front', 'Side', 'Patch', 'Top'], 3046, 2402,
     f'Royal blue on the front and bill, white mesh behind and white stitching across the bill. {COW} {SIDE}'),
    ('mini-cow-two-tone-hat', 'Mini Cow Two Tone Hat', 'Ivory / Olive', 'two-tone-mini-cow', ['Front', 'Side', 'Patch', 'Top'], 3046, 2403,
     f'An ivory crown with an olive bill, button and eyelets. {COW} {SIDE}'),
    ('compass-hat', 'Compass Hat', 'Gray / White', 'gray-compass', ['Front', 'Side', 'Patch', 'Top'], 3046, 2404,
     f'Gray on the front and bill, white mesh behind and white stitching across the bill. The round brown front patch is a full compass. {SIDE}'),
    ('two-tone-circle-patch-hat', 'Backwater Hat Co. Two Tone Circle Patch Hat', 'Ivory / Olive', 'two-tone-circle-patch', ['Front', 'Side'], 3046, 2405,
     f'An ivory crown with an olive bill, button and eyelets. The round brown front patch reads Backwater Hat Co., Est. 2025. {SIDE}'),
]
STOCK = 100      # how many of each there are to sell (Ray, Dec 29, 2026). The checkout counts paid orders and stops at this number; raise it after a restock
LISTS = ['collections/hats', 'pages/hats', 'collections/all/page-5']


def page(h, t, color, f, views, cents, vid, words):
    s = open(f'{SRC}/products/{LIKE}/index.html').read()
    img = [f'{f}-{i + 1}_2048.jpg' for i in range(len(views))]; e = html.escape(t)
    sub = lambda a, b, s, **k: re.sub(a, lambda m: b, s, count=1, flags=re.S)
    s = sub(r'<title>.*?</title>', f'<title>{e} | Backwater Hat Co.</title>', s)
    s = sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(words)}">', s)
    s = sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{e} | Backwater Hat Co.">', s)
    s = sub(r'(<meta property="og:image" content=")[^"]*">', f'<meta property="og:image" content="http://localhost:3000/media/products/{img[0]}">', s)
    s = sub(r'<img id="mainimg"[^>]*>', f'<img id="mainimg" src="{M}{img[0]}" alt="{e}" width="1000" height="1000">', s)
    s = sub(r'<ul class="thumbs">.*?</ul>', '<ul class="thumbs">' + ''.join(f'<li><button type="button" data-src="{M}{x}" aria-label="Show image {i}"><img src="{M}{x}" alt="" loading="lazy" width="120" height="120"></button></li>' for i, x in enumerate(img, 1)) + '</ul>', s)
    s = sub(r'<h1>.*?</h1>', f'<h1>{e}</h1>', s)
    s = sub(r'(name="variant_id" id="variant_id" value=")\d+"', f'name="variant_id" id="variant_id" value="{vid}"', s)
    s = s.replace('Black / White', color)
    s = sub(r'<div class="rte">.*?</div>', f'<div class="rte">{words}</div>', s)
    vd = dict(variants=[dict(id=vid, o=['One size', color, None], price=cents, compare=None, avail=True, stock=STOCK, img=M + img[0], title=f'One size / {color}')], opts=2)
    s = sub(r'id="vdata">.*?</script>', f'id="vdata">{json.dumps(vd, separators=(",", ":"))}</script>', s)
    ld = {'@context': 'https://schema.org', '@type': 'Product', 'name': t, 'image': [f'http://localhost:3000/media/products/{x}' for x in img], 'description': words, 'brand': 'Backwater Hat Co',
          'offers': {'@type': 'Offer', 'priceCurrency': 'USD', 'price': f'{cents / 100:.2f}', 'availability': 'https://schema.org/InStock', 'url': f'http://localhost:3000/products/{h}'}}
    s = sub(r'<script type="application/ld\+json">.*?</script>', f'<script type="application/ld+json">{json.dumps(ld, separators=(",", ":"))}</script>', s)
    os.makedirs(f'{SRC}/products/{h}', exist_ok=True); open(f'{SRC}/products/{h}/index.html', 'w').write(s)
    alt = f'<img class="alt" src="{M}{img[1]}" alt="" loading="lazy" width="600" height="600">' if len(img) > 1 else ''
    card = (f'<li class="card"><a href="/demo/backwater/products/{h}"><div class="card-media"><img src="{M}{img[0]}" alt="{e}" loading="lazy" width="600" height="600">{alt}</div>\n'
            f'<h3 class="card-title">{e}</h3><p class="card-type">Hats</p><p class="card-price">${cents / 100:.2f}</p></a></li>')
    for x in LISTS:
        p = f'{SRC}/{x}/index.html'; c = open(p).read()
        c = re.sub(rf'<li class="card"><a href="/demo/backwater/products/{h}">.*?</li>', '', c, flags=re.S)
        at = f'<li class="card"><a href="/demo/backwater/products/{LIKE}">'; assert at in c
        open(p, 'w').write(c.replace(at, card + at, 1))


if __name__ == '__main__':
    off = {p['h'] for p in json.load(open(SRC + '/retired.json'))['products']}
    new = [x for x in HATS_NEW if x[0] not in off]
    for x in new: page(*x)
    where = OUT + f'h/{hats.VERSION}/hats.json'; H = json.load(open(where)); rack.FILES = sorted(os.listdir(rack.MEDIA))
    got = [rack.product(x[0]) for x in new]
    H.update(hats.run([f for p, _, _ in got for c in p['colors'] for _, f in c['views']])); json.dump(H, open(where, 'w'), separators=(',', ':'), sort_keys=True)
    for p, _, _ in got:
        p['in'] = 'h'
        for c in p['colors']:
            hs = [(k, hats.name(f)) for k, f in c['views']]
            c['hex'] = H[hs[0][1]]['hex']; c['views'] = [[k, n, H[n]['ratio'], H[n]['size'], H[n]['foot']] for k, n in hs]; c['fam'] = rack.family(c['hex'], c['n'])
    cat = json.load(open(OUT + 'catalog.json')); about = json.load(open(OUT + 'about.json')); mine = {x[0] for x in new}
    P = [p for p in cat['products'] if p['h'] not in mine]; at = next(i for i, p in enumerate(P) if p.get('hat'))
    ids = {v[0] for p in P for v in p['v']}; assert not ids & {x[6] for x in new}, 'variant id already used'
    cat['products'] = P[:at] + [g[0] for g in got] + P[at:]
    about.update({g[0]['h']: g[1] for g in got})
    dump = lambda o, f: json.dump(o, open(OUT + f, 'w'), separators=(',', ':'), ensure_ascii=False)
    dump(cat, 'catalog.json'); dump(about, 'about.json')
    print([(p['t'], p['type'], c['n'], c['fam'], p['v']) for p, _, _ in got for c in p['colors']])
