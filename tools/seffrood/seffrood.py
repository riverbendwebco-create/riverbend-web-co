#!/usr/bin/env python3
"""Seffrood's Show Pigs: content tool (no paid services, no network).

  python3 tools/seffrood/seffrood.py build
  python3 tools/seffrood/seffrood.py add FILE... --category past-pig --title "..." [--description ".."] [--collection ID]
        [--published 2026-12-23] [--captured "Mar 6, 2024"] [--feature] [--status available|upcoming|sold|past] [--group]
  python3 tools/seffrood/seffrood.py move ID --category C [--status S] [--collection ID]
  python3 tools/seffrood/seffrood.py feature ID | unfeature
  python3 tools/seffrood/seffrood.py hide ID | unhide ID      (content is never deleted)
  python3 tools/seffrood/seffrood.py validate

Single content source: demo/seffroods-show-pigs/data/gallery.json
"""
import argparse, hashlib, html, json, os, re, shutil, subprocess, sys, datetime, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = os.path.join(ROOT, 'demo', 'seffroods-show-pigs')
DATA = os.path.join(SITE, 'data', 'gallery.json')
FONT_H = os.path.join(ROOT, 'tools', 'seffrood', 'BigShoulders-Bold.ttf')
FONT_B = os.path.join(ROOT, 'tools', 'seffrood', 'Roboto[wdth,wght].ttf')
PINK = (255, 15, 140)
CATS = {
    'available-pig': 'Available Pigs', 'upcoming-pig': 'Upcoming Pigs', 'past-pig': 'Past Pigs',
    'show-result': 'Show Results', 'farm-update': 'Farm Updates', 'announcement': 'Announcements'}
VIDEO_EXT = ('.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv')
IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp', '.heic')

def load():
    with open(DATA) as f: return json.load(f)
def save(d):
    with open(DATA, 'w') as f: json.dump(d, f, indent=1, ensure_ascii=False); f.write('\n')
def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def font(path, size):
    f = ImageFont.truetype(path, size)
    return f
def rel(*p): return os.path.join(SITE, *p)

# ---------------------------------------------------------------- images
def logo_img(h):
    lg = Image.open(rel('img', 'logo.png')).convert('RGBA')
    return lg.resize((int(lg.width * h / lg.height), h), Image.LANCZOS)

def glow(size, center, radius, alpha=70):
    g = Image.new('L', size, 0)
    ImageDraw.Draw(g).ellipse([center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius], fill=alpha)
    g = g.filter(ImageFilter.GaussianBlur(radius / 2))
    layer = Image.new('RGBA', size, PINK + (0,)); layer.putalpha(g)
    return layer

def fit(img, bw, bh):
    r = min(bw / img.width, bh / img.height)
    return img.resize((max(1, int(img.width * r)), max(1, int(img.height * r))), Image.LANCZOS)

def draw_text(d, xy, text, f, fill, anchor='la'):
    d.text(xy, text, font=f, fill=fill, anchor=anchor)

def label_for(entry, cfg):
    bits = []
    if entry.get('pigTag'): bits.append('ID ' + entry['pigTag'])
    bits.append(CATS.get(entry['category'], 'Seffrood\'s Show Pigs'))
    return '  |  '.join(bits)

