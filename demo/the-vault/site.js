(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function layout(){document.dispatchEvent(new Event('vault:layout'))}
function esc(t){var d=document.createElement('div');d.textContent=t;return d.innerHTML}

/* nav */
var nav=$('#nav');
function onScroll(){nav.classList.toggle('solid',window.scrollY>40)}
onScroll();window.addEventListener('scroll',onScroll,{passive:true});
var burger=$('#burger');
function setMenu(open){document.body.classList.toggle('menu-open',open);burger.setAttribute('aria-expanded',open?'true':'false');burger.setAttribute('aria-label',open?'Close menu':'Open menu')}
burger.addEventListener('click',function(){setMenu(!document.body.classList.contains('menu-open'))});
$$('#mnav a').forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
document.addEventListener('keydown',function(e){if(e.key==='Escape')setMenu(false)});
var links=$$('.nav ul a');
if('IntersectionObserver' in window){
  var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a});
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){links.forEach(function(l){l.classList.remove('on')});var k=en.target.id;if(k==='top'||k==='inside')k='top';if(k==='madness'||k==='trail'||k==='reviews'||k==='gallery')k='specials';if(k==='food')k='menu';if(k==='close')k='visit';if(map[k])map[k].classList.add('on')}})},{rootMargin:'-45% 0px -50% 0px'});
  $$('main > section[id]').forEach(function(s){io.observe(s)});
}

/* menu */
var panels=$('#mpanels'),wrap=$('#mtabsWrap'),search=$('#msearch'),MENU=null,cur=null;
function price(p){return '$'+p.toFixed(2)}
function buildMenu(data){
  MENU=data;
  panels.innerHTML=data.categories.map(function(c){
    return '<section class="mpanel" id="m-'+c.id+'" data-cat="'+c.id+'" role="tabpanel" aria-labelledby="t-'+c.id+'"><h3 class="mcat">'+esc(c.name)+'</h3><ul class="ledger">'+c.items.map(function(it){
      var has=it.price!==null&&it.price!==undefined;
      return '<li class="mi'+(has?'':' noprice')+'" data-name="'+esc((it.name+' '+c.name).toLowerCase())+'"><span class="mn">'+esc(it.name)+'</span><span class="ml"></span>'+(has?'<span class="mp">'+price(it.price)+(it.confirmed?'':'*')+'</span>':'')+'</li>'}).join('')+'</ul></section>'}).join('')+'<p class="nores" id="nores" hidden>Nothing matches that. Try another word, or call us.</p>';
  wrap.innerHTML='<div class="mtabs" role="tablist" aria-label="Menu categories">'+['all'].concat(data.categories.map(function(c){return c.id})).map(function(id){
    var name=id==='all'?'All':data.categories.filter(function(c){return c.id===id})[0].name;
    return '<button type="button" role="tab" id="t-'+id+'" data-cat="'+id+'" aria-selected="false">'+esc(name)+'</button>'}).join('')+'</div>';
  $$('button',wrap).forEach(function(b){b.addEventListener('click',function(){search.value='';selectCat(b.dataset.cat,true)});
    b.addEventListener('keydown',function(e){var bs=$$('button',wrap),i=bs.indexOf(b);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();var n=bs[(i+(e.key==='ArrowRight'?1:bs.length-1))%bs.length];n.focus();n.click()}})});
  selectCat(cur||data.categories[0].id,false);
}
function selectCat(id,scroll){
  cur=id;var nores=$('#nores');if(nores)nores.hidden=true;
  $$('.mpanel').forEach(function(p){p.hidden=!(id==='all'||p.dataset.cat===id);$$('.mi',p).forEach(function(li){li.hidden=false})});
  $$('button',wrap).forEach(function(b){b.setAttribute('aria-selected',b.dataset.cat===id?'true':'false');b.tabIndex=b.dataset.cat===id?0:-1});
  layout();
}
function doSearch(){
  var q=search.value.trim().toLowerCase();
  if(!q){selectCat(cur&&cur!=='__s'?cur:(MENU?MENU.categories[0].id:'all'),false);return}
  var any=false;
  $$('.mpanel').forEach(function(p){var n=0;$$('.mi',p).forEach(function(li){var m=li.dataset.name.indexOf(q)>-1;li.hidden=!m;if(m)n++});p.hidden=n===0;if(n)any=true});
  $$('button',wrap).forEach(function(b){b.setAttribute('aria-selected','false')});
  var nores=$('#nores');if(nores)nores.hidden=any;cur='__s';layout();
}
if(search)search.addEventListener('input',doSearch);
(function(){
  var done=false;
  function start(data){buildMenu(data);done=true}
  fetch('data/menu.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(start).catch(function(){
    // static fallback already in the page: wire up tabs from it
    var cats=$$('.mpanel').map(function(p){return {id:p.dataset.cat,name:$('.mcat',p).textContent}});
    wrap.innerHTML='<div class="mtabs" role="tablist" aria-label="Menu categories">'+['all'].concat(cats.map(function(c){return c.id})).map(function(id){var name=id==='all'?'All':cats.filter(function(c){return c.id===id})[0].name;return '<button type="button" role="tab" id="t-'+id+'" data-cat="'+id+'" aria-selected="false">'+esc(name)+'</button>'}).join('')+'</div>';
    $$('button',wrap).forEach(function(b){b.addEventListener('click',function(){search.value='';selectCat(b.dataset.cat,true)})});
    selectCat(cats[0].id,false);
  });
})();

