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

# head: noindex, preview stylesheet
must('</head>', '<meta name="robots" content="noindex,nofollow">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">\n<link rel="stylesheet" href="/preview/river/river.css">\n</head>')

# canvas + controls right after <body ...>
body = re.search(r'<body[^>]*>', out)
if not body:
    sys.exit('build_river_preview: no <body>')
ctl = ('\n<canvas id="rvCanvas" aria-hidden="true"></canvas>\n'
       '<div class="rv-ctl" role="group" aria-label="Page shortcuts">'
       '<a class="rv-skip" href="#pricing">Skip to pricing</a>'
       '<a class="rv-skip" href="#contact">Contact</a>'
       '<button type="button" id="rvToggle">Turn off 3D</button></div>\n')
out = out[:body.end()] + ctl + out[body.end():]

ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CHECK = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
SHIELD = ('<svg class="rv-shield" viewBox="0 0 120 140" aria-hidden="true"><defs><linearGradient id="rvsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93c5fd"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>'
          '<path d="M60 6l46 16v38c0 33-20 58-46 72C34 118 14 93 14 60V22z" fill="rgba(37,99,235,.14)" stroke="url(#rvsg)" stroke-width="4"/>'
          '<rect x="42" y="64" width="36" height="30" rx="5" fill="none" stroke="#bfdbfe" stroke-width="4"/><path d="M48 64V54a12 12 0 0124 0v10" fill="none" stroke="#bfdbfe" stroke-width="4"/><circle cx="60" cy="79" r="4" fill="#bfdbfe"/></svg>')

def laptop(img, label, href, ext=False):
    t = ' target="_blank" rel="noopener"' if ext else ''
    return (f'<a class="rvh-lap" href="{href}"{t}><span class="rvh-scr"><img src="{img}" alt="" loading="eager" decoding="async"></span>'
            f'<span class="rvh-base"></span><b>{label}</b></a>')

def plan(name, price, tag, pop=False):
    badge = '<i>Most popular</i>' if pop else ''
    return (f'<a class="rvh-plan{" pop" if pop else ""}" href="#pricing">{badge}<b>{name}</b><small>{tag}</small>'
            f'<strong>${price}<span>/mo</span></strong><em>$0 down</em></a>')

HERO = ('<section class="hero hx rvh" aria-labelledby="rvhTitle"><div class="rvh-in">'
  '<div class="rvh-copy"><p class="rvh-brand">Riverbend Web Co.</p>'
  '<h1 id="rvhTitle">Websites that bring you <em>customers.</em></h1>'
  '<p class="rvh-lead">100% custom websites for small businesses and companies anywhere in the U.S. Designed, built and looked after for you.</p>'
  '<ul class="rvh-trust"><li>Veteran-owned</li><li>Built by cybersecurity experts</li><li>Start for $0 down</li></ul>'
  f'<div class="rvh-ctas"><a href="#contact" class="rvh-btn gold">Get a Free Web Preview {ARROW}</a><a href="#demos" class="rvh-btn ghost">See Live Demo Styles</a></div></div>'
  f'<div class="rvh-panel p-demos"><a class="rvh-ph" href="#demos"><span><b>Explore Demo Styles</b><small>See how your business could look online.</small></span>{ARROW}</a><div class="rvh-laps">'
  + laptop('/img/hero/s-restaurant.webp', 'Restaurant', '/demo/?d=sample-restaurant') + laptop('/img/hero/s-bar.webp', 'Bar &amp; Grill', '/demo/?d=sample-bar')
  + laptop('/img/hero/s-trade.webp', 'Contractor', '/demo/?d=sample-trade') + laptop('/img/hero/s-realtor.webp', 'Realtor', '/demo/?d=sample-realtor') + '</div></div>'
  f'<div class="rvh-panel p-work"><a class="rvh-ph" href="#work"><span><b>Real sites we&rsquo;ve built</b><small>Custom websites for real businesses and products.</small></span>{ARROW}</a><div class="rvh-laps">'
  + laptop('/img/hero/cypher.webp', 'Cypher', 'https://cypher-llc.com/', True) + laptop('/img/hero/ghost.webp', 'G.H.O.S.T.', 'https://ghostplatform.ai/', True)
  + laptop('/img/hero/chefnerd.webp', 'Chef Nerd AI', 'https://chefnerdai.com/', True) + laptop('/img/hero/tinyapp.webp', 'TinyAppCode', 'https://tinyappcode.com/', True) + '</div></div>'
  f'<a class="rvh-panel p-sec" href="#why-us">{SHIELD}<span class="rvh-sec"><b>Cybersecurity <em>Built In</em></b><small>Websites built by people who do cybersecurity for a living.</small>'
  f'<span class="rvh-checks"><span>{CHECK}SSL encryption on every site</span><span>{CHECK}Two-factor sign-in and hashed passwords</span><span>{CHECK}Server-side checks on every form</span></span></span></a>'
  f'<div class="rvh-panel p-price"><a class="rvh-ph" href="#pricing"><span><b>Simple, Transparent <em>Pricing</em></b><small>Professional websites with flexible packages.</small></span>{ARROW}</a><div class="rvh-plans">'
  + plan('Starter', 109, 'Everything you need to get your business online.') + plan('Custom', 179, 'Built for businesses ready to grow.', True)
  + plan('Premium', 349, 'Our highest level of service, support, and optimization.') + '</div></div>'
  f'<div class="rvh-panel p-cta"><b>Ready to see what <em>your website</em> could look like?</b><small>Request a free, custom preview of your new website.</small>'
  f'<a href="#contact" class="rvh-btn gold">Request Free Web Preview {ARROW}</a></div>'
  '</div><a class="rvh-scroll" href="#reviews"><span></span>Scroll to explore</a></section>\n')