def branded_landscape(src, entry, cfg, out):
    W, H = 1600, 900
    bg = Image.new('RGBA', (W, H), (10, 10, 12, 255))
    bg.alpha_composite(glow((W, H), (W // 2, H + 60), 520, 46))
    d = ImageDraw.Draw(bg)
    d.rectangle([0, 0, W, 6], fill=PINK)
    lg = logo_img(70); bg.alpha_composite(lg, (36, 14))
    draw_text(d, (W - 36, 50), cfg['domainLabel'], font(FONT_B, 24), (255, 255, 255), 'rm')
    photo = fit(src, W - 72, 722)
    bg.paste(photo, ((W - photo.width) // 2, 92 + (722 - photo.height) // 2))
    d.rectangle([0, H - 66, W, H], fill=(18, 18, 22))
    d.rectangle([0, H - 66, W, H - 64], fill=PINK)
    draw_text(d, (36, H - 33), label_for(entry, cfg).upper(), font(FONT_H, 34), (255, 255, 255), 'lm')
    draw_text(d, (W - 36, H - 33), entry['title'], font(FONT_B, 24), (200, 200, 205), 'rm')
    bg.convert('RGB').save(out, quality=90, optimize=True)

def branded_portrait(src, entry, cfg, out):
    W, H = 1080, 1350
    bg = Image.new('RGBA', (W, H), (10, 10, 12, 255))
    bg.alpha_composite(glow((W, H), (W // 2, H // 2), 420, 50))
    d = ImageDraw.Draw(bg)
    d.rectangle([0, 0, W, 8], fill=PINK)
    lg = logo_img(250); bg.alpha_composite(lg, ((W - lg.width) // 2, 40))
    photo = fit(src, W - 60, 760)
    bg.paste(photo, ((W - photo.width) // 2, 320 + (760 - photo.height) // 2))
    d.rectangle([0, H - 150, W, H - 146], fill=PINK)
    draw_text(d, (W // 2, H - 100), label_for(entry, cfg).upper(), font(FONT_H, 52), (255, 255, 255), 'mm')
    draw_text(d, (W // 2, H - 46), cfg['domainLabel'], font(FONT_B, 28), (200, 200, 205), 'mm')
    bg.convert('RGB').save(out, quality=90, optimize=True)

def branded_og(src, entry, cfg, out, video=False):
    W, H = 1200, 630
    bg = Image.new('RGBA', (W, H), (10, 10, 12, 255))
    bg.alpha_composite(glow((W, H), (300, 360), 330, 55))
    d = ImageDraw.Draw(bg)
    d.rectangle([0, 0, 8, H], fill=PINK)
    lg = logo_img(300); bg.alpha_composite(lg, (46, 40))
    t = textwrap.wrap(entry['title'].upper(), 17)[:3]
    for i, line in enumerate(t):
        draw_text(d, (50, 372 + i * 46), line, font(FONT_H, 44), (255, 255, 255))
    draw_text(d, (50, H - 40), ('VIDEO  |  ' if video else '') + CATS.get(entry['category'], '').upper(), font(FONT_H, 28), PINK, 'lm')
    photo = fit(src, 820, 570)
    bg.paste(photo, (370 + (820 - photo.width) // 2, 30 + (570 - photo.height) // 2))
    draw_text(d, (W - 20, H - 14), cfg['domainLabel'], font(FONT_B, 18), (200, 200, 205), 'rd')
    bg.convert('RGB').save(out, quality=88, optimize=True)

def web_sizes(src, mid):
    for w in (720, 1280, 1920):
        if src.width < w and w != 720: continue
        im = src if src.width <= w else src.resize((w, int(src.height * w / src.width)), Image.LANCZOS)
        im.save(rel('media', 'web', f'{mid}-{w}.webp'), quality=80, method=4)

# ---------------------------------------------------------------- media pipeline
def sh(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)

def process_media(entry, cfg, force=False):
    """Create web images, branded derivatives, OG image and video files for one entry."""
    for i, m in enumerate(entry['media']):
        mid = m['id']
        master = rel(*m['master'].split('/'))
        isvid = m['type'] == 'video'
        if isvid:
            web_mp4 = rel('media', 'web', mid + '.mp4')
            poster_jpg = rel('media', 'web', mid + '-poster.jpg')
            if force or not os.path.exists(web_mp4):
                sh(['ffmpeg', '-y', '-i', master, '-vf', 'scale=min(1280\\,iw):-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '96k', web_mp4])
            if force or not os.path.exists(poster_jpg):
                sh(['ffmpeg', '-y', '-ss', '0.5', '-i', web_mp4, '-frames:v', '1', '-q:v', '3', poster_jpg])
            src = Image.open(poster_jpg).convert('RGB')
            m['poster'] = f'media/web/{mid}-poster.jpg'
            m['file'] = f'media/web/{mid}.mp4'
        else:
            src = ImageOps.exif_transpose(Image.open(master)).convert('RGB')
        m['w'], m['h'] = src.size
        if not os.path.exists(rel('media', 'web', f'{mid}-720.webp')) or force:
            web_sizes(src, mid)
        m['srcset'] = [w for w in (720, 1280, 1920) if os.path.exists(rel('media', 'web', f'{mid}-{w}.webp'))]
        ent = dict(entry); ent['title'] = entry['title']
        for kind, fn in (('landscape', branded_landscape), ('portrait', branded_portrait)):
            out = rel('media', 'branded', f'{mid}-{kind}.jpg')
            if force or not os.path.exists(out): fn(src, ent, cfg, out)
        if i == 0:
            out = rel('media', 'og', entry['id'] + '.jpg')
            if force or not os.path.exists(out): branded_og(src, ent, cfg, out, isvid)
        if isvid:
            out = rel('media', 'branded', f'{mid}-landscape.mp4')
            if force or not os.path.exists(out):
                frame = rel('media', 'branded', f'{mid}-frame.png')
                make_video_frame(ent, cfg, frame)
                sh(['ffmpeg', '-y', '-i', web_mp4, '-i', frame, '-filter_complex',
                    '[0:v]scale=1520:722:force_original_aspect_ratio=decrease,pad=1600:900:(ow-iw)/2:92+(722-ih)/2:color=0x0a0a0c[v];[v][1:v]overlay=0:0',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'copy', out])
                os.remove(frame)
            m['brandedVideo'] = f'media/branded/{mid}-landscape.mp4'
    return entry

def make_video_frame(entry, cfg, out):
    W, H = 1600, 900
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(fr)
    d.rectangle([0, 0, W, 92], fill=(10, 10, 12, 255)); d.rectangle([0, 0, W, 6], fill=PINK + (255,))
    fr.alpha_composite(logo_img(70), (36, 14))
    draw_text(d, (W - 36, 50), cfg['domainLabel'], font(FONT_B, 24), (255, 255, 255, 255), 'rm')
    d.rectangle([0, H - 66, W, H], fill=(18, 18, 22, 255)); d.rectangle([0, H - 66, W, H - 64], fill=PINK + (255,))
    draw_text(d, (36, H - 33), label_for(entry, cfg).upper(), font(FONT_H, 34), (255, 255, 255, 255), 'lm')
    fr.save(out)

# ---------------------------------------------------------------- pages
def esc(s): return html.escape(str(s), quote=True)

NAV = [('Home', ''), ('Available Pigs', 'available/'), ('Gallery', 'gallery/'), ('Show Results', 'results/'), ('About', 'about/'), ('Contact', 'contact/')]
FB = 'https://www.facebook.com/seffroodsshowpigs/'
PHONE = '(608) 482-0912'; PHONE_TEL = '+16084820912'
ADDR1 = 'W9301 Coon Creek Rd'; ADDR2 = 'Browntown, WI 53522'
MAPS = 'https://www.google.com/maps/search/?api=1&query=W9301+Coon+Creek+Rd+Browntown+WI+53522'
SVG = {
 'arrow': '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 'fb': '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.9c-.3 0-1.3-.2-2.4-.2-2.5 0-4.1 1.5-4.1 4.2v2.6H7.6v3.3h2.8V22z"/></svg>',
 'pin': '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
 'phone': '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M20 15.5c-1.2 0-2.4-.2-3.6-.6a1 1 0 0 0-1 .25l-2.2 2.2a15 15 0 0 1-6.6-6.6l2.2-2.2a1 1 0 0 0 .25-1A11.400 11.400 0 0 1 8.500 4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3.500a1 1 0 0 0-1-1z"/></svg>',
 'mail': '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.600L20 7H4z"/></svg>',
}

def head(cfg, title, desc, path, og_image, og_type='website', extra=''):
    url = cfg['baseUrl'].rstrip('/') + '/' + path
    full_title = title if title.startswith("Seffrood") else title + " | Seffrood's Show Pigs"
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(full_title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex,nofollow">
<link rel="canonical" href="{esc(url)}">
<meta property="og:site_name" content="Seffrood's Show Pigs">
<meta property="og:type" content="{og_type}">
<meta property="og:title" content="{esc(full_title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{esc(cfg['baseUrl'].rstrip('/') + '/' + og_image)}">
<meta property="og:image:secure_url" content="{esc(cfg['baseUrl'].rstrip('/') + '/' + og_image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(full_title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0c">
<link rel="icon" href="/demo/seffroods-show-pigs/img/logo-192.png">
<link rel="preload" href="/demo/seffroods-show-pigs/fonts/big-shoulders-display-latin-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/demo/seffroods-show-pigs/site.css?v={cfg['assetV']}">
{extra}</head>'''

def header(depth_active):
    links = ''.join(f'<a href="/demo/seffroods-show-pigs/{p}"{" aria-current=page" if n == depth_active else ""}><span>{n}</span></a>' for n, p in NAV)
    return f'''<body data-page="{esc(depth_active)}">
<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="hdr">
<a class="brand" href="/demo/seffroods-show-pigs/" aria-label="Seffrood's Show Pigs home"><img src="/demo/seffroods-show-pigs/img/logo.png" width="150" height="157" alt="Seffrood's Show Pigs"></a>
<div class="pillnav"><nav class="nav" id="nav" aria-label="Main">{links}</nav>
<a class="fb-dot" href="{FB}" target="_blank" rel="noopener" aria-label="Seffrood's Show Pigs on Facebook">{SVG['fb']}</a></div>
<button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="nav"><span class="sr">Menu</span><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" stroke-width="2.2" fill="none"/></svg></button>
</header>
<main id="main">'''

def footer(cfg):
    return f'''</main>
<footer class="ftr"><div class="wrap ftr-in">
<img src="/demo/seffroods-show-pigs/img/logo.png" width="150" height="157" alt="Seffrood's Show Pigs" loading="lazy">
<div><p class="ftr-t">Seffrood's Show Pigs</p><p>{ADDR1}<br>{ADDR2}</p><p><a href="tel:{PHONE_TEL}">{PHONE}</a> &nbsp; <a href="{FB}" target="_blank" rel="noopener">Facebook</a></p></div>
<div class="ftr-links">{''.join(f'<a href="/demo/seffroods-show-pigs/{p}">{n}</a>' for n, p in NAV)}</div>
</div><p class="ftr-s wrap">Website demo by Riverbend Web Co.</p></footer>
<script>window.SFP={{base:"/demo/seffroods-show-pigs/",data:"/demo/seffroods-show-pigs/data/gallery.json?v={cfg['assetV']}"}};</script>
<script src="/demo/seffroods-show-pigs/site.js?v={cfg['assetV']}" defer></script>
</body></html>'''

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f: f.write(text)

def published(entries):
    return [e for e in entries if not e.get('hidden')]

def build_pages(d):
    cfg = d['site']; ent = published(d['entries'])
    base = cfg['baseUrl']
    ogdef = 'media/og/site-logo.jpg'
    # home / lists: JS hydrates sections from the manifest
    hero_desc = "Show pigs bred for the show ring in Browntown, Wisconsin. See our past pigs, show results and the latest from Seffrood's Show Pigs."
    pages = {
        '': ('Seffrood\'s Show Pigs', hero_desc, 'Home'),
        'available/': ('Available Pigs', 'Available show pigs and upcoming availability from Seffrood\'s Show Pigs in Browntown, Wisconsin.', 'Available Pigs'),
        'gallery/': ('Gallery', 'Photos, videos and updates from Seffrood\'s Show Pigs. Filter by past pigs, show results and farm updates.', 'Gallery'),
        'results/': ('The Show Ring Legacy', 'Show results and championship photos from Seffrood\'s Show Pigs in Browntown, Wisconsin.', 'Show Results'),
        'about/': ('About', 'About Seffrood\'s Show Pigs.', 'About'),
        'contact/': ('Contact', 'Contact Seffrood\'s Show Pigs about show pigs and availability.', 'Contact'),
    }
    for path, (t, desc, active) in pages.items():
        body = PAGE_BODIES[path](cfg)
        write(rel(path, 'index.html'), head(cfg, t, desc, path, ogdef) + header(active) + body + footer(cfg))
    # entry pages
    for e in ent:
        desc = (e.get('description') or '').strip() or caption_text(e, cfg, short=True)
        path = f'g/{e["id"]}/'
        og = f'media/og/{e["id"]}.jpg'
        m0 = e['media'][0]
        if m0['type'] == 'video':
            media = f'<video controls playsinline preload="metadata" poster="/demo/seffroods-show-pigs/{m0["poster"]}"><source src="/demo/seffroods-show-pigs/{m0["file"]}" type="video/mp4"></video>'
        else:
            media = f'<img src="/demo/seffroods-show-pigs/media/web/{m0["id"]}-{max(m0["srcset"])}.webp" width="{m0["w"]}" height="{m0["h"]}" alt="{esc(m0.get("alt") or e["title"])}">'
        body = f'''<section class="entry" data-entry="{esc(e["id"])}"><div class="wrap">
<p class="crumb"><a href="/demo/seffroods-show-pigs/gallery/">Gallery</a> / {esc(CATS.get(e["category"], ""))}</p>
<div class="entry-media" id="entryMedia">{media}</div>
<div class="entry-txt" id="entryTxt"><h1 class="h-xl">{esc(e["title"])}</h1><p>{esc(desc)}</p></div>
</div></section>'''
        write(rel(path, 'index.html'), head(cfg, e['title'], desc, path, og, 'article') + header('Gallery') + body + footer(cfg))
    # collection pages
    for c in d['collections']:
        path = f'c/{c["id"]}/'
        desc = c['description']
        first = next((x for x in ent if x.get('collection') == c['id']), None)
        og = f'media/og/{first["id"]}.jpg' if first else ogdef
        body = f'<section class="coll" data-collection="{esc(c["id"])}"><div class="wrap"><p class="crumb"><a href="/demo/seffroods-show-pigs/gallery/">Gallery</a> / Collection</p><h1 class="h-xl">{esc(c["title"])}</h1><p class="lede">{esc(desc)}</p><div id="collGrid" class="grid"></div></div></section>'
        write(rel(path, 'index.html'), head(cfg, c['title'], desc, path, og) + header('Gallery') + body + footer(cfg))
    # site-wide OG
    return

def caption_text(e, cfg, short=False):
    url = cfg['baseUrl'].rstrip('/') + f'/g/{e["id"]}/'
    cat = e['category']; desc = (e.get('description') or '').strip()
    tags = '#SeffroodsShowPigs #ShowPigs'
    if cat == 'past-pig':
        c = "A look back at Seffrood's Show Pigs in Browntown, Wisconsin. Explore more of our past pigs, show results and latest updates on our website."
    elif cat == 'show-result':
        c = f"{e['title']}. Congratulations to everyone involved. See more show results from Seffrood's Show Pigs on our official website."
    elif cat == 'upcoming-pig':
        c = f"Coming soon from Seffrood's Show Pigs: {e['title']}. {desc}".strip()
    elif cat == 'available-pig':
        c = f"Now available from Seffrood's Show Pigs: {e['title']}. {desc} Message us for details.".replace('  ', ' ').strip()
    elif cat == 'announcement':
        c = f"{e['title']}. {desc}".strip()
    else:
        c = f"{e['title']}. {desc} More updates from Seffrood's Show Pigs on our official website.".replace('  ', ' ').strip()
    return c if short else f'{c}\n\n{url}\n\n{tags}'

# page bodies ------------------------------------------------------------------
def contact_block():
    return f'''<section class="contact" id="contact"><div class="wrap contact-in">
<div class="contact-txt rv"><h2 class="h-lg">Let's talk <em>show pigs.</em></h2>
<p class="lede">Questions about our pigs or availability? Call, find us on Facebook, or stop by the farm in Browntown.</p>
<div class="cinfo"><p class="cname">John Seffrood</p>
<a class="crow" href="tel:{PHONE_TEL}"><span class="cic">{SVG['phone']}</span><span>{PHONE}</span></a>
<p class="crow soon"><span class="cic">{SVG['mail']}</span><span>Email address coming soon</span></p>
<a class="crow" href="{MAPS}" target="_blank" rel="noopener"><span class="cic">{SVG['pin']}</span><span>{ADDR1}<br>{ADDR2}</span></a>
<a class="crow" href="{FB}" target="_blank" rel="noopener"><span class="cic">{SVG['fb']}</span><span>facebook.com/seffroodsshowpigs</span></a></div>
<div class="btns"><a class="cap cap-p" href="tel:{PHONE_TEL}"><span>Call Now</span>{SVG['arrow']}</a><a class="cap cap-o" href="{MAPS}" target="_blank" rel="noopener"><span>Get Directions</span>{SVG['arrow']}</a></div></div>
<div class="contact-photo"><img src="/demo/seffroods-show-pigs/media/web/past-2024-271-1280.webp" srcset="/demo/seffroods-show-pigs/media/web/past-2024-271-720.webp 720w, /demo/seffroods-show-pigs/media/web/past-2024-271-1280.webp 1280w" sizes="(max-width:900px) 100vw, 50vw" width="1280" height="780" alt="Black Seffrood's Show Pigs hog standing in profile" loading="lazy"></div>
</div></section>'''

def showcase_html(title_h):
    return f'''<section class="legacy" id="legacy"><div class="legacy-in">
<div class="wrap">{title_h}<p class="sub">A look back at our success in the show ring.</p></div>
<div class="show"><button class="sh-arrow sh-prev" type="button" aria-label="Previous results">{SVG['arrow']}</button>
<div class="sh-track" id="showTrack" tabindex="0" aria-label="Show results"></div>
<button class="sh-arrow sh-next" type="button" aria-label="Next results">{SVG['arrow']}</button></div>
<div class="sh-dots" id="showDots" aria-hidden="true"></div>
</div></section>'''

def body_home(cfg):
    A = '/demo/seffroods-show-pigs/'
    return f'''<section class="cine" id="cine" aria-label="Seffrood's Show Pigs, Browntown, Wisconsin"><div class="cine-pin"><canvas id="cineCanvas" aria-hidden="true"></canvas><div class="cine-vig" aria-hidden="true"></div>
<div class="cine-copy" id="cineCopy"><h1 class="cine-h"><span class="sr">Seffrood's Show Pigs, Browntown, Wisconsin. </span><span class="a">It all starts</span> <span class="pk">here.</span></h1>
<p class="cine-sub"><i></i><span>From the barn to the show ring.</span><i></i></p>
<div class="btns"><a class="cap cap-p" href="{A}available/"><span>Explore Our Pigs</span>{SVG['arrow']}</a><a class="cap cap-d" href="#latest"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg><span>View Latest Updates</span></a></div></div>
<a class="cine-down" href="#latest" aria-label="Scroll to the latest updates"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 9l7 7 7-7" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
<div class="cine-fade" id="cineFade" aria-hidden="true"></div></div></section>
<section class="hero" id="hero">
<div class="hero-smoke" data-par="0.1"></div>
<div class="stripes" data-par="0.18"><i></i><i></i></div>
<div class="hero-photo" id="heroPhoto" data-par="0.05"><img id="heroImg" src="{A}media/web/hero-1920.webp" srcset="{A}media/web/hero-1280.webp 1280w, {A}media/web/hero-1920.webp 1920w" sizes="100vw" width="1920" height="1170" alt="A black and white Seffrood's Show Pigs hog standing in profile, head raised toward a feeding stick" fetchpriority="high"></div>
<div class="hero-in" data-par="-0.04"><div class="wrap">
<h1 class="h-hero"><span class="ln"><b>Bred for the</b></span><span class="ln"><b class="pk">Show Ring.</b></span></h1>
<svg class="brush" viewBox="0 0 520 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 30 C90 8 220 22 330 14 C400 9 470 20 516 6 C470 28 380 24 300 30 C200 36 90 34 4 30z" fill="#ff2d9b"/></svg>
<p class="loc">{SVG['pin']}<span>Browntown, Wisconsin</span></p>
<div class="btns"><a class="cap cap-p" href="{A}available/"><span>Explore Our Pigs</span>{SVG['arrow']}</a><a class="cap cap-d" href="{A}results/"><span>Discover Our Legacy</span>{SVG['arrow']}</a></div>
</div></div>
<div class="hero-edge" aria-hidden="true"><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 10 L100 1 L100 10 Z" fill="#0a0a0c"/><path d="M0 9.800 L100 .8" stroke="#ff2d9b" stroke-width=".35" fill="none" vector-effect="non-scaling-stroke"/></svg></div>
</section>
<section class="latest" id="latest"><div class="wrap"><p class="ghost" aria-hidden="true">Latest</p><h2 class="h-lg">Latest from <em>Seffrood's</em></h2>
<div id="latestBox" class="latest-box" aria-live="polite"><p class="muted">Loading the latest post.</p></div></div></section>
{showcase_html('<h2 class="h-xl">The Show Ring <em>Legacy</em></h2>')}
<section class="avail-teaser"><div class="wrap split"><div class="rv"><h2 class="h-lg">Available <em>Pigs</em></h2><p class="lede">Availability is listed only when it is confirmed by the farm. Past pigs are always labeled as past.</p><p><a class="cap cap-p" href="{A}available/"><span>See Availability</span>{SVG['arrow']}</a></p></div>
<div id="pigsStatus" class="status-box rv"></div></div></section>
{contact_block()}'''

def body_available(cfg):
    return '''<section class="page-h"><div class="wrap"><h1 class="h-xl">Available <em>Pigs</em></h1><p class="lede">A pig is listed as available only when Seffrood's Show Pigs has confirmed it.</p></div></section>
<section class="band"><div class="wrap"><div id="availBox"></div></div></section>
<section class="band alt"><div class="wrap"><h2 class="h-lg">Past Pigs <em>2024</em></h2><p class="lede">Archival photos of pigs raised by Seffrood's Show Pigs. These are past pigs, not for sale.</p><div id="pastGrid" class="masonry"></div></div></section>'''

def body_gallery(cfg):
    return f'''<section class="page-h gal-h"><div class="wrap"><h1 class="h-xl"><i class="slash"></i>Gallery</h1><p class="spaced">Explore our pigs, show results and farm updates.</p></div></section>
<section class="band gal"><div class="wrap">
<div class="filters" id="filters" role="tablist" aria-label="Categories"></div>
<div class="tools"><label class="search"><span class="sr">Search gallery</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M16.500 16.500L21 21" stroke="currentColor" stroke-width="2"/></svg><input id="q" type="search" placeholder="Search gallery..." autocomplete="off"></label>
<label class="sel">Year <select id="yearSel"><option value="">All years</option></select></label><label class="sel">Sort <select id="sortSel"><option value="new">Newest first</option><option value="old">Oldest first</option></select></label>
<div class="vt" role="group" aria-label="Layout"><button type="button" id="vGrid" aria-pressed="true" aria-label="Masonry view"><svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg></button><button type="button" id="vList" aria-pressed="false" aria-label="List view"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.4"/></svg></button></div>
<button class="cap cap-o cap-s" id="selMode" type="button" aria-pressed="false"><span>Select Media</span></button></div>
<div id="grid" class="masonry" aria-live="polite"></div>
<p id="emptyMsg" class="muted" hidden>Nothing in this category yet.</p>
</div></section>'''

def body_results(cfg):
    return showcase_html('<h1 class="h-xl">The Show Ring <em>Legacy</em></h1>').replace('class="legacy"','class="legacy page-top"') + '''<section class="band"><div class="wrap"><h2 class="h-lg">All Show <em>Results</em></h2><p class="lede">Championship photos from the Seffrood's Show Pigs Facebook page. Only what is visible on each banner is listed.</p><div id="resultsGrid" class="masonry"></div></div></section>'''

def body_about(cfg):
    return f'''<section class="page-h"><div class="wrap"><h1 class="h-xl">About <em>Seffrood's</em></h1></div></section>
<section class="band"><div class="wrap split"><div class="rv"><p class="lede">Seffrood's Show Pigs raises show pigs in Browntown, Wisconsin. Past pigs and show results from the farm are on this site, and the official Facebook page carries the day to day updates.</p>
<p class="lede">The family story, how the pigs are raised and the farm's history will be added here once the family shares them.</p>
<p><a class="cap cap-p" href="/demo/seffroods-show-pigs/contact/"><span>Contact John</span>{SVG['arrow']}</a></p></div>
<div class="rv"><img class="logo-big" src="/demo/seffroods-show-pigs/img/logo.png" width="420" height="440" alt="Seffrood's Show Pigs logo" loading="lazy"></div></div></section>'''

def body_contact(cfg):
    return '<div class="page-top"></div>' + contact_block()

PAGE_BODIES = {'': body_home, 'available/': body_available, 'gallery/': body_gallery, 'results/': body_results, 'about/': body_about, 'contact/': body_contact}

# ---------------------------------------------------------------- site-level assets
def site_assets(d):
    cfg = d['site']
    lg = Image.open(rel('img', 'logo.png')).convert('RGBA')
    for h, name in ((192, 'logo-192.png'),):
        out = rel('img', name)
        if not os.path.exists(out):
            lg.resize((int(lg.width * h / lg.height), h), Image.LANCZOS).save(out)
    # hero: from the configured entry
    he = next((e for e in d['entries'] if e['id'] == cfg['heroEntry']), None)
    if he:
        m = he['media'][0]
        src = Image.open(rel(*m['master'].split('/'))).convert('RGB')
        for w in (1280, 1920):
            out = rel('media', 'web', f'hero-{w}.webp')
            if not os.path.exists(out):
                src.resize((w, int(src.height * w / src.width)), Image.LANCZOS).save(out, quality=82, method=4)
    og = rel('media', 'og', 'site-logo.jpg')
    if not os.path.exists(og):
        make_logo_card(og)

def make_logo_card(out):
    """Link-preview card for the home page: the original logo, centered, on the brand black (1200x630)."""
    from PIL import ImageOps
    W, H = 1200, 630
    base = Image.new('RGB', (W, H), (10, 10, 12))
    glow = ImageOps.invert(Image.radial_gradient('L')).resize((W, H), Image.LANCZOS).point(lambda v: int(v * .30))
    base.paste(Image.new('RGB', (W, H), (255, 31, 142)), (0, 0), glow)
    logo = Image.open(rel('img', 'logo.png')).convert('RGBA')
    lh = 540; lw = int(logo.width * lh / logo.height)
    logo = logo.resize((lw, lh), Image.LANCZOS)
    base.paste(logo, ((W - lw) // 2, (H - lh) // 2 - 6), logo)
    bar = Image.new('RGB', (W, 10), (255, 31, 142)); base.paste(bar, (0, H - 10))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    base.save(out, 'JPEG', quality=90, optimize=True)

# ---------------------------------------------------------------- commands
def cmd_build(force=False):
    d = load(); cfg = d['site']
    for e in d['entries']:
        process_media(e, cfg, force)
    site_assets(d)
    save(d)
    build_pages(d)
    cmd_validate(quiet=True)
    print('built', len(d['entries']), 'entries')

def cmd_validate(quiet=False):
    d = load(); errs = []
    ids = set()
    for e in d['entries']:
        if e['id'] in ids: errs.append('duplicate id ' + e['id'])
        ids.add(e['id'])
        for m in e['media']:
            for need in (m['master'],):
                if not os.path.exists(rel(*need.split('/'))): errs.append('missing ' + need)
            for w in m.get('srcset', []):
                if not os.path.exists(rel('media', 'web', f'{m["id"]}-{w}.webp')): errs.append('missing web ' + m['id'])
        if not os.path.exists(rel('g', e['id'], 'index.html')) and not e.get('hidden'): errs.append('missing page ' + e['id'])
        if os.path.exists(rel('g', e['id'], 'index.html')):
            t = open(rel('g', e['id'], 'index.html')).read()
            for k in ('og:title', 'og:description', 'og:image', 'og:url', 'rel="canonical"'):
                if k not in t: errs.append(f'{e["id"]} missing {k}')
    for c in d['collections']:
        if not os.path.exists(rel('c', c['id'], 'index.html')): errs.append('missing collection page ' + c['id'])
    for p in open(DATA).read().count('\u2014') and ['em dash in manifest'] or []: errs.append(p)
    if errs:
        print('\n'.join(errs)); sys.exit(1)
    if not quiet: print('valid')

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:48] or 'item'

def cmd_add(a):
    d = load(); cfg = d['site']
    hashes = {m['hash']: e['id'] for e in d['entries'] for m in e['media'] if m.get('hash')}
    today = a.published or datetime.date.today().isoformat()
    base_id = slug(a.id or a.title or os.path.splitext(os.path.basename(a.files[0]))[0])
    groups = [a.files] if a.group else [[f] for f in a.files]
    added = []
    for gi, files in enumerate(groups):
        eid = base_id if len(groups) == 1 else f'{base_id}-{gi + 1}'
        while any(e['id'] == eid for e in d['entries']): eid += '-x'
        media = []
        for f in files:
            ext = os.path.splitext(f)[1].lower()
            if ext not in IMG_EXT + VIDEO_EXT:
                print('skip (unsupported format):', f); continue
            h = sha(f)
            if h in hashes:
                print('skip (exact duplicate of %s): %s' % (hashes[h], f)); continue
            try:
                if ext in IMG_EXT: Image.open(f).verify()
                else: sh(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])
            except Exception as ex:
                print('skip (cannot read):', f, ex); continue
            mid = f'{eid}-{len(media) + 1}'
            odir = rel('content', 'originals'); os.makedirs(odir, exist_ok=True)
            dest = os.path.join(odir, mid + ext)
            shutil.copyfile(f, dest)                        # original preserved untouched
            master = dest
            if ext == '.heic' or ext == '.png':
                master = rel('content', 'masters', mid + '.jpg')
                ImageOps.exif_transpose(Image.open(f)).convert('RGB').save(master, quality=95)
            media.append({'id': mid, 'type': 'video' if ext in VIDEO_EXT else 'photo',
                          'original': 'content/originals/' + os.path.basename(dest),
                          'master': os.path.relpath(master, SITE).replace(os.sep, '/'), 'hash': h,
                          'alt': a.alt or a.title or ''})
            hashes[h] = eid
        if not media: continue
        entry = {'id': eid, 'title': a.title or ('Update' if not a.category else CATS.get(a.category, 'Update')),
                 'category': a.category, 'collection': a.collection, 'description': a.description or '',
                 'publishedAt': today, 'capturedLabel': a.captured or '', 'historical': bool(a.historical),
                 'kind': 'video' if all(m['type'] == 'video' for m in media) else ('mixed' if any(m['type'] == 'video' for m in media) else 'photo'),
                 'media': media}
        if a.status: entry['status'] = a.status
        d['entries'].append(entry); added.append(eid)
        if a.feature: d['site']['featuredId'] = eid
    save(d)
    cmd_build()
    print('added:', ', '.join(added) or 'nothing')

def cmd_move(a):
    d = load(); e = next((x for x in d['entries'] if x['id'] == a.id), None)
    if not e: sys.exit('no such id')
    if a.category: e['category'] = a.category
    if a.status: e['status'] = a.status
    if a.collection is not None: e['collection'] = a.collection
    save(d); cmd_build(); print('moved', a.id, '(permalink unchanged)')

def cmd_flag(a, key, val):
    d = load(); e = next((x for x in d['entries'] if x['id'] == a.id), None)
    if not e: sys.exit('no such id')
    e[key] = val; save(d); cmd_build()

def main():
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd')
    b = sp.add_parser('build'); b.add_argument('--force', action='store_true')
    ad = sp.add_parser('add'); ad.add_argument('files', nargs='+')
    for k in ('title', 'category', 'description', 'collection', 'published', 'captured', 'status', 'id', 'alt'): ad.add_argument('--' + k)
    ad.add_argument('--feature', action='store_true'); ad.add_argument('--group', action='store_true'); ad.add_argument('--historical', action='store_true')
    mv = sp.add_parser('move'); mv.add_argument('id'); mv.add_argument('--category'); mv.add_argument('--status'); mv.add_argument('--collection')
    for k in ('hide', 'unhide', 'feature'): s = sp.add_parser(k); s.add_argument('id')
    sp.add_parser('unfeature'); sp.add_parser('validate')
    a = ap.parse_args()
    if a.cmd == 'build': cmd_build(a.force)
    elif a.cmd == 'add':
        if not a.category: sys.exit('--category is required: ' + ', '.join(CATS))
        if a.category not in CATS: sys.exit('category must be one of: ' + ', '.join(CATS))
        cmd_add(a)
    elif a.cmd == 'move': cmd_move(a)
    elif a.cmd == 'hide': cmd_flag(a, 'hidden', True)
    elif a.cmd == 'unhide': cmd_flag(a, 'hidden', False)
    elif a.cmd == 'feature':
        d = load(); d['site']['featuredId'] = a.id; save(d); cmd_build()
    elif a.cmd == 'unfeature':
        d = load(); d['site'].pop('featuredId', None); save(d); cmd_build()
    elif a.cmd == 'validate': cmd_validate()
    else: ap.print_help()

if __name__ == '__main__':
    main()
