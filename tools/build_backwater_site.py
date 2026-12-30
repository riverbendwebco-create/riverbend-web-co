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
RETIRED = [p['h'] for p in json.load(open(SRC + '/retired.json'))['products'] if p['h'] not in BY]      # off the store, kept so they can come back
def unlist(m):
    return re.sub(r'<li\b[^>]*>(?:(?!</?li\b).)*?</li>', lambda x: '' if any(f'products/{h}"' in x[0] or f'products/{h}/"' in x[0] for h in RETIRED) else x[0], m, flags=re.S)
esc = lambda s: html.escape(s, quote=True)
NOTE = 'Preview site.'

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
        ['maryland-skyline-rope-hat', 'wisconsin-skyline-rope-hat-sunwashed-state-pride-cap-est-1848', 'backwater-hat-co-trucker-cap', 'all-black-two-tone'])),
    ('Apparel', 'collections/mens-clothing', mega([("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Tees', 'collections/all/?type=Tees'), ('Hoodies', 'collections/all/?type=Hoodies'), ('Jackets', 'collections/all/?type=Jackets'), ('Crop tops', 'collections/womens-clothing/?type=Crop+tops'), ('Backwater Classics', 'collections/backwater-classics')],
        ['backwater-motorcycle-club', 'backwater-fishing-club-sweatshirt', 'pink-camo', 'backwater-cowgirl-club-pink-crop-top'])),
    ('Hat Club', 'collections/hat-club', ''),
    ('Brand Your Gear', 'pages/hats-for-companies', ''),
    ('Our Story', 'pages/our-story', ''),
]
# the phone menu lists men's and women's by themselves
PHONE = [('Home', ''), ('Hats', 'collections/hats'), ("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Hat Club', 'collections/hat-club'), ('Brand Your Gear', 'pages/hats-for-companies'), ('Our Story', 'pages/our-story')]
MORE = [('Backwater Classics', 'collections/backwater-classics'), ('All products', 'collections/all'), ('Ambassador program', 'pages/ambassador-program'), ('Investor pitch', 'pages/investor-pitch'), ('Contact', 'pages/contact')]
SOC = re.findall(r'<a href="(https://[^"]+)" aria-label="(\w+)" rel="noopener">(<svg.*?</svg>)</a>', open(SRC + '/index.html').read().split('site-footer')[1], re.S)


def header(path):
    li = ''.join(f'<li><a href="{NEW}{u}"{" aria-current=page" if u == path or (t == "Apparel" and path == "collections/womens-clothing") else ""}>{esc(t)}</a>{m}</li>' for t, u, m in NAV)
    m1 = ''.join(f'<a href="{NEW}{u}">{esc(t)}</a>' for t, u in PHONE)
    m2 = ''.join(f'<a href="{NEW}{u}">{esc(t)}</a>' for t, u in MORE) + '<button type="button" data-saved>Saved items</button>'
    dh = lambda t: f'<div class="dh"><h2>{t}</h2><button type="button" data-close aria-label="Close">{X}</button></div>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="news" role="region" aria-label="Announcements"><p>Veteran owned and operated</p><p hidden><a href="{NEW}collections/hat-club">Hat Club: one newly designed hat every month</a></p><p hidden><a href="{NEW}pages/hats-for-companies">Brand your gear: custom hats and apparel</a></p><button type="button" aria-label="Pause announcements"><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg><svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg></button><span class="off-note">{NOTE}</span></div>
<header class="top"><a class="logo" href="{NEW}" aria-label="Backwater Hat Co. home"><img src="{OLD}media/logo.svg" alt="Backwater Hat Co." width="126" height="52"></a>
<nav aria-label="Main"><ul>{li}</ul></nav>
<div class="tools"><button type="button" id="searchbtn" aria-label="Search">{SEARCH}</button><button type="button" id="acctbtn" aria-label="Account">{USER}</button><button type="button" id="bagbtn" aria-label="Bag">{BAG}<i id="bagn" hidden></i></button><button type="button" id="menubtn" aria-label="Menu">{MENU}</button></div></header>''', f'''<dialog id="menu" aria-label="Menu">{dh('Menu')}<nav aria-label="Menu"><div class="m1">{m1}</div><div class="m2">{m2}</div></nav></dialog>
<dialog id="search" aria-label="Search">{dh('Search')}<form><input id="q" type="search" placeholder="Search hats, tees, hoodies" aria-label="Search the store" autocomplete="off"></form><p id="nohits" role="status">Try a design, a color or a type, like "pink tee" or "rope hat".</p><ul class="list" id="hits"></ul></dialog>
<dialog id="saved" aria-label="Saved items">{dh('Saved')}<p id="nosaved">Tap the heart on anything you like and it will be kept here, in this browser.</p><ul class="list" id="savedlist"></ul></dialog>
<dialog id="account" aria-label="Account">{dh('Account')}<div id="acout"><p id="achi">Log in with your email to see your orders and check out faster. No password needed.</p><form id="acmail"><label>Email<input name="email" type="email" autocomplete="email" maxlength="190" required></label><button class="btn">Email me a code</button></form><form id="accode" hidden><label>Your code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label><button class="btn">Log in</button><button type="button" class="rm" id="acback">Use a different email</button></form></div><div id="acin" hidden><p id="acwho"></p><h3>Your orders</h3><ul id="acorders"></ul><button type="button" class="rm" id="acbye">Log out</button></div><p class="coerr" id="acmsg" role="status" hidden></p><button type="button" class="btn line" id="savebtn" data-saved>{HEART}Saved items <b id="saven" hidden></b></button><a class="btn" href="{NEW}pages/contact">Contact us</a></dialog>
<dialog id="bag" aria-label="Shopping bag">{dh('Your bag')}<p id="empty">Nothing in here yet.</p><ul class="list" id="lines"></ul><div id="more" hidden><h3></h3><div></div></div><div id="tot" hidden><p><span>Subtotal</span><b id="sub"></b></p><p class="small muted">Shipping and tax are added at checkout.</p><a class="btn" href="{NEW}checkout/">Checkout</a></div><button type="button" class="btn line" data-close>Keep shopping</button></dialog>
<div id="toast" role="status"></div>'''


def footer():
    col = lambda t, L: f'<div><h2>{t}</h2>' + ''.join(f'<a href="{NEW}{u}">{esc(x)}</a>' for x, u in L) + '</div>'
    return f'''<footer class="foot"><div class="fg"><div><a class="logo" href="{NEW}" aria-label="Backwater Hat Co. home"><img src="{OLD}media/logo.svg" alt="" width="126" height="52" loading="lazy"></a><p class="tag">Country inspired. Veteran owned.</p></div>
{col('Shop', [('Hats', 'collections/hats'), ("Men's", 'collections/mens-clothing'), ("Women's", 'collections/womens-clothing'), ('Backwater Classics', 'collections/backwater-classics'), ('Hat Club', 'collections/hat-club'), ('Gift card', 'products/gift-card')])}
{col('Company', [('Our story', 'pages/our-story'), ('Ambassador program', 'pages/ambassador-program'), ('Brand your gear', 'pages/hats-for-companies'), ('Investor pitch', 'pages/investor-pitch')])}
{col('Help', [('Contact', 'pages/contact'), ('Shipping and returns', 'pages/refund-policy'), ('Privacy policy', 'pages/privacy-policy'), ('Terms of service', 'pages/terms-of-service')])}</div>
<div class="fb"><span>&copy; 2026 Backwater Hat Co.</span><span>{NOTE}</span></div></footer>'''


def shell(head, main, path, body='', extra=''):
    top, dialogs = header(path)
    # what iMessage, Facebook and others show when a link is shared
    head += '\n<meta property="og:site_name" content="Backwater Hat Co.">'
    if 'og:description' not in head:
        d = re.search(r'<meta name="description" content="([^"]*)"', head)
        if d: head += f'\n<meta property="og:description" content="{d[1]}">'
    if 'og:image' not in head:
        head += f'\n<meta property="og:image" content="https://riverbendwebco.com{R}img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Backwater Hat Co. Country inspired. Veteran owned.">'
    head += '\n<meta name="twitter:card" content="summary_large_image">'
    return f'''<!doctype html><html lang="en" data-store="{NEW}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0B0B0B">
{head}
<link rel="icon" href="{OLD}media/circle-logo.png"><link rel="preload" as="font" type="font/woff2" href="{R}fonts/barlow-condensed-latin-700-normal.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="{R}fonts/figtree-latin-wght-normal.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="{R}fonts/bebas-neue-latin-400-normal.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="{R}fonts/archivo-latin-wght-normal.woff2" crossorigin>{extra}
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


ARROW = '<svg viewBox="0 0 30 24" aria-hidden="true"><path d="M2 12h25M18.5 4l8.5 8-8.5 8"/></svg>'
TICK = '<span class="gck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9"/></svg></span>'
tile = lambda n, v, t, on, h: f'<label class="gt"><input type="radio" name="{n}" value="{v}"{" checked" if on else ""}><span class="gp"><img src="{R}img/gear-{v}.webp" alt="" width="570" height="{h}">{TICK}</span><b>{t}</b></label>'
GEAR = f'''<section class="gear"><div class="gban"><img src="{R}img/gear-banner.webp" alt="A black Backwater trucker hat with a leather patch beside folded shirts and a jacket" width="2536" height="486"><div class="gbt"><p class="geye">Backwater Hat Co.</p><h1>Custom Hats &amp; Apparel</h1><p>Shirts, sweatshirts &amp; jackets &nbsp;•&nbsp; Embroidery or DTF</p><p>Hats &nbsp;•&nbsp; Leather patches, acrylic patches, embroidery or DTF</p></div></div>
<div class="gwrap"><form id="gear"><h2 id="build">Build your estimate</h2>
<fieldset><legend><i>1</i>Choose a product</legend><div class="gts">{tile("product", "hats", "Hats", 1, 460)}{tile("product", "shirts", "Shirts", 0, 460)}{tile("product", "sweatshirts", "Sweatshirts", 0, 460)}{tile("product", "jackets", "Jackets", 0, 460)}</div></fieldset>
<fieldset><legend><i>2</i>Choose a finish</legend><div class="gts fin">{tile("finish", "leather", "Leather patch", 0, 304)}{tile("finish", "acrylic", "Acrylic patch", 0, 304)}{tile("finish", "embroidery", "Embroidery", 1, 304)}{tile("finish", "dtf", "DTF print", 0, 304)}</div></fieldset>
<div class="gqr"><label for="gq" class="gl"><i>3</i>Quantity</label><div class="gqb"><button type="button" id="gless" aria-label="One less">&minus;</button><input id="gq" inputmode="numeric" value="20" autocomplete="off"><button type="button" id="gmore" aria-label="One more">+</button></div><p id="grule">12 hat minimum • Volume discounts start at 50 hats</p></div></form>
<aside class="gest" aria-labelledby="gestt"><h2 id="gestt">Your estimate</h2><div id="glines"></div><div class="gtot" aria-live="polite"><span id="gtl">Estimated total</span><strong id="gt">$599.80</strong></div><button type="button" id="gadd">+ Add another product</button><button type="button" id="ggo">Continue to project details{ARROW}</button><p class="gfin">Final quote confirmed by email within one business day.</p></aside></div>
<section id="details" class="gdet" hidden><div><h2>Project details</h2><p class="gs">For <span id="gsum"></span></p><p>Send us your project details, approve a digital mockup, and we handcraft the run in Maryland and ship it to your door. Bulk orders take 2-3 weeks, rush turnaround available.</p><p>This is a non-binding estimate; final pricing depends on patch complexity, decoration method and current material costs.</p></div>
<form class="contact-form" method="post" action="{NEW}forms/b2b"><div class="hp" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div><input type="hidden" name="products" id="gprod"><label>Name<input name="name" type="text" autocomplete="name" required></label><label>Company<input name="company" type="text" autocomplete="organization"></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel"></label><label id="hatrow">Hat style<select name="hat_type"><option>Snapback Trucker (Richardson)</option><option>Mid Profile (OTTO)</option><option>Sunwashed Rope</option><option>Flat Bill Snapback</option><option>Camo Trucker</option><option>Not sure yet</option></select></label><label id="puff" class="gpuff"><input type="checkbox" name="puff" value="yes">Make the hat embroidery 3D puff (raised stitching)</label><label class="wide">Project details (logo, colors, deadline). Write SAMPLE here to request a sample kit.<textarea name="notes" rows="5"></textarea></label><button class="gsend" type="submit">Send my info{ARROW}</button></form></section></section><script type="module" src="{R}js/gear.js"></script>'''
ROOTS = f'''<section class="roots"><div class="rban"><img src="{R}img/roots-banner.webp" alt="Two Backwater hats on a wood table by a window over the river" width="2611" height="549"><div class="rbt"><p class="reye">Our story</p><h1>Backwater Roots</h1><p>Country inspired. Veteran owned.</p></div></div>
<div class="rgrid"><img src="{R}img/roots-patch.webp" alt="Hands pressing a tooled leather Backwater patch onto a black trucker hat" width="1408" height="682"><div class="rtx"><p class="reye2">Our beginning</p><h2>It started over wings.</h2><p>We met at a Buffalo Wild Wings in Maryland. Six months later, we started Backwater Hat Co.</p><p>Ray’s an Air Force veteran. We both wanted to make the kind of hat you reach for on your way out the door, whether you’re headed to the river or a country show.</p><p>Today, we put our name on hats and apparel, and we help other businesses put theirs on gear for their crews.</p><p class="rsig"><b>Kruz &amp; Ray</b><span>Co-founders</span></p></div></div></section>'''
CK = I('<path d="M3 13l6 6L21 6"/>')
CLUB = f'''<section class="hclub" aria-labelledby="t-club"><div class="hcpic"><img src="{R}img/hat-club-box.webp" alt="A black Backwater hat with a leather patch in an open shipping box" width="1598" height="1552"></div><div class="hctx"><div class="hcin"><p class="hceye">Backwater Hat Club</p><h1 id="t-club">One new hat. <br>Every month.</h1><p class="hcp">An exclusive, handcrafted hat delivered to your door. Made in small batches and never restocked.</p>
<p class="hcpr"><b>{'$%.2f' % (BY['mens-backwater-hatco-monthly-subscription']['v'][0][3] / 100)}</b> / month</p><ul><li>{CK}Surprise extras in select drops</li><li>{CK}Pause or cancel anytime</li></ul>
<div class="hcb"><a href="{NEW}products/mens-backwater-hatco-monthly-subscription">Men’s Hat Club{ARROW}</a><a href="{NEW}products/womens-backwater-hatco-monthly-subscription">Women’s Hat Club{ARROW}</a></div></div></div></section>'''



TALL = '(max-aspect-ratio:1/1)'      # the same shape switch is in site.css
OUTW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5M8 5h11v11"/></svg>'
TILES = [('collections/backwater-classics', 'classics', 726, 'Backwater Classics', 'A white Backwater license plate tee and a black rope hat on a wood dock'), ('collections/mens-clothing', 'mens', 707, 'Men’s Apparel', 'A man in a green Backwater Outlaw tee by an old truck at the river'), ('collections/womens-clothing', 'womens', 702, 'Women’s Apparel', 'A woman in a black Backwater tee with a pink camo print, leaning on a fence'), ('collections/all/?type=Hoodies', 'hoodies', 728, 'Hoodies', 'A man in a dark Backwater hoodie and hat by the water')]
WEAR = ['A black Backwater rope hat on a dock next to a fishing lure', 'A woman in a black tee in a field', 'Two friends in hats at an outdoor concert', 'A golden retriever in an old truck next to a Backwater hat']
HOME = f'''<main id="main">
<section class="hero" aria-label="Backwater Hat Co."><picture class="scene"><source media="{TALL}" srcset="{R}img/hero-river-phone-v4.webp"><img src="{R}img/hero-river-v3.webp" srcset="{R}img/hero-river-m-v3.webp 1672w, {R}img/hero-river-v3.webp 2508w" sizes="100vw" alt="A black Backwater Hat Co. rope cap with a white rope on a wood dock, with the sun coming up over a misty river" width="2508" height="2162" decoding="async" fetchpriority="high"></picture>
<div class="in"><p class="vet">Veteran owned &amp; operated</p><h1>River mornings.<br>Backroad nights.</h1><div class="cta"><a class="btn" href="{NEW}collections/hats">Shop hats {ARROW}</a><a class="btn ghost" href="{NEW}collections/all">Shop the rack</a></div></div>
<a class="capt" href="{NEW}products/{ROPE}">Shop the rope cap {OUTW}</a></section>
<section class="shopcol" aria-labelledby="t-col"><div class="sh2"><h2 id="t-col">Shop the Collections</h2><a class="more" href="{NEW}collections/all">View all {OUTW}</a></div>
<div class="tiles">{''.join(f'<a href="{NEW}{u}"><img src="{R}img/home-{i}.webp" alt="{a}" loading="lazy" width="{w}" height="750"><span>{t} {ARROW}</span></a>' for u, i, w, t, a in TILES)}</div>
<div class="promos"><article class="promo" aria-labelledby="t-club"><img src="{R}img/home-club.webp" alt="A black Backwater hat with a leather patch in an open shipping box" loading="lazy" width="1718" height="594"><div class="tx"><p class="eye">The Hat Club</p><h2 id="t-club">One hat.<br>Every month.</h2><p>{'$%.2f' % (BY['mens-backwater-hatco-monthly-subscription']['v'][0][3] / 100)} / month</p><a class="more" href="{NEW}collections/hat-club">Join the club {ARROW}</a></div></article>
<article class="promo" aria-labelledby="t-biz"><img src="{R}img/home-custom.webp" alt="An embroidery machine stitching Backwater Hat Co. onto a black hat" loading="lazy" width="1621" height="557"><div class="tx"><p class="eye">Custom apparel</p><h2 id="t-biz">Your brand,<br>stitched.</h2><p>12 hat minimum</p><a class="more" href="{NEW}pages/hats-for-companies">Get a quote {ARROW}</a></div></article></div></section>
<section class="tale" aria-labelledby="t-story"><img src="{R}img/home-story.webp" alt="Two Backwater hats on a wood table by a window over the river at sunset" loading="lazy" width="3016" height="656"><div class="tx"><p class="eye">Our story</p><h2 id="t-story">Two friends. One brand.</h2>%STORY%<a class="more" href="{NEW}pages/our-story">Read our story {ARROW}</a></div></section>
<section class="wear" aria-labelledby="t-soc"><div class="wt"><h2 id="t-soc">Wear it. Tag us.</h2><p>Show us where you wear Backwater.</p><div class="soc2">{''.join(f'<a href="{u}" rel="noopener" aria-label="{n}">{v}</a>' for u, n, v in SOC)}</div></div>
<div class="shots4">{''.join(f'<img src="{R}img/home-wear-{i}.webp" alt="{a}" loading="lazy" width="555" height="327">' for i, a in enumerate(WEAR, 1))}</div></section>
</main>'''


STATES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',')
CHECKOUT = f'''<main id="main"><section class="page co" id="co"><h1>Checkout</h1><p class="cotest" id="cotest" hidden></p>
<div class="cog"><aside class="cosum" aria-labelledby="t-sum"><h2 id="t-sum">Your order</h2><ul class="list" id="colines"></ul>
<dl><div><dt>Subtotal</dt><dd id="s-sub"></dd></div><div><dt>Shipping</dt><dd id="s-ship"></dd></div><div><dt>Sales tax</dt><dd id="s-tax"></dd></div><div class="cotot"><dt>Total</dt><dd id="s-total"></dd></div></dl></aside>
<form id="pay" class="contact-form"><div class="colog"><button type="button" class="rm" id="cologin">Log in with your email for faster checkout</button><p id="coas" hidden></p></div><h2>Contact</h2><label>Email<input name="email" type="email" autocomplete="email" maxlength="190" required></label><label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="20"></label>
<h2>Ship to</h2><label>Full name<input name="name" autocomplete="name" maxlength="60" required></label><label>Street address<input name="line1" autocomplete="address-line1" maxlength="100" required></label><label>Apartment or unit (optional)<input name="line2" autocomplete="address-line2" maxlength="60"></label>
<div class="co3"><label>City<input name="city" autocomplete="address-level2" maxlength="60" required></label><label>State<select name="state" autocomplete="address-level1" required><option value="">Choose</option>{''.join(f'<option value="{x[:2]}">{x[3:]}</option>' for x in STATES)}</select></label><label>ZIP code<input name="zip" inputmode="numeric" autocomplete="postal-code" pattern="[0-9]{{5}}(-[0-9]{{4}})?" title="5-digit ZIP code" maxlength="10" required></label></div>
<h2>Card</h2><div id="cardbox"><p class="muted" id="cardwait">Loading the secure card form.</p><div id="card"></div></div>
<p class="small muted">Your card goes straight to Square. We never see or store the number.</p>
<p class="small muted">Clothing is made for you after you order, so it can only be refunded for a production error. By placing this order you agree to our <a href="{NEW}pages/terms-of-service">terms</a> and <a href="{NEW}pages/refund-policy">refund policy</a>.</p>
<p class="coerr" id="coerr" role="alert" hidden></p><button class="btn" id="paybtn" disabled>Pay</button></form></div>
<div id="coempty" hidden><p>Your bag is empty.</p><a class="btn" href="{NEW}collections/hats">Shop hats</a></div></section>
<section class="page co" id="codone" hidden tabindex="-1"><h1>Thank you</h1><p class="cotest" id="donetest" hidden>This was a test order. No real card was charged and nothing will ship.</p><p id="donemsg"></p><p><a id="donercpt" target="_blank" rel="noopener" hidden>See your receipt</a></p><a class="btn" href="{NEW}">Keep shopping</a></section></main>
<script type="module" src="{R}js/checkout.js"></script>'''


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
        if rel.startswith('products/') and rel.split('/')[1] in RETIRED: continue
        s = unlist(open(d + '/index.html').read())
        head = '\n'.join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<meta property="og:[^>]*>', s, re.S))
        ld = ''.join(re.findall(r'<script type="application/ld\+json">.*?</script>', s, re.S))
        m = re.search(r'<main id="main">.*?</main>', s, re.S).group(0)
        # the store's old homepage story, word for word
        if not rel:
            story = re.search(r'<div class="story-body">(.*?)</div>', m, re.S).group(1)
            story = re.sub(r'<p[^>]*><a class="btn.*?</p>|<a class="btn.*?</a>', '', story, flags=re.S)
            story = '<p class="lead">' + re.sub(r'<[^>]+>', ' ', re.search(r'<p[^>]*>(.*?)</p>', story, re.S)[1]).strip() + '</p>'      # the first paragraph; the rest is on the story page
            pre = f'<link rel="preload" as="image" href="{R}img/hero-river-phone-v4.webp" media="{TALL}" fetchpriority="high"><link rel="preload" as="image" href="{R}img/hero-river-v3.webp" imagesrcset="{R}img/hero-river-m-v3.webp 1672w, {R}img/hero-river-v3.webp 2508w" imagesizes="100vw" media="not all and (max-aspect-ratio:1/1)" fetchpriority="high">'
            page = shell(links(head) + links(ld), HOME.replace('%STORY%', links(story)), '', 'home', pre)
        else:
            body, kind = 'inner', rel.split('/')
            m = m.replace('<ul class="grid cols-4"><li', '<ul class="grid"><li')
            if kind[0] == 'products':
                h = kind[1]
                m = m.replace('Add to cart</button>', 'Add to bag</button>')
                where = 'hats' if BY[h].get('hat') else ''      # clothing is grid only since Dec 29, 2026
                see = f'<a href="{NEW}collections/{where}/?item={esc(h)}">See it on the hat wall</a>' if where else ''
                m = m.replace('</form>', f'</form><div class="pdl"><button type="button" class="save" id="pdsave" data-h="{esc(h)}" aria-pressed="false">{HEART}<span>Save</span></button>{see}</div>', 1)
                vd = re.search(r'<script type="application/json" id="vdata">.*?</script>', s, re.S)
                if vd and vd.group(0) not in m: m += vd.group(0)
                m += f'<script src="{R}js/store.js" defer></script>'
            m = re.sub(r'<p>(?:\s|&nbsp;|\u00a0)*</p>\s*', '', m)
            m = re.sub(r'(<input type="radio"[^>]*><span>)([A-Z][A-Z ]{3,})(</span>)', lambda x: x[1] + x[2].title() + x[3], m)
            if rel == 'pages/investor-pitch': m = pitch(m)
            if rel == 'pages/our-story':
                m = '<main id="main">' + ROOTS + '</main>'; head = re.sub(r'(<meta name="description" content=")[^"]*', r'\1How Backwater Hat Co. started: two friends who met over wings in Maryland. Country inspired. Veteran owned.', head)
            if rel == 'pages/hats-for-companies':
                m = '<main id="main">' + GEAR + '</main>'; head = head.replace('Hats for Companies |', 'Brand Your Gear: Custom Hats and Apparel |')
            if rel == 'collections/hat-club':
                m = re.sub(r'<section class="page"><h1>.*?</form>.*?</section>', lambda x: CLUB, m, flags=re.S)      # its two products are the two buttons
            wall = {'collections/hats': ('hats', 'h'), 'pages/hats': ('hats', 'h'), 'collections/mens-clothing': ('rack', 'm'), 'collections/womens-clothing': ('rack', 'w'), 'collections/backwater-classics': ('rack', 'c'), 'collections/all': ('rack', '')}.get(rel)
            if wall:
                h1 = re.search(r'<h1>(.*?)</h1>', m, re.S).group(1)
                m = f'<main id="main"><section class="shoppage"><div class="shophead"><h1>{h1}</h1></div><div class="shop" data-shop="{wall[0]}" data-in="{wall[1]}"></div><div class="static">' + m.replace('<main id="main">', '').replace('</main>', '') + '</div></section></main>'
                m = re.sub(r'(class="static">.*?)<h1>.*?</h1>', r'\1', m, count=1, flags=re.S)
            early = ''.join(f'<link rel="modulepreload" href="{R}js/{x}.js">' for x in ('shell', 'shop', 'assets', 'sound')) + f'<link rel="preload" as="fetch" href="{R}catalog.json" crossorigin><noscript><style>.shoppage>.shophead{{position:static;visibility:visible}}.shop{{display:none}}</style></noscript>' if wall else ''
            page = shell(links(head) + links(ld) if '"Product"' not in m else links(head), links(m), rel, body, early)
        page = tidy(page)
        os.makedirs(f'{out}/{rel}', exist_ok=True); open(f'{out}/{rel}/index.html' if rel else out + '/index.html', 'w').write(page); n += 1
    os.makedirs(out + '/checkout', exist_ok=True)
    open(out + '/checkout/index.html', 'w').write(tidy(shell('<title>Checkout | Backwater Hat Co.</title><meta name="description" content="Pay for your Backwater order.">', CHECKOUT, 'checkout')))
    print(n + 1, 'pages')


if __name__ == '__main__':
    build()
