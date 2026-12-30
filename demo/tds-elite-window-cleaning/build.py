#!/usr/bin/env python3
"""Builds a shareable page and social preview image for every project in data/projects.json. Run: python3 build.py
Add a project (and its photos in img/gallery/) to data/projects.json, then run this. No other change is needed."""
import json, os, html
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__)); B = "/demo/tds-elite-window-cleaning/"; e = html.escape
P = json.load(open(f"{D}/data/projects.json"))["projects"]
idx = open(f"{D}/gallery/index.html").read()
nav = idx[idx.index('<header class="nav">'):idx.index('</header>') + 9]
foot = idx[idx.index('<footer>'):idx.index('</nav>', idx.index('class="sbar"')) + 6]
logo = Image.open(f"{D}/img/logo-on-white.png").convert("RGB")
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 46)
except Exception: F = ImageFont.load_default()

def og(name, bg_path, title):
    bg = Image.open(f"{D}/{bg_path}").convert("RGB"); r = max(1200 / bg.width, 630 / bg.height)
    bg = bg.resize((round(bg.width * r), round(bg.height * r))); l = (bg.width - 1200) // 2; t = (bg.height - 630) // 2
    bg = bg.crop((l, t, l + 1200, t + 630))
    ov = Image.new("RGB", (1200, 630), (7, 27, 53)); bg = Image.blend(bg, ov, .45)
    lg = logo.resize((380, round(logo.height * 380 / logo.width))); card = Image.new("RGB", (lg.width + 40, lg.height + 40), "white")
    card.paste(lg, (20, 20)); bg.paste(card, (50, 50))
    d = ImageDraw.Draw(bg); y = 500
    for line in (title if isinstance(title, list) else [title]):
        d.text((54, y), line, font=F, fill="white"); y += 56
    bg.save(f"{D}/og/{name}.png", optimize=True)
os.makedirs(f"{D}/og", exist_ok=True)
og("default", "img/hero.webp", ["Window cleaning in Monroe, WI"])
for p in P:
    if not p.get("published"): continue
    og(p["slug"], p["after"], [p["title"][:34]])
    cap = f'{p["title"]}. {p["description"]} T&D\'s Elite Window Cleaning Services, Monroe, WI. 608-214-4406'
    url = f"{B}gallery/{p['slug']}/"
    pg = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(p["title"])} | T&D's Elite Window Cleaning Services</title><meta name="description" content="{e(p["description"])}"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#071B35">
<meta property="og:title" content="{e(p["title"])}"><meta property="og:description" content="{e(p["description"])}"><meta property="og:type" content="article"><meta property="og:image" content="{B}og/{p["slug"]}.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{B}img/favicon.svg"><link rel="stylesheet" href="{B}css/site.css?v=14"></head><body>{nav}
<main class="pj"><div class="wrap"><p class="note"><a href="{B}gallery/">Gallery</a> / {e(p["category"])}</p><h1>{e(p["title"])}</h1><p style="margin-top:14px">{e(p["description"])}</p>
<div class="ba" id="ba"><img src="{B}{p["before"]}" alt="Before"><img class="af" src="{B}{p["after"]}" alt="After"><span class="ln"></span><span class="lb" style="left:12px">Before</span><span class="lb" style="right:12px">After</span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div>
<div class="row"><button class="btn ink" id="cp" type="button">Copy suggested caption</button><a class="btn ink" id="fb" target="_blank" rel="noopener" href="#">Share link on Facebook</a><a class="btn go" href="{B}quote/">Request a Quote</a></div>
<p class="note" id="cm" role="status">Facebook does not accept a caption from a link. Copy the caption first, then paste it into your post.</p></div></main>{foot}
<script>var r=document.querySelector('#ba input'),a=document.querySelector('#ba .af'),l=document.querySelector('#ba .ln');r.oninput=function(){{a.style.clipPath='inset(0 0 0 '+r.value+'%)';l.style.left=r.value+'%'}};
var cap={json.dumps(cap)};document.getElementById('cp').onclick=function(){{if(navigator.clipboard)navigator.clipboard.writeText(cap).then(function(){{document.getElementById('cm').textContent='Caption copied. Paste it into your Facebook post.'}})}};
document.getElementById('fb').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(location.href);</script></body></html>'''
    os.makedirs(f"{D}/gallery/{p['slug']}", exist_ok=True); open(f"{D}/gallery/{p['slug']}/index.html", "w").write(pg)
print("built", len([p for p in P if p.get("published")]), "projects")
