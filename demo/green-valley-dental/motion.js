/* Scroll motion. The page is complete without this file; GSAP only adds polish. */
(function(){
  'use strict';
  if(!window.gsap||!window.ScrollTrigger)return;
  var gsap=window.gsap,ST=window.ScrollTrigger;
  gsap.registerPlugin(ST); if(window.SplitText)gsap.registerPlugin(window.SplitText);
  var $=function(s){return document.querySelector(s)},has=function(s){return !!document.querySelector(s)};
  var mm=gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)',function(){
    var root=document.documentElement; root.classList.add('js-motion');

    /* gentle smooth scroll: light touch, no lag; native on touch */
    var lenis=null;
    if(window.Lenis){
      lenis=new window.Lenis({lerp:.14,smoothWheel:true,anchors:true});
      lenis.on('scroll',ST.update);
      gsap.ticker.add(function(t){lenis.raf(t*1000)}); gsap.ticker.lagSmoothing(0);
    }

    /* hero: lines rise, photo opens from an arch, nav settles */
    if(has('.hero h1')){
      var h1=$('.hero h1'),lines=h1.querySelectorAll('span');
      var tl=gsap.timeline({defaults:{ease:'power4.out'}});
      tl.from('.nav',{yPercent:-100,duration:.9},0)
        .fromTo('.hero .arch',{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.5,ease:'power3.inOut',clearProps:'clipPath'},.1)
        .from('.hero .arch img',{scale:1.25,duration:1.9},.1);
      if(window.SplitText){
        var sp=window.SplitText.create(h1,{type:'lines',mask:'lines',linesClass:'ln'});
        tl.from(sp.lines,{yPercent:110,duration:1.15,stagger:.14},.25);
      }else{ tl.from(lines,{yPercent:40,autoAlpha:0,duration:1,stagger:.14},.25); }
      tl.from('.hero .lead,.hero .btns,.hero-note',{y:24,autoAlpha:0,duration:.9,stagger:.1},.9);
      /* photo drifts and grows as the hero leaves */
      gsap.to('.hero .arch img',{scale:1.14,yPercent:6,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
      gsap.to('.hero .wrap > div:first-child',{yPercent:-10,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
    }

    /* botanical line draws as you read */
    gsap.utils.toArray('.vine').forEach(function(v){
      if(v.closest('.hero')){ v.querySelectorAll('path:not(.lf)').forEach(function(p){var l=p.getTotalLength();p.style.strokeDasharray=l;p.style.strokeDashoffset=l;gsap.to(p,{strokeDashoffset:0,duration:2.6,ease:'power2.inOut',delay:.6});}); return; }
      var ps=v.querySelectorAll('path:not(.lf)');
      ps.forEach(function(p){ var len=p.getTotalLength?p.getTotalLength():1200; p.style.strokeDasharray=len; p.style.strokeDashoffset=len;
        gsap.to(p,{strokeDashoffset:0,ease:'none',scrollTrigger:{trigger:v.closest('section,header')||v,start:'top 85%',end:'bottom 35%',scrub:.8}}); });
      gsap.from(v.querySelectorAll('.lf'),{scale:0,transformOrigin:'50% 50%',stagger:.12,ease:'back.out(2)',scrollTrigger:{trigger:v.closest('section,header')||v,start:'top 60%',once:true}});
    });

    /* statement headings: line reveal once */
    if(window.SplitText){
      gsap.utils.toArray('[data-lines]').forEach(function(el){
        var s=window.SplitText.create(el,{type:'lines',mask:'lines'});
        gsap.from(s.lines,{yPercent:105,duration:1,stagger:.1,ease:'power4.out',scrollTrigger:{trigger:el,start:'top 85%',once:true}});
      });
    }

    /* signature smile: a short pin; the photo opens from an arch and comes into focus */
    if(has('.smile-stage')){
      var fig=$('.smile-fig'),img=$('.smile-fig img'),copy=$('.smile-copy');
      var mob=window.matchMedia('(max-width:860px)').matches;
      var t=gsap.timeline({scrollTrigger:{trigger:'.smile-stage',start:'top top',end:mob?'+=50%':'+=85%',pin:true,scrub:.6,anticipatePin:1}});
      t.fromTo(fig,{clipPath:mob?'inset(22% 12% 30% 12% round 50% 50% 3px 3px)':'inset(14% 30% 18% 30% round 50% 50% 3px 3px)'},{clipPath:'inset(0% 0% 0% 0% round 0% 0% 0px 0px)',ease:'power2.inOut',duration:1},0)
       .fromTo(img,{scale:1.3,filter:'blur(14px)'},{scale:1,filter:'blur(0px)',ease:'power2.out',duration:1},0)
       .fromTo(copy,{yPercent:12,autoAlpha:0},{yPercent:0,autoAlpha:1,ease:'power2.out',duration:.55},.5);
    }

    /* doctor and team photos drift slightly */
    gsap.utils.toArray('[data-drift] img').forEach(function(im){
      gsap.fromTo(im,{yPercent:-5,scale:1.1},{yPercent:5,ease:'none',scrollTrigger:{trigger:im.parentNode,start:'top bottom',end:'bottom top',scrub:.6}});
    });

    /* membership card number counts up when it arrives */
    if(has('[data-price]')){
      ST.create({trigger:'[data-mem]',start:'top 75%',once:true,onEnter:function(){gsap.from('[data-mem] .card',{y:40,autoAlpha:0,duration:.9,ease:'power3.out'})}});
    }

    /* first visit timeline: line fills, steps light up */
    if(has('.steps')){
      var steps=gsap.utils.toArray('.step'),fill=$('.steps .fill');
      gsap.fromTo(fill,{'--p':0},{'--p':1,ease:'none',scrollTrigger:{trigger:'.steps',start:'top 60%',end:'bottom 70%',scrub:.5}});
      steps.forEach(function(s){ ST.create({trigger:s,start:'top 65%',onEnter:function(){s.classList.add('on')},onLeaveBack:function(){s.classList.remove('on')}}); });
    }

    /* team row: cards rise once */
    if(has('.row .person')){
      gsap.from('.row .person',{y:40,autoAlpha:0,duration:.9,stagger:.09,ease:'power3.out',scrollTrigger:{trigger:'.row',start:'top 85%',once:true}});
    }

    window.addEventListener('load',function(){ST.refresh()});
    return function(){ if(lenis)lenis.destroy(); root.classList.remove('js-motion'); };
  });
})();
