(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var cl=function(x){return x<0?0:x>1?1:x};
var seg=function(t,a,b){return b===a?(t>=a?1:0):cl((t-a)/(b-a))};
var ez=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2};

/* nav gets a firmer plate once the visitor has scrolled */
var nav=$('#nav');
function sc(){nav.classList.toggle('scrolled',window.pageYOffset>40)}
window.addEventListener('scroll',sc,{passive:true});sc();

/* blueprint title block: only while the plan is being drawn. Reads scroll position with the same timeline units as the film; changes nothing in it. */
var tb=$('#tb'),stage=$('#stage');
if(tb&&stage&&!document.documentElement.classList.contains('flat')){
  var ticking=false;
  var upd=function(){
    ticking=false;
    var vw=window.innerWidth,vh=window.innerHeight,unit=vh*(vw<700?.56:.6);
    var top=stage.getBoundingClientRect().top+window.pageYOffset,t=(window.pageYOffset-top)/unit;
    var a=ez(seg(t,2.0,2.6))*(1-ez(seg(t,4.8,5.3)));
    tb.style.opacity=a.toFixed(3);tb.style.visibility=a<.01?'hidden':'visible';
    tb.style.transform='translate3d(0,'+((1-a)*12).toFixed(1)+'px,0)';
  };
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(upd)}},{passive:true});
  window.addEventListener('resize',upd);upd();
}

/* two areas of expertise: reveal each half */
var halves=$$('.half');
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.18});
  halves.forEach(function(h,i){h.style.transitionDelay=(i*.15)+'s';io.observe(h)});
}else{halves.forEach(function(h){h.classList.add('in')})}

/* contact: pick the kind of inquiry */
var form=$('#form'),tabs=$$('.seg button'),TXT={re:['Real estate and sales','How can we help?','Send real estate inquiry'],hc:['Home design and construction','Tell us about your land and your project','Request a consultation']};
function pick(k){
  tabs.forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-k')===k?'true':'false')});
  $$('.grp',form).forEach(function(g){g.hidden=g.getAttribute('data-k')!==k});
  $$('.fmark>span',form).forEach(function(s){s.hidden=s.getAttribute('data-k')!==k});
  $('#fmTxt').textContent=TXT[k][0];$('#descL').textContent=TXT[k][1];$('#fSend').textContent=TXT[k][2];
  $('#fnote').textContent='This is a demo form. It does not send anything yet.';
}
tabs.forEach(function(b){b.addEventListener('click',function(){pick(b.getAttribute('data-k'))})});

/* owners and leadership: gentle reveals, one count-up, linework drawn once */
var rv=$$('.rv');
function revealAll(){rv.forEach(function(e){e.classList.add('in')});$$('.band').forEach(function(b){b.classList.add('drawn')})}
var nums=$$('#nums b');
function count(){
  nums.forEach(function(b){
    var to=+b.getAttribute('data-to'),pre=b.getAttribute('data-pre')||'',suf=b.getAttribute('data-suf')||'',t0=null;
    function fmt(v){return pre+Math.round(v).toLocaleString('en-US')+suf}
    function st(ts){if(t0===null)t0=ts;var p=Math.min(1,(ts-t0)/1700),e=1-Math.pow(1-p,3);b.textContent=fmt(to*e);if(p<1)requestAnimationFrame(st)}
    b.textContent=fmt(0);requestAnimationFrame(st);
  });
}
var reduceM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduceM||!('IntersectionObserver' in window)){revealAll()}
else{
  var iv=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){
    var el=e.target;
    if(el.classList.contains('rv')){var sib=rv.indexOf(el);el.style.transitionDelay=((sib%4)*.08)+'s';el.classList.add('in')}
    if(el.id==='nums'){count()}
    if(el.classList.contains('band')){el.classList.add('drawn')}
    iv.unobserve(el);
  }})},{threshold:.15});
  rv.forEach(function(e){iv.observe(e)});$$('.band').forEach(function(b){iv.observe(b)});
  var nm=$('#nums');if(nm)iv.observe(nm);
}
})();

/* bios: always open on larger screens, collapsible on phones */
(function(){var mq=window.matchMedia('(max-width:640px)');var ds=[].slice.call(document.querySelectorAll('details.more'));
function sync(){ds.forEach(function(d){if(!mq.matches){d.open=true}else if(!d.dataset.touched){d.open=false}})}
ds.forEach(function(d){d.addEventListener('toggle',function(){if(mq.matches)d.dataset.touched='1'})});
sync();if(mq.addEventListener)mq.addEventListener('change',sync);else mq.addListener(sync)})();
