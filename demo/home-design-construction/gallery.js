(function(){
var sec=document.getElementById('projects');if(!sec)return;
var items=[].slice.call(sec.querySelectorAll('.gi'));if(!items.length)return;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var html=document.documentElement;
/* ---- parallax ---- */
var par=[];
var cta=document.getElementById('gcta'),ctaImg=cta&&cta.querySelector('.gcbg img');
var tick=false;
function px(){
  tick=false;var vh=window.innerHeight;
  par.forEach(function(p){var r=p.f.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)return;
    var t=(r.top+r.height/2-vh/2)/(vh/2+r.height/2);t=Math.max(-1,Math.min(1,t));
    p.im.style.transform='translate3d(0,'+(-t*r.height*.055).toFixed(1)+'px,0)'});
  if(ctaImg){var r=cta.getBoundingClientRect();if(r.bottom>0&&r.top<vh){var t=(r.top+r.height/2-vh/2)/(vh/2+r.height/2);ctaImg.style.transform='translate3d(0,'+(-t*r.height*.07).toFixed(1)+'px,0)'}}
}
if(!reduce){window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(px)}},{passive:true});window.addEventListener('resize',px);px()}
/* ---- slideshow ---- */
var tr=document.getElementById('gtr'),sl=document.getElementById('gsl'),pb=document.getElementById('gpb'),cnt=document.getElementById('gcnt'),
    bprev=document.getElementById('gprev'),bnext=document.getElementById('gnext'),bpp=document.getElementById('gpp');
var idx=0,userPaused=false,hover=false,hidden=false,prog=0,last=0,DUR=6000,viewerOpen=function(){var g=document.getElementById('gv');return g&&!g.hidden};
function pos(k,instant){
  var it=items[k];if(!it)return;
  var x=it.offsetLeft-(sl.clientWidth-it.offsetWidth)/2;
  if(instant){tr.classList.add('nt')}
  tr.style.transform='translate3d('+(-x)+'px,0,0)';
  if(instant){void tr.offsetWidth;tr.classList.remove('nt')}
}
function slideTo(k,instant){
  idx=(k+items.length)%items.length;pos(idx,instant);
  items.forEach(function(i,n){i.classList.toggle('on',n===idx);i.setAttribute('aria-current',n===idx?'true':'false');i.tabIndex=0});
  cnt.textContent=(idx+1)+' / '+items.length;prog=0;if(pb)pb.style.transform='scaleX(0)';
}
function setPaused(p){userPaused=p;bpp.setAttribute('aria-pressed',p?'true':'false');bpp.setAttribute('aria-label',p?'Play slideshow':'Pause slideshow')}
function loop(t){
  if(!last)last=t;var dt=Math.min(100,t-last);last=t;
  if(!reduce&&!userPaused&&!hover&&!hidden&&!viewerOpen()){prog+=dt/DUR;if(pb)pb.style.transform='scaleX('+Math.min(1,prog)+')';if(prog>=1)slideTo(idx+1)}
  requestAnimationFrame(loop)
}
slideTo(0,true);
if(reduce){setPaused(true)}else{requestAnimationFrame(loop)}
bprev.addEventListener('click',function(){slideTo(idx-1)});
bnext.addEventListener('click',function(){slideTo(idx+1)});
bpp.addEventListener('click',function(){setPaused(!userPaused)});
sl.addEventListener('mouseenter',function(){hover=true});sl.addEventListener('mouseleave',function(){hover=false});
document.addEventListener('visibilitychange',function(){hidden=document.hidden});
window.addEventListener('resize',function(){pos(idx,true)});
window.addEventListener('load',function(){pos(idx,true)});
var tx=0,ty=0,tid=null,moved=false;
tr.addEventListener('pointerdown',function(e){tid=e.pointerId;tx=e.clientX;ty=e.clientY;moved=false;hover=true});
tr.addEventListener('pointerup',function(e){if(e.pointerId!==tid)return;tid=null;var dx=e.clientX-tx,dy=e.clientY-ty;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2){moved=true;slideTo(idx+(dx<0?1:-1))}
  if(e.pointerType!=='mouse')hover=false});
tr.addEventListener('pointercancel',function(){tid=null;hover=false});

/* ---- viewer ---- */
var gv=document.getElementById('gv'),img=document.getElementById('gvi'),stage=document.getElementById('gvs'),
    num=document.getElementById('gvn'),cap=document.getElementById('gvc'),th=document.getElementById('gvt'),
    bx=document.getElementById('gvx'),bp=document.getElementById('gvp'),bn=document.getElementById('gvnx');
