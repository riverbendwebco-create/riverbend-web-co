#!/usr/bin/env python3
"""Builds demo/wausau-homes-preview/index.html and the live demo/home-design-construction/index.html (the one the Studio opens)
   from demo/home-design-construction/classic.html (the original page), plus the home picker.
   Edit classic.html, never the two outputs."""
import os,re,time
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../demo/'); L='/demo/home-design-construction/'; P='/demo/wausau-homes-preview/'
h=open(R+'home-design-construction/classic.html').read(); V=time.strftime('%Y%m%d%H%M')
def rep(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:70]); h=h.replace(a,b)
rep('<meta charset="utf-8">','''<meta charset="utf-8">
<base href="'''+L+'''">
<script>/* relative links and #anchors belong to the page they are on */
(function(){var r=history.replaceState;history.replaceState=function(s,t,u){if(typeof u==='string'&&u.charAt(0)==='#')u=location.pathname+location.search+u;return r.call(history,s,t,u)};document.documentElement.classList.add('picking')})();</script>''')
h=re.sub(r'<title>.*?</title>','<title>Wausau Homes Monroe | Choose your home style</title>',h)
rep('<link rel="preload" as="image" href="img/m_lot.webp">\n','')
rep('</head>','<link rel="stylesheet" href="'+P+'homes.css?v='+V+'">\n<noscript><style>.picker{display:none}</style></noscript>\n</head>')
HOMES=[('farm','Modern Farmhouse','White siding and a dark metal roof on open farmland'),('ranch','Country Ranch','One level on an acre or two at the edge of town'),('craft','Craftsman','A deep front porch on a tree-lined street'),
 ('family','Two-Story Family Home','Room for everyone in a new neighborhood'),('chalet','Hillside Chalet','Warm wood and stone on a wooded hillside'),('modern','Modern','Stone, white oak and glass on open land')]
ALT={'farm':'White farmhouse with black metal roofs, a timber porch and farm fields behind it','ranch':'One-story ranch with dark siding, stone base and a timber entry','craft':'Craftsman home with a deep porch, tapered columns and a wood garage door','family':'Two-story gray home with a covered porch and three-car garage','chalet':'Wood and stone chalet with a balcony in front of oak woods','modern':'Two-story modern home in stone and white oak at golden hour'}
tiles=''.join(f'<button type="button" class="pt p-{i}" data-home="{i}"><img src="{(P+"img/"+i+"_done.webp") if i!="modern" else "img/m_house_b.webp"}" alt="{ALT[i]}" width="1672" height="941" decoding="async"><span class="pn"><b>{n}</b><i>{d}</i></span><span class="go" aria-hidden="true">Build this home</span></button>' for i,n,d in HOMES)
picker=f'''<section class="picker" id="picker" aria-labelledby="pkq">
  <div class="pkh">
    <div class="pkl"><img class="w" src="img/logos/wausau-color.png" alt="Wausau Homes" width="1526" height="601"><img class="e" src="img/logos/exp-white.png" alt="eXp Realty" width="272" height="141"></div>
    <div class="pkt"><h1 id="pkq">What kind of home are you thinking about?</h1><p>Choose a style that feels like home.</p></div>
    <button type="button" class="skip" id="pkSkip">Skip to website</button>
  </div>
  <div class="pkg">{tiles}</div>
  <p class="pkn">All six homes are AI concept images, not completed Wausau Homes projects.</p>
</section>
'''
stage='''<div class="hstage" id="hstage" hidden>
<div class="hpin" id="hpin">
  <div class="hstack" id="hstack"><img id="hlot" alt="The empty building site with a level base" width="1672" height="941"><canvas id="hcv" aria-hidden="true"></canvas><img id="hdone" class="hhouse" alt="" width="1672" height="941"><img id="htall" class="tall" alt="" aria-hidden="true"></div>
  <div class="hshade"></div>
  <aside class="hstep" id="hstep" aria-live="polite"><b></b><span></span></aside>
  <button type="button" class="again" id="again">Try another style</button>
  <div class="hcp" data-r="-1,-.5,.45,.95"><h2>This is where it starts.</h2><p>Your land, level and ready. Scroll to build your <span class="hn"></span>.</p></div>
  <div class="hcp" data-r="1.15,1.45,2.9,3.3"><h2>Designed around the way you live.</h2><p>The plan is drawn on your land first, then raised into a full outline.</p></div>
  <div class="hcp" data-r="3.45,3.7,4.35,4.65"><h2>Great homes begin with a strong foundation.</h2><p>Concrete goes in to the exact footprint of the home.</p></div>
  <div class="hcp" data-r="4.8,5.1,9.4,9.8"><h2>Craftsmanship in every detail.</h2><p>Framing, walls, siding and stone go up in order, piece by piece.</p></div>
  <div class="hcp end" data-r="12.45,12.8,99,100"><h2>Built to be extraordinary.</h2><p>Your <span class="hn"></span>, finished.</p><a class="btn solid" href="#contact" data-s="contact">Start planning this home</a></div>
  <div class="hload" id="hload" role="status">Getting your home ready</div>
  <p class="htag">AI concept image, not a completed project</p>
  <div class="hbar" aria-hidden="true"><span id="hbar"></span></div>
</div>
</div>
<button type="button" class="again float" id="pickFloat" hidden>Choose a home style</button>
'''
rep('<main id="top">',picker+'<main id="top">\n'+stage)
walk='''<section class="wk" id="walkin" hidden aria-label="Walk inside the finished home">
<div class="wkp" id="wkp">
  <div class="wkl" aria-hidden="true"></div>
  <div class="wks" id="wks" aria-hidden="true"></div>
  <div class="wkd"></div>
  <div class="wkt a"><h2>Now, step inside.</h2><p>Follow the front walk of your <span class="hn"></span> and go through the door.</p></div>
  <div class="wkt b"><h2>Picture yourself at home.</h2><p>The rooms, the finishes and the view are yours to choose.</p><a class="btn solid" href="#contact" data-s="contact">Start planning this home</a></div>
  <p class="wkn">Concept images made for this website, not a completed project</p>
</div>
</section>
'''
rep('<section class="fb" id="fb"',walk+'<section class="fb" id="fb"')
opts='<option value="">No preference yet</option>'+''.join(f'<option value="{i}">{n}</option>' for i,n,_ in HOMES)
rep('<label>Project location<input name="loc"','<label>Home style<select name="style" id="styleSel">'+opts+'</select></label>\n        <label>Project location<input name="loc"')
rep('<script src="gallery.js"></script>','<script src="gallery.js"></script>\n<script src="'+P+'film.js?v='+V+'"></script>\n<script src="'+P+'homes.js?v='+V+'"></script>\n<script src="'+P+'walkin.js?v='+V+'"></script>')
[open(R+d+'/index.html','w').write(h) for d in ('home-design-construction','wausau-homes-preview')]; print('page ok',V)
