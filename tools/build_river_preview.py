#!/usr/bin/env python3
"""Build the live homepage (index.html) and the river preview (/preview/river/) from tools/homepage_source.html.

Everything on the page (content, pricing, forms, chat, demos, scripts) comes from index.html unchanged.
This only adds: the 3D canvas, the open-river stops between sections, the preview stylesheet and script,
and (preview copy only) a noindex tag. Edit tools/homepage_source.html, never index.html, then run:
  python3 tools/build_river_preview.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
NEXT = '--next' in sys.argv   # new pricing (Agreement 3.0) preview: tools/homepage_source.next.html -> /preview/pricing/ only
src = (ROOT / 'tools' / ('homepage_source.next.html' if NEXT else 'homepage_source.html')).read_text()
out = src

def must(old, new, count=1):
    global out
    n = out.count(old)
    if n != count:
        sys.exit(f'build_river_preview: expected {count} of {old[:60]!r}, found {n}')
    out = out.replace(old, new)

out = out.replace("frame-src 'none'", "frame-src 'self'")
# head: noindex, preview stylesheet
must('</head>', '<!--RV-NOINDEX-->\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Playfair+Display:ital,wght@1,500;1,600&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">\n<link rel="stylesheet" href="/preview/river/river.css">\n</head>')

# canvas + controls right after <body ...>
body = re.search(r'<body[^>]*>', out)
if not body:
    sys.exit('build_river_preview: no <body>')
ctl = ('\n<canvas id="rvCanvas" aria-hidden="true"></canvas><div class="rv-veil" aria-hidden="true"></div>\n'
       '<div class="rv-ctl" role="group" aria-label="Page shortcuts">'
       
       '<a class="rv-skip" href="#contact">Contact</a>'
       '<button type="button" id="rvToggle">Turn off 3D</button></div>\n')
out = out[:body.end()] + ctl + out[body.end():]

ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CIRC = '<span class="rvx-circ">' + ARROW + '</span>'
CHECK = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
def ico(d, w=18): return f'<svg width="{w}" height="{w}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
I = {
 'star': ico('<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/>'),
 'shield': ico('<path d="M12 3l8 3v6c0 5-3.5 8.4-8 9.8C7.5 20.4 4 17 4 12V6z"/>'),
 'rocket': ico('<path d="M5 15c-1.5 1.5-2 4.5-2 4.5s3-.5 4.5-2M14 6l4 4M9.5 14.5l-3-3C9 5 15 3 21 3c0 6-2 12-8.5 14.5z"/>'),
 'play': ico('<path d="M7 5l12 7-12 7z"/>'),
 'fork': ico('<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-2 6 0 8v10"/>'),
 'beer': ico('<path d="M5 8h10v12H5zM15 11h3v6h-3M5 8a3 3 0 013-3 3 3 0 015 0 2 2 0 012 3"/>'),
 'tools': ico('<path d="M14 6l4 4-9 9H5v-4zM4 4l6 6M15 3l6 6"/>'),
 'glass': ico('<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>'),
 'cube': ico('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
 'hat': ico('<path d="M7 18h10v3H7zM6 14a4 4 0 01-1-7.5A4.5 4.5 0 0112 4a4.5 4.5 0 017 2.5 4 4 0 01-2 7.5v4H7z"/>'),
 'code': ico('<path d="M9 8l-4 4 4 4M15 8l4 4-4 4M13 6l-2 12"/>'),
 'leaf': ico('<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l8-8"/>', 26),
 'bigstar': '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fbbf24" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
 'layers': ico('<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>', 26),
}
WAVE = ('<svg class="rvx-wave" viewBox="0 0 120 60" aria-hidden="true"><path d="M4 30c20-14 40-14 58 0s38 14 54 0" fill="none" stroke="#e7d3b0" stroke-width="7" stroke-linecap="round"/>'
        '<path d="M4 41c20-14 40-14 58 0s38 14 54 0" fill="none" stroke="#60a5fa" stroke-width="7" stroke-linecap="round"/>'
        '<path d="M4 52c20-14 40-14 58 0s38 14 54 0" fill="none" stroke="#1d4ed8" stroke-width="7" stroke-linecap="round"/></svg>')
LOGO = '<a class="rvx-logo" href="#top" aria-label="Riverbend Web Co. home"><svg class="rw" viewBox="0 0 1115 562" aria-hidden="true"><use href="#rw-dark"/></svg><span>Riverbend Web Co.<small>Dubuque, Iowa</small></span></a>'
NAV = ('<header class="rvx-nav"><div class="rvx-nav-in">' + LOGO + '<nav aria-label="Main"><a href="#demos">Demo Styles</a><a href="#pricing">Pricing</a><a href="#reviews">Reviews</a>'
  '</nav><a class="rvx-navbtn" href="#contact">Get a Free Web Preview</a></div></header>\n')
UNS = lambda i: f'https://images.unsplash.com/photo-{i}?auto=format&fit=crop&w=700&q=70'
# Device mockups: every screen is a headless-Chrome capture at the device's real viewport
# (tools/capture_device_shots.py): MacBook Pro 14" 1512x982, iPhone 15 393x798 under a 54pt status bar.
def sbsvg():
    return ('<svg viewBox="0 0 393 54" aria-hidden="true"><rect x="133.5" y="11" width="126" height="37" rx="18.5" fill="#000"/>'
            '<text x="64" y="34" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif" font-size="17" font-weight="600" fill="currentColor">9:41</text>'
            '<g fill="currentColor"><rect x="285" y="28" width="3.2" height="6" rx="1"/><rect x="290.5" y="25.5" width="3.2" height="8.5" rx="1"/><rect x="296" y="23" width="3.2" height="11" rx="1"/><rect x="301.5" y="20.5" width="3.2" height="13.5" rx="1"/>'
            '<path d="M318 27.5a9 9 0 0113 0l-1.8 1.9a6.4 6.4 0 00-9.4 0zM321 31a5 5 0 017 0l-3.5 3.7z"/>'
            '<rect x="337" y="21" width="24" height="12" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".45"/><rect x="339" y="23" width="20" height="8" rx="2" /></g></svg>')
FRAME = '<img class="dv-frame" src="/preview/river/devices/macbook-frame.png" alt="" aria-hidden="true" width="1208" height="700">'
def mbp(img, alt, keys=False):
    # official MacBook frame image (transparent screen opening 935 x 586); the capture sits behind it
    return (f'<span class="dv-mbp"><span class="dv-scr"><img src="{img}" alt="{alt}" width="1440" height="902" decoding="async"></span>{FRAME}</span>')
def iph(img, alt, sb='#000', fg='#fff'):
    return (f'<span class="dv-iph" style="--sb:{sb};--fg:{fg}"><span class="dv-iscr"><span class="dv-sb">{sbsvg()}</span><span class="dv-pg"><img src="{img}" alt="{alt}" width="786" height="1596" decoding="async"></span></span></span>')
def mac(img, alt, live=''):
    return mbp(img, alt)
def demo(name, label, icon, img, href):
    return f'<a class="rvx-lap" href="{href}">{mac(img, name + " demo website")}<b>{I[icon]}{label}</b></a>'
def site(mark, icon, label, href, img=''):
    return f'<a class="rvx-lap" href="{href}" target="_blank" rel="noopener">{mac(img, label + " website")}<b>{I[icon]}{label}</b></a>'
def _card(t):
    # the hero pricing reads the $0-down price and the one-line description from the pricing cards in the source
    m = re.search(r'data-tier="%s".*?<p class="sub">(.*?)</p>.*?<div class="pz-z"><div class="price"><span class="big">\$([\d,]+)</span>' % t, src, flags=re.S)
    if not m:
        sys.exit('build_river_preview: pricing card not found: ' + t)
    return m.group(1), m.group(2)
def tier(icon, name, text, price, pop=False):
    text, price = _card(name.lower())
    tag = 'Recommended' if 'Recommended</span>' in src else 'Most popular'
    return (f'<a class="rvx-tier{" pop" if pop else ""}" href="#pricing">{"<i>" + tag + "</i>" if pop else ""}<span class="rvx-ti">{I[icon]}</span><b>{name}</b><small>{text}</small>'
            f'<strong>${price}<span>/mo</span></strong></a>')
SHIELD = ('<svg class="rvx-shield" viewBox="0 0 120 140" aria-hidden="true"><defs><linearGradient id="rvsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>'
          '<path d="M60 6l46 16v38c0 33-20 58-46 72C34 118 14 93 14 60V22z" fill="rgba(37,99,235,.22)" stroke="url(#rvsg)" stroke-width="4"/>'
          '<path d="M60 18l34 12v30c0 25-15 44-34 55C41 104 26 85 26 60V30z" fill="none" stroke="rgba(147,197,253,.45)" stroke-width="2"/>'
          '<rect x="42" y="64" width="36" height="30" rx="5" fill="#bfdbfe"/><path d="M48 64V54a12 12 0 0124 0v10" fill="none" stroke="#bfdbfe" stroke-width="5"/><circle cx="60" cy="77" r="4" fill="#1d4ed8"/><rect x="58" y="78" width="4" height="9" rx="2" fill="#1d4ed8"/></svg>')
RACKS = '<span class="rvx-racks" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'

import json
def _top_color(webp):
    """Colour of the top row of a phone capture, so the status bar matches the site like iOS does."""
    try:
        from PIL import Image
        im = Image.open(ROOT / webp.lstrip('/')).convert('RGB'); w, h = im.size
        px = [im.getpixel((x, 2)) for x in range(8, w, max(1, w // 24))]
        c = tuple(sum(p[i] for p in px) // len(px) for i in range(3))
    except Exception:
        c = (0, 0, 0)
    lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2])
    return '#%02x%02x%02x' % c, ('#0b0f17' if lum > 150 else '#ffffff')
ITEMS = [
 ('Cypher', 'Client site', '/preview/river/devices/cypher.webp', 'https://cypher-llc.com/', True),
 ('G.H.O.S.T.', 'Client site', '/preview/river/devices/ghost.webp', 'https://ghostplatform.ai/', True),
 ('C.O.S.M.O', 'Client site', '/preview/river/devices/cosmo.webp', 'https://cosmoplatform.ai/', True),
 ('Chef Nerd AI', 'Client site', '/preview/river/devices/chefnerd.webp', 'https://chefnerdai.com/', True),
 ('TinyAppCode', 'Client site', '/preview/river/devices/tinyapp.webp', 'https://tinyappcode.com/', True),
 ('Restaurant', 'Demo style', '/preview/river/devices/s-restaurant.webp', '/demo/?d=sample-restaurant', False),
 ('Pub', 'Demo style', '/preview/river/devices/s-bar.webp', '/demo/?d=sample-bar', False),
 ('Contractor', 'Demo style', '/preview/river/devices/s-trade.webp', '/demo/?d=sample-trade', False),
 ('Auto Repair', 'Demo style', '/preview/river/devices/s-auto.webp', '/demo/?d=sample-auto', False)]
def full(u): return u if u.startswith('http') else 'https://riverbendwebco.com' + u
def _m(img): return img.replace('.webp', '-m.webp')
DATA = json.dumps([{'n': n, 'k': k, 'img': img, 'href': h, 'ext': e, 'phone': _m(img), 'sb': _top_color(_m(img))[0], 'fg': _top_color(_m(img))[1]} for n, k, img, h, e in ITEMS]).replace("'", '&#39;')
def tab(i, n): return '<button type="button" data-i="%d"%s>%s</button>' % (i, ' class="on"' if i == 0 else '', n)
STAGE = ('<div class="rvx-stage" data-items=\'' + DATA + '\'>'
  '<a class="rvx-devwrap" href="https://cypher-llc.com/" target="_blank" rel="noopener" aria-label="Open Cypher">'
  + mbp('/preview/river/devices/cypher.webp', 'Cypher website on a MacBook') + iph('/preview/river/devices/cypher-m.webp', 'Cypher website on an iPhone', *_top_color('/preview/river/devices/cypher-m.webp')) + '</a>'
  '<div class="rvx-arrows"><button type="button" class="prev" aria-label="Previous site">' + ARROW + '</button><button type="button" class="next" aria-label="Next site">' + ARROW + '</button></div></div>')
HERO = ('<section class="hero hx rvh rvx" aria-labelledby="rvhTitle"><div class="rvx-in">'
  '<div class="rvx-copy"><p class="rvx-brand">Riverbend Web Co.</p><h1 id="rvhTitle">Websites that bring you <em>customers.</em></h1>'
  '<p class="rvx-sub">Custom websites for small businesses and companies.</p>'
  f'<p class="rvx-trust"><span>{I["star"]}Veteran-Owned</span><span>{I["shield"]}Built by Cybersecurity Experts</span></p>'
  f'<div class="rvx-ctas"><a href="#contact" class="rvx-btn gold">Get a Free Web Preview {ARROW}</a><a href="#demos" class="rvx-btn line">{I["play"]}See Live Demo Styles</a></div></div>'
  + STAGE +
  f'<a class="rvx-sec" href="#why-us">{SHIELD}<span class="rvx-sectx"><b>Cybersecurity <em>Built In</em></b><small>Security is part of every build: hardened, monitored and fast.</small>'
  f'</span></span></span></a>'
  f'<div class="rvx-panel rvx-price"><a class="rvx-ph" href="#pricing"><span><b>Simple, Transparent <em>Pricing</em></b><small>Professional websites with flexible packages. $0 down.</small></span></a><div class="rvx-tiers">'
  + tier('leaf', 'Starter', 'Everything you need to get your business online.', 109) + tier('bigstar', 'Custom', 'Built for businesses ready to grow.', 179, True)
  + tier('layers', 'Premium', 'Our highest level of service, support, and optimization.', 349) + '</div></div>'
  '</div></section>\n')

a = out.index('<section class="hero hx">'); b = out.index('<section class="reviews" id="reviews"')
out = out[:a] + HERO + out[b:]
hdr = out.index('<header class="nav">')
out = out[:hdr] + NAV + out[hdr:]

def stop(p, sid, inner, cls='rv-stop'):
    return f'<div class="{cls}" data-rv="{p}" data-id="{sid}">{inner}</div>\n'
def gtier(name, price, pop=False):
    return (f'<a class="rvx-gtier{" pop" if pop else ""}" href="#pricing">{"<i>Most Popular</i>" if pop else ""}<b>{name}</b><strong>${price}<span>/mo</span></strong><span class="rvx-garrow">{ARROW}</span></a>')

pass  # no empty river spacer under the hero
must('<section class="mac-scroll" id="showcase"', stop(0.22, 'devices', '<div class="rv-work"><div class="rv-cap left"><h2 class="rvx-glow">Our Work</h2><p class="rvx-gsub">Real websites. Real results.</p><a class="rv-link" href="#work">See all our work ' + ARROW + '</a></div>'
     + '<div class="rv-devs">' + mbp('/preview/river/devices/ghost.webp', 'G.H.O.S.T. website on a MacBook Pro')
     + iph('/preview/river/devices/tinyapp-m.webp', 'TinyAppCode website on an iPhone', *_top_color('/preview/river/devices/tinyapp-m.webp')) + '</div></div>', 'rv-stop tall') + '<section class="mac-scroll" id="showcase"')
must('<section class="section band-dark wu" id="why-us"', '<section class="section band-dark wu" id="why-us"')
must('<section class="section pay-zero" id="pricing"', '<section class="section pay-zero" id="pricing"')
must('<section class="section contact" id="contact"', stop(0.96, 'horizon', '<div class="rv-cap"><h2 class="rvx-serif">Your Business.<br>Your Vision.<br>Our Expertise.</h2><a href="#contact" class="rvx-btn glowline">Start Your Project ' + ARROW + '</a></div>', 'rv-stop tall') + '<section class="section contact" id="contact"')

# script + 3D toggle
must('</body>', '''<script>
(function(){var b=document.getElementById('rvToggle');if(!b)return;var off=false;try{off=localStorage.getItem('rv3d')==='off'}catch(e){}
b.textContent=off?'Turn on 3D':'Turn off 3D';var c=b.parentNode,t=function(){c.classList.toggle('hide',scrollY<innerHeight*0.7);document.documentElement.classList.toggle('rv-scrolled',scrollY>40)};addEventListener('scroll',t,{passive:true});t();b.addEventListener('click',function(){try{localStorage.setItem('rv3d',off?'on':'off')}catch(e){}location.reload();});})();
</script>
<script>
(function(){var secs=[].slice.call(document.querySelectorAll('main>section:not(.hero)'));var root=document.documentElement;var t=0;
function chk(){t=0;var mid=innerHeight/2,on=false;for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<mid-80&&r.bottom>mid+80){on=true;break;}}root.classList.toggle('rv-reading',on);}
addEventListener('scroll',function(){if(!t)t=requestAnimationFrame(chk);},{passive:true});addEventListener('resize',chk);chk();})();
</script>
<script>
(function(){var st=document.querySelector('.rvx-stage');if(!st)return;var it=JSON.parse(st.dataset.items),i=0,user=false,timer;
var lap=st.querySelector('.dv-scr img'),ph=st.querySelector('.dv-iscr img'),phn=st.querySelector('.dv-iph'),link=st.querySelector('.rvx-devwrap'),pv=st.querySelector('.rvx-arrows .prev'),nx=st.querySelector('.rvx-arrows .next');
var pre={};it.forEach(function(d){[d.img,d.phone].forEach(function(u){var m=new Image();m.src=u;pre[u]=m;});});function swap(el,u){var m=pre[u];(m.decode?m.decode():Promise.resolve()).then(function(){el.src=u;},function(){el.src=u;});}
function show(n){i=n;var d=it[n];st.classList.add('has-phone');phn.style.setProperty('--sb',d.sb);phn.style.setProperty('--fg',d.fg);
 swap(lap,d.img);lap.alt=d.n+' website on a MacBook';swap(ph,d.phone);ph.alt=d.n+' website on an iPhone';
 link.href=d.href;link.target=d.ext?'_blank':'';link.setAttribute('aria-label','Open '+d.n);
 }
pv.addEventListener('click',function(){user=true;clearInterval(timer);show((i+it.length-1)%it.length);});nx.addEventListener('click',function(){user=true;clearInterval(timer);show((i+1)%it.length);});
show(0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(function(){if(!user&&!document.hidden)show((i+1)%it.length);},2800);})();
</script>
<script type="module" src="/preview/river/river.js"></script>
</body>''')


# ---- #showcase: replace the three HTML-built fake screens with real captures at device size ----
def _block(html, start_pat, tag='div'):
    """Return (start, end) of the element that begins at start_pat, matching nested <tag>."""
    st = html.index(start_pat); depth = 0
    for m in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', html[st:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return st, st + m.end()
    raise SystemExit('unbalanced ' + start_pat)
SHOW = [('/preview/river/devices/s-bar.webp', 'Pub & Sports Bar demo website'), ('/preview/river/devices/s-restaurant.webp', 'Lounge & Eatery demo website'), ('/preview/river/devices/s-trade.webp', 'Service & Trade demo website')]
a, b = _block(out, '<div class="mac-tabs"'); out = out[:a] + out[b:]   # no category pills over scrolling content
a, b = _block(out, '<div class="mb">')
out = out[:a] + '<div class="mb"><div class="mb-lid"><span class="dv-mbp"><span class="dv-scr">' + ''.join(
    f'<div class="mbs{" on" if i == 0 else ""}" data-s="{i}"><img src="{img}" alt="{alt}" width="1440" height="902" decoding="async"></div>' for i, (img, alt) in enumerate(SHOW)) + '</span>' + FRAME + '</span></div></div>' + out[b:]
a, b = _block(out, '<div class="mp-screen">')
out = out[:a] + '<div class="mp-screen">' + ''.join(
    f'<div class="mps{" on" if i == 0 else ""}" data-s="{i}"><span class="mp-sbs" style="--sb:{_top_color(img.replace(".webp", "-m.webp"))[0]};--fg:{_top_color(img.replace(".webp", "-m.webp"))[1]}">{sbsvg()}</span><img src="{img.replace(".webp", "-m.webp")}" alt="" width="786" height="1596" decoding="async"></div>' for i, (img, alt) in enumerate(SHOW)) + '</div>' + out[b:]

# ---- compress: one hook, proof, how it works, one call to action. Pricing lives in the hero only. ----
def _drop(html, pat, tag='section'):
    a, b = _block(html, pat, tag)
    return html[:a] + html[b:]
for _pat in ['<section class="section bg-soft" id="how"', '<section class="section band-dark wu" id="why-us"', '<section class="section bg-soft" id="compare"',
             '<section class="own-work"',
             '<section class="section owners" id="owners"', '<section class="section" id="local"']:
    out = _drop(out, _pat)
a, b = _block(out, '<div class="rv-stop tall" data-rv="0.22" data-id="devices">')
out = out[:a] + out[b:]
for _id in ('owners', 'local', 'compare', 'why-us', 'how'):
    out = out.replace(f'href="#{_id}"', 'href="#contact"')

out = out.replace('<h2>What Missing a Website Costs You</h2>', '<h2>Customers search before they visit. Be the one they find.</h2>')

a, b = _block(out, '<div class="rv-stop tall" data-rv="0.96" data-id="horizon">')
out = out[:a] + out[b:]
# showcase: no pinned scroll space. Arrows and a slow autoplay flip the laptop and phone together.
must("const sec=$('#showcase'); if(!sec) return;", "const sec=null; if(!sec) return;")
out = out.replace('<div class="mac-progress"', '<div class="rvx-arrows mac-arrows"><button type="button" class="prev" aria-label="Previous">' + ARROW + '</button><button type="button" class="next" aria-label="Next">' + ARROW + '</button></div><div class="mac-progress"', 1)
must('<script type="module" src="/preview/river/river.js"></script>', """<script>
(function(){var sec=document.getElementById('showcase');if(!sec)return;var scr=[].slice.call(sec.querySelectorAll('.mbs')),ph=[].slice.call(sec.querySelectorAll('.mps')),dots=[].slice.call(sec.querySelectorAll('.mac-progress i')),i=0,t;
function go(n){i=(n+scr.length)%scr.length;[scr,ph,dots].forEach(function(l){l.forEach(function(e,k){e.classList.toggle('on',k===i);});});}
function stop(){clearInterval(t);}
sec.querySelector('.mac-arrows .prev').addEventListener('click',function(){stop();go(i-1);});sec.querySelector('.mac-arrows .next').addEventListener('click',function(){stop();go(i+1);});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t=setInterval(function(){if(!document.hidden)go(i+1);},5000);go(0);})();
</script>
<script type="module" src="/preview/river/river.js"></script>""")

# ---- Our work: every client site in the real MacBook frame, arrows, small names under the carousel ----
D = '/preview/river/devices/'
WORK = [('Cypher', 'cypher', 'https://cypher-llc.com/'), ('G.H.O.S.T.', 'ghost', 'https://ghostplatform.ai/'), ('C.O.S.M.O', 'cosmo', 'https://cosmoplatform.ai/'),
        ('Chef Nerd AI', 'chefnerd', 'https://chefnerdai.com/'), ('TinyAppCode', 'tinyapp', 'https://tinyappcode.com/')]
_wd = json.dumps([{'n': n, 'img': D + k + '.webp', 'phone': D + k + '-m.webp', 'href': h, 'sb': _top_color(D + k + '-m.webp')[0], 'fg': _top_color(D + k + '-m.webp')[1]} for n, k, h in WORK]).replace("'", '&#39;')
WORK_HTML = ('<section class="work rvwork" id="work" aria-label="Our work"><div class="wrap"><h2 class="rvw-title">Our Work</h2>'
  '<div class="rvw-stage" data-items=\'' + _wd + '\'><a class="rvw-dev" href="https://cypher-llc.com/" target="_blank" rel="noopener" aria-label="Open Cypher">'
  + mbp(D + 'cypher.webp', 'Cypher website on a MacBook') + iph(D + 'cypher-m.webp', 'Cypher website on an iPhone', *_top_color(D + 'cypher-m.webp')) + '</a>'
  '<div class="rvx-arrows rvw-arrows"><button type="button" class="prev" aria-label="Previous site">' + ARROW + '</button><button type="button" class="next" aria-label="Next site">' + ARROW + '</button></div>'
  '<div class="rvw-names">' + ''.join('<button type="button" data-i="%d"%s>%s</button>' % (i, ' class="on"' if i == 0 else '', n) for i, (n, k, h) in enumerate(WORK)) + '</div>'
  '<a class="rvw-visit" href="https://cypher-llc.com/" target="_blank" rel="noopener"><span>Visit Cypher</span>' + ARROW + '</a></div></div></section>')
a, b = _block(out, '<section class="work" id="work"', 'section')
out = out[:a] + WORK_HTML + out[b:]
must('<script type="module" src="/preview/river/river.js"></script>', """<script>
(function(){var st=document.querySelector('.rvw-stage');if(!st)return;var it=JSON.parse(st.dataset.items),i=0,t;
var lap=st.querySelector('.dv-scr img'),ph=st.querySelector('.dv-pg img'),phn=st.querySelector('.dv-iph'),dev=st.querySelector('.rvw-dev'),vis=st.querySelector('.rvw-visit'),nm=[].slice.call(st.querySelectorAll('.rvw-names button'));
var pre={};it.forEach(function(d){[d.img,d.phone].forEach(function(u){var m=new Image();m.src=u;pre[u]=m;});});
function swap(el,u){var m=pre[u];(m.decode?m.decode():Promise.resolve()).then(function(){el.src=u;},function(){el.src=u;});}
function go(n){i=(n+it.length)%it.length;var d=it[i];swap(lap,d.img);swap(ph,d.phone);lap.alt=d.n+' website on a MacBook';ph.alt=d.n+' website on an iPhone';
 phn.style.setProperty('--sb',d.sb);phn.style.setProperty('--fg',d.fg);dev.href=d.href;dev.setAttribute('aria-label','Open '+d.n);vis.href=d.href;vis.querySelector('span').textContent='Visit '+d.n;
 nm.forEach(function(b,k){b.classList.toggle('on',k===i);});}
function user(n){clearInterval(t);go(n);}
st.querySelector('.rvw-arrows .prev').addEventListener('click',function(){user(i-1);});st.querySelector('.rvw-arrows .next').addEventListener('click',function(){user(i+1);});
nm.forEach(function(b,k){b.addEventListener('click',function(){user(k);});});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)t=setInterval(function(){if(!document.hidden)go(i+1);},5000);})();
</script>
<script type="module" src="/preview/river/river.js"></script>""")
# pricing: one section, no repeated marketing block under it
a, b = _block(out, '<div class="pr-custom')
out = out[:a] + out[b:]

# "These are just starting points" banner under Demo Styles: removed (Kruz, Dec 7 2026)
_i = out.find('<div class="demo-custom')
if _i < 0:
    sys.exit('build_river_preview: no demo-custom banner')
_d = 0
for _m in re.finditer(r'<(/?)div\b[^>]*>', out[_i:]):
    _d += -1 if _m.group(1) else 1
    if _d == 0:
        out = out[:_i] + out[_i + _m.end():]
        break
# Pricing: the "$0 Down / Pay Upfront" explanation sits above the plan cards (Kruz, Dec 7 2026)
_a = out.find('<div class="pr-terms')
if _a < 0 or out.find('<div class="pz-toggle"') < 0:
    sys.exit('build_river_preview: pricing terms or toggle not found')
_d = 0
for _m in re.finditer(r'<(/?)div\b[^>]*>', out[_a:]):
    _d += -1 if _m.group(1) else 1
    if _d == 0:
        _blk = out[_a:_a + _m.end()].replace('pr-terms reveal', 'pr-terms', 1); out = out[:_a] + out[_a + _m.end():]
        break
_t = out.find('<div class="pz-toggle"')
out = out[:_t] + _blk + '\n    ' + out[_t:]
GEN = '<!-- Generated by tools/build_river_preview.py from tools/homepage_source.html. Do not edit by hand. -->\n'
# ---- device carousels live in the hero only: drop the scroll showcase and the Our Work block ----
for _pat in ['<section class="mac-scroll" id="showcase"', '<section class="work rvwork" id="work"']:
    out = _drop(out, _pat)
out = out.replace('href="#showcase"', 'href="#demos"').replace('href="#work"', 'href="#demos"')

if NEXT:
    nd = ROOT / 'preview' / 'pricing'; nd.mkdir(exist_ok=True)
    (nd / 'index.html').write_text(GEN.replace('homepage_source.html', 'homepage_source.next.html (NEW PRICING PREVIEW)') + out.replace('<!--RV-NOINDEX-->', '<meta name="robots" content="noindex,nofollow">'))
    print('built preview/pricing/index.html (new pricing preview)', f'{len(out)//1024} KB')
    sys.exit(0)
dest = ROOT / 'preview' / 'river' / 'index.html'
dest.write_text(GEN + out.replace('<!--RV-NOINDEX-->', '<meta name="robots" content="noindex,nofollow">'))
# Since Dec 7, 2026 the live homepage (index.html) is the Vela design (tools/build_vela_preview.py).
# This full page (pricing cards, service agreement signing, chat, sample pop-ups) lives at /signup/.
live = ROOT / 'signup' / 'index.html'; live.parent.mkdir(exist_ok=True)
import sys as _s; _s.path.insert(0, str(ROOT / 'tools')); import gtm
live.write_text(GEN + gtm.add(out.replace('<!--RV-NOINDEX-->', '<meta name="robots" content="noindex,follow">')))
print('built', dest.relative_to(ROOT), 'and', live.relative_to(ROOT), f'{len(out)//1024} KB')
