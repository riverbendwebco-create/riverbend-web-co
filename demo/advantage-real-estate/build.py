#!/usr/bin/env python3
"""Generates every page of the Advantage Real Estate Group demo from data/*.json. Run: python3 build.py"""
import json, os, html
D = os.path.dirname(os.path.abspath(__file__))
B = "/demo/advantage-real-estate/"
A = json.load(open(f"{D}/data/agents.json")); S = json.load(open(f"{D}/data/site.json"))
agents = A["agents"]; office = A["office"]; e = html.escape
V = "20261227a"

def last(n): return n.split()[-1].lower()
def initials(n): return "".join(w[0] for w in n.split()[:2])

NAV = [("Home", ""), ("Properties", "properties/"), ("Our Team", "team/"), ("Buy", "buy/"), ("Sell", "sell/"), ("Communities", "communities/"), ("About", "about/"), ("Contact", "contact/")]

def head(title, desc, path, depth_css=True):
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="noindex,nofollow">
<link rel="preload" href="{B}fonts/bodoni-moda-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{B}css/style.css?v={V}"></head><body>'''

def nav(cur):
    ls = "".join(f'<a href="{B}{p}"{" class=on" if p==cur else ""}>{n}</a>' for n, p in NAV)
    dr = "".join(f'<a href="{B}{p}">{n}</a>' for n, p in NAV)
    return f'''<header class="nav"><a class="brand" href="{B}"><img src="{B}img/logos/exp-white.png" alt="eXp Realty"><span><b>Advantage Real Estate Group</b><small>eXp REALTY</small></span></a>
<nav class="links" aria-label="Main">{ls}</nav><button class="menu" aria-label="Open menu">Menu</button></header>
<div class="drawer" role="dialog" aria-label="Menu"><button class="x">Close</button>{dr}</div>'''

def foot():
    return f'''<footer><div class="wrap"><div class="cols"><div><img src="{B}img/logos/exp-white.png" alt="eXp Realty"><p><b style="color:#fff">Advantage Real Estate Group, eXp Realty</b><br>{office["street"]}, {office["city"]}, {office["state"]} {office["zip"]}<br><a href="tel:{office["phoneHref"]}" style="display:inline">{office["phone"]}</a></p></div>
