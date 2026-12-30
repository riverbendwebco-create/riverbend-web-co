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
window.VaultJump=function(y){if(lenis)lenis.scrollTo(y,{immediate:true,force:true});else scrollTo(0,y)};window.VaultTop=function(){VaultJump(0)};
var mm=gsap.matchMedia();
function has(s){return !!q(s)}

mm.add({phone:'(max-width:900px)',desk:'(min-width:901px)'},function(ctx){
  var phone=ctx.conditions.phone;

  /* 1. Hero: the room sinks back a little as you scroll on */
  if(has('#room')){gsap.fromTo('#room img',{yPercent:0,scale:1},{yPercent:9,scale:1.06,ease:'none',scrollTrigger:{trigger:'#top',start:'top top',end:'bottom top',scrub:true}});}

  /* Food: giant word drifts */
  if(has('#dWord')&&!phone){gsap.fromTo('#dWord',{x:'-5vw'},{x:'5vw',ease:'none',scrollTrigger:{trigger:'#stage',start:'top bottom',end:'bottom top',scrub:true}})}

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

  
  return function(){};
});

var t;function refresh(){clearTimeout(t);t=setTimeout(function(){ScrollTrigger.refresh()},150)}
document.addEventListener('vault:layout',refresh);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
window.addEventListener('load',refresh);
})();