var cur=0,opener=null,busy=false;
var data=items.map(function(i){return{full:i.getAttribute('data-full'),thumb:i.getAttribute('data-thumb'),t:i.getAttribute('data-title'),a:i.getAttribute('data-alt')}});
var tbs=data.map(function(d,k){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-label','Photo '+(k+1)+': '+d.t);b.innerHTML='<img src="'+d.thumb+'" alt="" loading="lazy">';b.addEventListener('click',function(){show(k)});th.appendChild(b);return b});
function pre(k){var i=new Image();i.src=data[(k+data.length)%data.length].full}
function label(){num.textContent=(cur+1)+' / '+data.length;cap.textContent=data[cur].t;
  tbs.forEach(function(b,k){b.setAttribute('aria-selected',k===cur?'true':'false')});
  var s=tbs[cur];if(s&&s.scrollIntoView){try{th.scrollTo({left:s.offsetLeft-th.clientWidth/2+s.clientWidth/2,behavior:reduce?'auto':'smooth'})}catch(e){}}}
function setImg(k){cur=(k+data.length)%data.length;img.src=data[cur].full;img.alt=data[cur].a;label();pre(cur+1);pre(cur-1)}
function show(k){
  if(k===cur||busy)return;
  if(reduce||!img.animate){setImg(k);return}
  busy=true;var dir=k>cur||(cur===data.length-1&&k===0)?1:-1;
  var out=img.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-24*dir)+'px)'}],{duration:200,easing:'ease-in',fill:'forwards'});
  out.onfinish=function(){
    setImg(k);
    var go=function(){var inn=img.animate([{opacity:0,transform:'translateX('+(24*dir)+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'});inn.onfinish=function(){out.cancel();busy=false}};
    if(img.decode){img.decode().then(go,go)}else{go()}
  }
}
function rectOf(k){var f=items[k].querySelector('.gm');return f.getBoundingClientRect()}
function flip(from,toOpen){
  var d=img.getBoundingClientRect();if(!d.width||!from||!img.animate)return null;
  var sw=from.width,sh=from.height,s=Math.max(sw/d.width,sh/d.height);
  var vw=sw/s,vh=sh/s,ix=Math.max(0,(d.width-vw)/2),iy=Math.max(0,(d.height-vh)/2);
  var dx=(from.left+sw/2)-(d.left+d.width/2),dy=(from.top+sh/2)-(d.top+d.height/2);
  var a={transform:'translate('+dx+'px,'+dy+'px) scale('+s+')',clipPath:'inset('+iy+'px '+ix+'px)'},b={transform:'none',clipPath:'inset(0px 0px)'};
  return img.animate(toOpen?[a,b]:[b,a],{duration:640,easing:'cubic-bezier(.2,.7,.2,1)',fill:toOpen?'none':'forwards'});
}
function open(k,el){
  opener=el;cur=k;html.style.overflow='hidden';
  gv.hidden=false;setImg(k);
  void gv.offsetWidth;gv.classList.add('open');bx.focus({preventScroll:true});
  var start=function(){var an=flip(rectOf(k),true);if(an){var f=document.querySelectorAll('.gvx,.gvb');}};
  if(!reduce){if(img.decode){img.decode().then(start,start)}else{start()}}
}
function close(){
  if(gv.hidden)return;
  slideTo(cur,true);
  var done=function(){gv.hidden=true;gv.classList.remove('open');html.style.overflow='';img.getAnimations&&img.getAnimations().forEach(function(a){a.cancel()});if(opener)opener.focus({preventScroll:true})};
  var fr=rectOf(cur),vh=window.innerHeight,vis=fr.bottom>0&&fr.top<vh;
  gv.style.opacity=0;
  if(!reduce&&vis&&img.animate){var an=flip(fr,false);if(an){an.onfinish=function(){gv.style.opacity='';done()};return}}
  setTimeout(function(){gv.style.opacity='';done()},reduce?0:380);
}
items.forEach(function(it,k){it.addEventListener('click',function(e){if(moved){moved=false;e.preventDefault();return}if(k!==idx){slideTo(k)}else{open(k,it)}})});
bx.addEventListener('click',close);bp.addEventListener('click',function(){show(cur-1)});bn.addEventListener('click',function(){show(cur+1)});
stage.addEventListener('click',function(e){if(e.target===stage)close()});
document.addEventListener('keydown',function(e){
  if(gv.hidden)return;
  if(e.key==='Escape'){close()}else if(e.key==='ArrowRight'){show(cur+1)}else if(e.key==='ArrowLeft'){show(cur-1)}
  else if(e.key==='Tab'){var f=[].slice.call(gv.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null});if(!f.length)return;var a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});
/* swipe */
var sx=0,sy=0,sid=null;
stage.addEventListener('pointerdown',function(e){if(e.target.closest('.gvb'))return;sid=e.pointerId;sx=e.clientX;sy=e.clientY});
stage.addEventListener('pointerup',function(e){if(e.pointerId!==sid)return;sid=null;var dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2){show(cur+(dx<0?1:-1))}else if(dy>90&&Math.abs(dy)>Math.abs(dx)*1.5){close()}});
stage.addEventListener('pointercancel',function(){sid=null});
})();