<div><h4>Explore</h4><a href="{B}properties/">Properties</a><a href="{B}team/">Our Team</a><a href="{B}buy/">Buy</a><a href="{B}sell/">Sell</a></div>
<div><h4>More</h4><a href="{B}communities/">Communities</a><a href="{B}about/">About</a><a href="{B}contact/">Contact</a><a href="{B}privacy/">Privacy</a></div></div>
<p class="legal">This is an independent design demonstration made by Riverbend Web Co. It is not the live website of Advantage Real Estate Group or eXp Realty. eXp Realty and its logo are trademarks of eXp World Holdings, Inc. and appear here only to show how the brand would be used. Equal Housing Opportunity. Properties, prices and photos on this demo are concept samples and are not real listings. Real listings would show the listing broker and MLS attribution required by the local MLS. Forms on this demo do not send anything.</p></div></footer>
<script src="{B}js/site.js?v={V}"></script></body></html>'''

def card(a, rail=False):
    inner = f'<img src="{B}{a["photo"]}" alt="{e(a["name"])}">' if a.get("photo") else ""
    ph = f'<div class="ph">{inner}</div>' if a.get("photo") else f'<div class="ph none"><b>{initials(a["name"])}</b><small>Headshot to be supplied</small></div>'
    return f'<a class="card" href="{B}agents/{a["slug"]}/" data-name="{e(a["name"].lower())}" data-last="{last(a["name"])}" data-i="{agents.index(a)}">{ph}<h3>{e(a["name"])}</h3><span>{e(a["role"])}</span></a>'

def writeto(rel, s):
    p = f"{D}/{rel}"; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "w").write(s)

ICON = {
 "home": '<svg viewBox="0 0 40 40"><path d="M5 19 20 6l15 13M9 16v18h22V16M16 34V23h8v11"/></svg>',
 "key": '<svg viewBox="0 0 40 40"><circle cx="13" cy="20" r="7"/><path d="M20 20h16M30 20v6M35 20v4"/></svg>',
 "pin": '<svg viewBox="0 0 40 40"><path d="M20 36S8 24 8 15a12 12 0 0 1 24 0c0 9-12 21-12 21Z"/><circle cx="20" cy="15" r="4"/></svg>',
 "people": '<svg viewBox="0 0 40 40"><circle cx="15" cy="14" r="5"/><circle cx="28" cy="16" r="4"/><path d="M5 34c0-7 5-11 10-11s10 4 10 11M26 24c5 0 9 3 9 9"/></svg>'}

def propcard(p):
    return f'<a class="prop" href="{B}properties/detail/#{p["id"]}"><div class="im"><img src="{B}{p["images"][0]}" alt="{e(p["title"])}"><span class="tag">Concept sample</span></div><div class="b"><h3>{e(p["title"])}</h3><p>{e(p["type"])} in {e(p["town"])}</p><div class="f">{"<span>"+str(p["beds"])+" beds</span>" if p["beds"] else ""}{"<span>"+str(p["baths"])+" baths</span>" if p["baths"] else ""}{"<span>"+p["sqft"]+" sq ft</span>" if p["sqft"] else ""}</div></div></a>'

def mapsvg():
    lats = [c["lat"] for c in S["communities"]]; lons = [c["lon"] for c in S["communities"]]
    x0, x1, y0, y1 = min(lons) - .12, max(lons) + .12, min(lats) - .08, max(lats) + .08
    W, H = 900, 520
    def P(c): return (40 + (c["lon"] - x0) / (x1 - x0) * (W - 80), 30 + (1 - (c["lat"] - y0) / (y1 - y0)) * (H - 60))
    out = f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="Approximate positions of the communities served">'
    for i in range(1, 6): out += f'<line x1="{i*W/6}" y1="0" x2="{i*W/6}" y2="{H}" stroke="#1d2125"/><line x1="0" y1="{i*H/6}" x2="{W}" y2="{i*H/6}" stroke="#1d2125"/>'
    for c in S["communities"]:
        x, y = P(c); main = c["slug"] == "monroe"
        out += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{9 if main else 6}" fill="{"#c9a45c" if main else "#fff"}"/>'
        anchor = "end" if x > W * .75 else "start"; dx = -14 if anchor == "end" else 14
        out += f'<text x="{x+dx:.0f}" y="{y+5:.0f}" text-anchor="{anchor}">{e(c["name"].split(" and")[0])}</text>'
    return out + '</svg>'

# ---------- HOME ----------
nate = agents[0]
rail = "".join(card(a) for a in agents)
home = head("Advantage Real Estate Group | eXp Realty | Monroe, Wisconsin (design demo)", "Design demonstration of a team website for Advantage Real Estate Group, eXp Realty in Monroe, Wisconsin.", "") + nav("") + f'''
<main><section class="hero" style="padding-bottom:clamp(36px,6vw,80px)"><img class="bg" src="{B}img/hero.webp" alt="Concept render of a white farmhouse with a covered porch in southern Wisconsin" fetchpriority="high"><span class="concept">Concept render, not a real listing</span>
<div class="wrap"><h1>Local experts.<br>Exceptional results.</h1><p class="lead">Your real estate team for southern Wisconsin and the communities we call home.</p>
<div class="row"><a class="btn solid" href="{B}properties/">Explore Properties</a><a class="btn" href="{B}team/">Meet Our Team</a></div>
<form class="search" id="hs" data-to="{B}properties/" aria-label="Property search"><label>Location<select name="town"><option value="">Anywhere</option>{"".join(f'<option>{e(c["name"].split(" and")[0])}</option>' for c in S["communities"])}</select></label>
<label>Property type<select name="type"><option value="">All types</option><option>Residential</option><option>Farms and acreage</option><option>Vacant land</option><option>New construction</option></select></label>
<label>Bedrooms<select name="beds"><option value="">Any</option><option>2+</option><option>3+</option><option>4+</option></select></label>
<label>Price<select name="price"><option value="">Any</option><option>Under 250k</option><option>250k to 450k</option><option>450k and up</option></select></label>
<button type="submit">Search</button></form></div></section>
<div class="feat"><div>{ICON["home"]}<h3>Buy a home</h3><p>Guidance from first showing to closing day.</p></div><div>{ICON["key"]}<h3>Sell with confidence</h3><p>Local pricing advice and a plan for your sale.</p></div><div>{ICON["pin"]}<h3>Know the area</h3><p>Monroe, South Wayne, Browntown and beyond.</p></div><div>{ICON["people"]}<h3>A full team</h3><p>{len(agents)} agents working from one Monroe office.</p></div></div>
<section><div class="wrap"><h2>Experience you can measure.</h2>
<div class="stats"><div><b>2,000+</b><span>transactions</span></div><div><b>$400M+</b><span>in sales</span></div><div><b>20+</b><span>years of experience</span></div></div>
<p class="src">Career totals for Nate Lancaster and his team, as published in eXp Realty's own profile of Nate. RealTrends lists Advantage Real Estate Group at 271 sides and $84.33 million in 2025 volume.</p></div></section>
<section class="band"><div class="wrap split"><img class="port" src="{B}{nate["photo"]}" alt="Nate Lancaster"><div><h2>Meet Nate Lancaster</h2><p class="sub">Broker and Owner</p><p style="margin-top:20px">{e(nate["bio"])}</p>
<div class="row"><a class="btn solid" href="tel:{nate["phoneHref"]}">Call Nate</a><a class="btn" href="mailto:{nate["email"]}">Email Nate</a><a class="btn" href="{B}agents/{nate["slug"]}/">Full profile</a></div></div></div></section>
<section><div class="wrap"><h2>Meet the Advantage team.</h2><p class="sub">Local agents who live and work in the communities they serve.</p></div>
<div class="wrap"><div class="rail" tabindex="0" aria-label="Agents, scroll sideways">{rail}</div><div class="row"><a class="btn" href="{B}team/">Explore Our Entire Team</a></div></div></section>
<section class="band"><div class="wrap two"><div><h2>Real estate in Monroe, WI and beyond.</h2><p class="sub">Homes, farms and land across Green County and the surrounding area.</p><div class="row"><a class="btn" href="{B}communities/">See communities</a></div></div><div class="mapbox">{mapsvg()}</div></div></section>
<section><div class="wrap"><h2>Featured properties.</h2><p class="sub">Concept samples that show how listings will look.</p><div class="props">{"".join(propcard(p) for p in S["properties"])}</div></div></section>
<section class="build"><img src="{B}img/modern.webp" alt=""><div class="wrap"><h2>Can't find your dream home?<br>Build it.</h2><p class="sub" style="color:#e6e8e9">Explore custom home building with a design and construction partner.</p><div class="row"><a class="btn solid" href="/demo/home-design-construction/">See custom home building</a></div><p class="note" style="margin-top:16px">Proposed cross-link to a separate demo. Not an eXp Realty or Wausau Homes offer.</p></div></section>
<section class="band"><div class="wrap"><h2>What clients say.</h2><p class="sub" style="max-width:60ch">Client reviews will appear here once the team approves them. This demo shows no invented testimonials.</p></div></section>
<section><div class="wrap two"><div><h2>Start a conversation.</h2><p class="sub">Tell us what you are looking for and a team member will reach out.</p><p class="sub">Office: <a href="tel:{office["phoneHref"]}">{office["phone"]}</a></p></div>{"{FORM}"}</div></section></main>'''
FORM = '''<form class="f" data-demo><label>Name<input name="n" required autocomplete="name"></label><label>Email<input type="email" name="e" required autocomplete="email"></label><label>Phone<input type="tel" name="p" autocomplete="tel"></label><label>How can we help?<textarea name="m"></textarea></label><button class="btn solid" type="submit">Send message</button><p class="ok" hidden>Thanks. This is a demonstration form, so nothing was sent.</p><p class="note">Demonstration form. It does not send or store anything.</p></form>'''
home = home.replace("{FORM}", FORM) + foot()
writeto("index.html", home)

# ---------- TEAM ----------
team = head("Our Team | Advantage Real Estate Group", "Meet the agents of Advantage Real Estate Group, eXp Realty.", "team/") + nav("team/") + f'''<main><section class="pagehead"><div class="wrap"><h1 style="font-size:clamp(36px,6vw,76px)">Meet the Advantage team.</h1><p class="sub">{len(agents)} agents. Search by name or sort alphabetically by last name.</p>
<div class="tools"><input type="search" id="q" placeholder="Search by name" aria-label="Search agents"><button id="az" aria-pressed="false">Sort A to Z by last name</button></div>
<div class="grid" id="dir">{"".join(card(a) for a in agents)}</div><p class="empty" id="none" hidden>No agents match that search.</p>
<p class="note" style="margin-top:36px">Photos shown are real for Nate Lancaster and Jennifer Krogman. Other agents show a placeholder until their approved headshots are added to data/agents.json. Location and specialty filters will be added once each agent confirms them.</p></div></section></main>''' + foot()
writeto("team/index.html", team)

# ---------- AGENTS ----------
for a in agents:
    ph = f'<img class="port" src="{B}{a["photo"]}" alt="{e(a["name"])}">' if a.get("photo") else f'<div class="card"><div class="ph none" style="aspect-ratio:4/5"><b style="font-size:96px">{initials(a["name"])}</b><small>Headshot to be supplied</small></div></div>'
    phone = a.get("phone", office["phone"]); ph_h = a.get("phoneHref", office["phoneHref"])
    bio = a.get("bio") or f'{a["name"]} is a {a["role"]} with Advantage Real Estate Group, eXp Realty in {office["city"]}, {office["state"]}. A full biography will be added once approved.'
    facts = f'<div><span>Role</span>{e(a["role"])}</div><div><span>{"Direct" if a.get("phone") else "Office"}</span><a href="tel:{ph_h}">{phone}</a></div>'
    if a.get("areas"): facts += f'<div><span>Areas</span>{e(", ".join(a["areas"]))}</div>'
    if a.get("credentials"): facts += f'<div><span>Credentials</span>{e(", ".join(a["credentials"]))}</div>'
    facts += f'<div><span>Office</span>{office["city"]}, {office["state"]}</div>'
    em = f'<a class="btn" href="mailto:{a["email"]}">Email {e(a["name"].split()[0])}</a>' if a.get("email") else ""
    extra = f'<a class="btn" href="{a["site"]}">Personal site demo</a>' if a.get("site") else ""
    pg = head(f'{a["name"]} | Advantage Real Estate Group', bio[:150], "") + nav("team/") + f'''<main><section class="ahero"><div class="wrap split">{ph}<div><h1 style="font-size:clamp(38px,5.6vw,72px)">{e(a["name"])}</h1><p class="sub">{e(a["role"])}, Advantage Real Estate Group, eXp Realty</p><p style="margin-top:20px">{e(bio)}</p><div class="facts">{facts}</div><div class="row"><a class="btn solid" href="tel:{ph_h}">Call {e(a["name"].split()[0])}</a>{em}{extra}</div></div></div></section>
