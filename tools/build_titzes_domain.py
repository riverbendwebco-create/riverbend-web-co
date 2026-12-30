#!/usr/bin/env python3
"""Make the copy of the Titze's site that is served at the bar's own domain.

The demo at riverbendwebco.com/demo/titzes-brick/ stays as it is and stays the only place to edit.
Render runs this on every push to main (its own Static Site):
    Build command:      python3 tools/build_titzes_domain.py
    Publish directory:  titzes-domain
It copies demo/titzes-brick/, moves every address to the root of the domain, takes off the demo wording,
lets search engines in and writes robots.txt, sitemap.xml and 404.html. The output is never committed.
"""
import json, os, re, shutil

DOMAIN = 'titzes.com'         # bought at spaceship.com (Ray, Dec 30, 2026)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(HERE, 'demo', 'titzes-brick'), os.path.join(HERE, 'titzes-domain')
SITE, DEMO = f'https://{DOMAIN}/', '/demo/titzes-brick/'
GONE = 'crawl.html'           # no longer linked on the demo
NOINDEX = '<meta name="robots" content="noindex">'
FOOT = "Titze's Bar | Design concept by Riverbend Web Co | Demo, not the official site"
ABOUT = {
    'index.html': "Titze's is a small-town bar and grill on Main Street in Elizabeth, Illinois, serving cold drinks, pizza, burgers and wings.",
    'menu.html': "The menu at Titze's Bar & Grill in Elizabeth, Illinois: pizza, starters, burgers, sandwiches, chicken, salads and kids meals.",
    'merch.html': "Titze's T-shirts and koozies, available at the bar in Elizabeth, Illinois.",
    'visit.html': "Find Titze's Bar & Grill at 200 N Main St, Elizabeth, Illinois. Directions, phone and email.",
}
PLACE = {'@context': 'https://schema.org', '@type': 'BarOrPub', 'name': "Titze's Bar & Grill", 'url': SITE, 'image': SITE + 'og.jpg',
         'telephone': '+1-779-202-4088', 'email': 'titzesbar@gmail.com', 'servesCuisine': ['Pizza', 'Burgers', 'Wings'],
         'menu': SITE + 'menu.html', 'sameAs': ['https://www.facebook.com/jugselizabeth'],
         'address': {'@type': 'PostalAddress', 'streetAddress': '200 N Main St', 'addressLocality': 'Elizabeth', 'addressRegion': 'IL', 'postalCode': '61028', 'addressCountry': 'US'}}

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns('*.txt', GONE, 'logo-clean.png'))


def rd(name): return open(os.path.join(OUT, name), encoding='utf-8').read()
def wr(name, text): open(os.path.join(OUT, name), 'w', encoding='utf-8').write(text)


urls = []
for name in sorted(os.listdir(OUT)):
    if not name.endswith(('.html', '.js', '.css')): continue
    t = rd(name).replace('https://riverbendwebco.com' + DEMO, SITE).replace(DEMO, '/').replace(r'\/demo\/titzes-brick\/', r'\/')
    t = t.replace('logo-clean.png', 'logo-live.webp')      # same logo, a small file
    if name.endswith('.html'):
        url = SITE + ('' if name == 'index.html' else name); urls.append(url)
        assert name in ABOUT, f'{name}: add its description to ABOUT'
        assert NOINDEX in t and FOOT in t, name
        about = ABOUT[name].replace('&', '&amp;')
        t = t.replace(NOINDEX, f'<link rel="canonical" href="{url}">').replace(FOOT, "Titze's Bar &amp; Grill | Website by Riverbend Web Co.")
        t, n = re.subn(r'<meta name="description" content="[^"]*">', lambda m: f'<meta name="description" content="{about}">', t)
        assert n == 1, name
        if name == 'index.html':
            t = t.replace('</head>', '<script type="application/ld+json">' + json.dumps(PLACE) + '</script>\n</head>', 1)
    assert not re.search(r'demo/titzes-brick|design concept|not the official', t, re.I) and (GONE not in t or name.endswith('.css')), name
    wr(name, t)

page = re.sub(r'<link rel="canonical"[^>]*>', NOINDEX, rd('visit.html'))
page = re.sub(r'<title>.*?</title>', "<title>Page not found | Titze's Bar</title>", page)
page, a = re.subn(r'<div class="kicker">.*?</header>', '<h1>Page Not Found</h1>\n  <p>That page has moved or is no longer here.</p>\n  <p style="margin-top:1.4rem"><a class="btn" href="/index.html">Back to Home</a></p>\n</header>', page, flags=re.S)
page, b = re.subn(r'<section id="visit".*?</section>\s*(?=<footer>)', '', page, flags=re.S)
assert a == b == 1
wr('404.html', page.replace(' aria-current="page"', ''))
wr('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
wr('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
print(len(urls), 'pages for', SITE)
