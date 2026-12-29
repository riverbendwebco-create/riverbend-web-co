#!/usr/bin/env python3
"""Build the Backwater demo store: demo/backwater/.

Every page comes from the imported store page in tools/backwater_source/ (same address,
same words, title, description, product data and forms). Only the header, footer,
homepage and styling are new. Run after build_backwater_rack.py:
    python3 tools/build_backwater_site.py
"""
import html, json, os, re, shutil

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'demo', 'backwater')
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backwater_source')      # the store as first imported
OLD = NEW = '/demo/backwater/'
R = OLD + 'rack/'
cat = json.load(open(ROOT + '/rack/catalog.json'))
BY = {p['h']: p for p in cat['products']}
esc = lambda s: html.escape(s, quote=True)
NOTE = 'Preview. Ordering is off.'

I = lambda d: f'<svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>'
SEARCH = I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500 21 21"/>')
USER = I('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>')
HEART = I('<path d="M12 20S4 15 4 9.2A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>')
BAG = I('<path d="M5 8h14l-1.200 12H6.200z"/><path d="M9 8V6.500a3 3 0 0 1 6 0V8"/>')
MENU = I('<path d="M3 7h18M3 12h18M3 17h18"/>')
X = I('<path d="M5 5l14 14M19 5L5 19"/>')


EMOJI = re.compile('[\U0001F1E6-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]+')
def clean(t): return re.sub(r' {2,}', ' ', re.sub(r'\s*\u2014\s*', ', ', EMOJI.sub('', t)))
def tidy(page):
    """House rules for words shoppers see: no emoji, no em dashes, one h1. Links, scripts and file names are untouched."""
    parts = re.split(r'(<script.*?</script>|<style.*?</style>|<[^>]+>)', page, flags=re.S)
    for i, p in enumerate(parts):
        if not p.startswith('<'): parts[i] = clean(p)
        elif p.startswith(('<img', '<meta')): parts[i] = re.sub(r'((?:alt|content)=")([^"]*)', lambda m: m[1] + (m[2] if '/' in m[2] and ' ' not in m[2] else clean(m[2])), p)
    page = ''.join(parts); a, b, rest = page.partition('</h1>')
    return a + b + rest.replace('<h1', '<h2').replace('</h1>', '</h2>')

def thumb(h):
    p = BY[h]; c = p['colors'][0]
    if 'views' in c: return f"{R}h/v2/{c['views'][0][1]}-s.webp"
    return f"{R}cut/v2/{c[p['lead']]}-s.webp"


def mega(links, picks):
    a = ''.join(f'<a href="{NEW}{u}">{esc(t)}</a>' for t, u in links)
    b = ''.join(f'<a href="{NEW}products/{esc(h)}"><img src="{thumb(h)}" alt="" loading="lazy" width="300" height="300"><span>{esc(BY[h]["t"])}</span></a>' for h in picks)
    return f'<div class="mega"><div class="links">{a}</div><div class="pics">{b}</div></div>'