<section class="band"><div class="wrap two"><div><h2>Get in touch.</h2><p class="sub">Send {e(a["name"].split()[0])} a message.</p></div>{FORM}</div></section>
<section><div class="wrap"><h2>Featured properties.</h2><p class="sub">Concept samples that show how an agent's listings will appear.</p><div class="props">{"".join(propcard(p) for p in S["properties"][:3])}</div><div class="row"><a class="btn" href="{B}team/">Back to the team</a></div></div></section></main>''' + foot()
    writeto(f'agents/{a["slug"]}/index.html', pg)

# ---------- PROPERTIES ----------
pr = head("Properties | Advantage Real Estate Group", "Concept property listings.", "") + nav("properties/") + f'''<main><section class="pagehead"><div class="wrap"><h1 style="font-size:clamp(36px,6vw,76px)">Properties.</h1><p class="sub">Concept samples. A live feed from the MLS would replace these once the brokerage approves it.</p><div class="props">{"".join(propcard(p) for p in S["properties"])}</div></div></section></main>''' + foot()
writeto("properties/index.html", pr)
pd = head("Property | Advantage Real Estate Group", "Concept property detail.", "") + nav("properties/") + f'''<main><section class="pagehead"><div class="wrap"><div id="pd"></div>
<div class="two" style="margin-top:36px"><div><p class="note">Concept sample for design purposes only. Real listings show the listing broker, MLS number and attribution.</p><div class="row"><a class="btn" href="{B}properties/">All properties</a></div></div>{FORM.replace("<label>How can","<label>Preferred time<input name='t'></label><label>How can")}</div></div></section></main>
<script>var P={json.dumps(S["properties"])},B={json.dumps(B)};var p=P.filter(function(x){{return "#"+x.id===location.hash}})[0]||P[0];var d=document.getElementById("pd");
d.innerHTML='<h1 style="font-size:clamp(34px,5vw,64px)"></h1><p class="sub"></p><div class="props" style="margin-top:28px"></div><p style="margin-top:22px"></p>';
d.querySelector("h1").textContent=p.title;d.querySelector(".sub").textContent=p.type+" in "+p.town+" | "+p.price;d.lastChild.textContent=p.desc;
p.images.forEach(function(s){{var i=document.createElement("img");i.src=B+s;i.alt=p.title;i.style.width="100%";i.style.borderRadius="2px";d.querySelector(".props").appendChild(i)}});</script>''' + foot()
writeto("properties/detail/index.html", pd)

