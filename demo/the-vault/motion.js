(function(){
'use strict';
if(!window.gsap||!window.ScrollTrigger)return;
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var q=function(s){return document.querySelector(s)},qa=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
gsap.registerPlugin(ScrollTrigger);
var lenis=null;
if(window.Lenis&&!matchMedia('(pointer:coarse)').matches){
  lenis=new Lenis({lerp:.11,smoothWheel:true});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(function(t){lenis.raf(t*1000)});gsap.ticker.lagSmoothing(0);
  document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href');if(id.length<2)return;var t=q(id);if(!t)return;e.preventDefault();lenis.scrollTo(t,{offset:id==='#top'?0:-70,duration:1.2})});
}
var mm=gsap.matchMedia();
function has(s){return !!q(s)}

mm.add({phone:'(max-width:900px)',desk:'(min-width:901px)'},function(ctx){
  var phone=ctx.conditions.phone;

  /* 1. Hero: unlock the vault */
  if(has('#heroStage')){
    var stage=q('#heroStage'),scene=q('#vaultScene'),door=q('.door'),wheel=q('.wheel'),bolts=qa('.bolt'),sheen=q('.sheenw'),copy=q('#heroCopy'),step=q('#stepIn');
    var S=scene.offsetWidth,need=Math.hypot(innerWidth,innerHeight)/2/(0.4353*S)*1.08;
    gsap.set(door,{transformPerspective:1800,transformOrigin:'8.2% 50%'});
    var tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:stage,start:'top top',end:function(){return '+='+Math.round(innerHeight*(phone?.7:.95))},scrub:.6,pin:true,anticipatePin:1,invalidateOnRefresh:true}});
    tl.to(wheel,{rotation:-540,svgOrigin:'300 300',duration:.5},0)
      .fromTo(sheen,{x:0},{x:900,duration:.55},0)
      .to(copy,{opacity:0,x:-60,duration:.22},.04)
      .to(bolts,{y:48,duration:.16,stagger:.008},.4)
      .to(door,{rotationY:-98,duration:.36,ease:'power2.in'},.56)
      .to(door,{opacity:0,duration:.04},.92)
      .to(scene,{scale:need,duration:.5,ease:'power2.in'},.5)
      .fromTo(step,{opacity:0,scale:.9},{opacity:1,scale:1,duration:.1},.9);
  }

  /* Food: giant word drifts */
  if(has('#dWord')&&!phone){gsap.fromTo('#dWord',{x:'-5vw'},{x:'5vw',ease:'none',scrollTrigger:{trigger:'#stage',start:'top bottom',end:'bottom top',scrub:true}})}

  /* Drinks: background warms toward burgundy */
  if(has('#drinks')){
    gsap.fromTo('#drinks',{backgroundColor:'#241811'},{backgroundColor:'#3d1719',ease:'none',scrollTrigger:{trigger:'#drinks',start:'top 85%',end:'bottom 25%',scrub:true}});
  }

  /* 5. Bloody Madness: type slides in, toppings rise */
  if(has('#madness')){
    var sp=qa('#madness .huge span');
    gsap.fromTo(sp[0],{x:'-12vw'},{x:0,ease:'none',scrollTrigger:{trigger:'#madness',start:'top 85%',end:'top 25%',scrub:.5}});
    gsap.fromTo(sp[1],{x:'12vw'},{x:0,ease:'none',scrollTrigger:{trigger:'#madness',start:'top 85%',end:'top 25%',scrub:.5}});
  }

  /* 7. Trail: brass route draws to The Vault */
  if(has('#routeLine')){
    var rl=q('#routeLine'),L=rl.getTotalLength();
    gsap.set(rl,{strokeDasharray:L,strokeDashoffset:L});
    gsap.set('.pin',{scale:.2,opacity:0,svgOrigin:'790 255'});
    var tt=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:'#mapbox',start:'top 78%',end:'bottom 50%',scrub:.6}});
    tt.to(rl,{strokeDashoffset:0,duration:1}).to('.pin',{scale:1,opacity:1,duration:.15,ease:'back.out(2)'},.9);
  }

  /* 8. Gallery reveal and closing seal */
  qa('.gt').forEach(function(t){gsap.fromTo(t,{clipPath:'inset(14% 14% 14% 14%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.9,ease:'power2.out',scrollTrigger:{trigger:t,start:'top 94%',once:true}})});
  if(has('#seal')){gsap.fromTo('#seal svg',{rotation:-200,scale:.72,transformOrigin:'50% 50%'},{rotation:0,scale:1,ease:'none',scrollTrigger:{trigger:'#close',start:'top 85%',end:'top 20%',scrub:.5}})}
  return function(){};
});

var t;function refresh(){clearTimeout(t);t=setTimeout(function(){ScrollTrigger.refresh()},150)}
document.addEventListener('vault:layout',refresh);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
window.addEventListener('load',refresh);
})();