/* food stage */
(function(){
  var raw=$('#foodData');if(!raw)return;var D=JSON.parse(raw.textContent),tabs=$('#dtabs'),word=$('#dWord'),wt=$('#dWordT'),info=$('#dInfo'),title=$('#dTitle'),items=$('#dItems'),i=0;
  tabs.innerHTML=D.map(function(d,k){return '<button type="button" role="tab" id="dt'+k+'" aria-selected="'+(k===0)+'" data-i="'+k+'">'+esc(d.title)+'</button>'}).join('');
  function fit(){var st=$('#stage');word.style.fontSize='100px';var w=wt.offsetWidth||400,tw=st.clientWidth*(innerWidth<821?.98:.96);word.style.fontSize=Math.min(Math.max(tw/w*100,60),innerWidth<821?150:330)+'px'}
  window.addEventListener('resize',function(){fit()});
  function show(k,anim){
    i=k;var d=D[k];
    wt.textContent=d.word;fit();title.textContent=d.title;items.innerHTML=d.items.map(function(t){return '<li>'+esc(t)+'</li>'}).join('');
    $$('button',tabs).forEach(function(b,n){b.setAttribute('aria-selected',n===k?'true':'false');b.tabIndex=n===k?0:-1});
    if(anim)[word,info].forEach(function(el){el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap')});
  }
  tabs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(+b.dataset.i,true)});
  tabs.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();var k=(i+(e.key==='ArrowRight'?1:D.length-1))%D.length;show(k,true);$('#dt'+k).focus()}});
  var sx=null;$('#stage').addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  $('#stage').addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60)show((i+(dx<0?1:D.length-1))%D.length,true)});
  show(0,false);
})();

/* drinks */
(function(){
  var list=$('#dl'),big=$('#dBig'),frame=$('#dframe'),ph=$('#dph'),need=$('#dNeed');if(!list)return;
  function pick(b){
    $$('button',list).forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    big.textContent=b.textContent;
    var p=b.dataset.photo;
    if(p){ph.src=p;ph.alt=b.textContent;ph.hidden=false;need.hidden=true}else{ph.hidden=true;ph.removeAttribute('src');need.hidden=false}
    frame.classList.remove('swap');void frame.offsetWidth;frame.classList.add('swap');
  }
  list.addEventListener('click',function(e){var b=e.target.closest('button');if(b)pick(b)});
})();

