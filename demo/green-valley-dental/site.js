/* Green Valley Dental concept: interactions that never depend on animation. */
(function(){
  'use strict';
  var d=document,$=function(s,r){return (r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
  d.documentElement.classList.remove('nojs');

  /* nav: transparent over hero, solid after scroll */
  var nav=$('.nav'),hero=$('.hero,.phead');
  var jump=$('.jump');
  function navState(){ if(nav){ var on=(window.scrollY||0)>(hero?Math.min(hero.offsetHeight-120,60):10); nav.classList.toggle('solid',on); if(jump)jump.classList.toggle('solid',on);} }
  if(nav){ navState(); window.addEventListener('scroll',navState,{passive:true}); }

  /* jump bar: highlight the section in view */
  if(jump&&'IntersectionObserver' in window){
    var links=$$('a',jump),map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a});
    var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.remove('on')});var a=map[e.target.id];if(a){a.classList.add('on');if(jump.scrollWidth>jump.clientWidth)jump.scrollTo({left:a.offsetLeft-20,behavior:'smooth'})}}})},{rootMargin:'-45% 0px -50% 0px'});
    Object.keys(map).forEach(function(id){var el=d.getElementById(id);if(el)io2.observe(el)});
  }

  /* mobile menu */
  var burger=$('.burger'),menu=$('.menu');
  function setMenu(o){ if(!burger||!menu)return; burger.setAttribute('aria-expanded',o); burger.setAttribute('aria-label',o?'Close menu':'Open menu'); menu.classList.toggle('open',o); d.body.classList.toggle('menu-open',o); d.documentElement.style.overflow=o?'hidden':''; }
  if(burger){ burger.addEventListener('click',function(){setMenu(burger.getAttribute('aria-expanded')!=='true')}); $$('a',menu).forEach(function(a){a.addEventListener('click',function(){setMenu(false)})}); d.addEventListener('keydown',function(e){if(e.key==='Escape')setMenu(false)}); }

  /* tabs helper (click, arrow keys) */
  function tabs(root,onChange){
    var bt=$$('[role=tab]',root);
    function pick(i,focus){ bt.forEach(function(b,j){b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1}); if(focus)bt[i].focus(); onChange(bt[i].getAttribute('data-k'),i); }
    bt.forEach(function(b,i){ b.addEventListener('click',function(){pick(i)}); b.addEventListener('keydown',function(e){ if(e.key==='ArrowRight'){e.preventDefault();pick((i+1)%bt.length,1)} if(e.key==='ArrowLeft'){e.preventDefault();pick((i-1+bt.length)%bt.length,1)} }); });
    return pick;
  }

  /* service explorer */
  var svc=$('[data-svc]');
  if(svc){
    var panels=$$('[data-cat]',svc), side=$('[data-svc-side]',svc);
    var lines={pre:'Everyday care for every age, kept simple.',cos:'Changes to how your smile looks, planned around you.',res:'Repairs that look and feel natural.',spe:'Focused care for specific needs.'};
    tabs($('.tabs',svc),function(k){ panels.forEach(function(p){p.hidden=p.getAttribute('data-cat')!==k}); if(side&&lines[k])$('[data-side-line]',side).textContent=lines[k]; var f=$('.svc-list li',panels.filter(function(p){return !p.hidden})[0]); open(f); });
    $$('.svc-list li',svc).forEach(function(li){ $('button',li).addEventListener('click',function(){open(li)}); });
    function open(li){ if(!li)return; $$('.svc-list li',li.parentNode.parentNode).forEach(function(x){x.classList.toggle('on',x===li);$('button',x).setAttribute('aria-expanded',x===li)}); }
    panels.forEach(function(p){ open($('.svc-list li',p)); });
    panels.forEach(function(p,i){ p.hidden=i!==0; });
  }

  /* membership selector */
  var mem=$('[data-mem]');
  if(mem){
    var P={adult:{new:350,renew:330},child:{new:305,renew:285}},st={who:'adult',kind:'new'};
    var priceEl=$('[data-price]',mem),whoEl=$('[data-who]',mem),fluor=$('[data-child-only]',mem);
    function render(){
      var target=P[st.who][st.kind];
      priceEl.textContent='$'+target;
      whoEl.textContent=(st.kind==='new'?'New ':'Renewing ')+(st.who==='adult'?'adult':'child')+' member, per year';
      if(fluor)fluor.hidden=st.who!=='child';
      $$('[data-seg] button',mem).forEach(function(b){var g=b.parentNode.getAttribute('data-seg');b.setAttribute('aria-pressed',st[g]===b.getAttribute('data-v'))});
      d.dispatchEvent(new CustomEvent('gv-mem',{detail:{fee:target}}));
    }
    $$('[data-seg] button',mem).forEach(function(b){b.addEventListener('click',function(){st[b.parentNode.getAttribute('data-seg')]=b.getAttribute('data-v');render()})});
    render();
    window.__gvFee=function(){return P[st.who][st.kind]};
  }

  /* savings calculator (office's posted example fees only) */
  var calc=$('[data-calc]');
  if(calc){
    var boxes=$$('input[type=checkbox]',calc);
    function money(n){return '$'+n.toLocaleString('en-US')}
    function upd(){
      var u=0,m=0,c=0; boxes.forEach(function(b){ if(b.checked){u+=+b.getAttribute('data-u');m+=+b.getAttribute('data-m');c++} });
      var fee=window.__gvFee?window.__gvFee():350, without=u, withp=m+fee, diff=without-withp;
      $('[data-u]',calc).textContent=money(without); $('[data-f]',calc).textContent=money(fee); $('[data-m]',calc).textContent=money(m); $('[data-w]',calc).textContent=money(withp);
      var net=$('[data-net]',calc);
      net.textContent=c?(diff>=0?'Difference: '+money(diff)+' saved':'Difference: '+money(-diff)+' more'):'Pick services to compare';
    }
    boxes.forEach(function(b){b.addEventListener('change',upd)}); d.addEventListener('gv-mem',upd); upd();
  }

  /* testimonials: manual only, no auto-rotate */
  var rev=$('[data-rev]');
  if(rev){
    var Q=JSON.parse($('[data-rev-json]',rev).textContent),i=0,bq=$('blockquote',rev),by=$('.by',rev),cnt=$('[data-count]',rev),box=$('.flip',rev);
    function show(n){ i=(n+Q.length)%Q.length; box.style.opacity=0; setTimeout(function(){ bq.textContent='\u201C'+Q[i].q+'\u201D'; if(Q[i].q.length>110)bq.setAttribute('data-long','');else bq.removeAttribute('data-long'); by.textContent=Q[i].n; cnt.textContent=(i+1)+' of '+Q.length; box.style.opacity=1; },(window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:260)); }
    $('.prev',rev).addEventListener('click',function(){show(i-1)}); $('.next',rev).addEventListener('click',function(){show(i+1)});
    bq.textContent='\u201C'+Q[0].q+'\u201D'; by.textContent=Q[0].n; cnt.textContent='1 of '+Q.length;
  }

  /* location selector */
  var loc=$('[data-loc]');
  if(loc){
    var L=JSON.parse($('[data-loc-json]',loc).textContent),mapEl=$('.map',loc),cur='monroe';
    function mapFor(k){ var q=encodeURIComponent(L[k].addr); mapEl.innerHTML='<iframe title="Map of the '+L[k].name+' office" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q='+q+'&output=embed"></iframe>'; }
    function setLoc(k){
      cur=k; var o=L[k];
      $('[data-addr]',loc).innerHTML=o.line1+'<br>'+o.line2;
      $('[data-hours]',loc).innerHTML=o.hours.map(function(h){return '<li><b>'+h[0]+'</b><span>'+h[1]+'</span></li>'}).join('');
      $('[data-dir]',loc).href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(o.addr);
      $('[data-page]',loc).href=o.page; $('[data-req]',loc).href=(d.body.getAttribute('data-root')||'')+'contact/?loc='+k+'#request';
      $('[data-pagename]',loc).textContent=o.name;
      if(mapEl.getAttribute('data-ready'))mapFor(k);
    }
    tabs($('.tabs',loc),function(k){setLoc(k)});
    setLoc('monroe');
    var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){mapEl.setAttribute('data-ready',1);mapFor(cur);io.disconnect()}})},{rootMargin:'300px'}):null;
    if(io)io.observe(mapEl);else{mapEl.setAttribute('data-ready',1);mapFor(cur)}
  }

  /* contact form: opens the visitor's email app, stores nothing */
  var cf=$('[data-mailform]');
  if(cf){
    var qs=new URLSearchParams(location.search);if(qs.get('loc')&&cf.elements.loc)cf.elements.loc.value=qs.get('loc');
    cf.addEventListener('submit',function(e){
      e.preventDefault();var f=cf.elements;
      var body='Name: '+f.name.value+'\nPhone: '+f.phone.value+'\nPreferred office: '+f.loc.value+'\nPreferred days or times: '+f.when.value+'\n\nPlease contact me to schedule an appointment.';
      location.href='mailto:frontdesk@greenvalleydds.com?subject='+encodeURIComponent('Appointment request')+'&body='+encodeURIComponent(body);
    });
  }
})();
