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
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){links.forEach(function(l){l.classList.remove('on')});var k=en.target.id;if(k==='top'||k==='inside')k='top';if(k==='madness'||k==='trail'||k==='gallery')k='specials';if(k==='food')k='menu';if(k==='close')k='visit';if(map[k])map[k].classList.add('on')}})},{rootMargin:'-45% 0px -50% 0px'});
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
    wt.textContent=d.word;fit();title.textContent=d.title;items.innerHTML=d.items.map(function(t){return '<li><span>'+esc(t.n)+'</span>'+(t.p?'<b>'+esc(t.p)+'</b>':'')+'</li>'}).join('');
    $$('button',tabs).forEach(function(b,n){b.setAttribute('aria-selected',n===k?'true':'false');b.tabIndex=n===k?0:-1});
    if(anim)[word,info].forEach(function(el){el.classList.remove('swap');void el.offsetWidth;el.classList.add('swap')});
  }
  tabs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(+b.dataset.i,true)});
  tabs.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();var k=(i+(e.key==='ArrowRight'?1:D.length-1))%D.length;show(k,true);$('#dt'+k).focus()}});
  var sx=null;$('#stage').addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  $('#stage').addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>60)show((i+(dx<0?1:D.length-1))%D.length,true)});
  show(0,false);
})();

/* drinks: on the page as a plain list and picture; with motion on, the section stays put while the scroll pours one drink after another (pour.js) */
(function(){
  var sec=$('#drinks'),list=$('#dl'),big=$('#dBig'),line=$('#dLine'),frame=$('#dframe'),stage=$('#dstage');if(!list)return;
  var imgs=$$('.dph',stage),B=$$('button',list),n=B.length,cur=0,want=0,busy=false,wash=null,pours=window.VaultPour&&!matchMedia('(prefers-reduced-motion: reduce)').matches,py=.62;
  function liq(b){var q=(b.dataset.liq||'#d98a2b,#6e2f0c,').split(',');return{c:[q[0],q[1]],k:q[2]}}
  function words(b){frame.classList.remove('swap');void frame.offsetWidth;big.textContent=b.textContent;line.textContent=b.dataset.line||'';frame.classList.add('swap')}
  function press(i){B.forEach(function(x,k){x.setAttribute('aria-pressed',k===i?'true':'false')});if(pours&&list.scrollWidth>list.clientWidth+4){var b=B[i];list.scrollTo({left:b.offsetLeft-list.offsetLeft-(list.clientWidth-b.offsetWidth)/2,behavior:'smooth'})}}
  function show(i){imgs.forEach(function(im,k){im.classList.toggle('on',k===i)});stage.style.setProperty('--acc',B[i].dataset.acc||'#6b2327')}
  function tint(i){if(!wash)return;var a=wash.children[0],b=wash.children[1],on=a.classList.contains('on')?a:b,off=on===a?b:a;off.style.setProperty('--c',liq(B[i]).c[1]);off.classList.add('on');on.classList.remove('on')}
  function next(){if(busy||want===cur)return;var i=want,f=imgs[cur],g=imgs[i],p=liq(B[cur]),q=liq(B[i]);
    function go(){if(want!==i){busy=false;return next()}tint(i);VaultPour.play(stage,{a:f,b:g,ca:p.c,cb:q.c,ice:q.k==='ice',foam:q.k==='foam',py:py,dur:Math.abs(i-cur)>1?1100:1250,mid:function(){words(B[i]);show(i)},done:function(){cur=i;busy=false;next()}})}
    busy=true;g.loading='eager';if(g.complete&&g.naturalWidth)go();else{var end=function(){g.onload=g.onerror=null;if(g.naturalWidth)go();else{cur=i;show(i);words(B[i]);busy=false;next()}};g.onload=end;g.onerror=end}}
  function to(i){if(i===want)return;want=i;press(i);next()}
  if(!pours){
    list.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=B.indexOf(b);cur=want=i;press(i);show(i);words(b)});stage.style.setProperty('--acc',B[0].dataset.acc||'#6b2327');return}
  /* the section holds still for the length of nine drinks */
  var wrap=$('.wrap',sec),head=document.createElement('div');head.className='head-in';head.appendChild($('.h2',sec));head.appendChild($('.lede',sec));wrap.insertBefore(head,wrap.firstChild);
  wash=document.createElement('div');wash.className='wash';wash.setAttribute('aria-hidden','true');wash.innerHTML='<i></i><i class="on"></i>';wash.children[1].style.setProperty('--c',liq(B[0]).c[1]);wrap.insertBefore(wash,wrap.firstChild);
  sec.classList.add('pours');imgs.forEach(function(im){im.style.objectPosition='50% '+py*100+'%'});
  function span(){return Math.max(1,sec.offsetHeight-wrap.offsetHeight)}
  function mark(){var h=head.firstChild,lh=parseFloat(getComputedStyle(h).fontSize)||30;sec.style.setProperty('--hl',(h.offsetHeight/lh).toFixed(2))}
  function at(){var r=sec.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight*1.2)return;var p=Math.max(0,Math.min(1,-r.top/span()));to(Math.round(p*(n-1)))}
  addEventListener('scroll',at,{passive:true});addEventListener('resize',function(){mark();at()});mark();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mark);
  list.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=B.indexOf(b),y=scrollY+sec.getBoundingClientRect().top+span()*i/(n-1);to(i);if(window.VaultJump)window.VaultJump(y);else scrollTo(0,y)});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();imgs.forEach(function(im){im.loading='eager'})}},{rootMargin:'120% 0px'}).observe(sec);
  document.dispatchEvent(new Event('vault:layout'));at();
})();

/* business info: keeps the page in step with data/business.json */
fetch('data/business.json').then(function(r){return r.json()}).then(function(b){
  $$('[data-biz=hoursLine]').forEach(function(n){n.textContent=b.hoursLine});
  $$('[data-biz=closedLine]').forEach(function(n){n.textContent=b.closedLine});
  $$('[data-biz=quick]').forEach(function(n){n.textContent='Open '+b.hoursLine+'. 114 W. Center St, South Wayne.'});
  var tb=$('#hoursBody');if(tb)tb.innerHTML=b.hours.map(function(h){return h.closed?'<tr class="closed"><th scope="row">'+h.day+'</th><td>Closed</td></tr>':'<tr><th scope="row">'+h.day+'</th><td>'+h.text+'</td></tr>'}).join('');
  var nt=$('#hoursNote');if(nt)nt.textContent=b.hoursNote;
}).catch(function(){});

/* specials from data file */
fetch('data/specials.json').then(function(r){return r.json()}).then(function(s){
  var today=$('#spToday');
  if(s.current&&s.current.length){
    today.innerHTML='<h3>Today\'s specials</h3>'+s.current.map(function(x){return '<div class="sp-item"><b>'+esc(x.title)+'</b>'+(x.price!=null?' '+price(x.price):'')+'<small>'+esc((x.date?x.date+'. ':'')+(x.description||''))+'</small></div>'}).join('')+'<div class="btns" style="margin-top:20px"><a class="btn btn-p" href="'+esc(s.facebook)+'" target="_blank" rel="noopener">See the latest on Facebook</a></div>';
  }
  if(s.past&&s.past.length){$('#spPast').innerHTML=s.past.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')}
}).catch(function(){});

})();

/* height of the button bar on phones */
(function(){var m=document.querySelector('.mbar');function f(){var h=m&&getComputedStyle(m).display!=='none'?m.offsetHeight:0;document.documentElement.style.setProperty('--mb',h+'px')}f();addEventListener('resize',f)})();
