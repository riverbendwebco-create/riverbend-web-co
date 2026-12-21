/* Monroe redesign concept: scroll experience. GSAP, ScrollTrigger, SplitText and Lenis (vendored, unmodified).
   Everything runs inside gsap.matchMedia for no-preference motion. If a library is missing or the visitor prefers
   reduced motion, nothing here runs and the page is a complete static site. */
(function(){
  'use strict';
  var gsap=window.gsap,ST=window.ScrollTrigger;
  if(!gsap||!ST)return;
  gsap.registerPlugin(ST);
  if(window.SplitText)gsap.registerPlugin(window.SplitText);
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
  var root=document.documentElement;
  var hh=function(){return $('#hdr').offsetHeight};
  var lenis=null;
  ST.config({ignoreMobileResize:true});

  var mm=gsap.matchMedia();

  /* ---------- snow (canvas, only while visible) ---------- */
  function snow(cv,opt){
    var ctx=cv.getContext('2d'),W=0,H=0,flakes=[],run=false,raf=0,dpr=Math.min(window.devicePixelRatio||1,2);
    function size(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.round(Math.min(opt.max,W*H/opt.area));flakes=[];for(var i=0;i<n;i++)flakes.push(mk(true))}
    function mk(init){var z=Math.random();return {x:Math.random()*W,y:init?Math.random()*H:-10,z:z,r:.6+z*opt.size,v:.35+z*opt.speed,s:Math.random()*6.28}}
    function tick(t){
      ctx.clearRect(0,0,W,H);
      for(var i=0;i<flakes.length;i++){var f=flakes[i];
        f.y+=f.v;f.x+=Math.sin(t/1400+f.s)*.35*f.z+opt.wind*f.z;
        if(f.y>H+10||f.x>W+10||f.x<-10){flakes[i]=mk(false);flakes[i].x=Math.random()*W;continue}
        ctx.globalAlpha=.25+f.z*.6;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill();}
      raf=requestAnimationFrame(tick)}
    function start(){if(run)return;run=true;raf=requestAnimationFrame(tick)}
    function stop(){run=false;cancelAnimationFrame(raf)}
    size();
    var io=new IntersectionObserver(function(e){e[0].isIntersecting?start():stop()},{threshold:0});io.observe(cv);
    var ro=window.ResizeObserver?new ResizeObserver(size):null;if(ro)ro.observe(cv);
    return function(){stop();io.disconnect();if(ro)ro.disconnect();ctx.clearRect(0,0,W,H)};
  }

  /* ---------- base: lenis, progress, intro, hero, reveals ---------- */
  mm.add('(prefers-reduced-motion: no-preference)',function(){
    var cleanups=[];
    root.classList.add('gsap-on');

    // smooth scrolling
    if(window.Lenis){
      lenis=new window.Lenis({lerp:.1,smoothWheel:true});
      lenis.on('scroll',ST.update);
      var tk=function(t){lenis.raf(t*1000)};gsap.ticker.add(tk);gsap.ticker.lagSmoothing(0);
      cleanups.push(function(){gsap.ticker.remove(tk);lenis.destroy();lenis=null});
      $$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){
        var id=a.getAttribute('href');if(id.length<2)return;
        var t=id==='#top'?0:$(id);if(t==null)return;e.preventDefault();
        lenis.scrollTo(t,{offset:t===0?0:-hh()+1,duration:1.6,easing:function(x){return 1-Math.pow(1-x,4)}});
      })});
      $('#burger').addEventListener('click',function(){var open=$('#burger').getAttribute('aria-expanded')==='true';open?lenis.stop():lenis.start()});
    }

    // progress line
    gsap.to('#prog',{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:true}});

    // snow
    var s1=snow($('#snow1'),{max:140,area:9000,size:2.2,speed:1.3,wind:.25});cleanups.push(s1);
    var s2=snow($('#snow2'),{max:260,area:6000,size:2.6,speed:2.1,wind:.5});cleanups.push(s2);

    /* --- hero --- */
    var hero=$('.hero'),truck=$('.hero-truck'),timg=$('.hero-truck .ph'),word=$('.hero-word'),lines=$$('.hl .li'),hbg=$('.hero-bg'),row=$('.hero-row');
    var small=innerWidth<860;
    gsap.set(lines,{yPercent:115});gsap.set(row,{opacity:0,y:30});gsap.set(timg,{opacity:0,scale:1.14});
    gsap.set(truck,{transformOrigin:'50% 62%'});
    var htl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:hero,start:'top top',end:'+='+Math.round(innerHeight*(small?1:1.15)),pin:true,scrub:.7,anticipatePin:1}});
    htl.to(truck,{scale:small?1.55:1.5,x:small?'-16vw':'-10vw',y:'7vh',rotation:-2.4,duration:1},0)
       .to(word,{x:'-14vw',duration:1},0)
       .to(hbg,{opacity:.35,duration:1},0)
       .to(lines,{yPercent:-125,duration:.45,stagger:.07},.08)
       .to(row,{opacity:0,y:-30,duration:.35},.05)
       .to(truck,{opacity:0,duration:.3},.72)
       .to(word,{opacity:.0,duration:.3},.7);
    // pointer parallax (mouse only)
    if(window.matchMedia('(pointer:fine)').matches){
      var qx=gsap.quickTo(timg,'x',{duration:1.2,ease:'power3'}),qy=gsap.quickTo(timg,'y',{duration:1.2,ease:'power3'}),qw=gsap.quickTo(word,'y',{duration:1.6,ease:'power3'});
      var mv=function(e){var nx=e.clientX/innerWidth-.5,ny=e.clientY/innerHeight-.5;qx(nx*-26);qy(ny*-16);qw(ny*22)};
      hero.addEventListener('pointermove',mv);cleanups.push(function(){hero.removeEventListener('pointermove',mv)});
    }

    /* --- intro curtain, then the hero lines rise --- */
    var intro=$('#intro'),seen=false;try{seen=!!sessionStorage.getItem('mteIntro');sessionStorage.setItem('mteIntro','1')}catch(e){}
    var started=false,reveal=function(){
      if(started)return;started=true;
      var tl=gsap.timeline();
      tl.to(intro,{'--p':1,duration:seen?.15:.9,ease:'power2.inOut'})
        .to(intro,{yPercent:-100,duration:.8,ease:'power3.inOut',onComplete:function(){intro.style.display='none'}})
        .to(timg,{opacity:1,scale:1,duration:1.6,ease:'power3.out'},'-=.45')
        .to(lines,{yPercent:0,duration:1.1,stagger:.12,ease:'power4.out'},'-=1.3')
        .to(row,{opacity:1,y:0,duration:.9,ease:'power3.out'},'-=.7');
    };
    var ready=Promise.race([document.fonts&&document.fonts.ready,new Promise(function(r){setTimeout(r,1400)})]);
    ready.then(reveal);
    setTimeout(function(){reveal();intro.style.display='none';gsap.set([lines,row,timg],{clearProps:'opacity,transform'})},seen?3200:4200);

    /* --- statement words and numbers --- */
    var stp=$('#stp');
    if(stp){
      var words=stp.textContent.trim().split(/\s+/);stp.setAttribute('aria-label',stp.textContent.trim());
      stp.innerHTML=words.map(function(w){return '<span class="w" aria-hidden="true">'+w+'</span>'}).join(' ');
      gsap.to($$('.w',stp),{color:'#0E0F11',stagger:.08,duration:.4,ease:'none',scrollTrigger:{trigger:stp,start:'top 82%',end:'bottom 50%',scrub:true}});
    }
    $$('.num b').forEach(function(b){
      var to=+b.getAttribute('data-to'),suf=b.getAttribute('data-suf')||'',yr=b.getAttribute('data-fmt')==='year',o={v:yr?to-60:0};
      b.textContent=(yr?o.v:0)+suf;
      ST.create({trigger:b,start:'top 88%',once:true,onEnter:function(){gsap.to(o,{v:to,duration:1.8,ease:'power2.out',onUpdate:function(){b.textContent=Math.round(o.v)+suf}})}});
    });

    /* --- headings: line mask reveals --- */
    if(window.SplitText){
      $$('.h2').forEach(function(h){
        if(h.querySelector('.ln'))return;
        window.SplitText.create(h,{type:'lines',mask:'lines',autoSplit:true,onSplit:function(self){
          return gsap.from(self.lines,{yPercent:110,duration:1,stagger:.1,ease:'power4.out',scrollTrigger:{trigger:h,start:'top 88%',once:true}});
        }});
      });
    }
    // municipal headline lines (hand-built lines)
    gsap.from('.ms-h .li',{yPercent:115,duration:1.1,stagger:.12,ease:'power4.out',scrollTrigger:{trigger:'#mscene',start:'top 55%',once:true}});

    /* --- staggered reveals --- */
    [['.help',.08],['.fam-r',.07],['.ni',.08],['.quotes li',.1],['.rl li',.03],['.ben li',.05],['.ll li',.04]].forEach(function(p){
      var els=$$(p[0]);if(!els.length)return;gsap.set(els,{opacity:0,y:34});
      ST.batch(els,{start:'top 92%',once:true,onEnter:function(b){gsap.to(b,{opacity:1,y:0,duration:.9,stagger:p[1],ease:'power3.out',overwrite:true})}});
    });
    gsap.set('.tile',{opacity:1});

    /* --- capabilities --- */
    gsap.fromTo('.cap-fig',{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)',ease:'none',scrollTrigger:{trigger:'.cap-fig',start:'top 92%',end:'top 38%',scrub:.6}});
    gsap.fromTo('.cap-img',{scale:1.35},{scale:1,ease:'none',scrollTrigger:{trigger:'.cap-fig',start:'top 92%',end:'bottom 30%',scrub:.6}});
    gsap.fromTo('.cap-fig2',{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',ease:'none',scrollTrigger:{trigger:'.cap-fig2',start:'top 95%',end:'top 55%',scrub:.6}});
    gsap.fromTo('.cap-img2',{scale:1.3},{scale:1,ease:'none',scrollTrigger:{trigger:'.cap-fig2',start:'top 95%',end:'bottom 40%',scrub:.6}});

    /* --- heritage --- */
    gsap.fromTo('.tl-line i',{scaleY:0},{scaleY:1,ease:'none',scrollTrigger:{trigger:'#tl',start:'top 60%',end:'bottom 70%',scrub:.5}});
    $$('.ev').forEach(function(ev){gsap.fromTo(ev,{opacity:.22,x:26},{opacity:1,x:0,ease:'none',scrollTrigger:{trigger:ev,start:'top 86%',end:'top 56%',scrub:.5}})});
    var hb=$('.her-big');if(hb){var ho={v:1900};hb.textContent='1900';ST.create({trigger:hb,start:'top 85%',once:true,onEnter:function(){gsap.to(ho,{v:1958,duration:2,ease:'power2.out',onUpdate:function(){hb.textContent=Math.round(ho.v)}})}})}

    /* --- careers, news, footer --- */
    gsap.fromTo('.car-ph',{yPercent:-7},{yPercent:7,ease:'none',scrollTrigger:{trigger:'.car-hero',start:'top bottom',end:'bottom top',scrub:true}});
    gsap.fromTo('.lead figure',{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)',ease:'none',scrollTrigger:{trigger:'.lead',start:'top 90%',end:'top 45%',scrub:.6}});
    gsap.fromTo('.ftr-word',{yPercent:38},{yPercent:0,ease:'none',scrollTrigger:{trigger:'.ftr',start:'top 85%',end:'bottom bottom',scrub:true}});

    // map pins drop in once the map exists
    var pinsIn=function(){var p=$$('.map .pin');if(!p.length)return;gsap.from(p,{scale:0,transformOrigin:'50% 50%',duration:.5,stagger:.06,ease:'back.out(2)',scrollTrigger:{trigger:'#map',start:'top 75%',once:true}})};
    if($('.map svg'))pinsIn();else document.addEventListener('map-ready',pinsIn,{once:true});

    /* --- municipal scene: photo settles from night toward dawn --- */
    gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:'#mscene',start:'top top',end:'+='+Math.round(innerHeight*.85),pin:true,scrub:.7,anticipatePin:1}})
      .fromTo('.ms-img',{scale:1.32},{scale:1.02,duration:1},0)
      .fromTo('.ms-tint',{opacity:1},{opacity:.38,duration:1},0)
      .to('.ms-copy',{y:-30,duration:1},0);

    var refresh=function(){ST.refresh()};
    window.addEventListener('load',refresh);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
    return function(){cleanups.forEach(function(f){f()});root.classList.remove('gsap-on');window.removeEventListener('load',refresh)};
  });

  /* ---------- stage helper: a pinned scene that swaps panels as you scroll ---------- */
  function stage(sec,n,cfg){
    var hold=1,unit=cfg.unit||.4;
    var st=$('.stage',sec),btns=$$('.ix button',sec);
    sec.classList.add('is-stage');
    cfg.init();
    var lt=[0];
    var tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:st,start:function(){return 'top top+='+hh()},end:function(){return '+='+Math.round(innerHeight*unit*(hold+(n-1)*(1+hold)))},pin:true,scrub:.6,anticipatePin:1,invalidateOnRefresh:true,
      snap:{snapTo:'labels',directional:false,inertia:false,duration:{min:.25,max:.7},delay:.15,ease:'power2.inOut'},
      onUpdate:function(){lit(tl.time())}}});
    tl.addLabel('p0',0).to({},{duration:hold});
    for(var i=1;i<n;i++){var t0=tl.duration();cfg.trans(tl,i,t0);lt.push(t0+1);tl.addLabel('p'+i,t0+1);tl.to({},{duration:hold},t0+1)}
    var cur=-1;
    function lit(t){var a=0;for(var k=0;k<n;k++){if(t>=lt[k]-.5)a=k}
      if(a===cur)return;cur=a;btns.forEach(function(b,k){var on=k===a;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
    lit(0);
    btns.forEach(function(b,k){b.addEventListener('click',function(){
      var s=tl.scrollTrigger,y=s.start+(lt[k]/tl.duration())*(s.end-s.start);
      if(lenis)lenis.scrollTo(y,{duration:1.4});else window.scrollTo({top:y,behavior:'smooth'});
    })});
    return function(){sec.classList.remove('is-stage')};
  }

  mm.add('(prefers-reduced-motion: no-preference) and (min-height: 560px)',function(){
    var cleans=[];
    /* commercial explorer */
    var com=$('#commercial'),cps=$$('.cp',com),nC=cps.length;
    cleans.push(stage(com,nC,{
      init:function(){cps.forEach(function(p,i){gsap.set(p,{autoAlpha:i?0:1})})},
      trans:function(tl,i,t0){
        var a=cps[i-1],b=cps[i];
        tl.to($('.cp-copy',a),{x:-70,opacity:0,duration:.5},t0)
          .to($('.cp-fig',a),{x:'7%',opacity:0,scale:.95,duration:.5},t0)
          .to($('.cp-letter',a),{x:'-4vw',opacity:0,duration:.5},t0)
          .set(a,{autoAlpha:0},t0+.5)
          .set(b,{autoAlpha:1},t0+.5)
          .fromTo($('.cp-copy',b),{x:70,opacity:0},{x:0,opacity:1,duration:.5},t0+.5)
          .fromTo($('.cp-fig',b),{x:'-7%',opacity:0,scale:1.05},{x:'0%',opacity:1,scale:1,duration:.5},t0+.5)
          .fromTo($('.cp-letter',b),{x:'4vw',opacity:0},{x:0,opacity:1,duration:.5},t0+.5);
      }}));

    /* manufacturing story */
    var bld=$('#build'),bss=$$('.bs',bld),bps=$$('.bp',bld),nB=bss.length;
    cleans.push(stage(bld,nB,{unit:.36,
      init:function(){bss.forEach(function(p,i){gsap.set(p,{autoAlpha:i?0:1})});bps.forEach(function(p,i){gsap.set(p,{opacity:i?0:1})});
        bps.forEach(function(p){gsap.fromTo($('.bp-img',p),{scale:1.14},{scale:1,ease:'none',scrollTrigger:{trigger:$('#bldStage'),start:'top bottom',end:'bottom top',scrub:true}})})},
      trans:function(tl,i,t0){
        var a=bss[i-1],b=bss[i];
        tl.to(bps[i-1],{opacity:0,duration:1},t0).to(bps[i],{opacity:1,duration:1},t0)
          .to(a,{y:-40,opacity:0,duration:.5},t0).set(a,{autoAlpha:0},t0+.5).set(b,{autoAlpha:1},t0+.5)
          .fromTo(b,{y:44,opacity:0},{y:0,opacity:1,duration:.5},t0+.5);
      }}));
    return function(){cleans.forEach(function(f){f()})};
  });

  /* municipal equipment: pinned horizontal run on large screens */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px) and (min-height: 560px)',function(){
    var sec=$('#municipal'),wrap=$('#mwrap'),track=$('#mtrack');
    sec.classList.add('is-hpin');
    var dist=function(){return Math.max(0,track.scrollWidth-innerWidth+Math.round(innerWidth*.04))};
    gsap.to(track,{x:function(){return -dist()},ease:'none',scrollTrigger:{trigger:wrap,start:'top top',end:function(){return '+='+dist()},pin:true,scrub:.6,anticipatePin:1,invalidateOnRefresh:true}});
    $$('.mp-img',track).forEach(function(im){gsap.fromTo(im,{scale:1.12},{scale:1,ease:'none',scrollTrigger:{trigger:wrap,start:'top top',end:function(){return '+='+dist()},scrub:.6}})});
    return function(){sec.classList.remove('is-hpin')};
  });
})();
