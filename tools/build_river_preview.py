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
must('</head>', '<meta name="robots" content="noindex,nofollow">\n<link rel="stylesheet" href="/preview/river/river.css">\n</head>')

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

def stop(p, sid, label, title, text='', extra='', tall=False):
    cls = 'rv-stop tall' if tall else 'rv-stop'
    t = f'<p>{text}</p>' if text else ''
    return (f'<div class="{cls}" data-rv="{p}" data-id="{sid}"><div class="rv-cap">'
            f'<small>{label}</small><h2>{title}</h2>{t}{extra}</div></div>\n')

# open-river stops: where the camera is out on the water between sections
must('<section class="reviews" id="reviews"', stop(0.09, 'descent', 'Dubuque, Iowa', 'Built on the river.', 'A veteran-owned web team on the Mississippi, building for businesses anywhere in the U.S.') + '<section class="reviews" id="reviews"')
must('<section class="mac-scroll" id="showcase"', stop(0.22, 'devices', '01 / Recent work', 'Real sites for real businesses.', '', tall=True) + '<section class="mac-scroll" id="showcase"')
must('<section class="section band-dark wu" id="why-us"', stop(0.42, 'security', '02 / Beneath the surface', 'Security built in.', 'SSL, two-factor sign-in, hashed passwords and server-side checks, set up by people who do cybersecurity for a living.', tall=True) + '<section class="section band-dark wu" id="why-us"')
must('<section class="section pay-zero" id="pricing"', stop(0.66, 'pricing', '03 / Pricing', 'Start for $0 down.', 'Simple monthly plans, or pay upfront and own it.') + '<section class="section pay-zero" id="pricing"')
must('<section class="section contact" id="contact"', stop(0.96, 'horizon', '04 / Your turn', 'Let&rsquo;s build yours.', '', '<a href="#contact" class="btn btn-amber">Request Free Web Preview</a>', tall=True) + '<section class="section contact" id="contact"')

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
