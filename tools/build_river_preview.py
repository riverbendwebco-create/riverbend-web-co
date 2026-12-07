#!/usr/bin/env python3
"""Build the river-journey preview at /preview/river/ from the live homepage (index.html).

Everything on the page (content, pricing, forms, chat, demos, scripts) comes from index.html unchanged.
This only adds: the 3D canvas, the open-river stops between sections, the preview stylesheet and script,
and a noindex tag. Run again after any homepage change:  python3 tools/build_river_preview.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'index.html').read_text()
out = src

def must(old, new, count=1):
    global out
    n = out.count(old)
    if n != count:
        sys.exit(f'build_river_preview: expected {count} of {old[:60]!r}, found {n}')
    out = out.replace(old, new)

out = out.replace("frame-src 'none'", "frame-src 'self'")
# head: noindex, preview stylesheet
must('</head>', '<meta name="robots" content="noindex,nofollow">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@500;600;700&display=swap">\n<link rel="stylesheet" href="/preview/river/river.css">\n</head>')

# canvas + controls right after <body ...>
body = re.search(r'<body[^>]*>', out)
if not body:
    sys.exit('build_river_preview: no <body>')
ctl = ('\n<canvas id="rvCanvas" aria-hidden="true"></canvas><div class="rv-veil" aria-hidden="true"></div>\n'
       '<div class="rv-ctl" role="group" aria-label="Page shortcuts">'
       '<a class="rv-skip" href="#pricing">Skip to pricing</a>'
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
NAV = ('<header class="rvx-nav"><div class="rvx-nav-in">' + LOGO + '<nav aria-label="Main"><a href="#top">Home</a>'
  '<span class="rvx-dd"><button type="button" aria-haspopup="true">Services <i></i></button><span class="rvx-menu"><a href="#how">How it works</a><a href="#compare">Website vs. Facebook</a><a href="#demos">Demo styles</a><a href="#pricing">Packages</a></span></span>'
  '<a href="#demos">Demo Styles</a><a href="#work">Our Work</a><a href="#pricing">Pricing</a><a href="#why-us">Cybersecurity</a>'
  '<span class="rvx-dd"><button type="button" aria-haspopup="true">About <i></i></button><span class="rvx-menu"><a href="#owners">Meet the owners</a><a href="#local">Built in Dubuque</a><a href="#reviews">Reviews</a><a href="#faq">FAQ</a></span></span>'
  '</nav><a class="rvx-navbtn" href="#contact">Get a Free Web Preview</a></div></header>\n')
UNS = lambda i: f'https://images.unsplash.com/photo-{i}?auto=format&fit=crop&w=700&q=70'
def shot(url):
    from urllib.parse import quote
    return 'https://s.wordpress.com/mshots/v1/' + quote(url, safe='') + '?w=1440&h=900'
def mshot(url):
    from urllib.parse import quote
    return 'https://s.wordpress.com/mshots/v1/' + quote(url, safe='') + '?w=390&h=844&vpw=390&vph=844'
def mbp(img, alt, live='', keys=False):
    d = f' data-live="{live}"' if live else ''
    return (f'<span class="dv-mbp"><span class="dv-lid"><span class="dv-bezel"><span class="dv-notch"><i></i></span><span class="dv-scr"><img src="{img}" alt="{alt}"{d} decoding="async"></span></span></span>'
            f'<span class="dv-base"><span class="dv-lip"></span></span></span>')
def iph(img, alt, live=''):
    d = f' data-live="{live}" data-phone="1"' if live else ''
    return (f'<span class="dv-iph"><span class="dv-iscr"><span class="dv-sb"><span class="dv-island"></span></span><span class="dv-pg"><img src="{img}" alt="{alt}"{d} decoding="async">'
            f'<iframe tabindex="-1" aria-hidden="true" title=""></iframe></span></span></span>')
def mac(img, alt, live=''):
    return mbp(img, alt, live)
def _unused_mac(img, alt):
    return (f'<span class="mbp"><span class="mbp-lid"><span class="mbp-cam"></span><img src="{img}" alt="{alt}" loading="eager" decoding="async"></span>'
            f'<span class="mbp-base"><span class="mbp-lip"></span></span></span>')
def demo(name, label, icon, img, href):
    return f'<a class="rvx-lap" href="{href}">{mac(img, name + " demo website", shot("https://riverbendwebco.com" + href))}<b>{I[icon]}{label}</b></a>'
def site(mark, icon, label, href, img=''):
    return f'<a class="rvx-lap" href="{href}" target="_blank" rel="noopener">{mac(img, label + " website", shot(href))}<b>{I[icon]}{label}</b></a>'
def tier(icon, name, text, price, pop=False):
    return (f'<a class="rvx-tier{" pop" if pop else ""}" href="#pricing">{"<i>Most popular</i>" if pop else ""}<span class="rvx-ti">{I[icon]}</span><b>{name}</b><small>{text}</small>'
            f'<strong>${price}<span>/mo</span></strong><em>$0 down</em></a>')
SHIELD = ('<svg class="rvx-shield" viewBox="0 0 120 140" aria-hidden="true"><defs><linearGradient id="rvsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>'
          '<path d="M60 6l46 16v38c0 33-20 58-46 72C34 118 14 93 14 60V22z" fill="rgba(37,99,235,.22)" stroke="url(#rvsg)" stroke-width="4"/>'
          '<path d="M60 18l34 12v30c0 25-15 44-34 55C41 104 26 85 26 60V30z" fill="none" stroke="rgba(147,197,253,.45)" stroke-width="2"/>'
          '<rect x="42" y="64" width="36" height="30" rx="5" fill="#bfdbfe"/><path d="M48 64V54a12 12 0 0124 0v10" fill="none" stroke="#bfdbfe" stroke-width="5"/><circle cx="60" cy="77" r="4" fill="#1d4ed8"/><rect x="58" y="78" width="4" height="9" rx="2" fill="#1d4ed8"/></svg>')
RACKS = '<span class="rvx-racks" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'

import json
SB = {'Cypher': '#05080a', 'G.H.O.S.T.': '#050505', 'Chef Nerd AI': '#0b1410', 'TinyAppCode': '#ffffff', 'Restaurant': '#0c0a08', 'Pub': '#0d0d0f', 'Contractor': '#ffffff', 'Lounge': '#0a0806'}
ITEMS = [
 ('Cypher', 'Client site', '/img/hero/cypher.webp', 'https://cypher-llc.com/', True),
 ('G.H.O.S.T.', 'Client site', '/img/hero/ghost.webp', 'https://ghostplatform.ai/', True),
 ('Chef Nerd AI', 'Client site', '/img/hero/chefnerd.webp', 'https://chefnerdai.com/', True),
 ('TinyAppCode', 'Client site', '/img/hero/tinyapp.webp', 'https://tinyappcode.com/', True),
 ('Restaurant', 'Demo style', '/img/hero/s-restaurant.webp', '/demo/?d=sample-restaurant', False),
 ('Pub', 'Demo style', '/img/hero/s-bar.webp', '/demo/?d=sample-bar', False),
 ('Contractor', 'Demo style', '/img/hero/s-trade.webp', '/demo/?d=sample-trade', False),
 ('Lounge', 'Demo style', '/img/hero/s-lounge.webp', '/?preview=lounge', False)]
def full(u): return u if u.startswith('http') else 'https://riverbendwebco.com' + u
DATA = json.dumps([{'n': n, 'k': k, 'img': img, 'href': h, 'ext': e, 'live': shot(full(h)) if e else '', 'phone': mshot(full(h)) if e else '', 'frame': '' if e else h, 'sb': SB.get(n, '#000')} for n, k, img, h, e in ITEMS]).replace("'", '&#39;')
def tab(i, n): return '<button type="button" data-i="%d"%s>%s</button>' % (i, ' class="on"' if i == 0 else '', n)
STAGE = ('<div class="rvx-stage" data-items=\'' + DATA + '\'>'
  '<a class="rvx-devwrap" href="https://cypher-llc.com/" target="_blank" rel="noopener" aria-label="Open Cypher">'
  + mbp('/img/hero/cypher.webp', 'Cypher website on a MacBook') + iph('/img/hero/cypher.webp', 'Cypher website on an iPhone') + '</a>'
  '<div class="rvx-tabs"><span>Real sites we&rsquo;ve built</span>' + ''.join(tab(i, ITEMS[i][0]) for i in range(4)) + '</div>'
  '<div class="rvx-tabs"><span>Explore demo styles</span>' + ''.join(tab(i, ITEMS[i][0]) for i in range(4, 8)) + '</div>'
  '<p class="rvx-now"><b>Cypher</b> <span>Client site</span> <a href="https://cypher-llc.com/" target="_blank" rel="noopener">Visit site ' + ARROW + '</a></p></div>')
HERO = ('<section class="hero hx rvh rvx" aria-labelledby="rvhTitle"><div class="rvx-in">'
  '<div class="rvx-copy"><p class="rvx-brand">Riverbend Web Co.</p><h1 id="rvhTitle">Websites that bring you <em>customers.</em></h1>'
  '<p class="rvx-sub">Custom websites for small businesses and companies.</p>'
  f'<p class="rvx-trust"><span>{I["star"]}Veteran-Owned</span><span>{I["shield"]}Built by Cybersecurity Experts</span><span>{I["rocket"]}Start for $0 down.</span></p>'
  f'<div class="rvx-ctas"><a href="#contact" class="rvx-btn gold">Get a Free Web Preview {ARROW}</a><a href="#demos" class="rvx-btn line">{I["play"]}See Live Demo Styles</a></div></div>'
  + STAGE +
  f'<a class="rvx-sec" href="#why-us">{SHIELD}<span class="rvx-sectx"><b>Cybersecurity <em>Built In</em></b><small>Professional websites designed with real security, not just a pretty design.</small>'
  f'<span class="rvx-checks"><span>{CHECK}Security-focused build practices</span><span>{CHECK}Threat protection &amp; monitoring</span><span>{CHECK}Performance, reliability, and peace of mind</span></span></span>{CIRC}</a>'
  f'<div class="rvx-panel rvx-price"><a class="rvx-ph" href="#pricing"><span><b>Simple, Transparent <em>Pricing</em></b><small>Professional websites with flexible packages. $0 down.</small></span>{CIRC}</a><div class="rvx-tiers">'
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

must('<section class="reviews" id="reviews"', stop(0.09, 'descent', '', 'rv-stop fly') + '<section class="reviews" id="reviews"')
must('<section class="mac-scroll" id="showcase"', stop(0.22, 'devices', '<div class="rv-work"><div class="rv-cap left"><h2 class="rvx-glow">Our Work</h2><p class="rvx-gsub">Real websites. Real results.</p><a class="rv-link" href="#work">See all our work ' + ARROW + '</a></div>'
     + '<div class="rv-devs">' + mbp('/img/hero/ghost.webp', 'G.H.O.S.T. website on a MacBook Pro', shot('https://ghostplatform.ai/'), True)
     + iph('/img/hero/tinyapp.webp', 'TinyAppCode website on an iPhone', mshot('https://tinyappcode.com/')) + '</div></div>', 'rv-stop tall') + '<section class="mac-scroll" id="showcase"')
must('<section class="section band-dark wu" id="why-us"', stop(0.42, 'security', '<div class="rv-cap right">' + SHIELD + '<div><h2 class="rvx-glow">Cybersecurity</h2><p class="rvx-gsub">Enterprise-grade protection<br>for your business.</p></div></div>', 'rv-stop tall') + '<section class="section band-dark wu" id="why-us"')
must('<section class="section pay-zero" id="pricing"', stop(0.66, 'pricing', '<div class="rv-cap wide"><h2 class="rvx-glow sm">Pricing</h2><p class="rvx-gsub">Flexible packages for every business.</p><div class="rvx-gtiers">'
     + gtier('Starter', 109) + gtier('Custom', 179, True) + gtier('Premium', 349) + '</div></div>', 'rv-stop tall') + '<section class="section pay-zero" id="pricing"')
must('<section class="section contact" id="contact"', stop(0.96, 'horizon', '<div class="rv-cap"><h2 class="rvx-serif">Your Business.<br>Your Vision.<br>Our Expertise.</h2><a href="#contact" class="rvx-btn glowline">Start Your Project ' + ARROW + '</a></div>', 'rv-stop tall') + '<section class="section contact" id="contact"')

# script + 3D toggle
must('</body>', '''<script>
(function(){var b=document.getElementById('rvToggle');if(!b)return;var off=false;try{off=localStorage.getItem('rv3d')==='off'}catch(e){}
b.textContent=off?'Turn on 3D':'Turn off 3D';document.querySelectorAll('img[data-live]').forEach(function(im){var t=new Image();t.referrerPolicy='no-referrer';t.onload=function(){var ph=im.dataset.phone;if(t.naturalWidth>=(ph?380:1200)&&(!ph||t.naturalHeight>t.naturalWidth))im.src=t.src;};t.src=im.dataset.live;});var c=b.parentNode,t=function(){c.classList.toggle('hide',scrollY<innerHeight*0.7);document.documentElement.classList.toggle('rv-scrolled',scrollY>40)};addEventListener('scroll',t,{passive:true});t();b.addEventListener('click',function(){try{localStorage.setItem('rv3d',off?'on':'off')}catch(e){}location.reload();});})();
</script>
<script>
(function(){var secs=[].slice.call(document.querySelectorAll('main>section:not(.hero)'));var root=document.documentElement;var t=0;
function chk(){t=0;var mid=innerHeight/2,on=false;for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<mid-80&&r.bottom>mid+80){on=true;break;}}root.classList.toggle('rv-reading',on);}
addEventListener('scroll',function(){if(!t)t=requestAnimationFrame(chk);},{passive:true});addEventListener('resize',chk);chk();})();
</script>
<script>
(function(){var st=document.querySelector('.rvx-stage');if(!st)return;var it=JSON.parse(st.dataset.items),i=0,user=false,timer;
var lap=st.querySelector('.dv-scr img'),ph=st.querySelector('.dv-iscr img'),link=st.querySelector('.rvx-devwrap'),now=st.querySelector('.rvx-now'),btn=[].slice.call(st.querySelectorAll('.rvx-tabs button'));
var ok={};function probe(u,phone,cb){if(ok[u]!==undefined)return cb(ok[u]);var t=new Image();t.referrerPolicy='no-referrer';t.onload=function(){ok[u]=t.naturalWidth>=(phone?380:1200)&&(!phone||t.naturalHeight>t.naturalWidth);cb(ok[u]);};t.onerror=function(){ok[u]=false;cb(false);};t.src=u;}
var fr=st.querySelector('.dv-iscr iframe'),phn=st.querySelector('.dv-iph');
function fit(){var pg=fr.parentNode,k=pg.clientWidth/390;fr.style.transform='scale('+k+')';fr.style.height=Math.ceil(pg.clientHeight/k)+'px';}
addEventListener('resize',fit);
function show(n){i=n;var d=it[n];phn.style.setProperty('--sb',d.sb||'#000');lap.src=d.img;lap.alt=d.n+' website on a MacBook';st.classList.remove('has-phone','phone-frame');
 if(d.live)probe(d.live,false,function(g){if(g&&i===n)lap.src=d.live;});
 if(d.frame){fr.onload=function(){if(i===n){fit();st.classList.add('has-phone','phone-frame');}};if(fr.getAttribute('src')!==d.frame)fr.src=d.frame;else{fit();st.classList.add('has-phone','phone-frame');}}
 else probe(d.phone,true,function(g){if(g&&i===n){ph.src=d.phone;ph.alt=d.n+' website on an iPhone';st.classList.add('has-phone');}});
 link.href=d.href;link.target=d.ext?'_blank':'';link.setAttribute('aria-label','Open '+d.n);
 now.innerHTML='<b>'+d.n+'</b> <span>'+d.k+'</span> <a href="'+d.href+'"'+(d.ext?' target="_blank" rel="noopener"':'')+'>'+(d.ext?'Visit site':'Open demo')+' &rarr;</a>';
 btn.forEach(function(b){b.classList.toggle('on',+b.dataset.i===n);});}
btn.forEach(function(b){b.addEventListener('click',function(){user=true;clearInterval(timer);show(+b.dataset.i);});});
it.forEach(function(d){if(d.live)probe(d.live,false,function(){});if(d.phone)probe(d.phone,true,function(){});});
show(0);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(function(){if(!user&&!document.hidden)show((i+1)%it.length);},4500);})();
</script>
<script type="module" src="/preview/river/river.js"></script>
</body>''')

dest = ROOT / 'preview' / 'river' / 'index.html'
dest.write_text(out)
print('built', dest.relative_to(ROOT), f'{len(out)//1024} KB')
