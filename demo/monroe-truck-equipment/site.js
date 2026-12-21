/* Monroe redesign concept: basics that work without the animation libraries */
(function(){
  'use strict';
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

  // photos from Monroe's public sites: hide any that fail so the layout keeps its dark fallback
  document.addEventListener('error',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('ph'))t.classList.add('bad')},true);
  $$('img.ph').forEach(function(im){if(im.complete&&im.naturalWidth===0&&im.currentSrc)im.classList.add('bad')});

  var R=document.body.getAttribute('data-root')||'';

  // header turns solid after the first scroll
  var hdr=$('#hdr');
  function onScroll(){hdr.classList.toggle('solid',(window.scrollY||0)>24)}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  // mobile menu
  var burger=$('#burger'),menu=$('#menu');
  function setMenu(open){burger.setAttribute('aria-expanded',open?'true':'false');burger.setAttribute('aria-label',open?'Close menu':'Open menu');menu.hidden=!open;document.body.style.overflow=open?'hidden':''}
  burger.addEventListener('click',function(){setMenu(burger.getAttribute('aria-expanded')!=='true')});
  $$('a',menu).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setMenu(false)});

  // locations: interactive US map and list
  var map=$('#map'),ll=$('#ll'),ld=$('#ld');
  if(map&&ll&&ld){
    Promise.all([fetch(R+'data/usmap.json').then(function(r){return r.json()}),fetch(R+'data/locations.json').then(function(r){return r.json()})]).then(function(r){
      var m=r[0],L=r[1],NS='http://www.w3.org/2000/svg';
      var svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 '+m.w+' '+m.h);svg.setAttribute('role','img');svg.setAttribute('aria-label','United States map with Monroe facility locations');
      var p1=document.createElementNS(NS,'path');p1.setAttribute('d',m.outline);p1.setAttribute('class','st-fill');svg.appendChild(p1);
      var p2=document.createElementNS(NS,'path');p2.setAttribute('d',m.borders);p2.setAttribute('class','st-line');svg.appendChild(p2);
      var pins={};
      Object.keys(m.pts).forEach(function(id){
        var g=document.createElementNS(NS,'g');g.setAttribute('class','pin');g.setAttribute('transform','translate('+m.pts[id][0]+' '+m.pts[id][1]+')');g.setAttribute('tabindex','0');g.setAttribute('role','button');
        var first=L.filter(function(x){return x.pin===id})[0];if(!first)return;
        g.setAttribute('aria-label',first.name);
        var a=document.createElementNS(NS,'circle');a.setAttribute('class','r');a.setAttribute('r','20');
        var b=document.createElementNS(NS,'circle');b.setAttribute('class','d');b.setAttribute('r','7.5');
        g.appendChild(a);g.appendChild(b);svg.appendChild(g);pins[id]=g;
        g.addEventListener('click',function(){select(first.id)});
        g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select(first.id)}});
      });
      map.appendChild(svg);
      function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
      function select(id){
        var x=L.filter(function(l){return l.id===id})[0];if(!x)return;
        $$('button',ll).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-id')===id)});
        Object.keys(pins).forEach(function(k){pins[k].classList.toggle('on',k===x.pin)});
        var q=encodeURIComponent(x.addr);
        ld.innerHTML='<h3>'+esc(x.name)+'</h3><p>'+esc(x.addr)+'</p><p><a href="tel:+1'+x.phone.replace(/\D/g,'')+'">'+esc(x.phone)+'</a></p><p>'+esc(x.note)+'</p><p><a class="lnk" href="https://www.google.com/maps/search/?api=1&query='+q+'" target="_blank" rel="noopener">Open in maps</a></p>';
      }
      $$('button',ll).forEach(function(b){b.addEventListener('click',function(){select(b.getAttribute('data-id'))})});
      select('monroe');
      document.dispatchEvent(new CustomEvent('map-ready'));
    }).catch(function(){
      // list still works without the map
      $$('button',ll).forEach(function(b){b.addEventListener('click',function(){$$('button',ll).forEach(function(x){x.classList.toggle('on',x===b)})})});
    });
  }
})();
(function(){var t=document.getElementById('mtrack');if(!t)return;var h=document.getElementById('mhint');
var step=function(d){var c=t.querySelector('.mp');var w=c?c.getBoundingClientRect().width+24:320;t.scrollBy({left:d*w,behavior:'smooth'})};
var p=document.getElementById('mprev'),n=document.getElementById('mnext');
if(p)p.addEventListener('click',function(){step(-1)});if(n)n.addEventListener('click',function(){step(1)});
t.addEventListener('scroll',function(){if(h&&t.scrollLeft>20)h.classList.add('done')},{passive:true});})();
(function(){var com=document.getElementById('commercial');if(!com)return;
var cps=[].slice.call(com.querySelectorAll('.cp')),bs=[].slice.call(com.querySelectorAll('.ix button')),hint=document.getElementById('chint');
if(!cps.length||cps.length!==bs.length)return;com.classList.add('is-tabs');
function show(i,user){cps.forEach(function(p,k){p.classList.toggle('on',k===i)});bs.forEach(function(b,k){b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i?'true':'false')});if(user&&hint)hint.classList.add('done')}
bs.forEach(function(b,k){b.addEventListener('click',function(){show(k,true)})});show(0,false);})();