# replace the hero with the river hero (same headline, buttons and links; adds the overview panels)
a = out.index('<section class="hero hx">'); b = out.index('<section class="reviews" id="reviews"')
out = out[:a] + HERO + out[b:]

def stop(p, sid, inner, cls='rv-stop'):
    return f'<div class="{cls}" data-rv="{p}" data-id="{sid}">{inner}</div>\n'

# open-river stops (the storyboard moments) between the existing sections
must('<section class="reviews" id="reviews"', stop(0.09, 'descent', '', 'rv-stop fly') + '<section class="reviews" id="reviews"')
must('<section class="mac-scroll" id="showcase"', stop(0.22, 'devices', '<div class="rv-cap left"><h2 class="rv-glow">Our Work</h2><p>Real websites. Real results.</p><a class="rv-link" href="#work">See recent work ' + ARROW + '</a></div>', 'rv-stop tall') + '<section class="mac-scroll" id="showcase"')
must('<section class="section band-dark wu" id="why-us"', stop(0.42, 'security', '<div class="rv-cap right">' + SHIELD + '<h2 class="rv-glow">Cybersecurity</h2><p>SSL, two-factor sign-in, hashed passwords and server-side checks, set up by people who do cybersecurity for a living.</p></div>', 'rv-stop tall') + '<section class="section band-dark wu" id="why-us"')
must('<section class="section pay-zero" id="pricing"', stop(0.66, 'pricing', '<div class="rv-cap wide"><h2 class="rv-glow">Pricing</h2><p>Flexible packages for every business.</p><div class="rv-plans">'
     + plan('Starter', 109, 'Everything you need to get your business online.') + plan('Custom', 179, 'Built for businesses ready to grow.', True) + plan('Premium', 349, 'Our highest level of service, support, and optimization.') + '</div></div>', 'rv-stop tall') + '<section class="section pay-zero" id="pricing"')
must('<section class="section contact" id="contact"', stop(0.96, 'horizon', '<div class="rv-cap"><h2 class="rv-serif">Your Business.<br>Your Vision.<br>Our Expertise.</h2><a href="#contact" class="rvh-btn gold">Request Free Web Preview ' + ARROW + '</a></div>', 'rv-stop tall') + '<section class="section contact" id="contact"')

# script + 3D toggle
must('</body>', '''<script>
(function(){var b=document.getElementById('rvToggle');if(!b)return;var off=false;try{off=localStorage.getItem('rv3d')==='off'}catch(e){}
b.textContent=off?'Turn on 3D':'Turn off 3D';var c=b.parentNode,t=function(){c.classList.toggle('hide',scrollY<innerHeight*0.7)};addEventListener('scroll',t,{passive:true});t();b.addEventListener('click',function(){try{localStorage.setItem('rv3d',off?'on':'off')}catch(e){}location.reload();});})();
</script>
<script type="module" src="/preview/river/river.js"></script>
</body>''')

dest = ROOT / 'preview' / 'river' / 'index.html'
dest.write_text(out)
print('built', dest.relative_to(ROOT), f'{len(out)//1024} KB')
