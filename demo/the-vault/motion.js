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

  /* 1. Hero: unlock the vault (wheel, bolts, then the door swings open on its hinge) */
  if(has('#heroStage')){
    var stage=q('#heroStage'),scene=q('#vaultScene'),door=q('.door'),wheel=q('.wheel'),bolts=qa('.bolt'),glare=q('.glare'),shade=q('.shade'),opening=q('.opening'),copy=q('#heroCopy'),step=q('#stepIn');
    var S=scene.offsetWidth,sr=scene.getBoundingClientRect(),cx=sr.left+sr.width/2,cy=sr.top+sr.height/2,far=Math.max(Math.hypot(cx,cy),Math.hypot(innerWidth-cx,cy),Math.hypot(cx,innerHeight-cy),Math.hypot(innerWidth-cx,innerHeight-cy)),need=far/(0.44*S)*1.06;
    gsap.set(door,{transformPerspective:1600,transformOrigin:'11% 50%'});
    gsap.set(opening,{filter:'brightness(.45)'});
    var tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:stage,start:'top top',end:function(){return '+='+Math.round(innerHeight*(phone?.8:1.05))},scrub:.9,pin:true,anticipatePin:1,invalidateOnRefresh:true}});
    tl.to(wheel,{rotation:-420,transformOrigin:'50% 50%',duration:.4,ease:'power2.inOut'},0)
      .to(glare,{opacity:.1,duration:.4},0)
      .to(copy,{opacity:0,x:-60,duration:.22},.04)
      .to(door,{x:-2,duration:.03},.34)
      .to(door,{x:0,duration:.03},.37)
      .to(bolts,{xPercent:-96,duration:.12,ease:'power1.inOut',stagger:.016},.36)
      .to(bolts,{opacity:0,duration:.05},.5)
      .to(opening,{filter:'brightness(1)',duration:.42,ease:'power1.in'},.52)
      .to(door,{rotationY:-104,duration:.42,ease:'power2.inOut'},.52)
      .to(shade,{opacity:1,duration:.42,ease:'power2.in'},.52)
      .to(scene,{scale:need,duration:.44,ease:'power2.in'},.54)
      .to(door,{opacity:0,duration:.04},.96)
      .fromTo(step,{opacity:0,scale:.9},{opacity:1,scale:1,duration:.07},.93);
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
  if(has('#seal')){gsap.fromTo('#seal svg',{rotation:-200,scale:.72,transformOrigin:'50% 50%'},{rotation:0,scale:1,ease:'none',scrollTrigger:{trigger:'#close',start:'top 85%',end:'top 20%',scrub:.5}})}
  return function(){};
});

var t;function refresh(){clearTimeout(t);t=setTimeout(function(){ScrollTrigger.refresh()},150)}
document.addEventListener('vault:layout',refresh);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
window.addEventListener('load',refresh);
})();
