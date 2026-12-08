/* ---------- Roadside membership (D&D Wrecker Roadside): public tour of the member app ---------- */
const RD_I={
 fb:['M12 2.6a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.8z','M15.4 7.6h-1.5c-1.1 0-1.8.7-1.8 1.8v11.9','M9.6 12.6h5.2'],
 tow:['M3 6h11v9H3z','M14 9h4l3 3v3h-7','M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'],
 jump:['M3 8h15v8H3z','M18 11h2v2h-2'],
 tire:['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z','M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
 key:['M15.5 3a5.5 5.5 0 1 1-4.9 8L3 18.6V21h3v-2h2v-2h2l1.4-1.4','M16.5 7.5h.01'],
 fuel:['M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16','M3 21h12','M4 10h10','M14 13h2a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 3 0V9l-3-3'],
 winch:['M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z','M12 8v13','M5 13H3a9 9 0 0 0 18 0h-2','M9 11h6'],
 warn:['M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z','M12 9v4','M12 17h.01'],
 batt:['M3 7h16v10H3z','M19 10h2v4h-2','M7 10v4M11 10v4M15 10v4'],
 phone:['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'],
 shield:['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z','m9 12 2 2 4-4'],
 check:['M20 6 9 17l-5-5'],
 pin:['M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z','M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
 wrench:['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'],
 bag:['M3 7h18v13H3z','M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2','M3 12h18'],
 gift:['M3 8h18v4H3z','M5 12v9h14v-9','M12 8v13','M12 8c-2-3-6-3-6-.5S12 8 12 8zm0 0c2-3 6-3 6-.5S12 8 12 8z'],
 tag:['M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z','M7.5 7.5h.01'],
 card:['M2 5h20v14H2z','M2 10h20'],
 lock:['M5 11h14v10H5z','M8 11V7a4 4 0 0 1 8 0v4'],
 home:['M3 11 12 3l9 8','M5 10v10h14V10'],
 user:['M20 21a8 8 0 0 0-16 0','M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'],
 star:['M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z'],
 arrow:['M5 12h14','m13 6 6 6-6 6'],
 ne:['M7 17 17 7','M8 7h9v9'],
 plus:['M12 5v14','M5 12h14'],
 bolt:['M13 2 4 14h7l-1 8 9-12h-7z'],
 crown:['M3 7l4.5 4L12 5l4.5 6L21 7l-2 12H5z']};
/* filled, detailed icons for the D&D service tiles and icon row (flyer version) */
const RD_F={
 tow:'<rect x="2" y="19" width="28" height="2.6" rx="1"/><path d="M19 19v-8h5.6l4.6 5.2V19zM21 13v3.2h5.8L24 13z"/><rect x="8" y="14.6" width="10.4" height="4.4"/><path d="M8.6 14.6 3.2 6.8l1.7-1.1 5.6 8.9z"/><path d="M3.9 6.6v6.2" stroke="currentColor" stroke-width="1.3" fill="none"/><path d="M3.9 12.8a1.7 1.7 0 1 0 1.8 1.7" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M8 20a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 1 0 8 20zm0 2.1a1.1 1.1 0 1 1 0 2.2a1.1 1.1 0 1 1 0-2.2zM24.5 20a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4zm0 2.1a1.1 1.1 0 1 1 0 2.2a1.1 1.1 0 1 1 0-2.2z"/>',
 jump:'<path d="M7.5 7h4.5v3H7.5zM20 7h4.5v3H20z"/><path d="M4 10h24v17H4zM17.6 12.6 11.4 20h4.1l-1.2 5.3 6.4-7.6h-4.2z"/>',
 tire:'<path d="M16 3a13 13 0 1 0 0 26a13 13 0 1 0 0-26zm0 5.2a7.8 7.8 0 1 1 0 15.6a7.8 7.8 0 1 1 0-15.6z"/><circle cx="16" cy="16" r="11.2" fill="none" stroke="var(--rdic,#0A4BD1)" stroke-width="1.5" stroke-dasharray="2.2 2.2"/><path d="M16 10.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11zm0 3.8a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4z"/><path d="M16 10.5v2.6M16 18.9v2.6M10.5 16h2.6M18.9 16h2.6" stroke="var(--rdic,#0A4BD1)" stroke-width="1.2"/>',
 key:'<path d="M9.5 6a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15zm-2.3 5.3a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4z"/><path d="M16.2 11.5H30v4.2h-2.6v3.4h-3.2v-3.4h-2v2.4H19v-2.4h-2.8z"/>',
 fuel:'<path d="M4.5 4.5h13.5v21.5H4.5zM7.5 7.5v6.5h7.5V7.5z"/><rect x="2.5" y="25.5" width="17.5" height="3" rx="1"/><path d="M18 12.5h2.8a2 2 0 0 1 2 2v8.2a2.1 2.1 0 0 0 4.2 0V11.2l-3.4-3.6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 winch:'<rect x="8" y="1.5" width="16" height="7" rx="1.5"/><path d="M11 3.5v3M14 3.5v3M18 3.5v3M21 3.5v3" stroke="var(--rdic,#0A4BD1)" stroke-width="1.2"/><path d="M16 8v7.5" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M16 15.5v6.2a4.6 4.6 0 1 1-4.6-4.6" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M9.2 15.2l3.8 1.4-3 2.6z"/>',
 warn:'<path d="M6.3 14.5 9 8h14l2.7 6.5H28v9h-2.8V27h-4v-3.5H10.8V27h-4v-3.5H4v-9zM9.3 13.6h13.4L21 9.6H11zM6.8 17v2.4h4V17zM21.2 17v2.4h4V17z"/><path d="M3 3l3.2 3.2M29 3l-3.2 3.2M16 1.5v3.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
 batt:'<path d="M7.5 7h4.5v3H7.5zM20 7h4.5v3H20z"/><path d="M4 10h24v17H4zM8.3 17.4v2.4h2.4v2.4h2.4v-2.4h2.4v-2.4h-2.4V15h-2.4v2.4zM18 17.4v2.4h6.6v-2.4z"/>',
 phone:'<path d="M9.4 14.6c1.9 3.7 4.9 6.7 8.6 8.6l2.9-2.9c.4-.4.9-.5 1.3-.3 1.4.5 3 .8 4.6.8.7 0 1.3.6 1.3 1.3v4.6c0 .7-.6 1.3-1.3 1.3C14.6 28 4 17.4 4 5.3 4 4.6 4.6 4 5.3 4h4.6c.7 0 1.3.6 1.3 1.3 0 1.6.3 3.2.8 4.6.1.5 0 1-.3 1.3z"/>',
 bolt:'<path d="M18 2 5 18.5h9.2L12.8 30 27 12.6h-9.3z"/>',
 tag:'<path d="M3.5 3.5h11.6l13 13a2.6 2.6 0 0 1 0 3.7l-8 8a2.6 2.6 0 0 1-3.7 0l-13-13zM9.6 7.4a2.2 2.2 0 1 0 0 4.4a2.2 2.2 0 1 0 0-4.4z"/>'};
function rdF(k,size){ if(!RD_F[k]) return rdI(k,size); const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 32 32'); s.setAttribute('width',size||26); s.setAttribute('height',size||26); s.setAttribute('aria-hidden','true'); s.setAttribute('fill','currentColor'); s.setAttribute('fill-rule','evenodd'); s.innerHTML=RD_F[k]; return s; }
function rdI(k,size){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('width',size||22); s.setAttribute('height',size||22); s.setAttribute('aria-hidden','true'); s.setAttribute('fill','none'); s.setAttribute('stroke','currentColor'); s.setAttribute('stroke-width','1.9'); s.setAttribute('stroke-linecap','round'); s.setAttribute('stroke-linejoin','round');
  (RD_I[k]||[]).forEach(d=>{ const p=document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',d); s.append(p); }); return s; }
function roadside(C){
  const X=C.x, dq='?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||''), join=dq+'&view=portal&screen=join', site=dq+'&view=portal&screen=login';
  const logo=/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'';
  const P=X.pics||{}, pic=(k,w)=>/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(P[k]||'')?P[k]:/^[0-9]{10,13}-[0-9a-f]{12}$/.test(P[k]||'')?'https://images.unsplash.com/photo-'+P[k]+'?auto=format&fit=crop&w='+(w||1400)+'&q=72':'';
  if(!document.getElementById('rdFonts')){ document.head.append(h('link',{id:'rdFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700;800&family=DM+Sans:wght@400;500;700'+(X.heroFlyer===true?'&family=Pirata+One':'')+'&display=swap'})); }
  const ext=(href,txt,cls,arrow)=>h('a',/^https?:/.test(href)?{class:cls,href,target:'_blank',rel:'noopener'}:{class:cls,href},txt,arrow?rdI('ne',16):null);
  const svcs=(X.services||[]).filter(s=>Array.isArray(s)&&RD_I[s[0]]);
  const plans=(X.plans||[]).filter(p=>p&&p.name);
  const perks=(X.perks||[]).filter(p=>Array.isArray(p)&&p[0]);
  const cats=[...new Set(perks.map(p=>p[1]).filter(Boolean))];
  const faq=(X.faq||[]).filter(f=>Array.isArray(f)&&f[0]&&f[1]);
  const telOf=t=>{ const d=String(t||'').replace(/\D/g,''); return d.length>=10?'tel:+1'+d.slice(-10):''; };
  const kick=t=>h('p',{class:'rd-kick'},t);
  const tow=Math.max(...plans.map(p=>{ const m=(p.feat||[]).map(f=>f[0]).join(' ').match(/up to (\d+) miles/i); return m?+m[1]:0; }),0);

  const heroBg=/^(?:img|\/dd\/img)\//.test(P.hero||'')?pic('hero',2000):'';
  const nav=h('header',{class:'rd-nav'+(heroBg?' dk':'')},h('div',{class:'rd-w rd-nav-in'},
    h('a',{class:'rd-brand',href:'#top',onclick:e=>{e.preventDefault();scrollTo('top');}},logo?h('span',{class:'rd-logo'},h('img',{src:logo,alt:C.name+' logo'})):rdI('tow',26),h('b',null,'D&D Roadside')),
    h('nav',{class:'rd-links','aria-label':'Sections'},[['rd-svc','Services'],['rd-plans','Plans'],['rd-perks','Perks'],['rd-faq','FAQ'],['rd-req','Contact']].map(([id,t])=>h('button',{type:'button',onclick:()=>scrollTo(id)},t))),
    h('div',{class:'rd-nav-cta'},ext(site,h('span',null,rdI('user',17),'Sign in'),'rd-login'),X.heroFlyer===true&&C.fb?h('a',{class:'rd-follow',href:C.fb,target:'_blank',rel:'noopener','aria-label':'Follow D&D on Facebook'},(()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 24 24'); v.setAttribute('aria-hidden','true'); v.innerHTML='<path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"/>'; return h('i',null,v); })(),h('span',null,'Follow us')):ext(join,'Join now','rd-btn y'))));

  /* x.heroFlyer: the hero picture is a finished ad with its own lettering, so it is shown whole (never cropped or darkened) beside the headline on computers and above it on phones */
  const flyer=heroBg&&X.heroFlyer===true;
  const hero=flyer?h('section',{class:'rd-hero flyer',id:'top'},
    h('nav',{class:'rd-hnav','aria-label':'Jump to a section'},[['rd-svc','Services','What we do'],['rd-plans','Plans','Pricing'],['rd-perks','Perks','Local partners'],['rd-req','Get Help','Contact']].map(([id,t,sm])=>h('button',{type:'button',onclick:()=>scrollTo(id)},h('i',null,t),h('small',null,sm)))),
    h('div',{class:'rd-flyer-stage',style:'--rdhero:'+cssUrl(heroBg)},
      /^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(P.heroWide||'')?h('picture',{class:'rd-flyer-pic2'},h('source',{media:'(min-width:641px)',srcset:P.heroWide}),h('img',{class:'rd-flyer-img',src:heroBg,alt:'D&D Wrecker Service: light and heavy towing, accident recovery, roadside assistance. Dubuque, IA 563-580-3447, Hazel Green, WI 608-727-4665',width:1448,height:1086,fetchpriority:'high'})):h('img',{class:'rd-flyer-img',src:heroBg,alt:'D&D Wrecker Service: light and heavy towing, accident recovery, roadside assistance. Dubuque, IA 563-580-3447, Hazel Green, WI 608-727-4665',width:1448,height:1086,fetchpriority:'high'})),
    h('div',{class:'rd-flyer-c'},
      h('h1',{class:'rv'},'Roadside Help ',h('br',{class:'rd-h1br'}),'App Portal'),
      h('p',{class:'rd-flyer-sub rv'},'24/7 Membership'),
      h('p',{class:'rd-flyer-sub s2 rv'},X.area||'Serving the Tri-State Area: IA, IL, WI'),
      h('div',{class:'rd-flyer-b rv'},ext(join,'Become a member','rd-btn',true)))):
    h('section',{class:'rd-hero'+(heroBg?' bgpic':''),id:'top',style:heroBg?'--rdhero:'+cssUrl(heroBg):null},heroBg?h('div',{class:'rd-hero-bg',role:'img','aria-label':'D&D Wrecker Service tow trucks in front of the shop'}):null,h('div',{class:'rd-w rd-hero-in'},
    C.tel?h('a',{class:'rd-phone rv',href:C.tel},h('i',null,rdI('phone',16)),C.phoneTxt):null,
    h('h1',{class:'rv'},'Roadside help',h('br'),'24/7 membership'),
    X.area?h('p',{class:'rd-area rv'},X.area):null,
    h('p',{class:'rd-lead rv'},'Towing, jump starts, lockouts, flat tires, fuel delivery and more from D&D Wrecker Service in '+(C.city||'Dubuque, IA')+'. Coverage starts immediately.'),
    h('div',{class:'rd-hero-b rv'},ext(join,'Become a member','rd-btn',true),h('button',{type:'button',class:'rd-btn ghost',onclick:()=>scrollTo('rd-plans')},'See plans'))),
    pic('hero')&&!heroBg?h('div',{class:'rd-w'},h('div',{class:'rd-hero-pic rv'+(/^(?:img|\/dd\/img)\//.test(P.hero||'')?' own':'')},h('img',{src:pic('hero',2000),alt:/^(?:img|\/dd\/img)\//.test(P.hero||'')?'D&D Wrecker Service logo and tow trucks at the shop':'Tow truck loading a vehicle',loading:'eager'}))):null);

  const strip=h('section',{class:'rd-strip'},h('div',{class:'rd-w rd-strip-in'},plans.map((p,i)=>h('button',{type:'button',class:'rd-tier rv'+(i?' d'+i:''),onclick:()=>scrollTo('rd-plans')},
    h('span',{class:'rd-tier-i'},rdI(i===0?'shield':i===1?'star':'crown',34)),h('b',null,p.name),h('span',null,'$'+p.mo+' / month'))),
    h('div',{class:'rd-tier note rv d3'},h('span',{class:'rd-tier-i'},rdI('gift',34)),h('b',null,'Annual'),h('span',null,'1 month free'))));

  let cur=0, timer=null;
  const shot=h('div',{class:'rd-svc-pic rd-svc-brand'},logo?h('img',{class:'rd-svc-logo',src:logo,alt:''}):null,svcs.map((s,i)=>h('div',{class:'rd-svc-card'+(i?'':' on')},h('span',{class:'rd-svc-ic'},rdI(s[0],64)),h('b',null,s[1]),h('p',null,s[2]),C.tel?h('a',{href:C.tel,class:'rd-btn y'},rdI('phone',16),'Call '+C.phoneTxt):null)));
  const rows=svcs.map((s,i)=>h('button',{type:'button',class:'rd-row'+(i?'':' on'),onmouseenter:()=>sel(i),onfocus:()=>sel(i),onclick:()=>sel(i)},
    h('em',null,String(i+1).padStart(2,'0')),h('span',null,h('b',null,s[1]),h('small',null,s[2])),h('i',null,rdI('ne',15))));
  function sel(i){ cur=i; rows.forEach((r,j)=>r.classList.toggle('on',j===i)); [...shot.querySelectorAll('.rd-svc-card')].forEach((m,j)=>m.classList.toggle('on',j===i)); }
  const svc=h('section',{class:'rd-sec',id:'rd-svc'},h('div',{class:'rd-w'},
    h('h2',{class:'rd-big rv'},'Roadside services with towing, jump starts, lockouts and fuel delivery'),
    h('div',{class:'rd-svc-g'},h('div',{class:'rd-rows rv'},rows),h('div',{class:'rv d1'},shot))));
  /* flyer version: compact service tiles (4 across on computers, 2 on phones) instead of the tall list */
  const svcT=h('section',{class:'rd-sec rd-svct',id:'rd-svc'},h('div',{class:'rd-w'},
    h('div',{class:'rd-pch'},kick('What we do'),h('h2',null,'Roadside services')),
    h('div',{class:'rd-tiles8'},svcs.map(s=>h(C.tel?'a':'div',C.tel?{class:'rd-t8',href:C.tel,'aria-label':s[1]+': call '+C.phoneTxt}:{class:'rd-t8'},h('span',null,rdF(s[0],28)),h('b',null,s[1]),h('small',null,s[2]))))));
  const io=new IntersectionObserver(es=>es.forEach(e=>{ clearInterval(timer); if(e.isIntersecting&&!matchMedia('(prefers-reduced-motion: reduce)').matches) timer=setInterval(()=>sel((cur+1)%svcs.length),3800); }),{threshold:.3}); io.observe(svc);

  const feats=[['phone','24/7 hotline','Prefer to talk? Dispatchers are standing by day and night.'],['bolt','Coverage starts now','Sign up and you are covered immediately. Upgrade anytime.'],['tow','Free tows included','A free tow every 3 or 6 months, depending on your plan.'],['tag','Local member perks','Discounts at '+perks.length+' partner businesses around the Tri-State.']];
  const featSec=h('section',{class:'rd-feats'},h('div',{class:'rd-w rd-feats-in'},feats.map((f,i)=>h('div',{class:'rd-feat rv'+(i?' d'+i:'')},h('span',null,X.heroFlyer===true?rdF(f[0],38):rdI(f[0],40)),h('b',null,f[1]),h('p',null,f[2])))));

  const side=/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(P.bandSide||'')?P.bandSide:'';
  const band=h('section',{class:'rd-band'+(side?' side':'')},pic('band')?h('img',{class:'rd-band-bg',src:pic('band',2200),alt:'D&D Wrecker Service tow trucks at the shop',loading:'lazy'}):null,h('div',{class:'rd-w rd-band-in'},
    h('div',null,h('h2',{class:'rv'},'Roadside help',h('br'),'when you need it'),
    C.tel?h('a',{class:'rd-play rv',href:C.tel},h('i',null,rdI('phone',26)),h('span',null,'Call the 24/7 Roadside Hotline',h('b',null,C.phoneTxt))):null),
    side?h('figure',{class:'rd-band-side rv d1'},h('img',{src:side,alt:'D&D Wrecker Service tow truck, 24 hour service',loading:'lazy'})):null));

  const stats=[['24/7','Hotline availability'],[String(svcs.length),'Roadside services'],[tow?tow+' mi':'','Towing on Pro'],[String(perks.length),'Partner discounts']].filter(s=>s[0]);
  const about=h('section',{class:'rd-sec'},h('div',{class:'rd-w rd-about'},
    h('div',{class:'rd-about-t rv'},h('h2',null,'One membership covers the road ',h('span',null,'towing, jump starts, lockouts, flat tires, winch outs and fuel delivery'))),
    h('div',{class:'rd-stats'},stats.map((s,i)=>h('div',{class:'rd-stat rv'+(i?' d'+i:'')},h('b',null,s[0]),h('span',null,s[1]))))),
    ['jump','tire','fuel','batt'].some(k=>pic(k))&&h('div',{class:'rd-w rd-photos'},['jump','tire','fuel','batt'].filter(k=>pic(k)).map((k,i)=>h('div',{class:'rv'+(i?' d'+i:'')},h('img',{src:pic(k,700),alt:(svcs.find(s=>s[0]===k)||[,''])[1],loading:'lazy'})))));



  const F=X.fleet&&typeof X.fleet==='object'?X.fleet:null;
  const okLocal=v=>/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(v||'');
  const fleetSec=F?h('section',{class:'rd-sec rd-fleet'},h('div',{class:'rd-w rd-fleet-in'},
    h('div',{class:'rd-fleet-t rv'},kick(F.kick||''),h('h2',{class:'rd-h2'},F.title||''),h('p',null,F.text||''),
      h('div',{class:'rd-duty'},(F.duty||[]).map(t=>h('span',null,rdI('tow',18),t))),
      h('ul',{class:'rd-fleet-l'},(F.list||[]).map(t=>h('li',null,rdI('check',16),t))),
      F.tag?h('p',{class:'rd-fleet-tag'},F.tag):null),
    h('div',{class:'rd-tiles'},(F.tiles||[]).filter(t=>Array.isArray(t)&&okLocal(t[0])).map((t,i)=>h('figure',{class:'rv'+(i?' d'+i:'')},h('img',{src:t[0],alt:t[1]||'',loading:'lazy'})))))):null;

  let annual=false;
  const grid=h('div',{class:'rd-plans'});
  const renderPlans=()=>grid.replaceChildren(...plans.map(p=>h('article',{class:'rd-plan'+(p.rec?' rec':'')},
    h('div',{class:'rd-plan-h'},h('small',null,p.name+' plan'),p.rec?h('em',null,'Recommended'):annual?h('em',{class:'g'},'1 month free'):null),
    h('div',{class:'rd-price'},h('b',null,'$'+(annual?p.yrMo:p.mo)),h('span',null,annual?'/ mo, billed yearly':'/ month')),
    h('p',{class:'rd-tax'},annual&&p.yr?'$'+p.yr+' per year · ':'',p.sub||'',' · includes 5.5% sales tax'),
    h('ul',null,(p.feat||[]).map(f=>h('li',null,rdI('check',16),h('span',null,f[0],f[1]?h('small',null,f[1]):null)))),
    ext(join+'&plan='+encodeURIComponent(p.name),'Get started','rd-btn full',true))));
  const tg=(a,label)=>h('button',{type:'button',class:'rd-tg'+(a===annual?' on':''),'aria-pressed':String(a===annual),onclick:e=>{ annual=a; [...e.currentTarget.parentNode.children].forEach(b=>{ const on=b===e.currentTarget; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); }); renderPlans(); }},label);
  renderPlans();
  /* flyer version: pricing cards built like the riverbendwebco.com cards (square, outlined, offset shadow, Monthly / Annual toggle, swipe row on phones) */
  const ck=()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 24 24'); v.setAttribute('aria-hidden','true'); const q=document.createElementNS('http://www.w3.org/2000/svg','path'); q.setAttribute('d','M5 12.5l4.2 4.2L19 7'); q.setAttribute('fill','none'); q.setAttribute('stroke','currentColor'); q.setAttribute('stroke-width','2.2'); q.setAttribute('stroke-linecap','square'); v.append(q); return v; };
  const pcs=h('div',{class:'rd-pcs'},plans.map(p=>h('article',{class:'rd-pc'+(p.rec?' hi':'')},
    h('div',{class:'rd-pc-l'},
      h('h3',null,p.name,p.rec?h('em',{class:'rd-pc-badge'},'Most popular'):null),
      h('p',{class:'rd-pc-d'},p.sub||''),
      h('div',{class:'rd-pc-price z'},h('b',null,'$'+p.mo),h('span',null,'per month',h('br'),'billed monthly')),
      h('p',{class:'rd-pc-fine z'},'Includes 5.5% sales tax'),
      h('div',{class:'rd-pc-price u'},h('b',null,'$'+(p.yr||p.yrMo)),h('span',null,'per year',h('br'),'1 month free')),
      h('p',{class:'rd-pc-fine u'},h('strong',{class:'rd-pc-then'},'Works out to $'+p.yrMo+'/month'),'Includes 5.5% sales tax'),
      ext(join+'&plan='+encodeURIComponent(p.name),'Get started','rd-pc-btn')),
    h('ul',null,(p.feat||[]).map(f=>h('li',null,ck(),h('span',null,f[0],f[1]?h('small',null,f[1]):null)))))));
  const ptg=(a,label)=>h('button',{type:'button',class:a?null:'on','aria-pressed':String(!a),onclick:e=>{ pcs.classList.toggle('yr',a); [...e.currentTarget.parentNode.children].forEach(b=>{ const on=b===e.currentTarget; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); }); }},label);
  const plansSecPC=h('section',{class:'rd-sec rd-pcsec',id:'rd-plans'},h('div',{class:'rd-w'},
    h('div',{class:'rd-pch'},kick('Membership pricing'),h('h2',null,'Simple & flexible plans'),h('p',null,'Every plan auto-renews and coverage starts immediately. Pay monthly, or pay for the year and get a month free.'),
      h('div',{class:'rd-ptog',role:'group','aria-label':'Billing period'},ptg(false,'Monthly'),ptg(true,'Annual, 1 month free'))),
    pcs,h('p',{class:'rd-swipe'},'Swipe to see all plans')));
  const plansSec=h('section',{class:'rd-sec rd-pricing'+(pic('plansBg')?' photo':''),id:'rd-plans',style:pic('plansBg')?'--rdbg:'+cssUrl(pic('plansBg')):null},h('div',{class:'rd-w'},
    h('div',{class:'rd-price-h'},h('div',{class:'rv'},kick('Membership pricing'),h('h2',{class:'rd-h2'},'Flexible plans for roadside help and towing'),h('p',null,'Every plan auto-renews and coverage starts immediately. Pay by card or PayPal, monthly or yearly.')),
      h('div',{class:'rd-toggle rv d1',role:'group','aria-label':'Billing period'},tg(false,'Monthly'),tg(true,'Annual · 1 month free'))),
    grid));

  let cat='';
  const list=h('div',{class:'rd-perks'});
  const renderPerks=()=>list.replaceChildren(...perks.filter(p=>!cat||p[1]===cat).map(p=>{ const t=telOf(p[3]);
    return h('div',{class:'rd-perk'},h('div',{class:'rd-perk-h'},h('em',null,p[4]),h('small',null,p[1])),h('b',null,p[0]),
      p[2]?h('span',null,rdI('pin',15),p[2]):null,t?h('a',{href:t},rdI('phone',15),p[3]):null); }));
  renderPerks();
  const perkSec=h('section',{class:'rd-sec rd-perksec',id:'rd-perks'},h('div',{class:'rd-w'},
    h('div',{class:'rd-perk-top'},h('div',{class:'rv'},kick('Member perks'),h('h2',{class:'rd-h2'},'Save at '+perks.length+' local partners')),
      h('div',{class:'rd-chips rv d1',role:'group','aria-label':'Filter partners'},['All'].concat(cats).map((c,i)=>h('button',{type:'button',class:i?null:'on',onclick:e=>{ cat=i?c:''; [...e.currentTarget.parentNode.children].forEach(b=>b.classList.toggle('on',b===e.currentTarget)); renderPerks(); }},c)))),
    list));

  /* flyer version: partner perks and the family referral in one section */
  const perkRef=h('section',{class:'rd-sec rd-perksec rd-perkref',id:'rd-perks'},h('div',{class:'rd-w'},
    h('div',{class:'rd-perk-top'},h('div',null,kick('Member perks'),h('h2',{class:'rd-h2'},'Save at '+perks.length+' local partners')),
      h('div',{class:'rd-chips',role:'group','aria-label':'Filter partners'},['All'].concat(cats).map((c,i)=>h('button',{type:'button',class:i?null:'on',onclick:e=>{ cat=i?c:''; [...e.currentTarget.parentNode.children].forEach(b=>b.classList.toggle('on',b===e.currentTarget)); renderPerks(); }},c)))),
    list,
    h('div',{class:'rd-refbox'},h('span',{class:'rd-refbox-i'},rdI('gift',26)),
      h('div',null,h('b',null,'Cover the whole family'),h('p',null,'Refer a family member and they get 25% off every month for as long as they stay subscribed. Every member gets a referral code, link and QR code to share.')),
      ext(join,'Join and share','rd-btn',true))));
  const refer=h('section',{class:'rd-refer'},h('div',{class:'rd-w rd-refer-in rv'},h('span',{class:'rd-refer-i'},rdI('gift',40)),
    h('div',null,h('h2',null,'Cover the whole family'),h('p',null,'Refer a family member and they get 25% off every month for as long as they stay subscribed. Every member gets a referral code, link and QR code to share.')),
    ext(join,'Join and share','rd-btn',true)));

  const purl='?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'')+'&view=portal';
  const portalSec=h('section',{class:'rd-portal'},h('div',{class:'rd-w rd-portal-in'},
    h('div',{class:'rd-portal-t rv'},h('p',{class:'rd-kick'},'Member portal'),h('h2',{class:'rd-h2'},'Your membership, in your pocket'),
      h('p',null,'Request help in a few taps, track your driver, check your free tows and show your member pass at partner shops.'),
      h('ul',null,['Branded membership card and member pass','Coverage meters for tows, jump starts and lockouts','Step-by-step requests with live driver tracking','Perks, plans and family referrals in one place'].map(t=>h('li',null,rdI('check',16),t))),
      h('a',{class:'rd-btn y',href:purl},'Open the member portal',rdI('ne',16))),
    h('a',{class:'rd-phone-mock rv d1',href:purl,'aria-label':'Open the member portal'},h('div',{class:'rd-pm-scr'},
      h('small',null,'Good evening, Alex'),h('div',{class:'rd-pm-card'},h('span',null,'PLUS'),logo?h('img',{src:logo,alt:''}):null,h('em',null,h('i'),'Active')),
      h('div',{class:'rd-pm-tiles'},svcs.slice(0,8).map(s=>h('span',null,rdI(s[0],18)))),
      h('div',{class:'rd-pm-hot'},rdI('phone',14),'24/7 Hotline')))));
  const faqSec=faq.length?h('section',{class:'rd-sec',id:'rd-faq'},h('div',{class:'rd-w rd-faq'},
    h('div',{class:'rd-center rv'},kick('Useful information'),h('h2',{class:'rd-h2'},'Frequently asked questions')),
    h('div',{class:'rd-qs rv'},faq.map((f,i)=>{ const op=!i&&!flyer, it=h('div',{class:'rd-q'+(op?' open':'')},h('button',{type:'button','aria-expanded':String(op),onclick:()=>{ const o=!it.classList.contains('open'); it.classList.toggle('open',o); it.firstChild.setAttribute('aria-expanded',String(o)); }},h('span',null,f[0]),h('i',null,rdI('plus',14))),h('div',{class:'rd-a'},h('div',null,h('p',null,f[1])))); return it; })))):null;

  const req=h('section',{class:'rd-req',id:'rd-req'},h('div',{class:'rd-req-l'},h('div',{class:'rd-req-in rv'},
    h('h2',{class:'rd-h2'},'Request roadside help online'),
    h('ol',{class:'rd-steps'},[['Pick the service','Towing, jump start, flat tire, lockout, fuel, winch out, accident or new battery.'],['Share your location','Type an address or landmark, or use your current location.'],['Choose priority and time','Standard or urgent, ASAP or scheduled for later.']].map((s,i)=>h('li',null,h('em',null,String(i+1)),h('span',null,h('b',null,s[0]),h('small',null,s[1]))))),
    h('div',{class:'rd-hero-b'},ext(join,'Become a member','rd-btn y full',true),C.tel?h('a',{class:'rd-btn full',href:C.tel},'Call '+C.phoneTxt):null),
    h('p',{class:'rd-small'},'Online requests are for members in the D&D app. Anyone can call the hotline.'))),
    pic('req')?h('div',{class:'rd-req-p',style:'--rdbg:'+cssUrl(pic('req',1400))},h('img',{src:pic('req',1400),alt:'D&D Wrecker Service logo',loading:'lazy'})):null);

  const foot=h('footer',{class:'rd-foot'},h('div',{class:'rd-haz'}),h('div',{class:'rd-w'},
    h('div',{class:'rd-foot-top'},C.tel&&X.heroFlyer!==true?h('a',{class:'rd-foot-ph',href:C.tel},h('i',null,rdI('phone',26)),C.phoneTxt):null,h('div',{class:'rd-foot-locs'},(Array.isArray(X.locs)&&X.locs.length?X.locs:[[C.city||'Dubuque, IA',C.phoneTxt]]).map(l=>h('div',{class:'rd-foot-ad'},h('small',null,rdI('pin',14),String(l[0]||'')),telOf(l[1])?h('a',{href:telOf(l[1])},String(l[1])):null)))),
    h('div',{class:'rd-foot-g'},
      h('div',null,h('a',{class:'rd-brand',href:'#top'},logo?h('span',{class:'rd-logo'},h('img',{src:logo,alt:''})):null,h('b',null,'D&D Roadside')),h('p',null,'Roadside membership from D&D Wrecker Service, serving Iowa, Illinois and Wisconsin. Help is one call or one tap away.')),
      h('div',null,h('h4',null,'Explore'),h('ul',null,[['rd-svc','Services'],['rd-plans','Plans'],['rd-perks','Perks'],['rd-faq','FAQ']].map(([id,t])=>h('li',null,h('button',{type:'button',onclick:()=>scrollTo(id)},t))))),
      h('div',null,h('h4',null,'Members'),h('ul',null,h('li',null,ext(join,'Create an account')),h('li',null,ext(site,'Sign in')),h('li',null,ext('https://ddroadside.com/','ddroadside.com')))),
      h('div',null,h('h4',null,'Contact'),h('ul',null,(Array.isArray(X.locs)?X.locs:[]).map(l=>telOf(l[1])?h('li',null,h('a',{href:telOf(l[1])},l[0]+': '+l[1])):null),h('li',null,h('span',null,'24/7 Roadside Hotline')),X.area?h('li',null,h('span',null,X.area)):null))),
    h('div',{class:'rd-foot-b'},h('span',null,'© '+new Date().getFullYear()+' D&D Wrecker Roadside'),h('span',null,C.city||''))));

  const mbar=h('div',{class:'rd-mbar'},C.tel?h('a',{href:C.tel,class:'rd-btn'},rdI('phone',17),'Call'):null,ext(join,'Join now','rd-btn y'));
  if(flyer){ foot.id='rd-req'; const hz=foot.querySelector('.rd-haz'); if(hz) hz.remove(); } /* no member portal or request sections on this version: Contact and Get Help jump to the footer phone numbers */
  return h('div',{class:'rd'},nav,h('main',null,...(flyer?[hero,svcT,featSec,plansSecPC,perkRef,faqSec]:[hero,strip,svc,featSec,band,about,fleetSec,plansSec,perkSec,refer,portalSec,faqSec,req])),foot,mbar);
}
/* ---------- D&D driver screen (?view=driver&who=name): no login in the concept, private link per driver ---------- */
function rdDriver(C){
  const X=C.x, d=new URLSearchParams(location.search).get('d')||'', KEY='ddAdmin:'+d, QKEY='ddQueue:'+d, who=(new URLSearchParams(location.search).get('who')||'').toLowerCase();
  const logo=/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'', CL=/^(?:img|\/dd\/img)\//.test((X.pics||{}).cardLogo||'')?X.pics.cardLogo:logo;
  const svcs=(X.services||[]).filter(s=>Array.isArray(s)&&RD_I[s[0]]), svcName=k=>((svcs.find(s=>s[0]===k)||[])[1])||(k==='other'?'Something else':k);
  if(!document.getElementById('rdFonts')) document.head.append(h('link',{id:'rdFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=DM+Sans:wght@400;500;700&display=swap'}));
  const slug=n=>String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const tm=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  const rd=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } }, wr=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const box=h('main',{class:'dv-main'}); let sig='';
  const upd=(r,ch)=>{ if(r.live){ const q=rd(QKEY)||[]; const x=q.find(y=>y.id===r.id); if(x){ Object.assign(x,ch); wr(QKEY,q); } } else { const S=rd(KEY); const x=S&&S.reqs.find(y=>y.id===r.id); if(x){ Object.assign(x,ch); S.log.unshift({t:Date.now(),txt:r.id+': '+(ch.status==='enroute'?'driver on the way':ch.status==='arrived'?'driver arrived':ch.status==='done'?'completed by driver':'updated by driver')}); wr(KEY,S); } } draw(true); };
  function draw(force){
    const S=rd(KEY), me=S&&S.team.find(t=>t.role==='Driver'&&slug(t.name)===who);
    const all=S?[...(rd(QKEY)||[]).map(r=>Object.assign({live:true},r)),...S.reqs]:[];
    const mine=me?all.filter(r=>r.driver===me.name):[], act=mine.filter(r=>/^(assigned|enroute|arrived)$/.test(r.status)).sort((a,b)=>a.t-b.t), done=mine.filter(r=>r.status==='done'&&r.fin&&new Date(r.fin).toDateString()===new Date().toDateString());
    const ns=JSON.stringify([me&&me.off,act.map(r=>r.id+r.status+r.eta),done.length]); if(!force&&ns===sig) return; sig=ns;
    if(!me){ box.replaceChildren(h('section',{class:'dv-card dv-empty'},rdI('alert',30),h('h1',null,'We couldn\'t find your jobs'),h('p',null,'Ask the office to text you a new driver link.'))); return; }
    const memOf=id=>(S.members||[]).find(m=>m.id===id)||{};
    const jobCard=(r,top)=>{ const m=r.live?{name:r.name,phone:r.phone}:memOf(r.mem); const dest=r.lat!=null?r.lat+','+r.lon:r.loc;
      const next=r.status==='assigned'?['I\'m on my way','route','enroute']:r.status==='enroute'?['I\'ve arrived','pin','arrived']:['Job done','check','done'];
      const note=h('input',{type:'text',placeholder:'Note for the office (optional)',value:r.dnote||''});
      return h('section',{class:'dv-card'+(top?' top':'')},
        h('div',{class:'dv-jh'},h('span',{class:'dv-ji'},rdI(r.svc,28)),h('div',null,h('small',null,r.id+' · sent '+tm(r.t)),h('h2',null,svcName(r.svc))),r.pri==='Urgent'?h('span',{class:'ad-b r'},'Near traffic'):null),
        h('div',{class:'dv-kv'},h('div',null,h('small',null,'Member'),h('b',null,m.name||'Member')),m.cars&&m.cars[0]?h('div',null,h('small',null,'Vehicle'),h('b',null,m.cars[0])):null,h('div',{class:'wide'},h('small',null,'Where'),h('b',null,r.loc)),r.det?h('div',{class:'wide'},h('small',null,'Member says'),h('b',null,r.det)):null,r.truck?h('div',null,h('small',null,'Your truck'),h('b',null,r.truck)):null),
        top?h('div',{class:'dv-acts'},h('a',{class:'ad-btn',href:'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(dest),target:'_blank',rel:'noopener'},rdI('route',18),h('span',null,'Navigate')),m.phone?h('a',{class:'ad-btn',href:'tel:'+String(m.phone).replace(/\D/g,'')},rdI('phone',18),h('span',null,'Call member')):null):null,
        top?h('div',{class:'dv-steps'},[['assigned','Dispatched'],['enroute','On the way'],['arrived','Arrived'],['done','Done']].map(([k,t],i)=>h('span',{class:['assigned','enroute','arrived','done'].indexOf(r.status)>=i?'on':''},t))):null,
        top?note:null,
        top?h('button',{type:'button',class:'dv-go',onclick:()=>{ const ch={status:next[2],dnote:note.value.trim()}; if(next[2]==='arrived') ch.arr=Date.now(); if(next[2]==='done') ch.fin=Date.now(); upd(r,ch); }},rdI(next[1],24),h('span',null,next[0])):null,
        top?h('p',{class:'dv-foot'},r.status==='arrived'?'The member and the office see each tap right away.':'While you\u2019re on this job, your phone\u2019s location is shared with the member so they can see you coming.'):null); };
    box.replaceChildren(...[
      h('div',{class:'dv-hi'},h('div',null,h('small',null,'D&D driver'),h('h1',null,'Hi, '+me.name.split(' ')[0])),h('button',{type:'button',class:'ad-shift'+(me.off?'':' on'),onclick:()=>{ const S2=rd(KEY); const t=S2.team.find(x=>x.name===me.name); t.off=!t.off; S2.log.unshift({t:Date.now(),txt:t.name+(t.off?' went off shift':' is on shift')}); wr(KEY,S2); draw(true); }},me.off?'Off shift':'On shift')),
      act.length?jobCard(act[0],true):h('section',{class:'dv-card dv-empty'},rdI('tow',32),h('h2',null,me.off?'You\'re off shift':'No job right now'),h('p',null,me.off?'Tap On shift when you start working.':'When the office dispatches you, the job shows up here.')),
      act.length>1?h('h3',{class:'dv-sub'},'Up next'):null,...act.slice(1).map(r=>jobCard(r,false)),
      h('p',{class:'dv-today'},done.length+' job'+(done.length===1?'':'s')+' finished today')].filter(Boolean));
  }
  let dWatch=null, lastShare=0;
  const share=()=>{ const S0=rd(KEY), me=S0&&S0.team.find(t=>t.role==='Driver'&&slug(t.name)===who); if(!me||!navigator.geolocation) return; const all=[...(rd(QKEY)||[]).map(r=>Object.assign({live:true},r)),...S0.reqs]; const job=all.find(r=>r.driver===me.name&&/^(assigned|enroute)$/.test(r.status));
    if(job&&dWatch==null) dWatch=navigator.geolocation.watchPosition(p=>{ if(Date.now()-lastShare<8000) return; lastShare=Date.now(); const S1=rd(KEY), m1=S1&&S1.team.find(t=>slug(t.name)===who); if(!m1) return; const a1=[...(rd(QKEY)||[]).map(r=>Object.assign({live:true},r)),...S1.reqs], j1=a1.find(r=>r.driver===m1.name&&/^(assigned|enroute)$/.test(r.status)); if(!j1) return;
      const ch={tlat:p.coords.latitude,tlon:p.coords.longitude,tat:Date.now()}; if(j1.live){ const q=rd(QKEY)||[]; const x=q.find(y=>y.id===j1.id); if(x){ Object.assign(x,ch); wr(QKEY,q); } } else { const x=S1.reqs.find(y=>y.id===j1.id); if(x){ Object.assign(x,ch); wr(KEY,S1); } } },()=>{},{enableHighAccuracy:true,maximumAge:5000});
    if(!job&&dWatch!=null){ navigator.geolocation.clearWatch(dWatch); dWatch=null; } };
  draw(true); share(); setInterval(()=>{ draw(false); share(); },3000); addEventListener('storage',()=>draw(false));
  return h('div',{class:'pt nx dv rxo'},h('header',{class:'dv-top'},CL?h('img',{src:CL,alt:'D&D Wrecker Service'}):null,h('b',null,'Driver'),h('span',{class:'dv-demo'},'Concept demo')),box);
}
/* ---------- D&D owner portal concept (?view=admin): sample members, edits stay in this browser ---------- */
Object.assign(RD_I,{
 users:['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2','M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z','M22 21v-2a4 4 0 0 0-3-3.9','M16 3.1a4 4 0 0 1 0 7.8'],
 grid:['M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'],
 dollar:['M12 2v20','M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
 gear:['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z','M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'],
 search:['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z','m21 21-4.3-4.3'],
 x:['M18 6 6 18','M6 6l12 12'],
 pause:['M7 4h3v16H7zM14 4h3v16h-3z'],
 play:['M6 4l14 8-14 8z'],
 edit:['M12 20h9','M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
 trash:['M3 6h18','M8 6V4h8v2','M19 6l-1 14H6L5 6'],
 dl:['M12 3v12','m7 10 5 5 5-5','M5 21h14'],
 more:['M5 12h.01M12 12h.01M19 12h.01'],
 refresh:['M21 12a9 9 0 1 1-3-6.7L21 8','M21 3v5h-5'],
 chart:['M3 3v18h18','M7 15v3M11 10v8M15 12v6M19 6v12']
});
function rdAdmin(C){
  const X=C.x, dq='?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'');
  const logo=/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'';
  const CL=/^(?:img|\/dd\/img)\//.test((X.pics||{}).cardLogo||'')?X.pics.cardLogo:logo;
  const svcs=(X.services||[]).filter(s=>Array.isArray(s)&&RD_I[s[0]]);
  const svcName=k=>((svcs.find(s=>s[0]===k)||[])[1])||(k==='other'?'Something else':k);
  if(!document.getElementById('rdFonts')) document.head.append(h('link',{id:'rdFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=DM+Sans:wght@400;500;700&display=swap'}));
  const KEY='ddAdmin:'+(new URLSearchParams(location.search).get('d')||''), QKEY='ddQueue:'+(new URLSearchParams(location.search).get('d')||'');
  const TRB=/^(?:img|\/dd\/img)\//.test((X.pics||{}).bandSide||'')?X.pics.bandSide:'', TR77=/^(?:img|\/dd\/img)\//.test((X.pics||{}).cardTruck||'')?X.pics.cardTruck:'', TRP=/^(?:img|\/dd\/img)\//.test((X.pics||{}).hero||'')?X.pics.hero:'';
  const ago=t=>{ const m=Math.round((Date.now()-t)/6e4); return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' hr ago':Math.round(m/1440)+' d ago'; };
  const money=n=>'$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const day=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const tm=d=>new Date(d).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  const now=Date.now(), D=864e5;
  const nextFirst=k=>{ const d=new Date(); d.setHours(9,0,0,0); d.setDate(1); d.setMonth(d.getMonth()+1+(k||0)); return +d; };
  /* sample data: invented people, clearly labeled in the UI */
  function seed(){
    const pl=(X.plans||[]).filter(p=>p&&p.name).map(p=>({name:p.name,sub:p.sub||'',mo:+p.mo||0,yr:+p.yr||0,feat:(p.feat||[]).map(f=>f[0])}));
    const names=['Alex Sample','Jordan Miller','Taylor Brooks','Casey Hoffman','Morgan Weber','Riley Schmitt','Jamie Kluesner','Drew Freiburger','Avery Lange','Quinn Reuter','Parker Duehr','Hayden Bahl','Logan Tigges','Reese Kremer','Cameron Ludwig','Skyler Jaeger','Rowan Kurt','Emerson Fett'];
    const cars=['2018 Chevrolet Silverado','2020 Ford F-150','2017 Honda CR-V','2019 Toyota Camry','2021 Jeep Grand Cherokee','2016 Subaru Outback','2022 Chevrolet Equinox','2015 Ford Escape','2020 Ram 1500'];
    const st=['active','active','active','active','active','past_due','active','active','paused','active','active','canceling','active','active','past_due','active','active','active'];
    const members=names.map((n,i)=>{ const p=pl[[1,0,2,1,1,0,2,1,0,1,2,0,1,1,0,2,1,0][i]%Math.max(1,pl.length)]||{name:'Plus'}; const yr=i%4===2;
      return {id:'DDR-P-'+(454143+i*37),name:n,email:n.toLowerCase().replace(/[^a-z]+/g,'.')+'@example.com',phone:'(563) 555-01'+String(10+i).padStart(2,'0'),plan:p.name,bill:yr?'annual':'monthly',status:st[i],joined:now-(40+i*23)*D,next:st[i]==='past_due'?now-(3+i%5)*D:yr?now+(30+i*11)*D:nextFirst(),cars:[cars[i%cars.length]],used:i%3,notes:[],sample:true}; });
    const reqs=[
      {id:'R-1042',mem:members[3].id,svc:'tow',loc:'US-20 near Peosta, IA',t:now-12*60e3,status:'new',pri:'Urgent'},
      {id:'R-1041',mem:members[6].id,svc:'jump',loc:'Kennedy Mall parking lot, Dubuque',t:now-35*60e3,status:'assigned',driver:'',truck:'',eta:'',pri:'Standard'},
      {id:'R-1039',mem:members[1].id,svc:'tire',loc:'Hwy 61 mile marker 128',t:now-3*36e5,status:'done',pri:'Standard',driver:'',truck:''}];
    return {plans:pl,members,reqs,perks:(X.perks||[]).filter(p=>Array.isArray(p)&&p[0]).map(p=>({name:p[0],cat:p[1]||'',addr:p[2]||'',phone:p[3]||'',offer:p[4]||''})),team:[{name:'You',email:'',role:'Owner'}],log:[{t:now,txt:'Owner portal opened with sample data'}],v:1};
  }
  let S; try{ S=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ S=null; } if(!S||S.v!==1) S=seed();
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} };
  const log=txt=>{ S.log.unshift({t:Date.now(),txt}); S.log=S.log.slice(0,60); save(); };
  /* requests sent from the member portal on this device */
  const queue=()=>{ try{ return JSON.parse(localStorage.getItem(QKEY)||'[]'); }catch(e){ return []; } };
  const putQueue=q=>{ try{ localStorage.setItem(QKEY,JSON.stringify(q)); }catch(e){} };
  const allReqs=()=>[...queue().map(r=>Object.assign({live:true},r)),...S.reqs].sort((a,b)=>b.t-a.t);
  const updReq=(r,ch)=>{ if(r.live){ const q=queue(); const x=q.find(y=>y.id===r.id); if(x){ Object.assign(x,ch); putQueue(q); } } else { const x=S.reqs.find(y=>y.id===r.id); if(x) Object.assign(x,ch); save(); } };
  const memOf=id=>S.members.find(m=>m.id===id);
  const planOf=n=>S.plans.find(p=>p.name===n)||{mo:0,yr:0,name:n};
  const perMonth=m=>m.status==='paused'||m.status==='canceled'?0:m.bill==='annual'?planOf(m.plan).yr/12:planOf(m.plan).mo;
  const STAT={active:['Active','g'],past_due:['Past due','r'],paused:['Paused','y'],canceling:['Cancels at period end','y'],canceled:['Canceled','m']};
  const badge=s=>h('span',{class:'ad-b '+(STAT[s]||['','m'])[1]},(STAT[s]||[s])[0]);
  const RS={new:['New','r'],assigned:['Driver assigned','b'],enroute:['On the way','b'],arrived:['Driver arrived','g'],done:['Completed','g'],canceled:['Canceled','m']};
  const rbadge=s=>h('span',{class:'ad-b '+(RS[s]||['','m'])[1]},(RS[s]||[s])[0]);
  const toastEl=h('div',{class:'ad-toast',role:'status','aria-live':'polite'});
  const toast=t=>{ toastEl.textContent=t; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>toastEl.classList.remove('on'),2600); };
  const modalWrap=h('div',{class:'ad-modal',hidden:true,onclick:e=>{ if(e.target===modalWrap) closeModal(); }});
  const closeModal=()=>{ modalWrap.hidden=true; modalWrap.replaceChildren(); document.body.classList.remove('ad-lock'); };
  const modal=(title,...kids)=>{ modalWrap.replaceChildren(h('div',{class:'ad-sheet',role:'dialog','aria-modal':'true','aria-label':title},h('div',{class:'ad-sheet-h'},h('h2',null,title),h('button',{type:'button',class:'ad-x','aria-label':'Close',onclick:closeModal},rdI('x',20))),h('div',{class:'ad-sheet-b'},...kids))); modalWrap.hidden=false; document.body.classList.add('ad-lock'); };
  const field=(label,inp)=>h('label',{class:'ad-f'},h('span',null,label),inp);
  const btn=(txt,ic,fn,cls)=>h('button',{type:'button',class:'ad-btn'+(cls?' '+cls:''),onclick:fn},ic?rdI(ic,17):null,h('span',null,txt));
  const card=(title,ic,right,...kids)=>h('section',{class:'ad-card'},title?h('div',{class:'ad-ch'},ic?h('span',{class:'ad-ci'},rdI(ic,20)):null,h('h2',null,title),right||null):null,...kids);
  const head=(t,sub,...acts)=>h('div',{class:'ad-head'},h('div',null,h('h1',null,t),sub?h('p',null,sub):null),acts.length?h('div',{class:'ad-acts'},...acts):null);
  let cur='dash', arg=null; const view=h('div',{class:'ad-view'}); const navBtns={};
  function go(k,a){ cur=k; arg=a; Object.entries(navBtns).forEach(([n,bs])=>bs.forEach(b=>b.classList.toggle('on',n===k))); view.replaceChildren(PAGES[k](a)); window.scrollTo({top:0}); }
  const refresh=()=>go(cur,arg);

  /* member detail sheet */
  function openMember(m){
    const draw=()=>{ const p=planOf(m.plan);
      modal(m.name,
        h('div',{class:'ad-mtop'},h('b',{class:'ad-av'},m.name.split(' ').map(w=>w[0]).join('').slice(0,2)),h('div',null,h('p',null,m.id+' · joined '+day(m.joined)),h('p',null,m.phone+' · '+m.email)),badge(m.status)),
        m.sample?h('p',{class:'ad-sample'},'Sample member for the demo. Not a real person.'):null,
        h('div',{class:'ad-kv'},[['Plan',m.plan+' · '+(m.bill==='annual'?money(p.yr)+'/yr':money(p.mo)+'/mo')],['Next charge',m.status==='paused'?'Paused':m.status==='canceled'?'None':m.status==='past_due'?'Overdue since '+day(m.next):day(m.next)],['Vehicles',m.cars.join(', ')||'None'],['Free services used',String(m.used)]].map(([k,v])=>h('div',null,h('small',null,k),h('b',null,v)))),
        h('h3',{class:'ad-sub'},'Subscription'),
        h('div',{class:'ad-grid2'},
          field('Plan',h('select',{onchange:e=>{ const o=m.plan; m.plan=e.target.value; log(m.name+': plan '+o+' → '+m.plan); toast('Plan changed to '+m.plan); draw(); refresh(); }},S.plans.map(pl=>h('option',{value:pl.name,selected:pl.name===m.plan},pl.name+' · '+money(pl.mo)+'/mo')))),
          field('Billing',h('select',{onchange:e=>{ m.bill=e.target.value; log(m.name+': billing set to '+m.bill); toast('Billing set to '+m.bill); draw(); refresh(); }},[['monthly','Monthly'],['annual','Yearly']].map(([v,t])=>h('option',{value:v,selected:m.bill===v},t))))),
        h('div',{class:'ad-row'},
          m.status==='paused'?btn('Resume','play',()=>{ m.status='active'; m.next=nextFirst(); log(m.name+': subscription resumed'); toast('Resumed'); draw(); refresh(); }):m.status!=='canceled'?btn('Pause','pause',()=>{ m.status='paused'; log(m.name+': subscription paused'); toast('Paused. No charges until you resume it.'); draw(); refresh(); }):null,
          m.status==='canceling'||m.status==='canceled'?btn('Reactivate','refresh',()=>{ m.status='active'; m.next=nextFirst(); log(m.name+': reactivated'); toast('Reactivated'); draw(); refresh(); },'pri'):btn('Cancel at period end','x',()=>{ if(!confirmBox.checked){ toast('Check the box to confirm the cancellation'); return; } m.status='canceling'; log(m.name+': set to cancel at period end'); toast('Will cancel at the end of the paid period'); draw(); refresh(); },'dang'),
          m.status==='past_due'?btn('Mark paid','check',()=>{ m.status='active'; m.next=nextFirst(); log(m.name+': past-due balance marked paid'); toast('Marked paid'); draw(); refresh(); },'pri'):null),
        m.status!=='canceling'&&m.status!=='canceled'?h('label',{class:'ad-chk'},confirmBox,'I talked with the member and they want to cancel'):null,
        h('h3',{class:'ad-sub'},'Free services'),
        h('div',{class:'ad-row'},h('span',{class:'ad-count'},String(m.used)),btn('Record one used','plus',()=>{ m.used++; log(m.name+': free service recorded'); draw(); }),m.used?btn('Undo','back',()=>{ m.used--; log(m.name+': free service removed'); draw(); }):null),
        h('h3',{class:'ad-sub'},'Notes'),
        h('div',{class:'ad-notes'},m.notes.length?m.notes.map(n=>h('p',null,h('small',null,day(n.t)+' · '),n.txt)):h('p',{class:'ad-mut'},'No notes yet.')),
        (()=>{ const ta=h('textarea',{rows:2,placeholder:'Add a note only your team sees'}); return h('div',{class:'ad-note-add'},ta,btn('Save note','check',()=>{ const v=ta.value.trim(); if(!v) return; m.notes.unshift({t:Date.now(),txt:v}); log(m.name+': note added'); draw(); })); })(),
        h('p',{class:'ad-foot'},'Demo: changes are saved in this browser only. With Square connected, plan, pause and cancel changes update the member\'s real subscription.')); save(); };
    const confirmBox=h('input',{type:'checkbox'});
    draw();
  }
  /* assign driver sheet: owner types the real driver, truck and ETA */
  const deskAlert=()=>{ const b=h('button',{type:'button',class:'ad-btn ghost ad-desk-alert'+(alertsOn?' on':''),onclick:()=>{ alertBtn.click(); b.classList.add('on'); b.querySelector('span').textContent='Alerts on'; }},rdI('bell',16),h('span',null,alertsOn?'Alerts on':'Turn on alerts')); return b; };
  const drivers=()=>S.team.filter(t=>t.role==='Driver');
  const drvLink=n=>dq+'&view=driver&who='+encodeURIComponent(String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
  const drvSms=t=>'sms:?&body='+encodeURIComponent('D&D jobs for '+t.name+': '+location.origin+location.pathname+drvLink(t.name));
  const jobOf=n=>allReqs().find(r=>r.driver===n&&(r.status==='assigned'||r.status==='enroute'));
  function openAssign(r){ const ds=drivers(); let pick=r.driver||''; const t=h('input',{type:'text',value:r.truck||'',placeholder:'Truck (like Unit 7, blue F-550)'}), e=h('input',{type:'number',min:'1',max:'240',value:r.eta||'',placeholder:'Minutes'});
    const typed=h('input',{type:'text',value:ds.some(x=>x.name===pick)?'':pick,placeholder:'Driver name',oninput:ev=>{ pick=ev.target.value; }});
    const list=h('div',{class:'ad-drivers'});
    const drawList=()=>list.replaceChildren(...ds.map(x=>{ const job=jobOf(x.name), busy=job&&job.id!==r.id;
      return h('button',{type:'button',class:'ad-drv-pick'+(pick===x.name?' on':'')+(busy?' busy':'')+(x.off?' off':''),onclick:()=>{ pick=x.name; if(x.truck&&!t.value) t.value=x.truck; drawList(); }},h('b',{class:'ad-av sm'},x.name.split(' ').map(w=>w[0]).join('').slice(0,2)),h('span',null,h('b',null,x.name),h('small',null,busy?'On '+job.id+' · '+svcName(job.svc):x.off?'Off shift':x.truck?'Available · '+x.truck:'Available')),pick===x.name?rdI('check',18):null); }));
    ds.sort((a,b)=>(!!a.off)-(!!b.off)||(!!jobOf(a.name))-(!!jobOf(b.name)));
    drawList();
    modal('Dispatch a driver',h('p',{class:'ad-mut'},svcName(r.svc)+' · '+r.loc),
      ds.length?h('div',{class:'ad-f'},h('span',null,'Pick who goes'),list):h('div',{class:'ad-sample'},'No drivers on your team yet. ',h('button',{type:'button',class:'ad-link',onclick:()=>{ closeModal(); go('emp'); }},'Add your employees'),' and they show up here to tap.'),
      ds.length?null:field('Driver',typed),field('Truck',t),field('Arrival time (minutes)',e),
      h('div',{class:'ad-row'},btn('Dispatch and notify member','check',()=>{ const n=(pick||'').trim(); if(!n){ toast('Pick a driver'); return; } updReq(r,{status:'assigned',driver:n,truck:t.value.trim(),eta:e.value?String(Math.round(+e.value)):'',at:Date.now()}); log(r.id+': '+n+' dispatched to '+svcName(r.svc)); closeModal(); toast(n+' dispatched. The member sees it on their request screen.'); refresh(); },'pri')),
      h('p',{class:'ad-foot'},'Only what you pick and type here is shown to the member. Nothing is guessed.')); }

  const PAGES={
    dash:()=>{ const rq=allReqs(), open=rq.filter(r=>/^(new|assigned|enroute|arrived)$/.test(r.status)), due=S.members.filter(m=>m.status==='past_due');
      const act=S.members.filter(m=>m.status==='active'||m.status==='past_due'||m.status==='canceling'), mrr=S.members.reduce((a,m)=>a+perMonth(m),0);
      const mStart=new Date(); mStart.setDate(1); mStart.setHours(0,0,0,0); const newM=S.members.filter(m=>m.joined>=+mStart);
      const ds=drivers(), onS=ds.filter(t=>!t.off), freeD=onS.filter(t=>!jobOf(t.name));
      const months=[...Array(6)].map((_,i)=>{ const d=new Date(mStart); d.setMonth(d.getMonth()-5+i); const end=new Date(d); end.setMonth(end.getMonth()+1); return {l:d.toLocaleDateString('en-US',{month:'short'}),end:+end}; });
      const mrrAt=e=>S.members.filter(m=>m.joined<e&&m.status!=='canceled').reduce((a,m)=>a+(m.status==='paused'?0:m.bill==='annual'?planOf(m.plan).yr/12:planOf(m.plan).mo),0);
      const revS=months.map(m=>mrrAt(m.end)), memS=months.map(m=>S.members.filter(x=>x.joined<m.end&&x.status!=='canceled').length);
      const days=[...Array(7)].map((_,i)=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-6+i); return +d; }), callS=days.map(d=>rq.filter(r=>r.t>=d&&r.t<d+D).length);
      const spark=v=>{ const mx=Math.max(1,...v), w=110, hh=38, pts=v.map((y,i)=>[i*(w/(v.length-1)),hh-3-(y/mx)*(hh-8)]); const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 '+w+' '+hh); s.setAttribute('class','oc-spark'); s.setAttribute('aria-hidden','true');
        const ln='M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L'); s.innerHTML='<defs><linearGradient id="ocg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4DA3FF" stop-opacity=".45"/><stop offset="1" stop-color="#4DA3FF" stop-opacity="0"/></linearGradient></defs><path d="'+ln+' L'+w+' '+hh+' L0 '+hh+'Z" fill="url(#ocg)"/><path d="'+ln+'" fill="none" stroke="#4DA3FF" stroke-width="2" stroke-linejoin="round"/>'; return s; };
      const kpi=(ic,l,v,sub,sp,go2,tone)=>h('button',{type:'button',class:'oc-kpi'+(tone?' '+tone:''),onclick:go2},h('span',{class:'oc-kpi-i'},rdI(ic,30)),h('div',null,h('small',null,l),h('b',null,v),h('p',null,sub)),sp||null);
      const bars=()=>{ const mx=Math.max(1,...revS), s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 300 150'); s.setAttribute('class','oc-bars'); s.setAttribute('role','img'); s.setAttribute('aria-label','Monthly recurring revenue, last 6 months');
        let g='<defs><linearGradient id="ocb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FB6FF"/><stop offset="1" stop-color="#0B3FB8"/></linearGradient></defs>'; [0,1,2,3].forEach(i=>{ g+='<line x1="0" x2="300" y1="'+(10+i*35)+'" y2="'+(10+i*35)+'" stroke="rgba(148,178,255,.1)"/>'; });
        revS.forEach((v,i)=>{ const bh=Math.max(2,(v/mx)*110), x=12+i*48; g+='<rect x="'+x+'" y="'+(125-bh)+'" width="28" height="'+bh+'" rx="4" fill="url(#ocb)"><title>'+months[i].l+': '+money(v)+'</title></rect><text x="'+(x+14)+'" y="143" fill="#8FA3C7" font-size="11" text-anchor="middle">'+months[i].l+'</text>'; });
        const pts=revS.map((v,i)=>(26+i*48)+','+(125-Math.max(2,(v/mx)*110))); g+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#BFE0FF" stroke-width="1.6"/>'+pts.map(p=>'<circle cx="'+p.split(',')[0]+'" cy="'+p.split(',')[1]+'" r="3" fill="#fff"/>').join(''); s.innerHTML=g; return s; };
      const tiers=S.plans.map((p,i)=>[p.name,S.members.filter(m=>m.plan===p.name&&m.status!=='canceled').length,['#4DA3FF','#8B7BFF','#C9D6F2','#3DDC84'][i%4]]), tot=Math.max(1,tiers.reduce((a,t)=>a+t[1],0));
      const donut=()=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 120 120'); s.setAttribute('class','oc-donut'); s.setAttribute('aria-hidden','true'); let a=0, g='<circle cx="60" cy="60" r="44" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="16"/>'; const C2=2*Math.PI*44;
        tiers.forEach(t=>{ const f=t[1]/tot; g+='<circle cx="60" cy="60" r="44" fill="none" stroke="'+t[2]+'" stroke-width="16" stroke-dasharray="'+(f*C2-2).toFixed(1)+' '+C2.toFixed(1)+'" stroke-dashoffset="'+(-a*C2).toFixed(1)+'" transform="rotate(-90 60 60)"/>'; a+=f; }); s.innerHTML=g; return s; };
      const top=tiers.slice().sort((x,y)=>y[1]-x[1])[0]||['',0];
      const col=(k,t,n,list)=>h('div',{class:'oc-dcol '+k},h('div',{class:'oc-dcol-h'},h('i',null,String(n)),h('b',null,t)),list.length?list.slice(0,3).map(r=>{ const who=r.live?r.name:(memOf(r.mem)||{}).name||''; return h('button',{type:'button',class:'oc-dit',onclick:()=>go('reqs')},h('span',null,h('b',null,r.id+' · '+svcName(r.svc)),h('small',null,(r.driver?r.driver+(r.truck?' · '+r.truck:''):r.loc)+' · '+ago(r.t))),h('em',null,'View')); }):h('p',{class:'ad-mut'},'None'));
      const DUB=[42.5006,-90.6646], HG=[42.5328,-90.4346];
      const callMap=()=>{ const z=10, n=1024, proj=(la,lo)=>{ const lr=la*Math.PI/180; return [(lo+180)/360*n*256,(1-Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2*n*256]; }, c=proj((DUB[0]+HG[0])/2,(DUB[1]+HG[1])/2);
        const tiles=h('div',{class:'dd-osm-t'}), tx=Math.floor(c[0]/256), ty=Math.floor(c[1]/256);
        for(let dy=-2;dy<=2;dy++) for(let dx=-3;dx<=3;dx++){ const im=h('img',{alt:'',loading:'lazy',draggable:'false',src:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+(ty+dy)+'/'+(tx+dx)}); im.onerror=()=>{ im.style.visibility='hidden'; }; im.style.left='calc(50% + '+Math.round((tx+dx)*256-c[0])+'px)'; im.style.top='calc(50% + '+Math.round((ty+dy)*256-c[1])+'px)'; tiles.append(im); }
        const pin=(la,lo,cls,txt)=>{ const p=proj(la,lo); const e=h('span',{class:'oc-pin '+cls,title:txt},h('i'),h('em',null,txt)); e.style.left='calc(50% + '+Math.round(p[0]-c[0])+'px)'; e.style.top='calc(50% + '+Math.round(p[1]-c[1])+'px)'; return e; };
        return h('div',{class:'dd-osm oc-map'},tiles,pin(DUB[0],DUB[1],'base','D&D Dubuque'),pin(HG[0],HG[1],'base l','D&D Hazel Green'),...open.filter(r=>r.lat!=null).map(r=>pin(r.lat,r.lon,'call',r.id+' · '+svcName(r.svc))),h('a',{class:'dd-osm-c',href:'https://www.openstreetmap.org/copyright',target:'_blank',rel:'noopener'},'Imagery © Esri')); };
      const mapped=open.filter(r=>r.lat!=null).length;
      const hr=new Date().getHours(), hi=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening', waiting=open.filter(r=>r.status==='new');
      const stat=(ic,l,v,sub,fn,tone)=>h('button',{type:'button',class:'ro-stat'+(tone?' '+tone:''),onclick:fn},h('span',{class:'ro-stat-i'},rdI(ic,20)),h('small',null,l),h('b',null,v),h('em',null,sub));
      const reqRow=r=>{ const m=r.live?null:memOf(r.mem), who=r.live?r.name:(m||{}).name||'Member';
        return h('div',{class:'ro-req'+(r.status==='new'?' new':'')},h('span',{class:'ro-req-i'},rdI(r.svc,22)),h('div',{class:'ro-req-t'},h('b',null,svcName(r.svc)+' · '+who),h('small',null,r.loc+' · '+ago(r.t)),r.driver?h('small',null,'Driver: '+r.driver+(r.eta&&r.status!=='arrived'?' · '+r.eta+' min':'')):null),
          r.status==='new'?h('button',{type:'button',class:'ro-go',onclick:()=>openAssign(r)},'Dispatch'):rbadge(r.status)); };
      const link=(ic,t,k)=>h('button',{type:'button',onclick:()=>go(k)},h('span',{class:'ro-li-i'},rdI(ic,20)),h('span',null,t),rdI('chev',18));
      return h('div',{class:'ad-page ro'},
        h('section',{class:'ro-hero'},TRP||((X.pics||{}).appHero)?h('img',{src:/^(?:img|\/dd\/img)\//.test((X.pics||{}).appHero||'')?X.pics.appHero:TRP,alt:'D&D Wrecker Service trucks',loading:'eager'}):null,
          h('div',{class:'ro-hero-in'},h('p',null,hi+','),h('h1',null,'D&D Owner'),h('p',{class:'ro-ok'},h('i',null,rdI('check',13)),waiting.length?waiting.length+' waiting for a driver':open.length?open.length+' calls in progress':'All calls handled'))),
        h('button',{type:'button',class:'ro-new',onclick:()=>openNewReq()},h('span',{class:'ro-new-i'},rdI('phone',26)),h('span',{class:'ro-new-t'},h('b',null,'NEW REQUEST'),h('small',null,'PHONE CALL · DISPATCH A DRIVER')),rdI('chev',22)),
        h('div',{class:'ro-stats'},
          stat('beacon','Open calls',String(open.length),waiting.length?waiting.length+' waiting':'None waiting',()=>go('reqs'),waiting.length?'hot':''),
          stat('users','Members',String(act.length),newM.length+' new this month',()=>go('members')),
          stat('dollar','Monthly revenue',money(mrr),'From active plans',()=>go('subs')),
          stat('tow','Drivers',ds.length?onS.length+' on shift':'None yet',ds.length?freeD.length+' free now':'Add in Employees',()=>go(ds.length?'fleet':'emp'))),
        h('section',{class:'ro-box'},h('div',{class:'ro-bh'},h('h2',null,'Live calls'),h('button',{type:'button',class:'ro-more',onclick:()=>go('reqs')},'Dispatch board',rdI('chev',16))),
          open.length?h('div',{class:'ro-reqs'},open.slice().sort((x,y)=>(x.status==='new'?0:1)-(y.status==='new'?0:1)||y.t-x.t).slice(0,5).map(reqRow)):h('p',{class:'ro-mut'},'No open calls right now.')),
        h('section',{class:'ro-box'},h('div',{class:'ro-bh'},h('h2',null,'Call map'),h('span',{class:'ad-b m'},mapped+' on map')),callMap(),h('p',{class:'ro-mut'},'Your two shops and any call that shared a location.')),
        h('section',{class:'ro-box ro-links'},link('users','Members','members'),link('dollar','Plans & billing','subs'),link('tag','Discounts & partners','perks'),link('shield','Employees','emp'),link('tow','Fleet & drivers','fleet'),link('chart','Reports','reports'),link('gear','Settings','settings')),
        h('p',{class:'ro-mut ro-c'},'Sample data · nothing is charged or sent')); },
    reqs:()=>{ const rq=allReqs(); const cols=[['new','New'],['assigned','Driver assigned'],['enroute','On the way'],['done','Completed']];
      return h('div',{class:'ad-page'},head('Roadside requests','Assign a driver and members see it on their phone.',btn('New request','plus',()=>openNewReq(),'pri')),
        h('div',{class:'ad-board'},cols.map(([k,t])=>{ const list=rq.filter(r=>r.status===k||(k==='enroute'&&r.status==='arrived')); return h('section',{class:'ad-col'},h('div',{class:'ad-col-h'},h('b',null,t),h('span',null,String(list.length))),
          list.length?list.map(r=>{ const m=r.live?null:memOf(r.mem); const who=r.live?r.name:(m||{}).name||'Member';
            return h('article',{class:'ad-rq'+(r.pri==='Urgent'&&k!=='done'?' urg':'')},h('div',{class:'ad-rq-h'},h('span',{class:'ad-li-i'},rdI(r.svc,20)),h('div',null,h('b',null,svcName(r.svc)),h('small',null,r.id+' · '+tm(r.t))),r.pri==='Urgent'&&k!=='done'?h('span',{class:'ad-b r'},'Near traffic'):null),
              h('p',null,h('b',null,who),r.live?h('span',{class:'ad-b b'},'From member portal'):null),h('p',{class:'ad-mut'},r.loc),
              r.det?h('p',null,h('span',{class:'ad-b y'},'Note'),r.det):null,
              r.driver?h('p',{class:'ad-drv'},rdI('tow',16),r.driver+(r.truck?' · '+r.truck:'')+(r.eta&&r.status!=='arrived'?' · '+r.eta+' min':'')):null,
              r.status==='arrived'?h('p',null,h('span',{class:'ad-b g'},'Driver is on scene'+(r.arr?' since '+tm(r.arr):''))):null,
              r.dnote?h('p',{class:'ad-mut'},'Driver note: '+r.dnote):null,
              h('div',{class:'ad-rq-a'},r.lat!=null?h('a',{class:'ad-btn ghost',href:'https://maps.google.com/?q='+r.lat+','+r.lon,target:'_blank',rel:'noopener'},rdI('pin',16),h('span',null,'Map')):null,
                (r.phone||(m&&m.phone))?h('a',{class:'ad-btn ghost',href:'tel:'+String(r.phone||m.phone).replace(/\D/g,'')},rdI('phone',16),h('span',null,'Call')):null,
                k==='new'?btn('Dispatch driver','tow',()=>openAssign(r),'pri'):k==='assigned'?btn('On the way','route',()=>{ updReq(r,{status:'enroute'}); log(r.id+': on the way'); refresh(); },'pri'):k==='enroute'?btn('Mark complete','check',()=>{ updReq(r,{status:'done',fin:Date.now()}); log(r.id+': completed'); refresh(); },'pri'):null,
                k==='assigned'?btn('Edit','edit',()=>openAssign(r),'ghost'):null,
                r.driver&&k!=='done'?h('a',{class:'ad-btn ghost',href:drvLink(r.driver),target:'_blank',rel:'noopener'},rdI('ne',16),h('span',null,'Driver screen')):null)); }):h('p',{class:'ad-mut ad-empty'},'Nothing here.')); }))); },
    members:f=>{ let q='', fs=f||'all'; const list=h('div',{class:'ad-table'});
      const draw=()=>{ const rows=S.members.filter(m=>(fs==='all'||m.status===fs||m.plan===fs)&&(!q||(m.name+' '+m.id+' '+m.phone+' '+m.email+' '+m.cars.join(' ')).toLowerCase().includes(q)));
        list.replaceChildren(h('div',{class:'ad-tr ad-th'},['Member','Plan','Status','Next charge','Monthly'].map(t=>h('span',null,t))),...rows.map(m=>h('button',{type:'button',class:'ad-tr',onclick:()=>openMember(m)},h('span',{class:'ad-who'},h('b',{class:'ad-av sm'},m.name.split(' ').map(w=>w[0]).join('').slice(0,2)),h('span',null,h('b',null,m.name),h('small',null,m.id+' · '+m.phone))),h('span',{'data-l':'Plan'},m.plan+(m.bill==='annual'?' · yearly':'')),h('span',{'data-l':'Status'},badge(m.status)),h('span',{'data-l':'Next charge'},m.status==='paused'||m.status==='canceled'?'None':day(m.next)),h('span',{'data-l':'Monthly'},money(perMonth(m))))),rows.length?null:h('p',{class:'ad-mut ad-empty'},'No members match.')); };
      const chips=h('div',{class:'ad-chips'},[['all','All'],['active','Active'],['past_due','Past due'],['paused','Paused'],['canceling','Canceling'],...S.plans.map(p=>[p.name,p.name])].map(([v,t])=>h('button',{type:'button',class:fs===v?'on':'',onclick:e=>{ fs=v; [...chips.children].forEach(c=>c.classList.toggle('on',c===e.currentTarget)); draw(); }},t)));
      draw();
      return h('div',{class:'ad-page'},head('Members',S.members.length+' members · tap anyone to manage their subscription',btn('Export CSV','dl',exportCsv,'ghost')),
        h('div',{class:'ad-search'},rdI('search',18),h('input',{type:'search',placeholder:'Search name, member ID, phone or vehicle',oninput:e=>{ q=e.target.value.trim().toLowerCase(); draw(); }})),chips,card(null,null,null,list)); },
    subs:()=>{ const due=S.members.filter(m=>m.status==='past_due'), up=S.members.filter(m=>(m.status==='active'||m.status==='canceling')&&m.next>now).sort((a,b)=>a.next-b.next).slice(0,8);
      return h('div',{class:'ad-page'},head('Plans & billing','Set your prices and see who gets charged next.'),
        h('div',{class:'ad-plans'},S.plans.map(p=>{ const n=S.members.filter(m=>m.plan===p.name&&m.status!=='canceled').length; const mo=h('input',{type:'number',step:'0.01',min:'0',value:p.mo.toFixed(2)}), yr=h('input',{type:'number',step:'0.01',min:'0',value:p.yr.toFixed(2)});
          return h('section',{class:'ad-card ad-plan'},h('div',{class:'ad-plan-h'},h('div',null,h('h2',null,p.name),h('small',null,p.sub)),h('span',{class:'ad-b b'},n+' members')),
            h('ul',null,p.feat.slice(0,4).map(f=>h('li',null,rdI('check',15),f))),
            h('div',{class:'ad-grid2'},field('Monthly price',h('div',{class:'ad-money'},h('i',null,'$'),mo)),field('Yearly price',h('div',{class:'ad-money'},h('i',null,'$'),yr))),
            btn('Save prices','check',()=>{ const a=+mo.value, b=+yr.value; if(!(a>0&&b>0)){ toast('Enter both prices'); return; } p.mo=a; p.yr=b; log(p.name+' price set to '+money(a)+'/mo, '+money(b)+'/yr (new signups)'); toast(p.name+' prices saved for new signups'); refresh(); },'pri'),
            h('p',{class:'ad-foot'},'New prices apply to new signups. Current members keep their price unless you tell them first.')); })),
        h('div',{class:'ad-two'},
          card('Past due','alert',null,h('div',{class:'ad-list'},due.length?due.map(m=>h('button',{type:'button',class:'ad-li',onclick:()=>openMember(m)},h('span',{class:'ad-li-i y'},rdI('card',20)),h('div',null,h('b',null,m.name),h('small',null,money(m.bill==='annual'?planOf(m.plan).yr:planOf(m.plan).mo)+' · since '+day(m.next))),rdI('arrow',16))):h('p',{class:'ad-mut ad-empty'},'No failed payments.')),
            h('p',{class:'ad-foot'},'When a card fails, Square emails the member a link to pay. You never type card numbers here.')),
          card('Upcoming charges','clock',null,h('div',{class:'ad-list'},up.map(m=>h('button',{type:'button',class:'ad-li',onclick:()=>openMember(m)},h('span',{class:'ad-li-i'},rdI('dollar',20)),h('div',null,h('b',null,m.name),h('small',null,day(m.next)+' · '+m.plan+(m.bill==='annual'?' yearly':''))),h('b',null,money(m.bill==='annual'?planOf(m.plan).yr:planOf(m.plan).mo)))))))); },
    perks:()=>{ const add=()=>{ const f={name:h('input',{type:'text',placeholder:'Business name'}),cat:h('input',{type:'text',placeholder:'Auto Parts, Repair Shops…'}),addr:h('input',{type:'text',placeholder:'Street, city'}),phone:h('input',{type:'tel',placeholder:'563-555-0100'}),offer:h('input',{type:'text',placeholder:'Like: 10% off labor'})};
        modal('Add a discount partner',...Object.entries({name:'Business',cat:'Category',addr:'Address',phone:'Phone',offer:'Member deal'}).map(([k,l])=>field(l,f[k])),h('div',{class:'ad-row'},btn('Add partner','plus',()=>{ if(!f.name.value.trim()||!f.offer.value.trim()){ toast('Business and deal are required'); return; } S.perks.unshift({name:f.name.value.trim(),cat:f.cat.value.trim(),addr:f.addr.value.trim(),phone:f.phone.value.trim(),offer:f.offer.value.trim()}); log('Discount partner added: '+f.name.value.trim()); closeModal(); refresh(); },'pri'))); };
      return h('div',{class:'ad-page'},head('Discounts',S.perks.length+' partners members see in their app',btn('Add partner','plus',add,'pri')),
        h('div',{class:'ad-perks'},S.perks.map(p=>{ const o=h('input',{type:'text',value:p.offer,'aria-label':'Deal for '+p.name,onchange:e=>{ p.offer=e.target.value.trim()||p.offer; log(p.name+' deal changed to '+p.offer); toast('Saved'); }});
          return h('section',{class:'ad-card ad-perk'},h('div',{class:'ad-perk-h'},h('span',{class:'ad-li-i'},rdI('tag',20)),h('div',null,h('b',null,p.name),h('small',null,[p.cat,p.addr].filter(Boolean).join(' · ')))),
            field('Member deal',o),h('div',{class:'ad-row'},p.phone?h('a',{class:'ad-btn ghost',href:'tel:'+p.phone.replace(/\D/g,'')},rdI('phone',16),h('span',null,p.phone)):null,btn('Remove','trash',()=>{ S.perks=S.perks.filter(x=>x!==p); log('Discount partner removed: '+p.name); toast(p.name+' removed'); refresh(); },'ghost dang'))); }))); },
    emp:a=>{ const nm=h('input',{type:'text',placeholder:'Full name'}), em=h('input',{type:'email',placeholder:'name@example.com (optional for drivers)'}), rl=h('select',null,['Driver','Dispatcher','Administrator','Owner'].map(r=>h('option',null,r)));
      const bulk=h('textarea',{rows:5,placeholder:'One name per line, like:\nMike Johnson\nSarah Lee\nTom Becker'}), brole=h('select',null,['Driver','Dispatcher','Administrator'].map(r=>h('option',null,r)));
      const addNames=(names,role)=>{ let n=0; names.map(x=>x.trim()).filter(x=>x&&!/^(name|full name|employee|employees)$/i.test(x)).forEach(x=>{ if(!S.team.some(t=>t.name.toLowerCase()===x.toLowerCase())){ S.team.push({name:x,email:'',role,truck:''}); n++; } }); if(n) log(n+' '+role.toLowerCase()+(n>1?'s':'')+' added to the team'); save(); return n; };
      const file=h('input',{type:'file',accept:'.csv,.txt,text/csv,text/plain',class:'ad-file',onchange:ev=>{ const f=ev.target.files&&ev.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ const names=String(rd.result||'').split(/\r?\n/).map(l=>l.split(',')[0].replace(/^"|"$/g,'')); const n=addNames(names,brole.value); toast(n?n+' added from '+f.name:'No new names found in '+f.name); refresh(); }; rd.readAsText(f); }});
      const roster=S.team.map(t=>{ const job=t.role==='Driver'?jobOf(t.name):null;
        return h('div',{class:'ad-li'},h('b',{class:'ad-av sm'},(t.name||'?').split(' ').map(w=>w[0]).join('').slice(0,2)),h('div',null,h('b',null,t.name),h('small',null,t.role+(job?' · on '+job.id+' ('+svcName(job.svc)+')':t.role==='Driver'?(t.off?' · off shift':' · available'):'')+(t.email?' · '+t.email:''))),
          t.role==='Driver'?h('button',{type:'button',class:'ad-shift'+(t.off?'':' on'),'aria-pressed':String(!t.off),onclick:()=>{ t.off=!t.off; log(t.name+(t.off?' went off shift':' is on shift')); refresh(); }},t.off?'Off shift':'On shift'):null,
          t.role==='Driver'?h('a',{class:'ad-x',href:drvSms(t),'aria-label':'Text '+t.name+' their driver link'},rdI('mail',16)):null,
          t.role==='Driver'?h('input',{type:'text',class:'ad-truck',value:t.truck||'',placeholder:'Truck','aria-label':'Truck for '+t.name,onchange:ev=>{ t.truck=ev.target.value.trim(); log(t.name+' truck set to '+(t.truck||'none')); toast('Saved'); }}):null,
          t.role!=='Owner'||S.team.filter(x=>x.role==='Owner').length>1?h('button',{type:'button',class:'ad-x','aria-label':'Remove '+t.name,onclick:()=>{ S.team=S.team.filter(x=>x!==t); log('Team member removed: '+t.name); refresh(); }},rdI('x',16)):null); });
      return h('div',{class:'ad-page'},head('Employees','Add your employees once. Drivers show up when you dispatch.'),
        h('div',{class:'ad-two'},
          card('Your team','users',h('span',{class:'ad-b b'},drivers().length+' drivers'),h('div',{class:'ad-list'},roster),
            h('h3',{class:'ad-sub'},'Add your employees'),
            h('p',{class:'ad-mut'},'Paste names or upload a list (a .csv or .txt with one name per line). Everyone is added right away.'),
            bulk,h('div',{class:'ad-grid2'},field('Add them as',brole),h('div',{class:'ad-f'},h('span',null,'Or upload a list'),h('label',{class:'ad-btn ghost ad-up'},rdI('dl',17),h('span',null,'Choose file'),file))),
            btn('Add employees','plus',()=>{ const n=addNames(bulk.value.split(/\r?\n/),brole.value); toast(n?n+' added to your team':'No new names to add'); refresh(); },'pri'),
            h('h3',{class:'ad-sub'},'Give someone a login'),field('Name',nm),field('Email',em),field('Role',rl),btn('Add and send invite','mail',()=>{ if(!nm.value.trim()){ toast('Enter a name'); return; } if(rl.value!=='Driver'&&!/.+@.+\..+/.test(em.value)){ toast('Dispatchers, administrators and owners need an email to log in'); return; } S.team.push({name:nm.value.trim(),email:em.value.trim(),role:rl.value,truck:''}); log('Added '+nm.value.trim()+' as '+rl.value); toast(rl.value==='Driver'&&!em.value?'Driver added':'Added. In the real portal they get a setup link by email.'); refresh(); },'ghost'),
            h('div',{class:'ad-roles'},[['Owner','Everything, including prices, refunds and team'],['Administrator','Members, billing, partners and reports. No price changes or owner settings'],['Dispatcher','Dispatch and drivers. Sees member name, phone and plan, never billing'],['Driver','Their own jobs only, from their driver link']].map(([r,d])=>h('p',null,h('b',null,r+': '),d)))),
          card('Activity log','history',null,h('div',{class:'ad-log tall'},S.log.map(l=>h('p',null,h('small',null,tm(l.t)+' · '+day(l.t)),l.txt)))))); }
,
    fleet:()=>{ const ds=drivers(); const photos=[[TRB,'Blue wrecker'],[TR77,'27-ton rotator'],...((X.fleet||{}).tiles||[]).filter(t=>/semi/i.test(t[1]||'')).map(t=>[t[0],'Semi tractor'])].filter(p=>p[0]);
      return h('div',{class:'ad-page'},head('Fleet & drivers',ds.length?ds.filter(t=>!t.off).length+' of '+ds.length+' drivers on shift':'Add your drivers to start dispatching',btn('Add drivers','plus',()=>go('emp'),'pri')),
        card('Drivers','users',null,ds.length?h('div',{class:'oc-drvs'},ds.map(t=>{ const job=jobOf(t.name); return h('div',{class:'oc-drv'+(t.off?' off':'')},h('b',{class:'ad-av sm'},t.name.split(' ').map(w=>w[0]).join('').slice(0,2)),h('div',null,h('b',null,t.name),h('small',null,job?'On '+job.id+' · '+svcName(job.svc):t.off?'Off shift':'Available'+(t.truck?' · '+t.truck:''))),
            h('button',{type:'button',class:'ad-shift'+(t.off?'':' on'),onclick:()=>{ t.off=!t.off; log(t.name+(t.off?' went off shift':' is on shift')); refresh(); }},t.off?'Off shift':'On shift'),h('a',{class:'ad-x',href:drvLink(t.name),target:'_blank',rel:'noopener','aria-label':'Open '+t.name+'\'s driver screen'},rdI('ne',16))); })):h('p',{class:'ad-mut ad-empty'},'No drivers yet. Add them in Employees & permissions.')),
        card('Your trucks','tow',h('span',{class:'ad-b m'},'Photos only'),h('div',{class:'oc-trucks'},photos.map(p=>h('figure',null,h('img',{src:p[0],alt:'D&D '+p[1],loading:'lazy'}),h('figcaption',null,p[1])))),
          h('p',{class:'ad-foot'},'Truck profiles with registration, inspections and maintenance come next. They need D&D\'s real truck details, so nothing is filled in for them.'))); },
    reports:()=>{ let from=new Date(); from.setMonth(from.getMonth()-1); let to=new Date(); const fi=h('input',{type:'date',value:from.toISOString().slice(0,10)}), ti=h('input',{type:'date',value:to.toISOString().slice(0,10)}); const out=h('div',{class:'oc-rep'});
      const draw=()=>{ const a=+new Date(fi.value+'T00:00'), b=+new Date(ti.value+'T23:59'); const rq=allReqs().filter(r=>r.t>=a&&r.t<=b), jn=S.members.filter(m=>m.joined>=a&&m.joined<=b), lg=S.log.filter(l=>l.t>=a&&l.t<=b);
        const bySvc=svcs.map(s2=>[s2[1],rq.filter(r=>r.svc===s2[0]).length]).filter(x=>x[1]);
        out.replaceChildren(h('div',{class:'ad-kv'},[['Roadside calls',String(rq.length)],['Completed',String(rq.filter(r=>r.status==='done').length)],['New members',String(jn.length)],['Recurring revenue now',money(S.members.reduce((x,m)=>x+perMonth(m),0))+'/mo']].map(([k,v])=>h('div',null,h('small',null,k),h('b',null,v)))),
          h('h3',{class:'ad-sub'},'Calls by service'),bySvc.length?h('div',{class:'ad-bars'},bySvc.map(([n,c])=>h('div',null,h('span',null,n),h('i',null,h('em',{style:'width:'+Math.round(c/Math.max(...bySvc.map(x=>x[1]))*100)+'%'})),h('b',null,String(c))))):h('p',{class:'ad-mut'},'No calls in these dates.'),
          h('h3',{class:'ad-sub'},'Activity in these dates'),h('div',{class:'ad-log'},lg.length?lg.slice(0,20).map(l=>h('p',null,h('small',null,day(l.t)+' · '),l.txt)):h('p',{class:'ad-mut'},'Nothing logged.')));
        out._csv=()=>[['Request','Service','Member','Location','Status','Driver','Truck','Time'],...rq.map(r=>[r.id,svcName(r.svc),r.live?r.name:(memOf(r.mem)||{}).name||'',r.loc,(RS[r.status]||[r.status])[0],r.driver||'',r.truck||'',new Date(r.t).toLocaleString('en-US')])]; };
      fi.onchange=draw; ti.onchange=draw; draw();
      const dl=(rows,name)=>{ const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'); const a2=h('a',{href:URL.createObjectURL(new Blob([csv],{type:'text/csv'})),download:name}); document.body.append(a2); a2.click(); a2.remove(); toast(name+' downloaded'); };
      return h('div',{class:'ad-page'},head('Reports','Pick dates, then export.',btn('Print / save PDF','dl',()=>window.print(),'ghost')),
        card('Dates','clock',null,h('div',{class:'ad-grid2'},field('From',fi),field('To',ti)),h('div',{class:'ad-row'},btn('Calls CSV','dl',()=>dl(out._csv(),'dd-calls.csv'),'ghost'),btn('Members CSV','dl',exportCsv,'ghost'))),card('Summary','chart',null,out)); },
    settings:()=>h('div',{class:'ad-page'},head('Settings','Business details, alerts and connections.'),
      h('div',{class:'ad-two'},
        card('Business','home',null,h('div',{class:'ad-kv'},[['Name',C.name||''],['Main phone',C.phone||''],...((X.locs||[]).map(l=>[l[0],l[1]]))].map(([k,v])=>h('div',null,h('small',null,k),h('b',null,v))))),
        card('Alerts','bell',null,h('p',{class:'ad-mut'},'Sound and phone notifications for new requests while this page is open.'),deskAlert())),
      card('Connections','gear',null,h('div',{class:'ad-list'},[['Square payments','Not connected','Charges, subscriptions, refunds'],['Text messages','Not connected','Texts to drivers and members'],['Truck GPS','Not connected','Live truck positions on the map'],['Maps','Connected','Satellite map for call locations']].map(([n,st,d])=>h('div',{class:'ad-li'},h('div',null,h('b',null,n),h('small',null,d)),h('span',{class:'ad-b '+(st==='Connected'?'g':'m')},st))))),
      card('Demo data','refresh',null,h('p',{class:'ad-mut'},'Everything here is sample data saved in this browser. Reset puts it back the way it started.'),h('div',{class:'ad-row'},btn('Reset demo data','refresh',()=>{ S=seed(); save(); putQueue([]); toast('Demo data reset'); go('dash'); },'ghost dang'))))

  };
  function openNewReq(){ const mem=h('select',null,S.members.filter(m=>m.status!=='canceled').map(m=>h('option',{value:m.id},m.name+' · '+m.plan))), sv=h('select',null,svcs.map(s=>h('option',{value:s[0]},s[1]))), loc=h('input',{type:'text',placeholder:'Where they are'});
    modal('New request (phone call)',field('Member',mem),field('Service',sv),field('Location',loc),h('div',{class:'ad-row'},btn('Add request','plus',()=>{ if(!loc.value.trim()){ toast('Enter the location'); return; } const id='R-'+(1043+S.reqs.length); S.reqs.unshift({id,mem:mem.value,svc:sv.value,loc:loc.value.trim(),t:Date.now(),status:'new',pri:'Standard'}); log(id+': added from a phone call'); closeModal(); go('reqs'); },'pri'))); }
  function exportCsv(){ const rows=[['Member ID','Name','Email','Phone','Plan','Billing','Status','Next charge','Monthly value','Vehicles'],...S.members.map(m=>[m.id,m.name,m.email,m.phone,m.plan,m.bill,(STAT[m.status]||[m.status])[0],m.status==='paused'||m.status==='canceled'?'':new Date(m.next).toISOString().slice(0,10),perMonth(m).toFixed(2),m.cars.join('; ')])];
    const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'); const a=h('a',{href:URL.createObjectURL(new Blob([csv],{type:'text/csv'})),download:'dd-members.csv'}); document.body.append(a); a.click(); a.remove(); toast('Members CSV downloaded'); }
  const items=[['dash','home','Home'],['reqs','beacon','Dispatch'],['members','users','Members'],['subs','dollar','Plans & Billing'],['fleet','tow','Fleet & Drivers'],['perks','tag','Discounts'],['emp','shield','Employees'],['reports','chart','Reports'],['settings','gear','Settings']];
  const mk=(cls,list,sz)=>h('nav',{class:cls,'aria-label':'Owner menu'},list.map(([k,ic,t])=>{ const b=h('button',{type:'button','data-k':k,onclick:()=>go(k)},rdI(ic,sz),h('span',null,t)); (navBtns[k]=navBtns[k]||[]).push(b); return b; }));
  const side=h('aside',{class:'db-side ad-side'},h('button',{type:'button',class:'db-logo',onclick:()=>go('dash'),'aria-label':'Dashboard'},CL?h('img',{src:CL,alt:'D&D Wrecker Service'}):null),h('p',{class:'ad-tag'},'OWNER PORTAL'),mk('db-nav',items,26),
    h('a',{class:'ad-swap',href:dq+'&view=portal'},rdI('user',18),h('span',null,'See the member app')));
  const tabs=mk('pt-tabs ad-tabs',[['dash','home','Home'],['reqs','beacon','Dispatch'],['members','users','Members']],22);
  const moreBtn=h('button',{type:'button',onclick:()=>modal('Menu',h('div',{class:'oc-menu'},items.map(([k,ic,t])=>h('button',{type:'button',class:cur===k?'on':'',onclick:()=>{ closeModal(); go(k); }},rdI(ic,22),h('span',null,t)))),h('a',{class:'ad-btn ghost',href:dq+'&view=portal'},rdI('user',17),h('span',null,'See the member app')))},rdI('menu',22),h('span',null,'More'));
  tabs.append(moreBtn);
  const topm=h('header',{class:'ad-topm'},h('button',{type:'button',class:'ro-logo',onclick:()=>go('dash'),'aria-label':'Owner home'},CL?h('img',{src:CL,alt:'D&D Wrecker Service'}):null),h('span',{class:'ro-top-r'}));
  const ribbon=h('div',{class:'ad-ribbon'},h('span',null,'D&D owner portal \u00b7 sample data'),h('span',null,h('a',{href:dq+'&view=portal'},'Member app'),h('a',{href:dq},'Website')));
  /* new-request alert: sound, banner, title badge, phone notification */
  let seen=new Set(allReqs().map(r=>r.id)), actx=null, alertsOn=false; const baseTitle=document.title;
  const beep=()=>{ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); [0,.32,.64].forEach(o=>{ const g=actx.createGain(), os=actx.createOscillator(); os.type='square'; os.frequency.value=o===.32?660:880; g.gain.setValueAtTime(.0001,actx.currentTime+o); g.gain.exponentialRampToValueAtTime(.25,actx.currentTime+o+.02); g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+o+.26); os.connect(g).connect(actx.destination); os.start(actx.currentTime+o); os.stop(actx.currentTime+o+.3); }); }catch(e){} };
  const alertBar=h('div',{class:'ad-alert',hidden:true,role:'alert'});
  const showAlert=r=>{ const who=r.live?r.name:(memOf(r.mem)||{}).name||'Member';
    alertBar.replaceChildren(h('span',{class:'ad-alert-i'},rdI(r.svc,26)),h('div',null,h('b',null,'New request: '+svcName(r.svc)+(r.pri==='Urgent'?' · near traffic':'')),h('small',null,who+' · '+r.loc)),btn('Dispatch now','tow',()=>{ alertBar.hidden=true; document.title=baseTitle; go('reqs'); openAssign(r); },'pri'),h('button',{type:'button',class:'ad-x','aria-label':'Dismiss',onclick:()=>{ alertBar.hidden=true; document.title=baseTitle; }},rdI('x',18)));
    alertBar.hidden=false; document.title='(!) New request · '+baseTitle; if(alertsOn) beep(); try{ if(navigator.vibrate) navigator.vibrate([300,120,300]); }catch(e){}
    try{ if(window.Notification&&Notification.permission==='granted'&&document.hidden) new Notification('D&D: new '+svcName(r.svc)+' request',{body:who+' · '+r.loc}); }catch(e){} };
  const checkNew=()=>{ const fresh=allReqs().filter(r=>!seen.has(r.id)); fresh.forEach(r=>seen.add(r.id)); const n=fresh.filter(r=>r.status==='new'); if(n.length){ showAlert(n[0]); if((cur==='reqs'||cur==='dash')&&modalWrap.hidden) refresh(); } };
  const alertBtn=h('button',{type:'button',class:'ro-icb ad-alerts','aria-label':'Turn on new request alerts',onclick:async()=>{ alertsOn=true; beep(); try{ if(window.Notification&&Notification.permission==='default') await Notification.requestPermission(); }catch(e){} alertBtn.classList.add('on'); alertBtn.setAttribute('aria-label','Alerts on'); toast('Alerts on. Keep this page open and you\'ll hear new requests.'); }},rdI('bell',24),h('span',{class:'sr'},'Alerts'));
  topm.lastChild.append(alertBtn,h('button',{type:'button',class:'ro-icb','aria-label':'Menu',onclick:()=>moreBtn.click()},rdI('menu',26)));
  addEventListener('storage',e=>{ if(e.key===KEY){ try{ const n=JSON.parse(e.newValue||'null'); if(n&&n.v===1) S=n; }catch(_){} } if((e.key===QKEY||e.key===KEY)&&(cur==='reqs'||cur==='dash')&&modalWrap.hidden) refresh(); if(e.key===QKEY) checkNew(); });
  const app=h('div',{class:'pt nx ad rxo'},ribbon,alertBar,topm,h('div',{class:'db-shell'},side,h('main',{class:'ad-main'},view)),tabs,modalWrap,toastEl);
  setInterval(()=>{ if(app.isConnected) checkNew(); },3000);
  go(new URLSearchParams(location.search).get('tab')&&PAGES[new URLSearchParams(location.search).get('tab')]?new URLSearchParams(location.search).get('tab'):'dash');
  return app;
}
/* ---------- D&D member portal concept (?view=portal): sample account, nothing is sent ---------- */
Object.assign(RD_I,{bell:['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9','M10.3 21a1.94 1.94 0 0 0 3.4 0'],clock:['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z','M12 7v5l3 2'],car:['M5 17h14v-5l-2-5H7l-2 5z','M5 12h14','M7.5 17v2M16.5 17v2','M8 14.5h.01M16 14.5h.01'],map:['M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z','M9 4v14M15 6v14'],qr:['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z','M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2'],copy:['M9 9h11v11H9z','M5 15H4V4h11v1'],back:['M15 18l-6-6 6-6'],mail:['M3 5h18v14H3z','m3 6 9 7 9-7'],route:['M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z','M6 15V9a4 4 0 0 1 4-4h4M18 9v6a4 4 0 0 1-4 4h-4']});

/* Service icons that look like what they are (24px, stroke) */
Object.assign(RD_I,{
 alert:['M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z','M12 9v4','M12 17h.01'],
 tow:['M2 16.5V13h11','M13 16.5V8h4.4l3.6 4.5v4','M14.6 9.6h2.3l2 2.6h-4.3','M10.5 13 4.5 6.5','M4.5 6.5V9.8','M4.5 9.8a1.2 1.2 0 1 0 1.2 1.2','M8.2 17h6.8','M19.6 17h1.4','M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z','M17.6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
 jump:['M3.5 8.5h17v10.5h-17z','M7 8.5V6.5h3v2','M14 8.5V6.5h3v2','m12.8 10.5-2.6 3.8h3.6l-2.6 3.7'],
 batt:['M3.5 8.5h17v10.5h-17z','M7 8.5V6.5h3v2','M14 8.5V6.5h3v2','M7 13.5h3.5','M8.75 11.75v3.5','M13.5 13.5H17'],
 tire:['M4.6 16A8 8 0 1 1 19.4 16','M4.6 16 6.2 17.6h11.6l1.6-1.6','M12 16.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z','M12 14a1 1 0 1 0 0-2 1 1 0 0 0 0 2z','M2 21h20'],
 key:['M2.6 17.4A2 2 0 0 0 2 18.8V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.2a2 2 0 0 0 1.4-.6l.8-.8a6.5 6.5 0 1 0-4-4z','M16.5 7.5h.01'],
 fuel:['M3 22h12','M4 9h10','M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18','M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5'],
 winch:['M3.5 15.5V12.6L6 8h8.6l3.6 4.6h1.6a1.2 1.2 0 0 1 1.2 1.2v1.7','M3.5 12.6h16.7','M9.5 17h5','M7 18.6a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z','M17 18.6a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z','M2 21.5c1.6-1.2 3.3-1.2 5 0s3.3 1.2 5 0 3.3-1.2 5 0 3.3 1.2 5 0'],
 beacon:['M6.5 18v-5.5a5.5 5.5 0 0 1 11 0V18','M4.5 18h15v3h-15z','M12 2.5v2','M4.6 5.6 6 7','M19.4 5.6 18 7','M2.5 12h2','M19.5 12h2','M10 13.5a2 2 0 0 1 2-2'],
 headset:['M3 14v-2a9 9 0 0 1 18 0v2','M21 16a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2z','M3 16a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z','M18 18v1a3 3 0 0 1-3 3h-2'],
 down:['m6 9 6 6 6-6'],
 history:['M3 12a9 9 0 1 0 2.6-6.4L3 8','M3 3v5h5','M12 7v5l3 2'],
 warn:['M19 18H5a2 2 0 0 1-2-2v-3.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2z','M5 10.5l1.6-3.4A2 2 0 0 1 8.4 6h7.2a2 2 0 0 1 1.8 1.1l1.6 3.4','M7 14.3h.01','M17 14.3h.01','M5 18v2','M19 18v2','M3.5 3.5l1.6 1.6','M12 1.5v2.2','M20.5 3.5l-1.6 1.6']});
/* ---------- D&D member app (?view=portal): light app style, sample account, talks to the owner portal on this device ---------- */
Object.assign(RD_I,{other:['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z','M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7','M12 17h.01'],chev:['m9 6 6 6-6 6'],filter:['M4 6h16','M7 12h10','M10 18h4'],calendar:['M4 5h16v16H4z','M4 10h16','M8 3v4','M16 3v4'],lock:['M6 11h12v10H6z','M8 11V7a4 4 0 0 1 8 0v4'],logout:['M15 4h4v16h-4','M10 8l-4 4 4 4','M6 12h11'],doc:['M6 3h9l4 4v14H6z','M14 3v5h5','M9 13h7','M9 17h7']});
/* ---------- D&D member portal (?view=portal): black and red app, matches the owner's mockup; sample account, talks to the owner portal on this device ---------- */
Object.assign(RD_I,{menu:['M4 7h16','M4 12h16','M4 17h16'],info:['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z','M12 11v5','M12 8h.01'],cross:['M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z','M12 2v3','M12 19v3','M2 12h3','M19 12h3','M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],chat:['M4 5h16v11H9l-5 4z'],receipt:['M6 3h12v18l-3-2-3 2-3-2-3 2z','M9 8h6','M9 12h6'],dots:['M5 12h.01','M12 12h.01','M19 12h.01'],send:['M22 2 11 13','M22 2l-7 20-4-9-9-4z'],idcard:['M3 6h18v12H3z','M7 10h4','M7 14h3','M14 10h3v4h-3z']});
function rdPortal(C){
  const X=C.x, qs=new URLSearchParams(location.search), D=qs.get('d')||'', dq='?d='+encodeURIComponent(D), QK='ddQueue:'+D, VK='ddMember:'+D;
  const img=k=>/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test((X.pics||{})[k]||'')?X.pics[k]:'';
  const logo=/^(?:img|\/dd\/img)\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'', CL=img('cardLogo')||logo, T77=img('cardTruck'), TRUCK=img('bandSide');
  if(img('appIcon')){ const hd=document.head, put=(tag,at)=>{ const e=document.createElement(tag); for(const k in at) e.setAttribute(k,at[k]); hd.appendChild(e); };
    hd.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon]').forEach(e=>e.remove());
    put('link',{rel:'apple-touch-icon',sizes:'180x180',href:img('appIcon')}); put('link',{rel:'icon',type:'image/png',href:img('appIcon')});
    put('meta',{name:'apple-mobile-web-app-title',content:String(X.appName||'Roadside').slice(0,30)}); put('meta',{name:'apple-mobile-web-app-capable',content:'yes'}); put('meta',{name:'mobile-web-app-capable',content:'yes'});
    put('meta',{name:'apple-mobile-web-app-status-bar-style',content:'black'}); put('meta',{name:'theme-color',content:'#000000'}); document.title=String(X.appName||'Roadside')+' Member Portal'; }
  if(!document.getElementById('rxFonts')) document.head.append(h('link',{id:'rxFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,600;0,700;0,800;1,800&family=Roboto+Mono:wght@500&display=swap'}));
  const svcs=(X.services||[]).filter(s=>Array.isArray(s)&&s[0]), plans=(X.plans||[]).filter(p=>p&&p.name), perks=(X.perks||[]).filter(p=>Array.isArray(p)&&p[0]);
  const svcName=k=>((svcs.find(s=>s[0]===k)||[])[1])||(k==='other'?'Something Else':k);
  const money=n=>'$'+Number(n||0).toFixed(2);
  const fmt=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const fmtS=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const tm=d=>new Date(d).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  let S; try{ S=JSON.parse(localStorage.getItem(VK)||'null'); }catch(e){ S=null; }
  const defPlan=(plans.find(p=>p.rec)||plans[0]||{name:'Plus'}).name;
  if(!S||!S.v) S={v:1,first:'Alex',name:'Alex Sample',phone:'(563) 555-0110',email:'alex.sample@example.com',plan:defPlan,bill:'monthly',since:Date.now()-165*864e5,renew:Date.now()+200*864e5,vehicles:[{id:1,year:'2018',make:'Chevrolet Silverado',color:'Silver',plate:'',primary:true}]};
  if(qs.get('plan')&&plans.some(p=>p.name===qs.get('plan'))) S.plan=qs.get('plan');
  const saveS=()=>{ try{ localStorage.setItem(VK,JSON.stringify(S)); }catch(e){} };
  if(!Array.isArray(S.cards)) S.cards=[{id:1,brand:'Visa',last4:'4242',exp:'08/28',def:true}];
  const plan=()=>plans.find(p=>p.name===S.plan)||plans[0]||{name:S.plan,feat:[],mo:0,yr:0};
  const rank=n=>Math.max(0,plans.findIndex(p=>p.name===n));
  const feats=p=>(p.feat||[]).map(f=>f[0]);
  const allFeats=n=>{ let out=[]; plans.slice(0,rank(n)+1).forEach(p=>feats(p).forEach(f=>{ if(/^(all|everything)/i.test(f)) return; const re=/free tow/i.test(f)?/free tow/i:/towing up to/i.test(f)?/towing up to/i:null; if(re) out=out.filter(x=>!re.test(x)); out.push(f); })); return out; };
  const memberId=()=>{ let x=7; for(const ch of S.name+S.plan) x=(x*31+ch.charCodeAt(0))%1000000; return 'DDR-'+S.plan[0]+'-'+String(x).padStart(6,'0'); };
  const idPretty=()=>{ const id=memberId().replace(/-/g,''); return id.slice(0,4)+' '+id.slice(4,7)+' '+id.slice(7); };
  const shortName=()=>{ const w=S.name.split(/\s+/); return w[0]+(w[1]?' '+w[1][0]+'.':''); };
  function cov(k){ const f=allFeats(S.plan), find=re=>f.find(x=>re.test(x));
    if(k==='tow') return find(/free tow/i)?{ok:1,note:find(/free tow/i)+(find(/towing up to/i)?', '+find(/towing up to/i).toLowerCase():'')}:{ok:0};
    if(k==='jump'||k==='key') return find(/jump start/i)?{ok:1,note:find(/jump start/i)}:{ok:0};
    if(k==='fuel') return find(/fuel/i)?{ok:1,note:find(/fuel/i)}:{ok:0};
    if(k==='tire') return find(/flat tire/i)?{ok:1,note:'Flat tire change'}:{ok:0};
    return {ok:0}; }
  const LOC={lat:null,lon:null,acc:null,txt:'',gps:false,busy:false,err:''};
  const RQ={svc:'',det:'',veh:null,unsafe:false,step:1};
  function locate(){ return new Promise((ok,no)=>{ if(!navigator.geolocation) return no({code:0}); navigator.geolocation.getCurrentPosition(p=>ok(p.coords),no,{enableHighAccuracy:true,timeout:15000,maximumAge:30000}); }); }
  async function placeName(lat,lon){ try{ const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat='+lat+'&lon='+lon); const j=await r.json(); const a=j.address||{}; const road=[a.house_number,a.road].filter(Boolean).join(' '), town=a.city||a.town||a.village||a.hamlet||a.county||''; return [road,[town,a.state].filter(Boolean).join(', ')].filter(Boolean).join(', ')||j.display_name||''; }catch(e){ return ''; } }
  async function findPlace(q){ try{ const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q='+encodeURIComponent(q)); const j=await r.json(); return j&&j[0]?{lat:+j[0].lat,lon:+j[0].lon}:null; }catch(e){ return null; } }
  async function findMe(after){ LOC.busy=true; LOC.err=''; after(); try{ const c=await locate(); Object.assign(LOC,{lat:c.latitude,lon:c.longitude,acc:c.accuracy,gps:true,txt:'Current location'}); LOC.busy=false; after(); const nm=await placeName(c.latitude,c.longitude); if(nm&&LOC.gps){ LOC.txt=nm; after(); } }
    catch(e){ LOC.busy=false; LOC.err=e&&e.code===1?'Location is off. Type where you are.':'Couldn\u2019t find you. Type where you are.'; after(); } }
  function osmMap(lat,lon,acc,live){ const z=acc&&acc>1500?13:acc&&acc>400?15:16, n=Math.pow(2,z), fx=(lon+180)/360*n, lr=lat*Math.PI/180, fy=(1-Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2*n, tx=Math.floor(fx), ty=Math.floor(fy), ox=(fx-tx)*256, oy=(fy-ty)*256, tiles=h('div',{class:'dd-osm-t'});
    for(let dy=-2;dy<=2;dy++) for(let dx=-3;dx<=3;dx++){ const x=((tx+dx)%n+n)%n, y=ty+dy; if(y<0||y>=n) continue; const im=h('img',{alt:'',draggable:'false',loading:'lazy',src:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+x}); im.onerror=()=>{ im.style.visibility='hidden'; }; im.style.left='calc(50% + '+Math.round(dx*256-ox)+'px)'; im.style.top='calc(50% + '+Math.round(dy*256-oy)+'px)'; tiles.append(im); }
    const mpp=156543.03*Math.cos(lr)/n, r=acc?Math.min(260,Math.max(14,acc/mpp)):0;
    return h('div',{class:'dd-osm'+(live?' dd-live':'')},tiles,r?h('i',{class:'dd-osm-acc',style:'width:'+(2*r)+'px;height:'+(2*r)+'px'}):null,h('i',{class:'dd-osm-me'}),h('span',{class:'dd-osm-c'},'Imagery \u00a9 Esri')); }
  /* satellite map that fits the member pin and, when the driver shares it, the truck and the road route */
  const ROUTES={};
  async function roadRoute(a,b){ const k=[a.lat,a.lon,b.lat,b.lon].map(x=>x.toFixed(3)).join(','); if(ROUTES[k]) return ROUTES[k]; try{ const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+b.lon+','+b.lat+';'+a.lon+','+a.lat+'?overview=full&geometries=geojson'); const j=await r.json(); const c=j.routes&&j.routes[0]&&j.routes[0].geometry.coordinates; if(c&&c.length) return ROUTES[k]={pts:c.map(([lo,la])=>[la,lo]),min:Math.round(j.routes[0].duration/60)}; }catch(e){} return null; }
  function satMap(me,truck,route,w,hh){ const proj=(la,lo,z)=>{ const n=Math.pow(2,z)*256, lr=la*Math.PI/180; return [(lo+180)/360*n,(1-Math.log(Math.tan(lr)+1/Math.cos(lr))/Math.PI)/2*n]; };
    const pts=[me,truck].filter(Boolean); let z=17; if(truck){ for(z=17;z>4;z--){ const a=proj(me.lat,me.lon,z), b=proj(truck.lat,truck.lon,z); if(Math.abs(a[0]-b[0])<(w-130)&&Math.abs(a[1]-b[1])<(hh-160)) break; } } else z=me.acc&&me.acc>800?14:16;
    const cl=pts.reduce((a,p)=>a+p.lat,0)/pts.length, cn=pts.reduce((a,p)=>a+p.lon,0)/pts.length, c=proj(cl,cn,z), n=Math.pow(2,z), tx=Math.floor(c[0]/256), ty=Math.floor(c[1]/256), tiles=h('div',{class:'dd-osm-t'});
    for(let dy=-2;dy<=2;dy++) for(let dx=-3;dx<=3;dx++){ const x=((tx+dx)%n+n)%n, y=ty+dy; if(y<0||y>=n) continue; const im=h('img',{alt:'',draggable:'false',loading:'lazy',src:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+x}); im.onerror=()=>{ im.style.visibility='hidden'; }; im.style.left='calc(50% + '+Math.round((tx+dx)*256-c[0])+'px)'; im.style.top='calc(50% + '+Math.round((ty+dy)*256-c[1])+'px)'; tiles.append(im); }
    const at=(la,lo,el)=>{ const p=proj(la,lo,z); el.style.left='calc(50% + '+Math.round(p[0]-c[0])+'px)'; el.style.top='calc(50% + '+Math.round(p[1]-c[1])+'px)'; return el; };
    let line=null; if(truck){ const path=(route&&route.length?route:[[truck.lat,truck.lon],[me.lat,me.lon]]).map(([la,lo])=>{ const p=proj(la,lo,z); return (p[0]-c[0]+2000).toFixed(1)+','+(p[1]-c[1]+2000).toFixed(1); }).join(' ');
      line=document.createElementNS('http://www.w3.org/2000/svg','svg'); line.setAttribute('class','rx-route'); line.setAttribute('viewBox','0 0 4000 4000'); line.innerHTML='<polyline points="'+path+'" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><polyline points="'+path+'" fill="none" stroke="#FF1F26" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'; }
    return h('div',{class:'rx-sat'},tiles,line,at(me.lat,me.lon,h('span',{class:'rx-pin'},ic('pin',34))),truck?at(truck.lat,truck.lon,h('span',{class:'rx-truck'},ic('tow',26))):null,h('a',{class:'dd-osm-c',href:'https://www.esri.com/',target:'_blank',rel:'noopener'},'Imagery \u00a9 Esri'+(route?' \u00b7 Route OSRM':''))); }
  const mapsLink=(lat,lon)=>'https://maps.google.com/?q='+lat.toFixed(6)+','+lon.toFixed(6);
  const digits=String(C.phone||'').replace(/\D/g,'').slice(-10), TEL=digits?'tel:+1'+digits:'', SMS=digits?'sms:+1'+digits:'', PH=digits?'('+digits.slice(0,3)+') '+digits.slice(3,6)+'-'+digits.slice(6):'';
  const toastEl=h('div',{class:'rx-toast',role:'status','aria-live':'polite'});
  const toast=t=>{ toastEl.textContent=t; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>toastEl.classList.remove('on'),2400); };
  const ic=(k,n)=>rdI(k,n||22);
  const btn=(t,cls,fn,icon,after)=>h('button',{type:'button',class:'rx-btn '+(cls||''),onclick:fn},icon?ic(icon,22):null,h('span',null,t),after?ic(after,20):null);
  const link=(t,cls,href,icon)=>h('a',{class:'rx-btn '+(cls||''),href},icon?ic(icon,20):null,h('span',null,t));
  const head=(t,sub)=>h('div',{class:'rx-ph'},h('h1',null,t),sub?h('p',null,sub):null);
  /* router */
  let cur='home', curArg=null, stack=[]; const view=h('main',{class:'rx-view'}), navBtns={};
  let watchId=null, poll=null;
  function go(k,arg,replace){ if(!replace) stack.push([cur,curArg]); cur=k; curArg=arg; render(); }
  function back(){ const p=stack.pop(); if(p){ cur=p[0]; curArg=p[1]; } else { cur='home'; curArg=null; } render(); }
  function tab(k){ stack=[]; cur=k; curArg=null; render(); }
  const TABOF={home:'home',card:'card',help:'help',request:'help',track:'help',account:'account',plan:'account',plans:'account',change:'account',profile:'account',vehicles:'account',history:'account',perks:'perks',perk:'perks',payments:'account'};
  const topbar=h('header',{class:'rx-top'});
  function drawTop(){ const home=cur==='home'; topbar.classList.toggle('home',home);
    topbar.replaceChildren(home?h('span',{class:'rx-top-l'}):h('button',{type:'button',class:'rx-back',onclick:back},ic('back',20),h('span',null,'Back')),
      CL?h('img',{class:'rx-logo'+(home?' home':''),src:CL,alt:'D&D Wrecker Service',onclick:()=>tab('home')}):null,
      h('span',{class:'rx-top-r'},C.fb?h('a',{class:'rx-icb rx-fb',href:C.fb,target:'_blank',rel:'noopener noreferrer','aria-label':'D&D Wrecker Service on Facebook'},ic('fb',24)):null,h('button',{type:'button',class:'rx-icb rx-bell','aria-label':'Requests and updates',onclick:()=>activeReq()?go('track'):go('history')},ic('bell',24),activeReq()?h('i',{class:'rx-dot'}):null),h('button',{type:'button',class:'rx-icb','aria-label':'Menu',onclick:openMenu},ic('menu',24)))); }
  const sheet=h('div',{class:'rx-sheet',hidden:true,onclick:e=>{ if(e.target===sheet) sheet.hidden=true; }});
  function openMenu(){ sheet.replaceChildren(h('nav',{class:'rx-menu','aria-label':'Menu'},h('div',{class:'rx-menu-h'},h('b',null,'Menu'),h('button',{type:'button',class:'rx-icb','aria-label':'Close',onclick:()=>{ sheet.hidden=true; }},ic('x',22))),
      ...[['home','home','Home'],['card','card','My Card'],['help','headset','Help & Support'],['plan','shield','My Plan'],['vehicles','car','My Vehicles'],['perks','tag','Discounts'],['history','history','Past Requests'],['account','user','Account']].map(([k,i,t])=>h('button',{type:'button',class:'rx-mrow',onclick:()=>{ sheet.hidden=true; ['home','card','help','account'].includes(k)?tab(k):go(k); }},ic(i,22),h('span',null,t),ic('chev',18))),
      TEL?link('Call D&D '+PH,'red',TEL,'phone'):null)); sheet.hidden=false; }
  function render(){ if(watchId!=null&&cur!=='track'){ navigator.geolocation.clearWatch(watchId); watchId=null; } if(cur!=='track') clearInterval(poll); drawTop(); view.replaceChildren(SCR[cur](curArg)); const t=TABOF[cur]||cur; Object.entries(navBtns).forEach(([k,b])=>b.classList.toggle('on',k===t)); window.scrollTo({top:0}); }
  const queue=()=>{ try{ return JSON.parse(localStorage.getItem(QK)||'[]'); }catch(e){ return []; } };
  const activeReq=()=>queue().find(r=>r.mine&&/^(new|assigned|enroute|arrived)$/.test(r.status));
  const STAT={new:'Finding your driver',assigned:'Driver assigned',enroute:'Driver on the way',arrived:'Your driver is here',done:'All done',canceled:'Canceled'};
  /* the member card (credit card shape) */
  const mcard=(big,fn)=>{ const p=plan(), r=new Date(S.renew), thru=String(r.getMonth()+1).padStart(2,'0')+'/'+String(r.getFullYear()).slice(-2), bg=img('memberCard');
    if(!bg) return h('div',{class:'rx-mc'},h('p',{class:'rx-mc-id'},idPretty()));
    return h(fn?'button':'div',{type:fn?'button':null,class:'rx-mc'+(big?' big':''),onclick:fn||null,style:'--mcbg:url('+bg+')','aria-label':'D&D '+p.name+' roadside member card for '+S.name+', member number '+idPretty()+', valid thru '+thru},
      img('cardFlowS')||img('cardFlowB')?h('div',{class:'rx-mc-flow','aria-hidden':'true'},img('cardFlowS')?h('i',{class:'s',style:'--m:url('+img('cardFlowS')+')'}):null,img('cardFlowB')?h('i',{class:'b',style:'--m:url('+img('cardFlowB')+')'}):null):null,
      h('span',{class:'rx-mc-plan'},p.name.toUpperCase()),
      h('span',{class:'rx-mc-name'},S.name.toUpperCase()),
      h('span',{class:'rx-mc-lbl'},'Member #'),
      h('span',{class:'rx-mc-num'},idPretty()),
      h('span',{class:'rx-mc-thru'},h('small',null,'VALID',h('br'),'THRU'),h('b',null,thru))); };
  const verified=()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 24 24'); v.setAttribute('aria-hidden','true'); v.setAttribute('class','rx-verified');
    v.innerHTML='<circle cx="12" cy="12" r="11" fill="#22C55E"/><circle cx="12" cy="12" r="11" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/><path d="M6.8 12.4l3.4 3.4 7-7.4" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'; return v; };
  const siren=()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 64 64'); v.setAttribute('aria-hidden','true'); v.setAttribute('class','rx-siren');
    v.innerHTML='<g fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"><path d="M32 4v8"/><path d="M15 10l5 7"/><path d="M49 10l-5 7"/><path d="M5 25l8 4"/><path d="M59 25l-8 4"/></g><path fill="#fff" d="M17 54V40a15 15 0 0 1 30 0v14z"/><path fill="none" stroke="#C41E26" stroke-width="3.2" stroke-linecap="round" d="M25 52V40a7 7 0 0 1 7-7"/><rect fill="#fff" x="10" y="54" width="44" height="8" rx="1.5"/>'; return v; };
  const helpBtn=a=>h('button',{type:'button',class:'rx-help',onclick:()=>a?go('track'):tab('help')},siren(),h('i',{class:'rx-help-bar','aria-hidden':'true'}),h('span',{class:'rx-help-t'},h('b',null,a?'FOLLOW MY REQUEST':'GET ROADSIDE HELP'),h('small',null,a?STAT[a.status].toUpperCase():'24/7 \u00b7 REAL DISPATCH SUPPORT')),ic('arrow',28));
  const checks=(list,cls)=>h('ul',{class:'rx-checks '+(cls||'')},list.map(t=>h('li',null,h('i',null,ic('check',12)),t)));
  const shortFeats=p=>{ const f=allFeats(p.name); return ['24/7 Roadside Assistance',...f.filter(x=>/towing up to/i.test(x)).map(x=>x.replace(/^towing/i,'Towing')),...(f.some(x=>/flat tire/i.test(x))?['Flat Tire & More']:[])]; };

  const SCR={
    home:()=>{ const p=plan(), a=activeReq();
      return h('div',{class:'rx-page rx-home'},
        h('section',{class:'rx-hero'+(img('appHero')?' img':''),style:img('appHero')&&+X.appHeroAR>0?'aspect-ratio:'+(+X.appHeroAR):null},img('appHero')?h('img',{class:'rx-hero-bg',src:img('appHero'),alt:'D&D Wrecker Service tow trucks',fetchpriority:'high'}):null,img('appHero')&&Array.isArray(X.appHeroLights)?h('div',{class:'rx-lights','aria-hidden':'true'},X.appHeroLights.filter(p=>Array.isArray(p)&&p.length>=2).map((p,i)=>{ const e=h('i'); e.style.left=(+p[0])+'%'; e.style.top=(+p[1])+'%'; if(+p[2]>0) e.style.setProperty('--s',+p[2]); if(/^[awr]$/.test(p[3]||'')) e.className=p[3]; return e; })):null,img('appHero')?null:TRUCK?h('img',{class:'rx-hero-truck',src:TRUCK,alt:'D&D Wrecker Service blue tow truck'}):null,
          h('div',{class:'rx-hero-in'},h('p',null,'Welcome Back,'),h('h1',null,shortName()),h('p',{class:'rx-ok'},verified(),'Membership Active'))),
        a?h('button',{type:'button',class:'rx-live',onclick:()=>go('track')},h('i'),h('span',null,svcName(a.svc)+': '+STAT[a.status]),ic('chev',18)):null,
        helpBtn(a),
        mcard(false,()=>tab('card')),
        h('button',{type:'button',class:'rx-plan-mini',onclick:()=>go('plan')},h('span',{class:'rx-plan-ic'},ic('calendar',26)),h('div',null,h('small',null,'Your Plan'),h('b',null,p.name)),h('span',{class:'rx-plan-price'},h('b',null,money(S.bill==='annual'?p.yr:p.mo)),h('small',null,S.bill==='annual'?' / year':' / month'),ic('chev',16)),checks(['24/7 roadside assistance',...allFeats(p.name)]))); },

    help:()=>{ const p=plan(), f=allFeats(p.name);
      return h('div',{class:'rx-page'},head('Help & Support','Get the assistance you need, anytime.'),
        h('div',{class:'rx-grid'},[...svcs.map(s=>[s[0],s[1]]),['other','Something Else']].map(([k,t])=>h('button',{type:'button',onclick:()=>{ RQ.svc=k; RQ.step=1; go('request'); }},ic(k==='other'?'dots':k,34),h('span',null,t)))),
        h('div',{class:'rx-covered'},h('span',null,ic('shield',34)),h('div',null,h('b',null,'What\u2019s Covered?'),h('p',null,'24/7 roadside assistance including '+((f.find(x=>/towing up to/i.test(x))||'towing').toLowerCase())+' per incident.'))),
        TEL?link('Call D&D '+PH,'red',TEL,'phone'):null); },

    request:()=>{ const re=()=>{ if(cur==='request') render(); }, st=RQ.step, other=RQ.svc==='other', c=cov(RQ.svc);
      const stepper=h('div',{class:'rx-steps'},[['1','Details'],['2','Vehicle'],['3','Confirm']].map(([n,t],i)=>h('div',{class:i+1<st?'done':i+1===st?'on':''},h('i',null,i+1<st?ic('check',14):n),h('span',null,t))));
      let body;
      if(st===1){ const locIn=h('input',{type:'text',value:LOC.txt,placeholder:'Street address or mile marker','aria-label':'Your location',oninput:e=>{ if(LOC.gps){ LOC.gps=false; LOC.lat=LOC.lon=LOC.acc=null; } LOC.txt=e.target.value; },onchange:async e=>{ const g=await findPlace(e.target.value.trim()); if(g&&!LOC.gps){ LOC.lat=g.lat; LOC.lon=g.lon; } }});
        const sel=h('select',{'aria-label':'What do you need',onchange:e=>{ RQ.svc=e.target.value; re(); }},h('option',{value:'',selected:!RQ.svc},'Select a Service'),...svcs.map(s=>h('option',{value:s[0],selected:RQ.svc===s[0]},s[1])),h('option',{value:'other',selected:other},'Something Else'));
        const ta=h('textarea',{rows:3,placeholder:other?'What\u2019s wrong and what do you need?':'Tell us more about the issue\u2026','aria-label':'Additional details',oninput:e=>{ RQ.det=e.target.value; }}); ta.value=RQ.det;
        body=[h('section',{class:'rx-box'},h('div',{class:'rx-box-h'},ic('pin',22),h('b',null,'Your Location'),h('button',{type:'button',class:'rx-red-link',onclick:()=>findMe(re)},LOC.busy?'Finding\u2026':'Use Current Location')),
            h('div',{class:'rx-inp'},locIn,h('button',{type:'button',class:'rx-inp-ic','aria-label':'Use current location',onclick:()=>findMe(re)},ic('cross',20))),
            LOC.err?h('p',{class:'rx-err'},LOC.err):null,LOC.lat!=null?h('div',{class:'rx-map'},osmMap(LOC.lat,LOC.lon,LOC.acc,false)):null),
          h('section',{class:'rx-box'},h('div',{class:'rx-box-h'},ic('car',22),h('b',null,'What Do You Need?')),sel,RQ.svc?h('p',{class:'rx-note'},other?'D&D will call to confirm and give you the price first.':c.ok?'Included in your '+S.plan+' plan.':'Not in your plan. D&D gives you the price first.'):null),
          h('section',{class:'rx-box'},h('div',{class:'rx-box-h'},ic('chat',22),h('b',null,'Additional Details',h('em',null,other?' (Required)':' (Optional)'))),ta),
          btn('Continue','red',()=>{ if(!LOC.txt.trim()&&LOC.lat==null){ toast('Add your location'); return; } if(!RQ.svc){ toast('Select a service'); return; } if(other&&!RQ.det.trim()){ toast('Tell us what\u2019s wrong'); return; } RQ.step=2; re(); },null,'arrow')]; }
      else if(st===2){ if(RQ.veh==null) RQ.veh=(S.vehicles.find(v=>v.primary)||S.vehicles[0]||{}).id;
        body=[h('section',{class:'rx-box'},h('div',{class:'rx-box-h'},ic('car',22),h('b',null,'Which Vehicle?')),
            ...S.vehicles.map(v=>h('button',{type:'button',class:'rx-opt'+(RQ.veh===v.id?' on':''),onclick:()=>{ RQ.veh=v.id; re(); }},h('i'),h('span',null,[v.year,v.make].filter(Boolean).join(' '),h('small',null,v.color||'')))),
            h('button',{type:'button',class:'rx-red-link',onclick:()=>go('vehicles','add')},'+ Add a vehicle')),
          h('section',{class:'rx-box'},h('div',{class:'rx-box-h'},ic('warn',22),h('b',null,'Are You Safe?')),
            ...[[false,'Safe spot','Parking lot, driveway or side street'],[true,'Near traffic','Highway shoulder or busy road']].map(([u,t,d])=>h('button',{type:'button',class:'rx-opt'+(RQ.unsafe===u?' on':''),onclick:()=>{ RQ.unsafe=u; re(); }},h('i'),h('span',null,t,h('small',null,d))))),
          btn('Continue','red',()=>{ RQ.step=3; re(); },null,'arrow'),btn('Back','ghost',()=>{ RQ.step=1; re(); })]; }
      else { const v=S.vehicles.find(x=>x.id===RQ.veh)||S.vehicles[0]||{};
        body=[h('section',{class:'rx-box rx-conf'},[[RQ.svc==='other'?'dots':'tow','Service',svcName(RQ.svc)],['pin','Location',LOC.txt],['car','Vehicle',[[v.year,v.make].filter(Boolean).join(' '),v.color].filter(Boolean).join(' · ')],['shield','Situation',RQ.unsafe?'Near traffic':'Safe spot'],RQ.det?['chat','Details',RQ.det]:null,['dollar','Coverage',RQ.svc!=='other'&&c.ok?'Included in your plan':'D&D gives you the price first']].filter(Boolean).map(([i2,a,b])=>h('div',null,h('span',{class:'rx-conf-i'},ic(i2,30)),h('span',null,h('small',null,a),h('b',null,b))))),
          btn('Send Request','red',()=>{ const r={id:'R-'+String(Date.now()).slice(-5),svc:RQ.svc,loc:LOC.txt,lat:LOC.lat,lon:LOC.lon,t:Date.now(),name:S.name,phone:S.phone,veh:[v.color,v.year,v.make].filter(Boolean).join(' '),det:RQ.det.trim(),status:'new',pri:RQ.unsafe?'Urgent':'Standard',mine:true,gps:LOC.gps,acc:LOC.acc};
            try{ const q=queue(); q.unshift(r); localStorage.setItem(QK,JSON.stringify(q.slice(0,20))); }catch(e){} Object.assign(RQ,{svc:'',det:'',unsafe:false,step:1}); stack=[]; cur='track'; curArg=null; render(); },'send'),
          h('button',{type:'button',class:'rx-textlink',onclick:()=>{ RQ.step=2; re(); }},ic('back',16),'Back'),h('p',{class:'rx-fine'},ic('info',14),' Demo: no truck is sent.')]; }
      if(st===3) return h('div',{class:'rx-page'},head('Confirm Your Request','Please review your information before submitting.'),...body);
      return h('div',{class:'rx-page'},head('Request Roadside Help','Tell us what you need and we\u2019ll be on the way.'),stepper,...body); },

    track:()=>{ const r=activeReq()||queue().find(x=>x.mine);
      if(!r) return h('div',{class:'rx-page'},head('No Open Request'),btn('Get Roadside Help','red big',()=>tab('help'),'tow','arrow'));
      const lv=({new:0,assigned:1,enroute:2,arrived:3,done:4,canceled:-1})[r.status]??0, eta=r.eta&&r.at?tm(r.at+r.eta*6e4):'', open=lv>=0&&lv<4;
      const mapBox=h('div',{class:'rx-tmap'}), info=h('span',{class:'rx-tinfo',hidden:true});
      const me=()=>r.lat!=null?{lat:r.lat,lon:r.lon,acc:r.acc}:null, tk=()=>open&&lv>=1&&r.tlat!=null&&Date.now()-(r.tat||0)<10*6e4?{lat:r.tlat,lon:r.tlon}:null;
      let lastKey='';
      const drawMap=async()=>{ const m=me(); if(!m){ mapBox.replaceChildren(h('p',{class:'rx-nomap'},r.loc)); return; } const t=tk(), w=mapBox.clientWidth||400, hh=mapBox.clientHeight||330;
        mapBox.replaceChildren(satMap(m,t,null,w,hh)); info.hidden=!t; if(t) info.textContent='Live truck location';
        if(t){ const rt=await roadRoute(m,t); if(rt&&mapBox.isConnected){ mapBox.replaceChildren(satMap(m,t,rt.pts,w,hh)); info.textContent='About '+rt.min+' min away by road'; } } };
      requestAnimationFrame(drawMap);
      if(r.gps&&navigator.geolocation&&open) watchId=navigator.geolocation.watchPosition(p=>{ if(!mapBox.isConnected) return; const moved=r.lat==null||Math.abs(r.lat-p.coords.latitude)+Math.abs(r.lon-p.coords.longitude)>.0005; r.lat=p.coords.latitude; r.lon=p.coords.longitude; r.acc=p.coords.accuracy; if(moved) drawMap(); },()=>{},{enableHighAccuracy:true,maximumAge:15000});
      const ago=h('span',null); const tick=()=>{ const m=Math.max(0,Math.round((Date.now()-r.t)/6e4)); ago.textContent=m<1?'Sent just now':'Sent '+m+' min ago'; }; tick();
      clearInterval(poll); const sig=r.status+'|'+(r.driver||'')+'|'+(r.eta||''); poll=setInterval(()=>{ if(cur!=='track'){ clearInterval(poll); return; } tick(); const x=queue().find(y=>y.id===r.id)||{}; if((x.status||'')+'|'+(x.driver||'')+'|'+(x.eta||'')!==sig){ render(); return; }
        const k=[x.tlat,x.tlon].map(v=>v==null?'':(+v).toFixed(4)).join(','); if(k!==lastKey){ lastKey=k; r.tlat=x.tlat; r.tlon=x.tlon; r.tat=x.tat; drawMap(); } },4000);
      const title=lv===-1?'Request canceled':lv>=4?'All done':lv===3?'Your driver is here':lv===2?'Driver on the way':lv===1?'Driver assigned':'Finding your driver';
      return h('div',{class:'rx-page rx-trackp'},
        h('div',{class:'rx-tmapwrap'},mapBox,h('span',{class:'rx-tbadge'+(open?' live':'')},h('i'),open?'LIVE':'CLOSED'),info),
        h('section',{class:'rx-box rx-tcard'},h('div',{class:'rx-tmeta'},h('span',null,'Request #'+r.id),ago),h('h2',null,title),
          lv>=1&&r.driver?h('p',{class:'rx-tsub'},r.driver+(r.truck?' · '+r.truck:'')+(lv===2&&eta?' · around '+eta:'')):null,
          h('div',{class:'rx-dots'},['Sent','Assigned','On the way','Arrived'].map((t,i)=>{ const done=lv>=0&&(i<lv||(lv>=3&&i===3)), now=lv>=0&&i===lv&&lv<3; return h('div',{class:done?'done':now?'now':''},h('i',null,done?ic('check',14):null),h('span',null,t)); }))),
        TEL?link('Call D&D '+PH,'red',TEL,'phone'):null,
        r.lat!=null&&open&&SMS?link('Text my location to D&D','outline',SMS+'?&body='+encodeURIComponent('D&D member '+S.name+' ('+memberId()+') needs help here: '+mapsLink(r.lat,r.lon)),'pin'):null,
        lv>=0&&lv<3?h('button',{type:'button',class:'rx-textlink u',onclick:()=>{ try{ const q=queue(); const x=q.find(y=>y.id===r.id); if(x){ x.status='canceled'; localStorage.setItem(QK,JSON.stringify(q)); } }catch(e){} toast('Request canceled'); tab('home'); }},'Cancel Request'):btn('Done','outline',()=>tab('home'))); },

    card:()=>h('div',{class:'rx-page'},head('Your Membership Card','Your active membership information.'),mcard(true),
      btn('Copy Member ID','outline',async()=>{ try{ await navigator.clipboard.writeText(memberId()); toast('Member ID copied'); }catch(e){ toast(memberId()); } },'copy'),
      h('div',{class:'rx-info'},ic('info',22),h('p',null,'Keep this card handy for fast service when you need us.'))),

    plan:()=>{ const p=plan();
      return h('div',{class:'rx-page'},head('My Plan','Your current membership plan.'),
        h('section',{class:'rx-box rx-planbox'},h('span',{class:'rx-badge'},p.name.toUpperCase()),h('h2',null,p.name+' Plan'),h('p',{class:'rx-price'},h('b',null,money(S.bill==='annual'?p.yr:p.mo)),S.bill==='annual'?' / year':' / month'),
          checks(allFeats(p.name),'red'),
          h('div',{class:'rx-kv'},h('div',null,ic('calendar',20),h('span',null,'Next Renewal'),h('b',null,fmt(S.renew))),h('div',null,ic('card',20),h('span',null,'Billing Frequency'),h('b',null,S.bill==='annual'?'Yearly':'Monthly'))),
          btn('Change Plan','outline',()=>go('plans')))); },

    plans:()=>h('div',{class:'rx-page'},head('Change Plan','Pick the coverage that fits.'),
      h('div',{class:'rx-seg'},[['monthly','Monthly'],['annual','Yearly']].map(([k,t])=>h('button',{type:'button',class:S.bill===k?'on':'',onclick:()=>{ S.bill=k; saveS(); render(); }},t))),
      ...plans.map(p=>h('section',{class:'rx-box rx-planbox'+(p.name===S.plan?' cur':'')},h('span',{class:'rx-badge'+(p.name===S.plan?'':' dim')},p.name===S.plan?'CURRENT':p.name.toUpperCase()),h('h2',null,p.name+' Plan'),h('p',{class:'rx-price'},h('b',null,money(S.bill==='annual'?p.yr:p.mo)),S.bill==='annual'?' / year':' / month'),checks(allFeats(p.name).slice(-3),'red'),p.name===S.plan?null:btn('Switch to '+p.name,'outline',()=>go('change',p.name))))),

    change:n=>{ const np=plans.find(p=>p.name===n)||plan(), op=plan(), amt=x=>S.bill==='annual'?+x.yr:+x.mo;
      return h('div',{class:'rx-page'},head('Confirm Change'),h('section',{class:'rx-box rx-sum'},[['From',op.name+' \u00b7 '+money(amt(op))],['To',np.name+' \u00b7 '+money(amt(np))],['Starts',fmt(S.renew)],['Due today','$0.00']].map(([a,b])=>h('div',null,h('small',null,a),h('b',null,b)))),
        btn('Confirm Change','red',()=>{ S.plan=np.name; saveS(); stack=[]; toast('You\u2019ll be on '+np.name+' from '+fmtS(S.renew)); cur='plan'; render(); }),h('p',{class:'rx-fine'},'Demo: nothing is charged.')); },

    account:()=>h('div',{class:'rx-page'},head('Account','Manage your account information.'),
      h('section',{class:'rx-box rx-list'},[['user','Personal Information',()=>go('profile')],['card','Payment Methods',()=>go('payments')],['receipt','Billing History',()=>go('payments')],['car','My Vehicles',()=>go('vehicles')],['shield','Membership Management',()=>go('plan')],['headset','Help & Support',()=>tab('help')],['logout','Sign Out',()=>{ location.href=dq; }]].map(([i,t,f])=>h('button',{type:'button',onclick:f},ic(i,22),h('span',null,t),ic('chev',18)))),
      TEL?h('a',{class:'rx-needhelp',href:TEL},ic('headset',40),h('span',null,'Need Help?',h('b',null,'Call '+PH))):null),

    profile:()=>{ const f={name:h('input',{type:'text',value:S.name,autocomplete:'name'}),phone:h('input',{type:'tel',value:S.phone,autocomplete:'tel'}),email:h('input',{type:'email',value:S.email,autocomplete:'email'})};
      return h('div',{class:'rx-page'},head('Personal Information'),h('section',{class:'rx-box rx-form'},...[['Full Name','name'],['Mobile','phone'],['Email','email']].map(([a,k])=>h('label',null,h('small',null,a),f[k]))),
        btn('Save','red',()=>{ if(!f.name.value.trim()){ toast('Add your name'); return; } S.name=f.name.value.trim(); S.first=S.name.split(' ')[0]; S.phone=f.phone.value.trim(); S.email=f.email.value.trim(); saveS(); toast('Saved'); back(); })); },

    payments:mode=>{ const p=plan(), amt=S.bill==='annual'?p.yr:p.mo, pays=[...Array(S.bill==='annual'?1:3)].map((_,i)=>{ const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-i); return d; }), dc=S.cards.find(c=>c.def)||S.cards[0];
      const row=c=>{ const el=h('div',{class:'rx-pm'+(c.def?' def':'')});
        const draw=ask=>el.replaceChildren(h('span',{class:'rx-pm-ic'},ic('card',22)),h('span',{class:'rx-pm-t'},h('b',null,c.brand),h('small',null,'\u2022\u2022\u2022\u2022 '+c.last4+'  \u00b7  '+c.exp)),
          ask?h('span',{class:'rx-pm-a'},h('button',{type:'button',class:'rx-pm-x',onclick:()=>{ S.cards=S.cards.filter(x=>x!==c); if(c.def&&S.cards[0]) S.cards[0].def=true; saveS(); toast('Card removed'); render(); }},'Remove'),h('button',{type:'button',class:'rx-pm-b',onclick:()=>draw(false)},'Cancel'))
            :h('span',{class:'rx-pm-a'},c.def?h('em',null,'Default'):h('button',{type:'button',class:'rx-pm-b',onclick:()=>{ S.cards.forEach(x=>x.def=x===c); saveS(); toast('Default card updated'); render(); }},'Set default'),
              h('button',{type:'button',class:'rx-pm-del','aria-label':'Remove '+c.brand+' ending '+c.last4,onclick:()=>{ if(S.cards.length<2){ toast('Add another card before removing this one'); return; } draw(true); }},ic('trash',18))));
        draw(false); return el; };
      let addForm=null;
      if(mode==='add'){ const dig=v=>v.replace(/\D/g,'');
        const f={name:h('input',{type:'text',placeholder:'Name on card',autocomplete:'cc-name',value:S.name}),num:h('input',{type:'text',inputmode:'numeric',placeholder:'Card number',autocomplete:'cc-number',maxlength:23}),
          exp:h('input',{type:'text',inputmode:'numeric',placeholder:'MM / YY',autocomplete:'cc-exp',maxlength:7}),cvc:h('input',{type:'text',inputmode:'numeric',placeholder:'CVC',autocomplete:'cc-csc',maxlength:4}),zip:h('input',{type:'text',inputmode:'numeric',placeholder:'ZIP',autocomplete:'postal-code',maxlength:5})};
        f.num.addEventListener('input',()=>{ f.num.value=dig(f.num.value).slice(0,19).replace(/(\d{4})(?=\d)/g,'$1 '); });
        f.exp.addEventListener('input',()=>{ const d=dig(f.exp.value).slice(0,4); f.exp.value=d.length>2?d.slice(0,2)+' / '+d.slice(2):d; });
        const brand=n=>/^4/.test(n)?'Visa':/^(5[1-5]|2[2-7])/.test(n)?'Mastercard':/^3[47]/.test(n)?'Amex':/^(6011|65)/.test(n)?'Discover':'Card';
        const luhn=n=>{ let s=0; for(let i=0;i<n.length;i++){ let d=+n[n.length-1-i]; if(i%2){ d*=2; if(d>9) d-=9; } s+=d; } return s%10===0; };
        addForm=h('section',{class:'rx-box rx-form'},f.name,f.num,h('div',{class:'rx-pm-row'},f.exp,f.cvc,f.zip),
          btn('Save Card','red',()=>{ const n=dig(f.num.value), x=dig(f.exp.value), mm=+x.slice(0,2), yy=+x.slice(2,4), now=new Date(), ny=now.getFullYear()%100;
            if(!f.name.value.trim()){ toast('Add the name on the card'); return; }
            if(n.length<13||!luhn(n)){ toast('Check the card number'); return; }
            if(x.length!==4||mm<1||mm>12||yy<ny||(yy===ny&&mm<now.getMonth()+1)){ toast('Check the expiration date'); return; }
            if(!/^\d{3,4}$/.test(f.cvc.value)){ toast('Check the CVC'); return; }
            if(!/^\d{5}$/.test(f.zip.value)){ toast('Add the billing ZIP'); return; }
            const last4=n.slice(-4); f.num.value=''; f.cvc.value='';
            if(S.cards.some(c=>c.last4===last4&&c.exp===x.slice(0,2)+'/'+x.slice(2))){ toast('That card is already saved'); return; }
            S.cards.push({id:Date.now(),brand:brand(n),last4,exp:x.slice(0,2)+'/'+x.slice(2),def:!S.cards.length}); saveS(); toast('Card saved'); curArg=null; render(); },'lock'),
          btn('Cancel','ghost',()=>{ curArg=null; render(); }),h('p',{class:'rx-fine'},'Demo: the card number never leaves this phone and isn’t stored. Only the last 4 digits are kept so it shows in your list. In the live app, cards are saved securely by Square.')); }
      return h('div',{class:'rx-page'},head('Payments & Billing'),
        h('section',{class:'rx-box rx-sum'},h('div',null,h('small',null,'Card on file'),h('b',null,dc?dc.brand+' •••• '+dc.last4:'None')),h('div',null,h('small',null,'Next charge'),h('b',null,fmt(S.renew)+' · '+money(amt)))),
        h('h2',{class:'rx-h2'},'Payment Methods'),
        h('section',{class:'rx-box rx-pms'},...S.cards.map(row)),
        addForm||btn('Add a Card','outline',()=>{ curArg='add'; render(); },'plus'),
        h('h2',{class:'rx-h2'},'Billing History'),
        h('section',{class:'rx-box rx-list'},...pays.map(d=>h('div',{class:'rx-li'},h('span',null,fmt(d)+' · '+p.name),h('b',null,money(amt))))),h('p',{class:'rx-fine'},'Sample payments for the demo.')); },

    vehicles:mode=>{ const name=v=>[v.year,v.make].filter(Boolean).join(' ')||'Vehicle';
      const row=v=>{ const el=h('div',{class:'rx-pm'+(v.primary?' def':'')});
        const draw=ask=>el.replaceChildren(h('span',{class:'rx-pm-ic'},ic('car',22)),h('span',{class:'rx-pm-t wrap'},h('b',null,v.make||'Vehicle'),h('small',null,[v.year,v.color,v.plate].filter(Boolean).join('  ·  ')||' ')),
          ask?h('span',{class:'rx-pm-a'},h('button',{type:'button',class:'rx-pm-x',onclick:()=>{ S.vehicles=S.vehicles.filter(x=>x!==v); if(v.primary&&S.vehicles[0]) S.vehicles[0].primary=true; if(RQ.veh===v.id) RQ.veh=null; saveS(); toast('Vehicle removed'); render(); }},'Remove'),h('button',{type:'button',class:'rx-pm-b',onclick:()=>draw(false)},'Cancel'))
            :h('span',{class:'rx-pm-a'},v.primary?h('em',null,'Primary'):h('button',{type:'button',class:'rx-pm-b',onclick:()=>{ S.vehicles.forEach(x=>x.primary=x===v); saveS(); toast('Primary vehicle updated'); render(); }},'Set primary'),
              h('button',{type:'button',class:'rx-pm-del','aria-label':'Remove '+name(v),onclick:()=>draw(true)},ic('trash',18))));
        draw(false); return el; };
      let addForm=null;
      if(mode==='add'){ const f={year:h('input',{type:'text',inputmode:'numeric',placeholder:'Year',maxlength:4}),make:h('input',{type:'text',placeholder:'Make and model (e.g. Ford F-150)'}),color:h('input',{type:'text',placeholder:'Color'}),plate:h('input',{type:'text',placeholder:'Plate (optional)',maxlength:10,autocapitalize:'characters'})};
        f.year.addEventListener('input',()=>{ f.year.value=f.year.value.replace(/\D/g,'').slice(0,4); });
        addForm=h('section',{class:'rx-box rx-form'},h('div',{class:'rx-pm-row two'},f.year,f.color),f.make,f.plate,
          btn('Save Vehicle','red',()=>{ const y=f.year.value.trim(), mk=f.make.value.trim(), ny=new Date().getFullYear()+1;
            if(y&&(+y<1900||+y>ny)){ toast('Check the year'); return; }
            if(!mk){ toast('Add the make and model'); return; }
            const nv={id:Date.now(),year:y,make:mk,color:f.color.value.trim(),plate:f.plate.value.trim().toUpperCase(),primary:!S.vehicles.length}; S.vehicles.push(nv); RQ.veh=nv.id; saveS(); toast('Vehicle saved'); curArg=null; render(); },'plus'),
          btn('Cancel','ghost',()=>{ curArg=null; render(); })); }
      return h('div',{class:'rx-page'},head('My Vehicles','The primary vehicle is picked first when you request help.'),
        S.vehicles.length?h('section',{class:'rx-box rx-pms'},...S.vehicles.map(row)):h('p',{class:'rx-fine'},'No vehicles saved yet.'),
        addForm||btn('Add a Vehicle','outline',()=>{ curArg='add'; render(); },'plus')); },

    perks:()=>h('div',{class:'rx-page'},head('Discounts','Show your member card at checkout.'),h('section',{class:'rx-box rx-list'},...perks.map(pk=>h('button',{type:'button',onclick:()=>go('perk',pk[0])},ic('tag',22),h('span',null,pk[0],h('small',null,pk[1])),h('em',{class:'red'},pk[4]))))),

    perk:n=>{ const pk=perks.find(p=>p[0]===n)||perks[0], tel=String(pk[3]||'').replace(/\D/g,'');
      return h('div',{class:'rx-page'},head(pk[0],pk[1]),h('section',{class:'rx-box rx-planbox'},h('span',{class:'rx-badge'},'MEMBER DEAL'),h('h2',null,pk[4]),h('p',{class:'rx-tsub'},pk[2]||'')),
        pk[2]?link('Directions','outline','https://maps.google.com/?q='+encodeURIComponent(pk[0]+' '+pk[2]),'route'):null,tel?link('Call '+pk[3],'outline','tel:'+tel,'phone'):null); },

    history:()=>{ const mine=queue().filter(r=>r.mine);
      return h('div',{class:'rx-page'},head('Past Requests'),mine.length?h('section',{class:'rx-box rx-list'},...mine.map(r=>h('button',{type:'button',onclick:()=>{ if(/^(new|assigned|enroute|arrived)$/.test(r.status)) go('track'); }},ic(r.svc==='other'?'dots':r.svc,22),h('span',null,svcName(r.svc),h('small',null,fmtS(r.t)+' \u00b7 '+r.loc)),h('em',null,STAT[r.status])))):h('p',{class:'rx-fine left'},'No requests yet.')); }
  };

  /* Create an account / Sign in screens for the member portal concept. Demo only: nothing is sent or charged; the details stay on this device. */
  if(qs.get('screen')==='join'||qs.get('screen')==='login'){
    document.body.className='t-rx'; document.title=(C.name||'D&D')+' | '+(qs.get('screen')==='join'?'Create your account':'Sign in');
    const fld=(label,name,type,auto,req)=>h('label',{class:'rxj-f'},h('span',null,label),h('input',{name,type:type||'text',autocomplete:auto||'off',required:req!==false}));
    const note=h('p',{class:'rxj-note'},'Demo: no real account is created and nothing is charged. What you type stays on this device.');
    const brand=h('div',{class:'rxj-brand'},CL?h('img',{src:CL,alt:''}):null,h('b',null,String(X.appName||'D&D Roadside')));
    if(qs.get('screen')==='login'){
      const err=h('p',{class:'rxj-err'});
      const f=h('form',{class:'rxj-form',onsubmit:e=>{ e.preventDefault(); const em=f.email.value.trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){ err.textContent='Enter the email you signed up with.'; return; } if(f.password.value.length<6){ err.textContent='Enter your password.'; return; } location.href=dq+'&view=portal'; }},
        fld('Email','email','email','email'),fld('Password','password','password','current-password'),err,
        h('button',{type:'submit',class:'rxj-btn'},'Sign in'),
        h('p',{class:'rxj-alt'},'New here? ',h('a',{href:dq+'&view=portal&screen=join'},'Create an account')),note);
      return h('div',{class:'rx rxj'},brand,h('h1',null,'Welcome back'),h('p',{class:'rxj-sub'},'Sign in to request help, see your card and use your perks.'),f);
    }
    let pick=(plans.some(p=>p.name===qs.get('plan'))?qs.get('plan'):defPlan), yr=false;
    const planBox=h('div',{class:'rxj-plans'});
    const sumBox=h('div',{class:'rxj-sum'}), payBtn=h('button',{type:'submit',class:'rxj-btn'},'Create my account');
    const due=()=>{ const p=plans.find(q=>q.name===pick)||plans[0]||{}; return yr?(p.yr||p.yrMo):p.mo; };
    const drawSum=()=>{ const p=plans.find(q=>q.name===pick)||plans[0]||{}; sumBox.replaceChildren(h('div',null,h('span',null,p.name+' plan, '+(yr?'billed yearly':'billed monthly')),h('b',null,'$'+due())),h('div',null,h('span',null,'Due today'),h('b',null,'$'+due())),h('small',null,'Includes 5.5% sales tax. Renews '+(yr?'every year':'every month')+' until you cancel.')); payBtn.textContent='Create account and pay $'+due(); };
    const drawPlans=()=>{ drawSum(); planBox.replaceChildren(...plans.map(p=>h('button',{type:'button',class:'rxj-plan'+(p.name===pick?' on':''),onclick:()=>{ pick=p.name; drawPlans(); }},
      h('span',null,h('b',null,p.name),p.rec?h('em',null,'Most popular'):null),h('strong',null,'$'+(yr?(p.yr||p.yrMo):p.mo)),h('small',null,yr?'per year':'per month')))); };
    const bill=h('div',{class:'rxj-bill'},['Monthly','Annual, 1 month free'].map((t,i)=>h('button',{type:'button',class:i?null:'on',onclick:e=>{ yr=!!i; [...bill.children].forEach(b=>b.classList.toggle('on',b===e.currentTarget)); drawPlans(); }},t)));
    drawPlans();
    let card=null;
    const cardBox=h('div',{class:'rxj-card'});
    const drawCard=()=>cardBox.replaceChildren(card?h('div',{class:'rxj-card-on'},ic('card',22),h('span',null,h('b',null,card.brand+' ending in '+card.last4),h('small',null,'Expires '+card.exp)),h('button',{type:'button',onclick:()=>{ card=null; drawCard(); }},'Remove')):
      h('div',null,h('div',{class:'rxj-sq'},h('div',{class:'rxj-sq-r'},h('span',null,'Card number'),h('i',null,'1234 1234 1234 1234')),h('div',{class:'rxj-sq-g'},h('div',{class:'rxj-sq-r'},h('span',null,'MM/YY'),h('i',null,'MM/YY')),h('div',{class:'rxj-sq-r'},h('span',null,'CVV'),h('i',null,'CVV')),h('div',{class:'rxj-sq-r'},h('span',null,'ZIP'),h('i',null,'ZIP')))),
        h('p',{class:'rxj-sqn'},ic('lock',14),'Payments are processed securely by Square. Your card number never touches D&D\u2019s website.'),
        h('button',{type:'button',class:'rxj-btn2',onclick:()=>{ card={brand:'Visa',last4:'4242',exp:'12/29'}; drawCard(); const er=cardBox.closest('form')&&cardBox.closest('form').querySelector('.rxj-err'); if(er) er.textContent=''; }},'Use the demo card (Visa 4242)'),
        h('p',{class:'rxj-note'},'Card entry goes live when D&D\u2019s Square account is connected. In this demo, use the sample card.')));
    drawCard();
    const err=h('p',{class:'rxj-err'});
    const f=h('form',{class:'rxj-form',onsubmit:e=>{ e.preventDefault(); err.textContent='';
        const v=k=>String(f[k].value||'').trim(), digits=v('phone').replace(/\D/g,'');
        if(!v('first')||!v('last')) return err.textContent='Enter your first and last name.';
        if(digits.length<10) return err.textContent='Enter a 10-digit mobile number.';
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) return err.textContent='Enter a valid email.';
        if(f.password.value.length<8) return err.textContent='Use a password with at least 8 characters.';
        if(!card) return err.textContent='Add a card to finish signing up.';
        if(!f.agree.checked) return err.textContent='Please agree to the membership terms.';
        const d10=digits.slice(-10), now=Date.now();
        S={v:1,first:v('first'),name:v('first')+' '+v('last'),phone:'('+d10.slice(0,3)+') '+d10.slice(3,6)+'-'+d10.slice(6),email:v('email'),plan:pick,bill:yr?'annual':'monthly',since:now,renew:now+(yr?365:30)*864e5,
          vehicles:v('make')?[{id:1,year:v('year'),make:v('make'),color:v('color'),plate:'',primary:true}]:[],cards:[Object.assign({id:1,def:true},card)]};
        saveS(); try{ localStorage.removeItem(QK); }catch(_){} location.href=dq+'&view=portal'; }},
      h('h2',null,'1. Pick your plan'),bill,planBox,
      h('h2',null,'2. Your details'),h('div',{class:'rxj-2'},fld('First name','first','text','given-name'),fld('Last name','last','text','family-name')),
      fld('Mobile phone','phone','tel','tel'),fld('Email','email','email','email'),fld('Create a password','password','password','new-password'),
      h('h2',null,'3. Your vehicle'),h('div',{class:'rxj-3'},fld('Year','year','text','off',false),fld('Make and model','make','text','off',false),fld('Color','color','text','off',false)),
      h('h2',null,'4. Payment'),sumBox,cardBox,
      h('label',{class:'rxj-ck'},h('input',{type:'checkbox',name:'agree'}),h('span',null,'I agree to the D&D Roadside membership terms. My plan renews automatically until I cancel.')),
      err,payBtn,
      h('p',{class:'rxj-alt'},'Already a member? ',h('a',{href:dq+'&view=portal&screen=login'},'Sign in')),note);
    return h('div',{class:'rx rxj'},brand,h('h1',null,'Create your account'),h('p',{class:'rxj-sub'},'Join in about a minute. Coverage starts as soon as you sign up.'),f);
  }
  const TABS=[['home','home','Home'],['card','card','Card'],['perks','tag','Discounts'],['account','user','Account']];
  const tabs=h('nav',{class:'rx-tabs','aria-label':'Member menu'},TABS.map(([k,i,t])=>{ const b=h('button',{type:'button',onclick:()=>tab(k)},ic(i,22),h('span',null,t)); navBtns[k]=b; return b; }));
  const ribbon=h('div',{class:'rx-ribbon'},h('span',null,'D&D member portal \u00b7 sample account'),h('span',null,h('a',{href:dq+'&view=admin'},'Owner'),h('a',{href:dq},'Website')));
  const app=h('div',{class:'rx'},ribbon,topbar,view,tabs,sheet,toastEl);
  document.body.className='t-rx'; document.title=(C.name||'D&D')+' | Member portal';
  if(activeReq()) cur='track';
  render();
  return app;
}
function rdNav(pg){ const n=pg.querySelector('.rd-nav'); const f=()=>n.classList.toggle('sc',scrollY>20); addEventListener('scroll',f,{passive:true}); f(); }