# ---------- BUY / SELL / COMM / ABOUT / CONTACT / PRIVACY ----------
def simple(path, cur, title, sub, body):
    writeto(path, head(title + " | Advantage Real Estate Group", sub, "") + nav(cur) + f'<main><section class="pagehead"><div class="wrap"><h1 style="font-size:clamp(36px,6vw,76px)">{title}.</h1><p class="sub">{sub}</p>{body}</div></section></main>' + foot())
steps = lambda L: '<div class="facts" style="max-width:760px">' + "".join(f'<div><b style="color:#fff;font-weight:600">{a}</b><span style="text-align:right">{b}</span></div>' for a, b in L) + '</div>'
simple("buy/index.html", "buy/", "Buy a home", "A local team beside you at every step.", steps([("Talk through your goals", "Budget, timing and the places you like."), ("Search and tour", "Homes, farms and land across the area."), ("Make an offer", "Your agent explains each term."), ("Close and move in", "Your team keeps the details on track.")]) + f'<div class="row"><a class="btn solid" href="{B}properties/">Explore properties</a><a class="btn" href="{B}contact/">Talk to an agent</a></div>')
simple("sell/index.html", "sell/", "Sell your home", "Find out what your home could sell for.", f'<div class="two" style="margin-top:30px"><div>{steps([("Value","Local pricing advice."),("Prepare","Simple steps that help your listing."),("Market","Your home shown to buyers."),("Close","Support through the finish.")])}</div><form class="f" data-demo><label>Property address<input name="a" required></label><label>Name<input name="n" required></label><label>Email<input type="email" name="e" required></label><label>Phone<input type="tel" name="p"></label><button class="btn solid" type="submit">Request a home valuation</button><p class="ok" hidden>Thanks. This is a demonstration form, so nothing was sent.</p><p class="note">Demonstration form. It does not send or store anything.</p></form></div>')
simple("communities/index.html", "communities/", "Communities", "Where our agents work and live.", f'<div class="mapbox" style="margin-top:30px">{mapsvg()}<div class="cl">{"".join(f"<span>{e(c["name"])}, {e(c["county"])}</span>" for c in S["communities"])}</div></div><p class="note" style="margin-top:16px">Positions are approximate and the list is proposed. Only Jen Krogman\'s areas (South Wayne, Browntown, Wayne, Monroe) are verified so far. The brokerage will confirm its service areas.</p>')
simple("about/index.html", "about/", "About us", "A Monroe brokerage on the eXp Realty platform.", f'<div class="stats"><div><b>2,000+</b><span>transactions</span></div><div><b>$400M+</b><span>in sales</span></div><div><b>20+</b><span>years</span></div></div><p style="margin-top:28px">Nate Lancaster led the brokerage as Century 21 Advantage from 2014 to 2023 and moved the team to eXp Realty in March 2024. The office is at {office["street"]}, {office["city"]}, {office["state"]}.</p><p class="note" style="margin-top:14px">Totals are career figures from eXp Realty\'s published profile of Nate and his team.</p><div class="row"><a class="btn solid" href="{B}team/">Meet the team</a></div>')
simple("contact/index.html", "contact/", "Contact", "Call the office or send a message.", f'<div class="two" style="margin-top:30px"><div><p>{office["street"]}<br>{office["city"]}, {office["state"]} {office["zip"]}</p><p style="margin-top:14px"><a href="tel:{office["phoneHref"]}">{office["phone"]}</a></p></div>{FORM}</div>')
simple("privacy/index.html", "", "Privacy", "Demo notice.", '<p style="margin-top:24px">This demonstration collects nothing. Its forms do not send or store data. A live site would need a full privacy policy approved by the brokerage.</p>')

# ---------- structured data ----------
json.dump({"office": office, "agents": agents, "communities": S["communities"], "properties": S["properties"],
 "stats": {"transactions": "2,000+", "sales": "$400M+", "years": "20+", "source": "eXp Realty profile of Nate Lancaster and team (career totals)"}, "testimonials": []},
 open(f"{D}/data/structured.json", "w"), indent=1)
print("built", len(agents), "agents")