ROPE = 'backwater-hat-co-rope-cap-vintage-snapback-hat'
NAV = [
    ('Hats', 'collections/hats', mega([('All hats', 'collections/hats'), ('Rope hats', 'collections/hats/?type=Rope+hats'), ('Truckers', 'collections/hats/?type=Truckers'), ('Snapbacks', 'collections/hats/?type=Snapbacks')],
        ['maryland-skyline-rope-hat', 'wisconsin-skyline-rope-hat-sunwashed-state-pride-cap-est-1848', 'backwater-hat-co-trucker-cap', 'southern-snap-usa-snapback-hat'])),
    ('Apparel', 'collections/mens-clothing', mega([("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Tees', 'collections/all/?type=Tees'), ('Hoodies', 'collections/all/?type=Hoodies'), ('Jackets', 'collections/all/?type=Jackets'), ('Crop tops', 'collections/womens-clothing/?type=Crop+tops'), ('Backwater Classics', 'collections/backwater-classics')],
        ['backwater-motorcycle-club', 'backwater-fishing-club-sweatshirt', 'pink-camo', 'backwater-cowgirl-club-pink-crop-top'])),
    ('Hat Club', 'collections/hat-club', ''),
    ('Custom Gear', 'pages/hats-for-companies', ''),
    ('Our Story', 'pages/our-story', ''),
]
# the phone menu lists men's and women's by themselves
PHONE = [('Home', ''), ('Hats', 'collections/hats'), ("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Hat Club', 'collections/hat-club'), ('Custom Gear', 'pages/hats-for-companies'), ('Our Story', 'pages/our-story')]
MORE = [('Backwater Classics', 'collections/backwater-classics'), ('All products', 'collections/all'), ('Ambassador program', 'pages/ambassador-program'), ('Investor pitch', 'pages/investor-pitch'), ('Contact', 'pages/contact')]
SOC = re.findall(r'<a href="(https://[^"]+)" aria-label="(\w+)" rel="noopener">(<svg.*?</svg>)</a>', open(SRC + '/index.html').read().split('site-footer')[1], re.S)


def header(path):
    li = ''.join(f'<li><a href="{NEW}{u}"{" aria-current=page" if u == path or (t == "Apparel" and path == "collections/womens-clothing") else ""}>{esc(t)}</a>{m}</li>' for t, u, m in NAV)
    m1 = ''.join(f'<a href="{NEW}{u}">{esc(t)}</a>' for t, u in PHONE)
    m2 = ''.join(f'<a href="{NEW}{u}">{esc(t)}</a>' for t, u in MORE) + '<button type="button" data-saved>Saved items</button>'
    dh = lambda t: f'<div class="dh"><h2>{t}</h2><button type="button" data-close aria-label="Close">{X}</button></div>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="news" role="region" aria-label="Announcements"><p>Veteran owned and operated</p><p hidden><a href="{NEW}collections/hat-club">Hat Club: one newly designed hat every month</a></p><p hidden><a href="{NEW}pages/hats-for-companies">Custom apparel for your business</a></p><button type="button" aria-label="Pause announcements"><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg><svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg></button><span class="off-note">{NOTE}</span></div>
<header class="top"><a class="logo" href="{NEW}" aria-label="Backwater Hat Co. home"><img src="{OLD}media/logo.svg" alt="Backwater Hat Co." width="126" height="52"></a>
<nav aria-label="Main"><ul>{li}</ul></nav>
<div class="tools"><button type="button" id="searchbtn" aria-label="Search">{SEARCH}</button><button type="button" id="acctbtn" aria-label="Account">{USER}</button><button type="button" id="bagbtn" aria-label="Bag">{BAG}<i id="bagn" hidden></i></button><button type="button" id="menubtn" aria-label="Menu">{MENU}</button></div></header>''', f'''<dialog id="menu" aria-label="Menu">{dh('Menu')}<nav aria-label="Menu"><div class="m1">{m1}</div><div class="m2">{m2}</div></nav></dialog>
<dialog id="search" aria-label="Search">{dh('Search')}<form><input id="q" type="search" placeholder="Search hats, tees, hoodies" aria-label="Search the store" autocomplete="off"></form><p id="nohits" role="status">Try a design, a color or a type, like "pink tee" or "rope hat".</p><ul class="list" id="hits"></ul></dialog>
<dialog id="saved" aria-label="Saved items">{dh('Saved')}<p id="nosaved">Tap the heart on anything you like and it will be kept here, in this browser.</p><ul class="list" id="savedlist"></ul></dialog>
<dialog id="account" aria-label="Account">{dh('Account')}<p>Customer accounts are not open on this preview site.</p><p>Your saved items and your bag are kept in this browser.</p><button type="button" class="btn line" id="savebtn" data-saved>{HEART}Saved items <b id="saven" hidden></b></button><a class="btn" href="{NEW}pages/contact">Contact us</a></dialog>
<dialog id="bag" aria-label="Shopping bag">{dh('Your bag')}<p id="empty">Nothing in here yet.</p><ul class="list" id="lines"></ul><div id="more" hidden><h3></h3><div></div></div><div id="tot" hidden><p><span>Subtotal</span><b id="sub"></b></p><button type="button" class="btn" disabled>Checkout is off in this preview</button></div><button type="button" class="btn line" data-close>Keep shopping</button></dialog>
<div id="toast" role="status"></div>'''


def footer():
    col = lambda t, L: f'<div><h2>{t}</h2>' + ''.join(f'<a href="{NEW}{u}">{esc(x)}</a>' for x, u in L) + '</div>'
    return f'''<footer class="foot"><div class="fg"><div><a class="logo" href="{NEW}" aria-label="Backwater Hat Co. home"><img src="{OLD}media/logo.svg" alt="" width="126" height="52" loading="lazy"></a><p class="tag">Country Inspired. Modern Flare.<br>Patriot Made Gear.<br>For the Makers and Doers.</p></div>
{col('Shop', [('Hats', 'collections/hats'), ("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Backwater Classics', 'collections/backwater-classics'), ('Hat Club', 'collections/hat-club'), ('Gift card', 'products/gift-card')])}
{col('Company', [('Our story', 'pages/our-story'), ('Ambassador program', 'pages/ambassador-program'), ('Custom apparel', 'pages/hats-for-companies'), ('Investor pitch', 'pages/investor-pitch')])}
{col('Help', [('Contact', 'pages/contact'), ('Shipping and returns', 'pages/refund-policy'), ('Privacy policy', 'pages/privacy-policy'), ('Terms of service', 'pages/terms-of-service')])}</div>
<div class="fb"><span>&copy; 2026 Backwater Hat Co. Veteran owned.</span><span>{NOTE}</span></div></footer>'''


def shell(head, main, path, body='', extra=''):
    top, dialogs = header(path)
    return f'''<!doctype html><html lang="en" data-store="{NEW}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0B0B0B">
{head}
<link rel="icon" href="{OLD}media/circle-logo.png"><link rel="preload" as="font" type="font/woff2" href="{R}fonts/barlow-condensed-latin-700-normal.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="{R}fonts/manrope-latin-wght-normal.woff2" crossorigin>{extra}
<link rel="stylesheet" href="{R}site.css"></head>
<body class="{body}">{top}
{main}
{footer()}
{dialogs}
<script type="module" src="{R}js/shell.js"></script></body></html>
'''


def links(s):
    """Tidy addresses left over from the import."""
    return s.replace('http://localhost:3000/', 'https://riverbendwebco.com' + OLD)


def pitch(m):
    """Same words and numbers as the current Investor Pitch page, with its lists laid out again."""
    m = re.sub(r'<link href="//backwaterhatco[^>]*>\s*<h1>\s*Investor Pitch\s*</h1>', '', m)
    m = m.replace('Request the Full Deck', f'<p><a class="btn" href="{NEW}pages/contact">Request the Full Deck</a></p>')
    m = m.replace('<h1>Built in', '<h2>Built in').replace('on the road.</h1>', 'on the road.</h2>')
    li = lambda b, t: f'<li><b>{b}</b><span>{t}</span></li>'
    m = re.sub(r'(<!-- STAT STRIP -->)(.*?)(<!--)', lambda x: x[1] + '<ul class="nums">' + ''.join(li(*y) for y in re.findall(r'^(\d+[K%]?\+?)(.+)$', x[2], re.M)) + '</ul>' + x[3], m, flags=re.S)
    m = re.sub(r'(?:^<strong>[^<]+</strong>[^<\n]+\n){2,}', lambda x: '<ul class="nums">' + ''.join(li(*y) for y in re.findall(r'<strong>(.*?)</strong>(.+)', x[0])) + '</ul>\n', m, flags=re.M)
    m = re.sub(r'(?:^[^<\n$]+\n\$[\d,]+\n){3,}', lambda x: '<ul class="money">' + ''.join(f'<li><span>{a}</span><b>{b}</b></li>' for a, b in re.findall(r'(.+)\n(\$[\d,]+)\n', x[0])) + '</ul>\n', m, flags=re.M)
    m = re.sub(r'^\s*("We\'re not asking.*?")\s*$', r'<blockquote>\1</blockquote>', m, flags=re.M)
    return re.sub(r'^\s+(KK|RA)\s*$', '', m, flags=re.M)


CLUB = f'''<section class="split" style="" aria-labelledby="t-club"><div class="pic"><img src="{R}img/club-v2.webp" alt="A Backwater hat resting on an open shipping box" loading="lazy" width="1400" height="1200"></div><div class="tx"><h2 id="t-club">One new hat. Every month.</h2><p>Get one exclusive, handcrafted hat delivered monthly. Each limited-run design is made in small batches and never restocked.</p>
<ul class="facts"><li><b>{'$%.2f' % (BY['mens-backwater-hatco-monthly-subscription']['v'][0][3] / 100)} a month</b></li><li>Men's or women's</li><li>Surprise extras in select drops</li><li>Pause or cancel anytime</li></ul>
<div class="cta"><a class="btn" href="{NEW}products/mens-backwater-hatco-monthly-subscription">Men's Hat Club</a><a class="btn ghost" href="{NEW}products/womens-backwater-hatco-monthly-subscription">Women's Hat Club</a></div></div></section>'''



TALL = '(max-aspect-ratio:1/1)'      # the same shape switch is in site.css
ARROW = '<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M2 12h25M18.5 4l8.5 8-8.5 8"/></svg>'
OUTW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5M8 5h11v11"/></svg>'
HOME = f'''<main id="main">
<section class="hero" aria-label="Backwater Hat Co."><picture class="scene"><source media="{TALL}" srcset="{R}img/hero-river-phone-v3.webp"><img src="{R}img/hero-river-v3.webp" srcset="{R}img/hero-river-m-v3.webp 1672w, {R}img/hero-river-v3.webp 2508w" sizes="100vw" alt="A black Backwater Hat Co. rope cap with a white rope on a wood dock, with the sun coming up over a misty river" width="2508" height="2162" decoding="async" fetchpriority="high"></picture>
<div class="in"><p class="vet">Veteran owned &amp; operated</p><h1>River mornings.<br>Backroad nights.</h1><div class="cta"><a class="btn" href="#hats">Shop hats {ARROW}</a><a class="btn ghost" href="#rack">Shop the rack</a></div></div>
<a class="capt" href="{NEW}products/{ROPE}" data-pick="{ROPE}" data-color="Black">Shop the rope cap {OUTW}</a></section>
<section class="room" id="rack" data-showroom aria-label="Shop hats and apparel"><div class="tabs" role="group" aria-label="Department"><button type="button" data-tab="hats" aria-pressed="false">Hats</button><button type="button" data-tab="tees" aria-pressed="true">Tees</button><button type="button" data-tab="hoodies" aria-pressed="false">Hoodies</button><button type="button" data-tab="womens" aria-pressed="false">Women's</button><button type="button" data-tab="all" aria-pressed="false">All</button></div>
<div data-shop="rack" class="shop"></div><div data-shop="hats" id="hats" class="shop" hidden></div><div data-shop="all" class="shop" hidden></div>
<noscript><p class="page"><a href="{NEW}collections/hats">Hats</a>, <a href="{NEW}collections/mens-clothing">men's</a>, <a href="{NEW}collections/womens-clothing">women's</a> or <a href="{NEW}collections/all">everything</a>.</p></noscript></section>
<section class="sec" aria-labelledby="t-col"><div class="sh"><h2 id="t-col">Collections</h2></div><div class="cols">
<a href="{NEW}collections/backwater-classics"><img src="{R}img/col-classics-v2.webp" alt="" loading="lazy" width="840" height="1050"><span>Backwater Classics</span></a>
<a href="{NEW}collections/mens-clothing"><img src="{R}img/col-mens-v2.webp" alt="" loading="lazy" width="840" height="1050"><span>Men's apparel</span></a>
<a href="{NEW}collections/womens-clothing"><img src="{R}img/col-womens-v2.webp" alt="" loading="lazy" width="840" height="1050"><span>Women's apparel</span></a>
<a href="{NEW}collections/all/?type=Hoodies"><img src="{R}img/col-hoodies-v2.webp" alt="" loading="lazy" width="840" height="1050"><span>Hoodies</span></a></div></section>
<div class="duo"><article aria-labelledby="t-club"><div class="pic"><img src="{R}img/club-v2.webp" alt="A Backwater hat on a black shipping box" loading="lazy" width="1400" height="1200"></div><div class="tx"><h2 id="t-club">One new hat. Every month.</h2><p>One exclusive, handcrafted hat a month. Each limited run is made in small batches and never restocked.</p><p><b>{'$%.2f' % (BY['mens-backwater-hatco-monthly-subscription']['v'][0][3] / 100)} a month.</b> Pause or cancel anytime.</p>
<div class="cta"><a class="btn" href="{NEW}collections/hat-club">Join the Hat Club</a></div></div></article>
<article aria-labelledby="t-biz"><div class="pic"><img src="{R}img/custom-v2.webp" alt="Backwater trucker hats in four colors on steel brackets" loading="lazy" width="1400" height="1200"></div><div class="tx"><h2 id="t-biz">Custom hats for your business.</h2><p>Leather, embroidered or 3D puff patches. You approve a digital mockup, and we handcraft the run in Maryland.</p><p><b>12 hat minimum.</b> Volume discounts from 50.</p>
<div class="cta"><a class="btn" href="{NEW}pages/hats-for-companies">Get a custom quote</a></div></div></article></div>
<section class="story" aria-labelledby="t-story"><h2 id="t-story">The story of Backwater Hat Co.</h2><div>%STORY%<a class="btn ghost" href="{NEW}pages/our-story">Read our story</a></div></section>
<section class="follow" aria-labelledby="t-soc"><div><h2 id="t-soc">Wear it. Tag us.</h2><p>We love to see our customers show their love by tagging us in their photos and videos.</p></div><div class="soc">{''.join(f'<a href="{u}" rel="noopener">{v}{n}</a>' for u, n, v in SOC)}</div></section>
</main>'''


def build():
    out = ROOT
    js = open(SRC + '/js/store.js').read().split('  // checkout: live tax/shipping')[0] + '})();\n'      # the store's own variant picker
    js = js.replace("'Add to cart'", "'Add to bag'").replace('s.textContent=o[+s.dataset.i]', "s.textContent=(/[a-z]/.test(o[+s.dataset.i])||!/[A-Z ]{4}/.test(o[+s.dataset.i]))?o[+s.dataset.i]:o[+s.dataset.i].toLowerCase().replace(/\\b[a-z]/g,function(c){return c.toUpperCase()})")
    open(ROOT + '/rack/js/store.js', 'w').write('// GENERATED from js/store.js by tools/build_backwater_site.py\n' + js)
    for x in ('products', 'collections', 'pages'): shutil.rmtree(f'{out}/{x}', ignore_errors=True)
    n = 0
    for d, dirs, files in os.walk(SRC):
        rel = '' if d == SRC else os.path.relpath(d, SRC)
        if rel.split('/')[0] in ('js', 'css', 'fonts'): dirs[:] = []; continue
        if 'index.html' not in files: continue
        s = open(d + '/index.html').read()
        head = '\n'.join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<meta property="og:[^>]*>', s, re.S))
        ld = ''.join(re.findall(r'<script type="application/ld\+json">.*?</script>', s, re.S))
        m = re.search(r'<main id="main">.*?</main>', s, re.S).group(0)
        # the store's old homepage story, word for word
        if not rel:
            story = re.search(r'<div class="story-body">(.*?)</div>', m, re.S).group(1)
            story = re.sub(r'<p[^>]*><a class="btn.*?</p>|<a class="btn.*?</a>', '', story, flags=re.S)
            story = '<p class="lead">' + re.sub(r'<[^>]+>', ' ', re.search(r'<p[^>]*>(.*?)</p>', story, re.S)[1]).strip() + '</p>'      # the first paragraph; the rest is on the story page
            f2 = f'<link rel="preload" as="font" type="font/woff2" href="{R}fonts/bebas-neue-latin-400-normal.woff2" crossorigin>'
            pre = f2 + f'<link rel="preload" as="image" href="{R}img/hero-river-phone-v3.webp" media="{TALL}" fetchpriority="high"><link rel="preload" as="image" href="{R}img/hero-river-v3.webp" imagesrcset="{R}img/hero-river-m-v3.webp 1672w, {R}img/hero-river-v3.webp 2508w" imagesizes="100vw" media="not all and (max-aspect-ratio:1/1)" fetchpriority="high">'
            page = shell(links(head) + links(ld), HOME.replace('%STORY%', links(story)), '', 'home', pre)
        else:
            body, kind = 'inner', rel.split('/')
            m = m.replace('<ul class="grid cols-4"><li', '<ul class="grid"><li')
            if kind[0] == 'products':
                h = kind[1]
                m = m.replace('Add to cart</button>', 'Add to bag</button>')
                where = 'hats' if BY[h].get('hat') else 'all' if BY[h].get('kind') else ''
                see = f'<a href="{NEW}collections/{where}/?item={esc(h)}">{"See it on the hat wall" if where == "hats" else "See it on the rack"}</a>' if where else ''
                m = m.replace('</form>', f'</form><div class="pdl"><button type="button" class="save" id="pdsave" data-h="{esc(h)}" aria-pressed="false">{HEART}<span>Save</span></button>{see}</div>', 1)
                vd = re.search(r'<script type="application/json" id="vdata">.*?</script>', s, re.S)
                if vd and vd.group(0) not in m: m += vd.group(0)
                m += f'<script src="{R}js/store.js" defer></script>'
            m = re.sub(r'<p>(?:\s|&nbsp;|\u00a0)*</p>\s*', '', m)
            m = re.sub(r'(<input type="radio"[^>]*><span>)([A-Z][A-Z ]{3,})(</span>)', lambda x: x[1] + x[2].title() + x[3], m)
            if rel == 'pages/investor-pitch': m = pitch(m)
            if rel == 'collections/hat-club':
                m = re.sub(r'<section class="page"><h1>(.*?)</h1>.*?</form>', lambda x: CLUB.replace('h2', 'h1').replace('style=""', 'style="margin-top:0"').replace('loading="lazy" ', '') + '<section class="page">', m, flags=re.S)
            wall = {'collections/hats': ('hats', 'h'), 'pages/hats': ('hats', 'h'), 'collections/mens-clothing': ('rack', 'm'), 'collections/womens-clothing': ('rack', 'w'), 'collections/backwater-classics': ('rack', 'c'), 'collections/all': ('rack', '')}.get(rel)
            if wall:
                h1 = re.search(r'<h1>(.*?)</h1>', m, re.S).group(1)
                m = f'<main id="main"><section class="shoppage"><div class="shophead"><h1>{h1}</h1></div><div class="shop" data-shop="{wall[0]}" data-in="{wall[1]}"></div><div class="static">' + m.replace('<main id="main">', '').replace('</main>', '') + '</div></section></main>'
                m = re.sub(r'(class="static">.*?)<h1>.*?</h1>', r'\1', m, count=1, flags=re.S)
            page = shell(links(head) + links(ld) if '"Product"' not in m else links(head), links(m), rel, body)
        page = tidy(page)
        os.makedirs(f'{out}/{rel}', exist_ok=True); open(f'{out}/{rel}/index.html' if rel else out + '/index.html', 'w').write(page); n += 1
    print(n, 'pages')


if __name__ == '__main__':
    build()