/* history timeline: click only, no scroll coupling */
(function(){
  var tabs=$$('.tl-nav button'),panels=$$('.tl-panel');if(!tabs.length)return;
  function sel(i,focus){
    tabs.forEach(function(t,n){var on=n===i;t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;if(on&&focus)t.focus()});
    panels.forEach(function(p,n){var on=n===i;p.classList.toggle('on',on);if(on)p.removeAttribute('hidden');else p.setAttribute('hidden','')});
  }
  tabs.forEach(function(t,n){
    t.addEventListener('click',function(){sel(n,false)});
    t.addEventListener('keydown',function(e){var k=e.key;if(k==='ArrowDown'||k==='ArrowRight'){e.preventDefault();sel((n+1)%tabs.length,true)}else if(k==='ArrowUp'||k==='ArrowLeft'){e.preventDefault();sel((n+tabs.length-1)%tabs.length,true)}});
  });
  sel(0,false);
})();

/* specials from data file */
fetch('data/specials.json').then(function(r){return r.json()}).then(function(s){
  var today=$('#spToday');
  if(s.current&&s.current.length){
    today.innerHTML='<h3>Today\'s specials</h3>'+s.current.map(function(x){return '<div class="sp-item"><b>'+esc(x.title)+'</b>'+(x.price!=null?' '+price(x.price):'')+'<small>'+esc((x.date?x.date+'. ':'')+(x.description||''))+'</small></div>'}).join('')+'<div class="btns" style="margin-top:20px"><a class="btn btn-p" href="'+esc(s.facebook)+'" target="_blank" rel="noopener">See the latest on Facebook</a></div>';
  }
  if(s.past&&s.past.length){$('#spPast').innerHTML=s.past.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')}
}).catch(function(){});

/* reviews */
(function(){
  var R=[{t:'A complete gem in the small town.',s:'From the Restaurantji review summary'},{t:'The service is consistently fast and friendly.',s:'From the Restaurantji review summary'}],i=0,q=$('#quote'),src=$('#revSrc'),cnt=$('#rvCount');if(!q)return;
  function show(k){i=(k+R.length)%R.length;q.innerHTML='<q>'+esc(R[i].t)+'</q>';src.textContent=R[i].s;cnt.textContent=(i+1)+' of '+R.length;q.classList.remove('swap');void q.offsetWidth;q.classList.add('swap')}
  $('#rvPrev').addEventListener('click',function(){show(i-1)});$('#rvNext').addEventListener('click',function(){show(i+1)});show(0);
})();

/* lightbox */
(function(){
  var lb=$('#lb'),tiles=$$('.gt'),k=0,fig=$('#lbFig'),img=$('#lbImg'),cap=$('#lbCap');if(!lb)return;
  function show(n){k=(n+tiles.length)%tiles.length;var t=tiles[k];cap.textContent=t.dataset.cap;fig.style.setProperty('--pa',t.dataset.a);fig.style.setProperty('--pb',t.dataset.b);
    if(t.dataset.img){img.hidden=false;img.src=t.dataset.img;img.alt=t.getAttribute('aria-label').replace('Open photo: ','')}else{img.hidden=true;img.removeAttribute('src')}}
  function open(n){show(n);if(lb.showModal)lb.showModal();else lb.setAttribute('open','')}
  tiles.forEach(function(t,n){t.addEventListener('click',function(){open(n)})});
  $('#lbX').addEventListener('click',function(){lb.close?lb.close():lb.removeAttribute('open')});
  $('#lbP').addEventListener('click',function(){show(k-1)});$('#lbN').addEventListener('click',function(){show(k+1)});
  lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('in'))lb.close()});
  lb.addEventListener('keydown',function(e){if(e.key==='ArrowRight')show(k+1);if(e.key==='ArrowLeft')show(k-1)});
})();
})();
