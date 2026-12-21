/* Village Inn cinematic layer: GSAP + ScrollTrigger + SplitText + Lenis.
   Everything here is optional. If a library fails to load, or the visitor prefers reduced motion,
   nothing runs and the plain page (site.js) is fully usable. */
(function(){
  if(!window.gsap||!window.ScrollTrigger) return;
  var gsap=window.gsap, ST=window.ScrollTrigger, Split=window.SplitText;
  gsap.registerPlugin(ST); if(Split) gsap.registerPlugin(Split);
  ST.config({ignoreMobileResize:true});

  var root=document.documentElement;
  var hero=document.getElementById('hero'), header=document.querySelector('.hd');
  var mm=gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)',function(){
    root.classList.add('gsap-on');
    var cleanups=[];

    /* ---------- smooth scroll (Lenis), synced to ScrollTrigger; touch stays native ---------- */
    var lenis=null;
    if(window.Lenis){
      lenis=new window.Lenis({lerp:.1,wheelMultiplier:1,smoothWheel:true});
      lenis.on('scroll',ST.update);
      var tickFn=function(t){ lenis.raf(t*1000); };
      gsap.ticker.add(tickFn); gsap.ticker.lagSmoothing(0);
      cleanups.push(function(){ gsap.ticker.remove(tickFn); lenis.destroy(); });
      /* in-page links glide to their section, under the sticky header */
      var onClick=function(e){
        var a=e.target.closest&&e.target.closest('a[href^="#"]'); if(!a) return;
        var id=a.getAttribute('href'); if(id.length<2) return;
        var t=document.querySelector(id); if(!t) return;
        e.preventDefault();
        lenis.scrollTo(t,{offset:-(header?header.offsetHeight:68)+(id==='#top'?0:2),duration:1.5});
      };
      document.addEventListener('click',onClick);
      cleanups.push(function(){ document.removeEventListener('click',onClick); });
    }

    function hdr(){ return header?header.offsetHeight:68; }
    function small(){ return innerWidth<=1000; }

    /* ---------- scroll progress line ---------- */
    gsap.to('#prog',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.2}});

    /* ---------- 1. pinned hero: lines exit, logo moves to centre, its red ring floods the screen ---------- */
    var logo=hero.querySelector('.hero-logo'), grid=hero.querySelector('.hero-grid');
    var clip=document.createElement('div'); clip.className='flood-clip'; clip.setAttribute('aria-hidden','true');
    var flood=document.createElement('div'); flood.className='flood'; clip.appendChild(flood);
    hero.insertBefore(clip,hero.firstChild);
    function geo(){
      var lw=logo.offsetWidth;
      return {lw:lw,cx:grid.offsetLeft+logo.offsetLeft+lw/2,cy:grid.offsetTop+logo.offsetTop+logo.offsetHeight/2,hw:hero.offsetWidth,hh:hero.offsetHeight};
    }
    function target(g){ return Math.min(g.hw*(small()?.66:.4),g.hh*.56,520); }
    var tl=gsap.timeline({defaults:{ease:'power2.inOut'},scrollTrigger:{
      trigger:hero,start:function(){ return 'top '+hdr(); },end:function(){ return '+='+Math.round(innerHeight*(small()?.95:1)); },
      pin:true,scrub:.6,anticipatePin:1,invalidateOnRefresh:true}});
    tl.to(hero.querySelectorAll('.ln'),{xPercent:function(i){ return i%2?28:-28; },autoAlpha:0,duration:.34,stagger:.07,ease:'power2.in'},0)
      .to(hero.querySelectorAll('.lede,.hero-cta'),{autoAlpha:0,y:-24,duration:.28},0)
      .to(logo,{x:function(){ var g=geo(); return g.hw/2-g.cx; },y:function(){ var g=geo(); return g.hh/2-g.cy; },scale:function(){ var g=geo(); return target(g)/g.lw; },duration:.5},.08)
      .set(flood,{opacity:1},.55)
      .fromTo(flood,{scale:function(){ return (target(geo())+14)/100; }},{scale:function(){ var g=geo(); return Math.hypot(g.hw,g.hh)*1.06/100; },duration:.45,ease:'power3.in',immediateRender:false},.55);
    cleanups.push(function(){ if(clip.parentNode) clip.parentNode.removeChild(clip); });

    /* ---------- today band: content lifts in once ---------- */
    gsap.from('.today .t-when,.today .t-main,.today .t-actions',{y:26,autoAlpha:0,duration:.8,ease:'power3.out',stagger:.1,scrollTrigger:{trigger:'.today',start:'top 85%',once:true}});

    /* ---------- 4. pinned specials scene ---------- */
    var stageCleanup=null;
    if(innerHeight>=560)(function(){
      var week=document.getElementById('week'), rows=[].slice.call(document.querySelectorAll('#rows .row'));
      if(!week||!rows.length) return;
      var stage=document.createElement('div'); stage.className='stage';
      var holder=document.createElement('div'); holder.className='panels'; stage.appendChild(holder);
      var ix=document.createElement('ol'); ix.className='ix'; ix.setAttribute('aria-label','Days of the week'); stage.appendChild(ix);
      var ixBtns=[];
      var panels=rows.map(function(r,i){
        var p=document.createElement('div'); p.className='panel'+(r.classList.contains('quiet')?' quiet':'');
        var day=(r.querySelector('.r-day').firstChild.textContent||'').trim();
        var isNow=r.classList.contains('is-now');
        p.innerHTML='<h3 class="pn-day"></h3><div class="pn-right">'+(isNow?'<p class="pn-tag">Today</p>':'')+'<p class="pn-title"></p><p class="pn-note"></p></div>';
        p.querySelector('.pn-day').textContent=day;
        p.querySelector('.pn-title').textContent=r.querySelector('.r-title').textContent;
        p.querySelector('.pn-note').textContent=r.querySelector('.r-note').textContent;
        holder.appendChild(p);
        var li=document.createElement('li'), bt=document.createElement('button'); bt.type='button';
        var quiet=r.classList.contains('quiet');
        bt.innerHTML='<span class="ix-full"></span><span class="ix-short"></span>';
        bt.querySelector('.ix-full').textContent=day;
        bt.querySelector('.ix-short').textContent=quiet?'Daily':day.slice(0,3);
        li.appendChild(bt); ix.appendChild(li); ixBtns.push(bt);
        return p;
      });
      var bar=document.createElement('div'); bar.className='stage-bar'; bar.setAttribute('aria-hidden','true'); stage.appendChild(bar);
      var h2=week.querySelector('.h2'); h2.parentNode.insertBefore(stage,h2.nextSibling);
      week.classList.add('is-stage');
      gsap.set(panels.slice(1),{autoAlpha:0,yPercent:10});
      /* Each day gets its own beat: hold, old day leaves, new day arrives (never overlapping), hold.
         The scroll snaps to each day, so a quick flick lands on a day instead of flying past. */
      var n=panels.length, UNIT=.4;
      var stl=gsap.timeline({defaults:{ease:'power2.inOut'},scrollTrigger:{
        trigger:week,start:function(){ return 'top '+hdr(); },
        end:function(){ return '+='+Math.round(innerHeight*UNIT*(1+(n-1)*2)); },
        pin:true,scrub:.6,anticipatePin:1,invalidateOnRefresh:true,
        snap:{snapTo:'labels',directional:false,inertia:false,duration:{min:.25,max:.7},delay:.15,ease:'power2.inOut'}}});
      stl.addLabel('d0',0).to({},{duration:1});
      for(var i=1;i<n;i++){
        stl.to(panels[i-1],{autoAlpha:0,yPercent:-10,duration:.5})
           .to(panels[i],{autoAlpha:1,yPercent:0,duration:.5})
           .addLabel('d'+i,'>+=.5')
           .to({},{duration:1});
      }
      stl.to(bar,{scaleX:1,ease:'none',duration:stl.duration()},0);
      /* the list on the right: all days shown, the current one lit */
      var cur=-1;
      function lit(t){
        var a=0; for(var k=1;k<n;k++){ if(t>=1+(k-1)*2+.5) a=k; }
        if(a===cur) return; cur=a;
        ixBtns.forEach(function(b,k){ b.classList.toggle('on',k===a); if(k===a) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
      }
      lit(0);
      stl.eventCallback('onUpdate',function(){ lit(stl.time()); });
      ixBtns.forEach(function(b,k){ b.addEventListener('click',function(){
        var st=stl.scrollTrigger, y=st.start+(st.end-st.start)*(stl.labels['d'+k]/stl.duration());
        if(lenis) lenis.scrollTo(y,{duration:1.2}); else window.scrollTo({top:y,behavior:'smooth'});
      }); });
      stageCleanup=function(){ week.classList.remove('is-stage'); if(stage.parentNode) stage.parentNode.removeChild(stage); };
    })();
    cleanups.push(function(){ if(stageCleanup) stageCleanup(); });

    /* ---------- 5. animated type: headings reveal line by line ---------- */
    if(Split){
      [].slice.call(document.querySelectorAll('.h2')).forEach(function(h){
        Split.create(h,{type:'lines',mask:'lines',linesClass:'sl-line',autoSplit:true,onSplit:function(self){
          if(h.__done) return null;
          return gsap.from(self.lines,{yPercent:115,duration:.95,ease:'power4.out',stagger:.1,onComplete:function(){ h.__done=1; },scrollTrigger:{trigger:h,start:'top 88%',once:true}});
        }});
      });
    }

    /* ---------- hours rows, banquet and visit buttons ---------- */
    var cells=[].slice.call(document.querySelectorAll('#tbl tr'));
    gsap.from(cells,{autoAlpha:0,x:-34,duration:.7,ease:'power3.out',stagger:.07,scrollTrigger:{trigger:'#tbl',start:'top 82%',once:true}});
    gsap.from('.ban-copy',{autoAlpha:0,y:40,duration:.9,ease:'power3.out',scrollTrigger:{trigger:'.ban',start:'top 70%',once:true}});
    gsap.from('.v-actions .btn',{autoAlpha:0,y:24,duration:.7,ease:'power3.out',stagger:.09,scrollTrigger:{trigger:'.v-actions',start:'top 90%',once:true}});
    gsap.from('.addr',{autoAlpha:0,y:24,duration:.8,ease:'power3.out',scrollTrigger:{trigger:'.addr',start:'top 90%',once:true}});

    /* photos arrive later: scale them softly as they pass */
    var onPhotos=function(){
      [].slice.call(document.querySelectorAll('#mosaic img')).forEach(function(im){
        gsap.fromTo(im,{scale:1.18},{scale:1,ease:'none',scrollTrigger:{trigger:im.parentNode,start:'top bottom',end:'bottom top',scrub:true}});
      });
      ST.refresh();
    };
    var gal=document.getElementById('gallery');
    if(gal&&'MutationObserver' in window){ var mo=new MutationObserver(function(){ if(!gal.hidden){ onPhotos(); mo.disconnect(); } }); mo.observe(gal,{attributes:true,attributeFilter:['hidden']}); cleanups.push(function(){ mo.disconnect(); }); }

    /* fonts and images change heights, so measure again once everything is ready */
    var refresh=function(){ ST.refresh(); };
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(refresh);
    addEventListener('load',refresh);

    return function(){ root.classList.remove('gsap-on'); cleanups.forEach(function(f){ try{ f(); }catch(e){} }); };
  });
})();
