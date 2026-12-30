#!/usr/bin/env python3
"""Make the copy of the Backwater store that is served at backwaterhatco.com.

The demo at riverbendwebco.com/demo/backwater/ stays as it is and stays the only place to edit.
Render runs this on every push to main (Static Site "backwater-hat-co"):
    Build command:      python3 tools/build_backwater_domain.py
    Publish directory:  backwater-domain
It copies demo/backwater/, moves every address to the root of the domain, takes off the preview wording,
lets search engines in and writes robots.txt, sitemap.xml and 404.html. The output is never committed.
"""
import json, os, re, shutil

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(HERE, 'demo', 'backwater'), os.path.join(HERE, 'backwater-domain')
SITE, DEMO = 'https://backwaterhatco.com/', '/demo/backwater/'
HIDDEN = ('checkout/',)       # stay out of search results
GONE = 'pages/investor-pitch'  # on the demo only (Ray, Dec 29, 2026: off the live site)
NOINDEX = '<meta name="robots" content="noindex,nofollow">'

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns('*.md'))
shutil.rmtree(os.path.join(OUT, GONE))
urls = []
for folder, _, files in os.walk(OUT):
    for name in files:
        if not name.endswith(('.html', '.js', '.css', '.json')): continue
        f = os.path.join(folder, name); s = t = open(f, encoding='utf-8').read()
        t = t.replace('https://riverbendwebco.com' + DEMO, SITE).replace(DEMO, '/')
        if name == 'shell.js':
            old = 'This is a preview, so forms are turned off here. Nothing was sent.'
            assert old in t; t = t.replace(old, 'This form is not turned on yet. Nothing was sent.')
        if name.endswith('.html'):
            path = os.path.relpath(folder, OUT).replace(os.sep, '/') + '/'; path = '' if path == './' else path
            t = re.sub(r'<(span|p)[^>]*>\s*Preview site\.\s*</\1>', '', t).replace(' Preview site.', '')
            t = re.sub(r'(<li>)?<a [^>]*href="/' + GONE + r'/?"[^>]*>[^<]*</a>(?(1)</li>)', '', t)
            assert GONE not in t, f
            assert NOINDEX in t and 'Preview site' not in t, f
            if path not in HIDDEN:
                t = t.replace(NOINDEX, f'<link rel="canonical" href="{SITE}{path}">'); urls.append(SITE + path)
        if t != s: open(f, 'w', encoding='utf-8').write(t)

page = open(os.path.join(OUT, 'pages/contact/index.html'), encoding='utf-8').read()
page = re.sub(r'<link rel="canonical"[^>]*>', NOINDEX, page)
page = re.sub(r'<title>.*?</title>', '<title>Page not found | Backwater Hat Co.</title>', page, flags=re.S)
page, n = re.subn(r'<main.*?</main>', '<main id="main" style="padding:calc(var(--h) + 80px) var(--pad) 100px"><h1>Page not found</h1><p style="margin:16px 0 28px">That page has moved or is no longer here.</p><a class="btn" href="/collections/all/">Shop all products</a></main>', page, flags=re.S)
assert n == 1
open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8').write(page)
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nDisallow: /checkout/\n\nSitemap: {SITE}sitemap.xml\n')
open(os.path.join(OUT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{u.replace("&", "&amp;")}</loc></url>\n' for u in sorted(urls)) + '</urlset>\n')
left = [os.path.join(d, n) for d, _, fs in os.walk(OUT) for n in fs if n.endswith(('.html', '.js', '.css', '.json')) and 'demo/backwater' in open(os.path.join(d, n), encoding='utf-8').read()]
assert not left, left
# old addresses of retired hats lead to the hats page
for p in json.load(open(os.path.join(HERE, 'tools/backwater_source/retired.json'), encoding='utf-8'))['products']:
    d = os.path.join(OUT, 'products', p['h'])
    if os.path.exists(d): continue      # back on the store
    os.makedirs(d)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Backwater Hat Co.</title><link rel="canonical" href="{SITE}collections/hats/"><meta http-equiv="refresh" content="0;url=/collections/hats/"></head><body><a href="/collections/hats/">See our hats</a></body></html>')
print(len(urls), 'pages in the sitemap')
