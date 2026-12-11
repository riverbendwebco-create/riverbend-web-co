(function(){
'use strict';
const API='https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const SHORT=['MON','TUE','WED','THU','FRI','SAT','SUN'];
const STOCK={
  pub:{hero:'1535958636474-b021ee887b13',pool:['1711130953835-7bcb75b163db','1713973724182-0fe31a59b445','1624855600799-ac8e8bddd1da','1608039755401-742074f0548d','1586793783658-261cddf883ef','1567696911980-2eed69a46042']},
  lounge:{hero:'1551632436-cbf8dd35adfa',pool:['1414235077428-338989a2e8c0','1514362545857-3bc16c4c7d1b','1663530761401-15eefb544889','1560053608-13721e0d69e8','1609951651556-5334e2706168','1467003909585-2f8a72700288','1500217052183-bc01eee1a74e','1657313666513-70770d329ef4','1774989423979-6a7bf5add3f0']},
  trade:{hero:'1632759145351-1d592919f522',pool:['1635424824849-1b09bdcc55b1','1576446470246-499c738d1c8e','1594233078955-e1f73a02ebb2']}
};
STOCK.western={hero:'1759373247456-49cc5f02b408',pool:['1786206570633-c0907e1003a6','1759373203258-fb412835de5a','1759373247456-49cc5f02b408']};
/* Food photos matched to menu words, so an item never shows the wrong dish */
const FOOD=[
  [/onion ring/i,'1639024471283-03518883512d'],
  [/wing/i,'1567620832903-9fc6debc209f'],
  [/nacho|salsa|quesadilla|tortilla/i,'1768252688649-13d169feadc0'],
  [/\bcod\b|fish|walleye|shrimp|seafood/i,'1764397557799-258db31fe6a4'],
  [/chicken (strip|tender|sandwich|finger)|strips|tenders|dixon chicken/i,'1760533536289-9e4106eaf62e'],
  [/\bribs?\b|\brack\b|brisket|bbq|barbe?cue|smoked/i,'1761712826031-6456b87bd811'],
  [/burger|patty melt/i,'1508736793122-f516e3ba5569'],
  [/pulled pork|cuban|pork|sandwich|reuben|b\.?l\.?t|club|grilled cheese|melt|sub\b|hoagie/i,'1761712826051-b873907fb5d3'],
  [/fries|tots|potato|basket/i,'1565708409704-dd6416e94c20']
];
const foodPic=t=>{ for(const [re,id] of FOOD) if(re.test(t||'')) return id; return ''; };
const root=document.getElementById('root');
const U=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=1400&q=70';

/* ---------- safe DOM helpers (all text goes in as text) ---------- */
function h(tag,props,...kids){
  const n=document.createElement(tag);
  if(props) for(const k in props){ const v=props[k]; if(v==null||v===false) continue;
    if(k==='class') n.className=v; else if(k==='text') n.textContent=v; else if(k==='style') n.setAttribute('style',v);
    else if(k.slice(0,2)==='on') n.addEventListener(k.slice(2),v); else n.setAttribute(k,v); }
  kids.flat(9).forEach(c=>{ if(c==null||c===false) return; n.append(c.nodeType?c:document.createTextNode(String(c))); });
  return n;
}
function ico(id,size,cls){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('class',cls||'ico'); if(size){s.setAttribute('width',size);s.setAttribute('height',size);} s.setAttribute('aria-hidden','true'); const u=document.createElementNS('http://www.w3.org/2000/svg','use'); u.setAttribute('href','#'+id); s.append(u); return s; }
const cssUrl=u=>'url("'+String(u).replace(/["\\\n\r]/g,'')+'")';
function bg(el,src,ov){ el.style.backgroundImage=(ov?ov+',':'')+(src?cssUrl(src)+',':'')+'radial-gradient(circle at 50% 40%,#44403c,#1c1917 70%)'; return el; }
const okImg=v=>/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v||'')?v:'';
const okUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(u||'')?u:'';
const hex=(v,d)=>/^#[0-9a-fA-F]{6}$/.test(v||'')?v:d;
const todayIx=()=>(new Date().getDay()+6)%7;
function sentences(t){ return String(t||'').split(/(?<=[.!?])\s+/).filter(Boolean); }
function short(t,n){ t=String(t||''); if(t.length<=n) return t; const s=sentences(t); let o=''; for(const x of s){ if((o+' '+x).trim().length>n) break; o=(o+' '+x).trim(); } return o||t.slice(0,n).replace(/\s+\S*$/,'')+'…'; }
function groups(items,fallback){ const g=[],m={}; items.forEach(i=>{ const k=i.group||fallback; if(!m[k]){m[k]=[];g.push(k);} m[k].push(i); }); return {names:g,map:m}; }
function scrollTo(id){ const t=document.getElementById(id); if(!t) return; const nav=document.querySelector('.sp-head,.m2-nav,.mt-nav,.rt-nav,.mw-nav,.zp-nav,.hc-nav,.st-nav,.ab-nav,.pub-nav,.lg-nav,.tr-nav,.hl-nav,.dn-nav,.by-nav,.bz-nav,.fd-nav,.wb-nav,.bb-nav,.bw-nav,.bl-nav,.kc-nav,.el-nav,.ct-nav,.mn-nav,.pc-nav,.osl-nav,.rd-nav,.tr-bar,.as-nav'); const y=t.getBoundingClientRect().top+scrollY-((nav?nav.offsetHeight:0)+8); window.scrollTo({top:y,behavior:'smooth'}); }
const jump=(id,label,cls)=>h('button',{type:'button',class:cls||null,onclick:()=>scrollTo(id)},label);

function fail(t,m){ root.replaceChildren(h('div',{class:'state'},h('div',null,h('h1',{text:t}),h('p',{text:m})))); }
const slug=new URLSearchParams(location.search).get('d')||'';
/* clients with their own folder keep their data there */
const DATA_HOME={'d-and-d-wrecker-roadside-0f84a':'/dd/data.json'};
if(!/^[a-z0-9-]{3,80}$/.test(slug)){ fail('Preview not found','Check the link and try again.'); return; }
const fromApi=s=>fetch(API+'?action=demo&slug='+encodeURIComponent(s)).then(r=>r.json()).then(r=>r&&r.ok?r.demo:null);
const CLK='rbCloud:'+slug; let clBuilt='';
try{ const c=localStorage.getItem(CLK); if(c){ const cd=JSON.parse(c); if(cd&&cd.variant==='cloud'){ clAge({name:cd.name||''}); build(cd); clBuilt=c; } } }catch(e){}
fetch((DATA_HOME[slug]||('data/'+slug+'.json')),{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(local=>{
  if(!local) return fromApi(slug);
  if(!local.base||!/^[a-z0-9-]{3,80}$/.test(local.base)) return local;
  return fromApi(local.base).then(b=>Object.assign({},b||{},local));
}).then(d=>{
  if(!d){ if(!clBuilt) fail('Preview not found','This preview may have been removed.'); return; }
  let js=''; try{ js=JSON.stringify(d); }catch(e){}
  if(d.variant==='cloud'){ try{ localStorage.setItem(CLK,js); }catch(e){} } else { try{ localStorage.removeItem(CLK); }catch(e){} }
  trackView(slug);
  if(clBuilt&&js===clBuilt) return;
  build(d);
}).catch(()=>{ if(!clBuilt) fail('Couldn’t load this preview','Check your connection and refresh.'); });

/* Tell the owner when a prospect opens their demo: one ping per browser session.
   Skipped for the Riverbend team (signed in, or this device has opened the Studio) and inside the Studio preview. */
function trackView(s){
  try{
    if(window.top!==window) return;
    if(localStorage.getItem('rbTeam')||localStorage.getItem('rbAuth')||sessionStorage.getItem('rbAuth')||sessionStorage.getItem('rbStudio')) return;
    if(/[?&]me=1\b/.test(location.search)){ localStorage.setItem('rbTeam','1'); return; }
    const k='rbViewed:'+s; if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,'1');
    const dev=matchMedia('(pointer:coarse)').matches?(Math.min(screen.width,screen.height)<700?'phone':'tablet'):'computer';
    fetch(API+'?action=demo_view&slug='+encodeURIComponent(s)+'&dev='+dev).catch(()=>{});
  }catch(e){}
}

function build(d){
  const style=['pub','lounge','trade','western'].includes(d.style)?d.style:'pub';
  document.title=(d.name||'Preview')+' | Website preview';
  document.body.classList.add('t-'+style);
  const C={
    variant:d.variant||'', mkMore:d.mkMore===true||!!(d.x&&d.x.mkMore&&typeof d.x.mkMore==='object'), bg:(d.bg&&typeof d.bg==='object')?d.bg:((d.x&&d.x.bg&&typeof d.x.bg==='object')?d.x.bg:{}), mkHide:(Array.isArray(d.mkHide)?d.mkHide:[]).filter(v=>typeof v==='string'), x:(d.x&&typeof d.x==='object')?d.x:{}, reviews:(d.reviews||[]).filter(r=>r&&r.text&&r.name).slice(0,12), reviewsSource:d.reviewsSource||'', reviewLink:okUrl(d.reviewLink), storyPic:okUrl(d.storyPhoto), name:d.name||'', cat:d.category||'', city:d.city||'', addr:d.address||'', about:d.about||'', tag:d.tagline||'',
    phone:d.phone||'', email:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email||'')?d.email:'',
    logo:okImg(d.logo), hours:(d.hours||[]).slice(0,7),
    items:(d.items||[]).filter(i=>i&&i.name).map(i=>Object.assign({},i,{photo:okUrl(i.photo)})), specials:(d.specials||[]).filter(i=>i&&i.title).map(i=>Object.assign({},i,{photos:(i.photos||[]).map(okUrl).filter(Boolean).slice(0,8)})),
    fb:okUrl(String((d.social||{}).facebook||'').replace(/^http:\/\//i,'https://')), ig:okUrl(String((d.social||{}).instagram||'').replace(/^http:\/\//i,'https://'))
  };
  if(C.x.hideLogo===true) C.logo='';
  C.items=cleanItems(C.items,C);
  while(C.hours.length<7) C.hours.push('');
  C.hasHours=C.hours.some(Boolean);
  const digits=C.phone.replace(/\D/g,'');
  C.tel=digits.length>=10?'tel:+1'+digits.slice(-10):'';
  C.phoneTxt=digits.length>=10?'('+digits.slice(-10,-7)+') '+digits.slice(-7,-4)+'-'+digits.slice(-4):C.phone;
  C.maps=(C.addr||C.city)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', ')):'';
  C.today=C.hours[todayIx()]||'';
  C.daysOpen=C.hours.filter(x=>x&&!/closed/i.test(x)).length;
  const own=(d.photos||[]).map(okUrl).filter(Boolean);
  const preset=/^[0-9a-f-]{8,40}$/.test(d.heroPreset||'')?d.heroPreset:'';
  const hero=okImg(d.hero)||okUrl(d.heroUrl)||(style==='western'&&preset?U(preset):'')||own[0]||U(preset||STOCK[style].hero);
  const pool=own.filter(u=>u!==hero).concat(STOCK[style].pool.map(U));
  C.own=own; C.hero=hero; C.pic=i=>pool.length?pool[i%pool.length]:hero;

  const p=hex((d.colors||{}).primary,''), a=hex((d.colors||{}).accent,'');
  C.itemPic=i=>i.photo||(foodPic(i.name)?U(foodPic(i.name)):'')||(foodPic(i.group)?U(foodPic(i.group)):'');
  C.groupPic=(g,its)=>{ const own=its.find(i=>i.photo); if(own) return own.photo; const k=foodPic(g)||foodPic((its.find(i=>foodPic(i.name))||{}).name); return k?U(k):''; };
  C.venue=i=>{ const v=C.own.concat(STOCK.western.pool.map(U)); return v[i%v.length]; };
  if(style==='western'){ C.navy=hexOnLight(p)||'#1D2B53'; C.red=hexOnLight(a)||'#B22234'; }
  if(new URLSearchParams(location.search).get('view')==='marketing'){ document.title='Marketing plan for '+(C.name||'your business')+' | Riverbend Web Co.'; document.body.className='t-mk'; root.replaceChildren(marketing(C)); return; }
  if(C.variant==='chakra'){ document.body.className='t-ck'; const pg=chakra(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='kalmes'){ document.body.className='t-kl'; const pg=kalmes(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='pancho'){ document.body.className='t-pc'; const pg=pancho(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='monks'){ document.body.className='t-mn'; const pg=monks(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='coffeetree'){ document.body.className='t-ct'; const pg=coffeetree(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='oldschool'){ document.body.className='t-osl'; const pg=oldschool(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='sunshine'){ document.body.className='t-sn'; const pg=sunshine(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='rollin'){ document.body.className='t-ri'; const cat=new URLSearchParams(location.search).get('view')==='catering'; const pg=cat?rollinCatering(C):rollin(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); if(cat){ document.title="Catering | "+(C.name||''); scrollTo(0,0); } else if(location.hash){ const el=document.getElementById(location.hash.slice(1)); if(el) setTimeout(()=>el.scrollIntoView(),60); } return; }
  if(C.variant==='roadside'&&new URLSearchParams(location.search).get('view')==='driver'){ document.body.className='t-pt'; document.title=(C.name||'')+' | Driver'; root.replaceChildren(rdDriver(C)); return; }
  if(C.variant==='roadside'&&new URLSearchParams(location.search).get('view')==='admin'){ document.body.className='t-pt'; document.title=(C.name||'')+' | Owner portal concept'; root.replaceChildren(rdAdmin(C)); return; }
  if(C.variant==='roadside'&&new URLSearchParams(location.search).get('view')==='portal'){ document.body.className='t-pt'; document.title=(C.name||'')+' | Member portal concept'; root.replaceChildren(rdPortal(C)); return; }
  if(C.variant==='roadside'){ document.body.className='t-rd'; const pg=roadside(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); rdNav(pg); return; }
  if(C.variant==='realty'){ document.body.className='t-rt'; const pg=realty(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='cloud'){ clAge(C); document.body.className='t-cl'; const pg=cloudShop(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(/^kruz kitelinger\b/i.test(C.name||'')){ location.replace('/kruz/'); return; }
  if(/^zephyr\b/i.test(C.name)) C.variant='zephyr';
  if(/^spirited\b/i.test(C.name)){ document.body.className='t-sp'; const pg=spirited(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(/^mountain\s?top\b/i.test(C.name)){ document.body.className='t-mt'; const pg=mountaintop2(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(/^mutual wheel\b/i.test(C.name)) C.variant='mutual';
  if(/^a\s*(&|and|n)\s*b\s+auto/i.test(C.name)||C.variant==='abauto'){ document.body.className='t-ab'; const pg=abAuto(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(/^shade\s?tree\b/i.test(C.name)||C.variant==='shadetree'){ document.body.className='t-st'; const pg=shadeTree(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); stRoll(pg); return; }
  if(/^(the\s+)?cleaning\s+mom+a\b/i.test(C.name)||C.variant==='homy'){ document.body.className='t-hc'; const pg=homy(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='mutual'){ document.body.className='t-mw'; const pg=mutual(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='kcwash'){ document.body.className='t-kc'; const pg=kcWash(C); root.replaceChildren(pg,rbBar(C)); return; }
  if(C.variant==='elawn'){ const eq=new URLSearchParams(location.search); if(window.top===window&&eq.get('old')!=='1'&&!eq.get('view')){ location.replace('/expert-lawns-preview/'); return; } document.body.className='t-el'; const pg=elawn(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='bloom'){ document.body.className='t-bl'; const pg=bloomTattoo(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='becwar'){ document.body.className='t-bw'; const pg=becwar(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='zephyr'){ document.body.className='t-zp'; const pg=zephyr(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); zpNav(); return; }
  if(/^test restaurant demo$/i.test(C.name.trim())) C.variant='tableorder';
  if(/^(&|and)\s*shawarma\b/i.test(C.name.trim())) C.variant='andshawarma';
  if(C.variant==='indmenu'){ document.body.className='t-im'; const pg=indMenu(C); root.replaceChildren(pg,rbBar(C)); return; }
  if(C.variant==='andshawarma'){ document.body.className='t-as'; const pg=andShawarma(C); root.replaceChildren(pg,rbBar(C)); return; }
  if(C.variant==='kabobrefined'){ document.body.className='t-kr'; const pg=kabobRefined(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='tableorder'){ document.body.className='t-o2 t-tr'; const pg=tableOrder(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); return; }
  if(C.variant==='osteria'){ document.body.className='t-o2'; const pg=osteria2(C); root.replaceChildren(pg,rbBar(C)); reveal(pg); o2Bar(pg); osIntro(C); return; }
  const page=style==='pub'?pub(C):style==='lounge'?lounge(C):style==='western'?western(C):trade(C);
  if(style==='pub'&&p&&readableOnDark(p)) page.style.setProperty('--gold',p),page.style.setProperty('--gold-2',p);
  if(style==='lounge'&&p&&readableOnDark(p)) page.style.setProperty('--brass',p);
  if(style==='trade'){ if(p) page.style.setProperty('--tb',p); if(a) page.style.setProperty('--tg',a); }
  root.replaceChildren(page,rbBar(C));
  reveal(page);
}

/* Drop menu lines that are really the business name or address (common when menus are read from pictures) */
function cleanItems(items,C){
  const norm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const nameW=norm(C.name).split(' ').filter(w=>w.length>2);
  const num=(C.addr.match(/^\s*(\d+)/)||[])[1];
  const isJunk=i=>{ const n=norm(i.name), all=n+' '+norm(i.desc);
    if(num&&new RegExp('\\b'+num+'\\s+[a-z]').test(all)&&/\b(st|street|ave|avenue|rd|road|blvd|dr|drive|ia|iowa)\b/.test(all)) return true;
    if(n&&n.split(' ').every(w=>nameW.includes(w))) return true;
    return false; };
  const fixCase=g=>g&&/^([a-z]\.){2,}$/i.test(g.replace(/\s/g,''))?g.toUpperCase():g;
  const bizGroup=g=>{ const n=norm(g); return n&&n.split(' ').every(w=>nameW.includes(w)); };
  return items.filter(i=>!isJunk(i)).map(i=>Object.assign({},i,{group:bizGroup(i.group)?'Menu':fixCase(i.group)}));
}
/* Colors that are too dark to read on a dark page fall back to the design default */
function lum(hx){ const n=parseInt(hx.slice(1),16); const f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4);}; return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255); }
function readableOnDark(hx){ return hx&&((lum(hx)+.05)/(.0045+.05))>=5.5?hx:''; }
function hexOnLight(hx){ return hx&&((1.05)/(lum(hx)+.05))>=4.5?hx:''; }
function dayRange(hours){ const open=hours.map(x=>!!x&&!/closed/i.test(x)); const n=open.filter(Boolean).length; if(!n) return ''; if(n===7) return '7 days'; const S=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const first=open.indexOf(true), last=open.lastIndexOf(true); if(open.slice(first,last+1).every(Boolean)) return first===last?S[first]:S[first]+' to '+S[last]; return n+' days'; }
/* Scroll-linked fade and slide for each section */
function reveal(page){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)) return;
  const els=page.querySelectorAll('.rv'); els.forEach(e=>e.classList.add('rv-in'));
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('rv-on'); io.unobserve(e.target);} }),{rootMargin:'0px 0px -8% 0px'});
  els.forEach(e=>io.observe(e));
}

function hoursRows(C,cls){ return C.hasHours?DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,C.hours[i]||'Closed'))):[]; }
function socials(C){ return (C.fb||C.ig)?h('div',{class:'socials','aria-label':'Social links'},C.fb?h('a',{href:C.fb,target:'_blank',rel:'noopener',title:'Facebook'},ico('i-fb',17)):null,C.ig?h('a',{href:C.ig,target:'_blank',rel:'noopener',title:'Instagram'},ico('i-ig',17)):null):null; }
function dayOf(w){ const m=String(w||'').toLowerCase().match(/(mon|tue|wed|thu|fri|sat|sun)/); return m?['mon','tue','wed','thu','fri','sat','sun'].indexOf(m[1]):-1; }

/* ===================== PUB (Lock & Dam Tap design) ===================== */
/* Three standout items, from different sections where possible, preferring ones with a matching photo */
function pickFavs(C){
  const cand=C.items.filter(i=>i.desc&&i.desc.length>30).sort((x,y)=>(!!C.itemPic(y)-!!C.itemPic(x))||(y.desc.length-x.desc.length));
  const out=[], seen=new Set();
  cand.forEach(i=>{ if(out.length<3&&!seen.has(i.group)){ out.push(i); seen.add(i.group); } });
  cand.forEach(i=>{ if(out.length<3&&out.indexOf(i)<0) out.push(i); });
  return out;
}
function splitAbout(about,max){ const ss=sentences(about); if(ss.length<3) return ['',about]; let o='',k=0; for(const x of ss){ if((o+' '+x).trim().length>max) break; o=(o+' '+x).trim(); k++; } if(!k||k>=ss.length) return ['',about]; return [o,ss.slice(k).join(' ')]; }
function pub(C){
  const G=groups(C.items,'Menu');
  const lines=sentences(C.tag).slice(0,3); const head=lines.length?lines:[C.name];
  const h2=h('h2',null,head.map((l,i)=>i===head.length-1&&head.length>1?h('span',null,l):[l,i<head.length-1?h('br'):null]));
  const [heroTxt,storyTxt]=splitAbout(C.about,170);
  const range=dayRange(C.hours);
  const nextOpen=(()=>{ for(let k=1;k<=7;k++){ const ix=(todayIx()+k)%7, v=C.hours[ix]; if(v&&!/closed/i.test(v)) return [k===1?'Tomorrow':DAYS[ix].slice(0,3),'Opens '+String(v).split(/\s*(?:-|to|\u2013)\s*/)[0]]; } return null; })();
  const stats=[ range?[range,'Open']:null, C.hasHours?(C.today&&!/closed/i.test(C.today)?['Open today',C.today]:nextOpen):null, C.city?[C.city.split(',')[0],C.city.split(',')[1]?C.city.split(',')[1].trim():'Location']:null ].filter(Boolean);
  const first=C.specials[0];
  const nav=h('div',{class:'pub-nav'},
    h('div',{class:'pub-logo'},C.logo?h('img',{src:C.logo,alt:C.name,class:'pub-logo-img'}):C.name,!C.logo?h('small',null,[C.cat,C.city.split(',')[0]].filter(Boolean).join(' · ')):null),
    h('div',{class:'pub-links'},C.items.length?jump('p-menu','Menu'):null,C.specials.length?jump('p-events','Specials'):null,C.about?jump('p-about','Our Story'):null,jump('p-hours','Hours & Location')),
    C.today?h('span',{class:'live'+(/closed/i.test(C.today)?' off':'')},h('i'),/closed/i.test(C.today)?'Closed today':'Open today · '+C.today):null);
  const hh=first?h('div',{class:'pub-hh'},ico('i-beer',16),' '+[first.title,first.when].filter(Boolean).join(' · ')):null;
  const heroEl=bg(h('section',{class:'pub-hero ph'},h('div',{class:'in'},
    (C.cat||C.city)?h('span',{class:'pub-kicker'},C.cat||C.city):null, h2,
    heroTxt?h('p',null,heroTxt):null,
    h('div',{class:'pub-actions'},
      C.tel?h('a',{class:'pub-call',href:C.tel},ico('phone',18,''),'Tap to Call'):null,
      C.items.length?h('button',{type:'button',class:'pub-dir',onclick:()=>scrollTo('p-menu')},'See the Menu'):null,
      C.maps?h('a',{class:'pub-dir',href:C.maps,target:'_blank',rel:'noopener'},ico('map',18,''),'Directions'):null),
    stats.length?h('div',{class:'pub-stats'},stats.map(([b,t])=>h('div',null,h('b',null,b),t))):null)),
    C.hero,'linear-gradient(90deg,rgba(8,8,10,.94) 0%,rgba(8,8,10,.74) 45%,rgba(8,8,10,.3) 100%)');

  const spot=C.specials.length?h('section',{class:'pub-wrap rv',id:'p-events'},
    h('div',{class:'pub-h'},h('h3',null,'This Week’s Spotlight'),h('p',null,'Don’t miss these.')),
    h('div',{class:'spot'+(C.specials.length===1?' one':'')},C.specials.slice(0,4).map((s,i)=>bg(h('div',{class:'spot-card ph'},
      h('span',{class:'tag'+(i%2?' gold':'')},s.when||'Special'),h('h4',null,s.title),
      s.detail?h('p',null,s.detail):null),
      C.pic(i),'linear-gradient(0deg,rgba(8,8,10,.94) 10%,rgba(8,8,10,.3) 72%)')))):null;

  /* House favorites: the items with the best descriptions, shown big with photos */
  const favs=pickFavs(C);
  const favEl=favs.length===3?h('section',{class:'pub-wrap rv',id:'p-favs'},
    h('div',{class:'pub-h'},h('h3',null,'House Favorites'),h('p',null,'What regulars order.')),
    h('div',{class:'favs'},favs.map((i,ix)=>h('article',{class:'fav'},
      bg(h('div',{class:'fav-ph ph'},i.price?h('span',{class:'fav-pr'},i.price):null),C.itemPic(i)||C.venue(ix),'linear-gradient(0deg,rgba(13,13,15,.55),rgba(13,13,15,0) 55%)'),
      h('div',{class:'fav-b'},i.group&&i.group!=='Menu'?h('small',null,i.group):null,h('h4',null,i.name),h('p',null,heat(short(i.desc,220)))))))):null;

  let menu=null;
  if(C.items.length){
    const photo=h('div',{class:'menu-photo ph',id:'pubMenuPhoto'},h('span',{id:'pubMenuCap'}));
    const list=h('div',{class:'menu-list',id:'pubMenuList'});
    const show=(k,ix)=>{ const its=G.map[k]; bg(photo,C.groupPic(k,its)||C.venue(ix),'linear-gradient(0deg,rgba(13,13,15,.85) 5%,rgba(13,13,15,.15) 60%)'); photo.firstChild.textContent=k!=='Menu'?k:its[0].name;
      list.replaceChildren(...its.map(i=>h('div',{class:'mi'},h('div',null,h('b',null,i.name),i.desc?h('small',null,i.desc):null),i.price?h('span',{class:'p'},i.price):null))); };
    const tabs=G.names.length>1?h('div',{class:'menu-tabs',role:'tablist'},G.names.slice(0,8).map((k,ix)=>{ const b=h('button',{type:'button',class:ix?null:'on'},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k,ix); }); return b; })):null;
    show(G.names[0],0);
    menu=h('section',{class:'pub-wrap rv',id:'p-menu',style:'padding-top:8px'},
      h('div',{class:'pub-h'},h('h3',null,'Food & Drinks'),C.hasHours&&C.today&&!/closed/i.test(C.today)?h('p',null,'Open today '+C.today):null),
      tabs,h('div',{class:'menu-grid'},photo,list));
  }

  const strip=h('div',{class:'pub-strip rv','aria-hidden':'true'},[6,7,8,9].map(i=>bg(h('div',{class:'ph'}),C.pic(i))));

  const story=storyTxt||C.about;
  const storyEl=C.about?h('section',{class:'pub-wrap rv',id:'p-about'},h('div',{class:'story'},
      bg(h('div',{class:'story-ph ph'}),C.pic(1)),
      h('div',{class:'story-b'},h('span',{class:'pub-kicker'},'Our Story'),h('h3',null,'Welcome to '+C.name),h('p',{class:'about-txt'},story),
        h('div',{class:'pub-actions'},C.tel?h('a',{class:'pub-call',href:C.tel},ico('phone',18,''),C.phoneTxt):null,C.email?h('a',{class:'pub-dir',href:'mailto:'+C.email},'Email us'):null,socials(C))))):null;

  const lineup=C.specials.length>2?h('section',{class:'pub-wrap rv',style:'padding-top:8px'},
    h('div',{class:'pub-h'},h('h3',null,'Weekly Lineup'),h('p',null,'Plan your week around these.')),
    h('div',{class:'panel'},h('h4',null,'Every Week at '+C.name),
        C.specials.slice(0,7).map(s=>{ const di=dayOf(s.when); return h('div',{class:'ev'},h('div',{class:'d'},h('b',null,di>=0?SHORT[di]:ico('star',18,'')),h('small',null,(String(s.when||'').match(/\d{1,2}(:\d{2})?\s*[ap]\.?m\.?/i)||[''])[0])),h('div',null,h('strong',null,s.title),s.detail?h('span',null,s.detail):null),di===todayIx()?h('span',{class:'now'},'TONIGHT'):null); }))):null;

  const street=(C.addr.match(/\d+\s+(.+)/)||[])[1]||'MAIN ST';
  const foot=h('footer',{class:'pub-foot',id:'p-hours'},
    h('div',null,h('h5',null,'Hours'),C.hasHours?h('div',{class:'hours'},hoursRows(C)):h('p',{class:'muted'},'Call for hours')),
    h('div',null,h('h5',null,'Find Us'),h('address',null,h('strong',{style:'color:#fff'},C.name),C.addr?[h('br'),C.addr]:null,C.city?[h('br'),C.city]:null,C.phoneTxt?[h('br'),h('a',{href:C.tel||null,style:'color:var(--gold-2);font-weight:700;text-decoration:none'},C.phoneTxt)]:null),socials(C)),
    h('div',null,h('h5',null,'Map'),mapBox(street.toUpperCase().slice(0,22),C.maps)),
    h('div',{class:'pub-legal'},h('span',null,'© '+new Date().getFullYear()+' '+C.name),h('span',null,'Site by Riverbend Web Co.')));
  return h('div',{class:'demo pub on'},nav,hh,heroEl,spot,favEl,menu,strip,lineup,storyEl,foot);
}
/* ===================== WESTERN (saloon, light) ===================== */
function stars(n,cls){ return h('span',{class:cls||'wx-stars','aria-hidden':'true'},Array.from({length:n||3},()=>ico('star',14,''))); }
function western(C){
  if(C.variant==='diner') return diner(C);
  if(C.variant==='bayou') return bayou(C);
  if(C.variant==='buz') return buz(C);
  if(C.variant==='fade') return fade(C);
  if(C.variant==='welborn') return welborn(C);
  if(C.variant==='bigbill') return bigbill(C);
  if(C.variant==='trail'&&Array.isArray(C.x.week)&&C.x.week.length) return trailhead(C);
  const G=groups(C.items,'Menu');
  const lines=sentences(C.tag).slice(0,3); const head=lines.length?lines:[C.name];
  const [heroTxt,storyTxt]=splitAbout(C.about,170);
  const range=dayRange(C.hours);
  const nextOpen=(()=>{ for(let k=1;k<=7;k++){ const ix=(todayIx()+k)%7, v=C.hours[ix]; if(v&&!/closed/i.test(v)) return [k===1?'Tomorrow':DAYS[ix],'Opens '+String(v).split(/\s*(?:-|to|–)\s*/)[0]]; } return null; })();
  const openNow=C.today&&!/closed/i.test(C.today);
  const first=C.specials[0];
  const city=C.city.split(',')[0];

  const top=first?h('div',{class:'wx-top'},stars(1),h('span',null,[first.title,first.when].filter(Boolean).join(' · ')),
    first.photos.length?h('button',{type:'button',class:'wx-toplink',onclick:()=>gallery(first.photos,first.title)},'See the '+(/rib/i.test(first.title)?'ribs':'photos')):null,stars(1)):null;
  const nav=h('header',{class:'wx-nav'},
    h('a',{class:'wx-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('w-top');}},C.logo?h('img',{src:C.logo,alt:C.name}):h('b',null,C.name)),
    h('nav',{class:'wx-links'},C.items.length?jump('w-menu','Menu'):null,C.specials.length?jump('w-events','Specials'):null,C.about?jump('w-story','Our Story'):null,C.reviews.length?jump('w-reviews','Reviews'):null,jump('w-visit','Hours & Location')),
    C.tel?h('a',{class:'wx-btn wx-red wx-sm',href:C.tel},ico('phone',16,''),'Call'):null);

  const heroEl=bg(h('section',{class:'wx-hero ph',id:'w-top'},h('div',{class:'in'},
    h('div',{class:'wx-kick'},stars(3),h('span',null,[C.cat,city].filter(Boolean).join(' · '))),
    h('h1',null,head.map((l,i)=>h('span',{class:i===head.length-1&&head.length>1?'last':null},l))),
    heroTxt?h('p',null,heroTxt):null,
    h('div',{class:'wx-acts'},
      C.tel?h('a',{class:'wx-btn wx-red',href:C.tel},ico('phone',18,''),C.phoneTxt||'Call'):null,
      C.items.length?h('button',{type:'button',class:'wx-btn wx-ghost',onclick:()=>scrollTo('w-menu')},'See the Menu'):null,
      C.maps?h('a',{class:'wx-btn wx-ghost',href:C.maps,target:'_blank',rel:'noopener'},ico('map',18,''),'Directions'):null),
    C.reviews.length?heroReview(C):null)),
    C.hero,C.variant==='trail'?'linear-gradient(90deg,rgba(31,46,34,.86) 0%,rgba(31,46,34,.55) 42%,rgba(31,46,34,0) 78%),linear-gradient(0deg,rgba(181,82,27,.18),rgba(0,0,0,0) 40%)':C.variant==='ranch'?'linear-gradient(0deg,rgba(24,18,14,.94) 0%,rgba(24,18,14,.62) 50%,rgba(24,18,14,.3) 100%)':C.variant==='americana'?'linear-gradient(90deg,'+rgba(C.navy,.94)+' 0%,rgba(30,24,20,.78) 50%,rgba(30,24,20,.35) 100%)':'linear-gradient(90deg,'+rgba(C.navy,.92)+' 0%,rgba(36,26,20,.78) 46%,rgba(36,26,20,.32) 100%),radial-gradient(circle at 78% 30%,rgba(217,160,100,.14),rgba(0,0,0,0) 55%)');

  const head2=(id,kick,title,sub)=>h('div',{class:'wx-h'},h('div',{class:'wx-orn'},h('i'),stars(3),h('i')),kick?h('small',null,kick):null,h('h2',null,title),sub?h('p',null,sub):null);

  const spot=C.specials.length?h('section',{class:'wx-sec rv',id:'w-events'},head2('w-events','This week',(C.specials.length>1?'Specials & Events':C.specials[0].title)),
    h('div',{class:'wx-specials'},C.specials.slice(0,4).map(s=>{ const di=dayOf(s.when); return h('article',{class:'wx-sp'},
      h('div',{class:'wx-stamp'},h('b',null,di>=0?SHORT[di]:ico('star',20,'')),h('small',null,s.when||'Special')),
      h('div',null,h('h3',null,s.title),s.detail?h('p',null,s.detail):null,
        s.photos.length?h('button',{type:'button',class:'wx-btn wx-line wx-sm wx-book',onclick:()=>gallery(s.photos,s.title)},ico('star',14,''),'See the '+(/rib/i.test(s.title)?'ribs':'photos')):null,
        (C.tel&&/private|party|parties|event|book|reserv|rent|catering/i.test(s.title+' '+(s.when||'')))?h('a',{class:'wx-btn wx-red wx-sm wx-book',href:C.tel},ico('phone',16,''),'Call to book: '+C.phoneTxt):null)); }))):null;

  const favs=pickFavs(C);
  const favEl=favs.length===3?h('section',{class:'wx-sec rv wx-favsec',id:'w-favs'},
    C.items.length?h('button',{type:'button',class:'wx-jump',onclick:()=>scrollTo('w-menu')},'Full menu',h('span',{'aria-hidden':'true'},'↓')):null,
    head2('','Off the menu','House Favorites','What regulars order.'),
    h('div',{class:'wx-favs'},favs.map((i,ix)=>h('article',{class:'wx-fav'},
      bg(h('div',{class:'ph'},i.price?h('span',{class:'wx-pr'},i.price):null),C.itemPic(i)||C.venue(ix)),
      h('div',{class:'b'},i.group&&i.group!=='Menu'?h('small',null,i.group):null,h('h3',null,i.name),h('p',null,heat(short(i.desc,220)))))))):null;

  const revEl=C.reviews.length?h('section',{class:'wx-sec wx-soft rv',id:'w-reviews'},head2('','What guests say','Reviews',C.reviewsSource||null),
    h('div',{class:'wx-revs'},C.reviews.map((r,ix)=>h('figure',{class:'wx-rev'+(ix>=6?' more':'')},h('div',{class:'st','aria-label':(r.stars||5)+' stars'},stars(r.stars||5)),h('blockquote',null,'“'+r.text+'”'),h('figcaption',null,r.name)))),
    h('div',{class:'wx-acts wx-center'},C.reviews.length>6?h('button',{type:'button',class:'wx-btn wx-line wx-sm',onclick:e=>{ document.querySelectorAll('.wx-rev.more').forEach(x=>x.classList.remove('more')); e.currentTarget.remove(); }},'Show more reviews'):null,
      C.reviewLink?h('a',{class:'wx-btn wx-line wx-sm',href:C.reviewLink,target:'_blank',rel:'noopener'},'See them on Google'):null)):null;

  let menu=null;
  if(C.items.length){
    const photo=h('div',{class:'wx-mphoto ph'},h('span'));
    const list=h('div',{class:'wx-mlist'});
    const show=(k,ix)=>{ const its=G.map[k]; bg(photo,C.groupPic(k,its)||C.venue(ix),'linear-gradient(0deg,rgba(40,24,14,.8) 0%,rgba(0,0,0,0) 50%)'); photo.firstChild.textContent=k!=='Menu'?k:C.name;
      list.replaceChildren(...its.map(i=>h('div',{class:'wx-mi'},h('div',{class:'t'},h('b',null,i.name),h('i'),i.price?h('span',null,i.price):null),i.desc?h('p',null,heat(i.desc)):null))); };
    const tabs=G.names.length>1?h('div',{class:'wx-tabs',role:'tablist'},G.names.slice(0,8).map((k,ix)=>{ const b=h('button',{type:'button',class:ix?null:'on'},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k,ix); }); return b; })):null;
    show(G.names[0],0);
    menu=h('section',{class:'wx-sec wx-soft rv',id:'w-menu'},head2('','Food & drinks','The Menu',openNow?'Kitchen and bar open today '+C.today:null),tabs,h('div',{class:'wx-mgrid'},photo,list));
  }

  const nStrip=C.variant==='trail'?8:4;
  const strip=C.own.length>=2?h('div',{class:'wx-strip rv'},C.own.slice(0,nStrip).map((u,ix)=>bg(h('button',{type:'button',class:'ph','aria-label':'Open photo gallery',onclick:()=>gallery(C.own,'Inside '+C.name,ix)}),u)),
    C.own.length>nStrip?h('button',{type:'button',class:'wx-more',onclick:()=>gallery(C.own,'Inside '+C.name,nStrip)},'See all '+C.own.length+' photos'):null):null;

  const storyEl=C.about?h('section',{class:'wx-band rv',id:'w-story'},h('div',{class:'wx-story'},
    bg(h('div',{class:'ph'}),C.storyPic||C.own[4]||C.own[0]||C.venue(1)),
    h('div',{class:'b'},h('div',{class:'wx-kick'},stars(3),h('span',null,'Our Story')),h('h2',null,'Welcome to '+C.name),h('p',null,storyTxt||C.about),
      h('div',{class:'wx-acts'},C.tel?h('a',{class:'wx-btn wx-red',href:C.tel},ico('phone',18,''),C.phoneTxt):null,C.email?h('a',{class:'wx-btn wx-ghost',href:'mailto:'+C.email},'Email us'):null)))):null;

  const street=(C.addr.match(/\d+\s+(.+)/)||[])[1]||'MAIN ST';
  const visit=h('section',{class:'wx-sec rv',id:'w-visit'},head2('','Come on in','Hours & Location'),
    h('div',{class:'wx-visit'},
      h('div',{class:'wx-card'},h('h3',null,'Hours'),C.hasHours?h('div',{class:'wx-hours'},DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,C.hours[i]||'Closed')))):h('p',null,'Call for hours')),
      h('div',{class:'wx-card'},h('h3',null,'Find Us'),h('address',null,h('b',null,C.name),C.addr?[h('br'),C.addr]:null,C.city?[h('br'),C.city]:null),
        h('div',{class:'wx-acts'},C.tel?h('a',{class:'wx-btn wx-red wx-sm',href:C.tel},ico('phone',16,''),C.phoneTxt):null,C.maps?h('a',{class:'wx-btn wx-line wx-sm',href:C.maps,target:'_blank',rel:'noopener'},ico('map',16,''),'Directions'):null),
        socials(C)),
      h('div',{class:'wx-card wx-map'},mapBox(street.toUpperCase().slice(0,22),C.maps))));

  const foot=h('footer',{class:'wx-foot'},h('div',{class:'in'},
    C.logo?h('img',{src:C.logo,alt:C.name}):h('b',null,C.name),
    h('span',null,'© '+new Date().getFullYear()+' '+C.name+(C.addr?' · '+[C.addr,C.city].filter(Boolean).join(', '):'')),
    h('span',null,'Site by Riverbend Web Co.')));
  if(C.variant==='trail'&&menu) menu.append(utvArt());
  const trail=C.variant==='trail'&&Array.isArray(C.x.week)&&C.x.week.length;
  const page=trail?h('div',{class:'demo western on'},top,nav,heroEl,trailWeek(C),trailFeature(C),favEl,menu,trailRide(C),strip,storyEl,revEl,visit,foot)
    :h('div',{class:'demo western on'},top,nav,heroEl,favEl,menu,spot,strip,storyEl,revEl,visit,foot);
  page.style.setProperty('--wn',C.navy); page.style.setProperty('--wr',C.red);
  if(/^[a-z]{3,20}$/.test(C.variant||'')) page.classList.add('v-'+C.variant);
  Object.keys(C.bg).forEach(k=>{ if(/^[a-z]{2,12}$/.test(k)&&okUrl(C.bg[k])) page.style.setProperty('--bg-'+k,cssUrl(C.bg[k])); });
  return page;
}
/* ===================== TRAIL (outdoorsy variant of western) ===================== */
/* Day-by-day specials slideshow: big words, a photo per day, opens on today's special */
function trailWeek(C){
  const days=C.x.week.filter(w=>w&&typeof w==='object'&&w.title).slice(0,8);
  const ix0=(()=>{ for(let k=0;k<7;k++){ const d=(todayIx()+k)%7; const f=days.findIndex(w=>dayOf(w.day)===d); if(f>=0) return f; } return 0; })();
  let i=ix0, timer=null;
  const slide=h('div',{class:'tw-slide'});
  const tabs=h('div',{class:'tw-tabs',role:'tablist'});
  const paint=()=>{ const w=days[i], di=dayOf(w.day);
    slide.replaceChildren(bg(h('div',{class:'tw-pic ph'},h('span',null,String(w.day||'').slice(0,3).toUpperCase())),okUrl(w.photo)||C.venue(i)),h('div',{class:'tw-in'},
      h('div',{class:'tw-day'},String(w.day||'').toUpperCase(),di===todayIx()?h('em',null,'Today'):null),
      h('h3',null,w.title),
      w.time?h('div',{class:'tw-time'},ico('star',16,''),w.time):null,
      w.detail?h('p',null,w.detail):null,
      w.note?h('small',null,w.note):null,
      C.tel?h('a',{class:'wx-btn wx-red wx-sm',href:C.tel},ico('phone',16,''),'Call ahead: '+C.phoneTxt):null));
    tabs.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i)); };
  days.forEach((w,k)=>tabs.append(h('button',{type:'button',onclick:()=>{ i=k; paint(); stop(); }},h('b',null,String(w.day||'').slice(0,3).toUpperCase()),h('span',null,w.short||w.title))));
  const go=d=>{ i=(i+d+days.length)%days.length; paint(); };
  const stop=()=>{ if(timer){ clearInterval(timer); timer=null; } };
  paint();
  if(days.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches) timer=setInterval(()=>go(1),6500);
  const b=C.x.banner&&typeof C.x.banner==='object'&&C.x.banner.title?C.x.banner:null;
  return h('section',{class:'tw rv',id:'w-events'},
    h('div',{class:'tw-head'},h('small',null,'Every day is a reason to ride in'),h('h2',null,'Weekly Specials')),
    h('div',{class:'tw-stage'},slide,
      days.length>1?h('button',{type:'button',class:'tw-arrow l','aria-label':'Previous special',onclick:()=>{go(-1);stop();}},'‹'):null,
      days.length>1?h('button',{type:'button',class:'tw-arrow r','aria-label':'Next special',onclick:()=>{go(1);stop();}},'›'):null),
    tabs,
    b?h('div',{class:'tw-banner'},h('b',null,b.title),b.detail?h('span',null,b.detail):null):null);
}
/* Signature burger feature with how-the-contest-works steps */
function trailFeature(C){
  const f=C.x.feature&&typeof C.x.feature==='object'&&C.x.feature.title?C.x.feature:null; if(!f) return null;
  const steps=Array.isArray(f.steps)?f.steps.filter(x=>typeof x==='string').slice(0,8):[];
  return h('section',{class:'tf rv',id:'w-feature'},
    h('div',{class:'tf-top'},
      bg(h('div',{class:'tf-pic ph'},f.badge?h('span',null,f.badge):null),okUrl(f.photo)||C.hero),
      h('div',{class:'tf-b'},f.kick?h('small',null,f.kick):null,h('h2',null,f.title),f.desc?h('p',{class:'tf-q'},'“'+f.desc+'”'):null,
        f.source?h('div',{class:'tf-src'},f.source):null,
        h('div',{class:'wx-acts'},C.tel?h('a',{class:'wx-btn wx-red',href:C.tel},ico('phone',18,''),'Order: '+C.phoneTxt):null))),
    steps.length?h('div',{class:'tf-how'},h('h3',null,f.howTitle||'How it works'),f.howSub?h('p',{class:'tf-sub'},f.howSub):null,
      h('ol',null,steps.map((t,k)=>h('li',null,h('b',null,String(k+1)),h('span',null,t)))),
      f.note?h('p',{class:'tf-note'},f.note):null,
      okUrl(f.link)?h('a',{class:'wx-btn wx-line wx-sm',href:f.link,target:'_blank',rel:'noopener'},f.linkText||'Contest details'):null):null);
}
/* Trail riders band */
function trailRide(C){
  const r=C.x.ride&&typeof C.x.ride==='object'&&C.x.ride.title?C.x.ride:null; if(!r) return null;
  const pts=Array.isArray(r.points)?r.points.filter(x=>typeof x==='string').slice(0,5):[];
  return h('section',{class:'tw-ride rv',id:'w-ride'},
    bg(h('div',{class:'ph'}),okUrl(r.photo)||C.hero),
    h('div',{class:'b'},h('small',null,r.kick||'Trail riders welcome'),h('h2',null,r.title),r.text?h('p',null,r.text):null,
      pts.length?h('ul',null,pts.map(t=>h('li',null,ico('star',14,''),t))):null,
      h('div',{class:'wx-acts'},C.maps?h('a',{class:'wx-btn wx-red',href:C.maps,target:'_blank',rel:'noopener'},ico('map',18,''),'Directions'):null,
        C.items.length?h('button',{type:'button',class:'wx-btn wx-line',onclick:()=>scrollTo('w-menu')},'See the Menu'):null)));
}
/* Hand-drawn side-view UTV with a dust trail, tucked in the menu corner */
const UTV='<svg viewBox="0 0 260 140" aria-hidden="true"><g fill="#C9B79A" opacity=".55"><circle cx="18" cy="112" r="12"/><circle cx="36" cy="100" r="16"/><circle cx="8" cy="96" r="9"/><circle cx="52" cy="116" r="10"/></g><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M92 74 L104 30 L176 30 L196 70"/><path d="M128 30 L122 72"/></g><path d="M64 78 Q66 70 76 70 L206 70 Q222 70 228 84 L232 96 L60 96 Z" fill="currentColor"/><path d="M196 70 L214 52 L226 56 L214 72 Z" fill="currentColor"/><rect x="150" y="78" width="40" height="8" rx="3" fill="#fff" opacity=".35"/><g><circle cx="94" cy="102" r="26" fill="#23201C"/><circle cx="94" cy="102" r="11" fill="#9AA59A"/><circle cx="202" cy="102" r="26" fill="#23201C"/><circle cx="202" cy="102" r="11" fill="#9AA59A"/></g><g stroke="#23201C" stroke-width="4" stroke-dasharray="4 6"><circle cx="94" cy="102" r="28" fill="none"/><circle cx="202" cy="102" r="28" fill="none"/></g><path d="M8 132 H252" stroke="#C9B79A" stroke-width="3" stroke-dasharray="10 8" stroke-linecap="round"/></svg>';
function utvArt(){ const d=h('div',{class:'tw-utv'}); d.innerHTML=UTV; return d; }
/* ===================== TRAILHEAD (own layout for trail demos) ===================== */
function trailhead(C){
  const G=groups(C.items,'Menu');
  const [heroTxt,storyTxt]=splitAbout(C.about,170);
  const openNow=C.today&&!/closed/i.test(C.today);
  const city=C.city.split(',')[0];
  const ride=C.x.ride&&typeof C.x.ride==='object'?C.x.ride:{};
  const pts=Array.isArray(ride.points)?ride.points.filter(x=>typeof x==='string').slice(0,5):[];
  const first=C.specials[0];
  const sec=(id,cls,...k)=>h('section',{class:'hl-sec rv '+(cls||''),id},...k);
  let secN=0;
  const head=(kick,title,sub)=>{ secN++; return h('div',{class:'hl-head'},h('span',{class:'hl-num'},String(secN).padStart(2,'0')),h('div',null,kick?h('small',null,kick):null,h('h2',null,title),sub?h('p',null,sub):null)); };

  const top=first?h('div',{class:'hl-ann'},h('span',null,first.title),first.when?h('b',null,first.when):null):null;
  const links=[['w-top','Trailhead'],['w-events','Specials'],C.x.feature?['w-feature',(C.x.feature.nav||'Trail Boss')]:null,C.items.length?['w-menu','Menu']:null,C.own.length>=3?['w-gal','Photos']:null,['w-camp','Our Story'],C.reviews.length?['w-reviews','Reviews']:null,['w-visit','Find Us']].filter(Boolean);
  const stopBtns=[];
  const side=h('aside',{class:'hl-side'},
    h('a',{class:'hl-side-logo',href:'#',onclick:e=>{e.preventDefault();scrollTo('w-top');}},C.logo?h('img',{src:C.logo,alt:C.name}):h('b',null,C.name)),
    h('div',{class:'hl-side-lbl'},'Trail map'),
    h('nav',{class:'hl-stops'},links.map(([id,l])=>{ const bt=h('button',{type:'button','data-id':id,onclick:()=>scrollTo(id)},h('i'),l); stopBtns.push(bt); return bt; })),
    h('div',{class:'hl-side-foot'},
      C.today?h('div',{class:'hl-side-today'},h('small',null,'Today'),h('b',null,openNow?C.today:'Closed')):null,
      C.tel?h('a',{class:'hl-btn hl-rust',href:C.tel},ico('phone',16,''),C.phoneTxt):null));
  const nav=h('header',{class:'hl-nav'},h('div',{class:'hl-nav-in'},
    h('a',{class:'hl-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('w-top');}},C.logo?h('img',{src:C.logo,alt:C.name}):h('b',null,C.name)),
    C.tel?h('a',{class:'hl-btn hl-rust hl-sm',href:C.tel},ico('phone',16,''),'Call'):null),
    h('nav',{class:'hl-mstops'},links.slice(1).map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));

  const rv=C.reviews[0];
  const hero=bg(h('section',{class:'hl-hero ph',id:'w-top'},
      h('span',{class:'hl-pin'},ico('pin',16,''),[city,(C.city.split(',')[1]||'').trim()].filter(Boolean).join(', ')),
      h('div',{class:'hl-hero-t'},
        h('div',{class:'hl-kick'},[C.cat,city].filter(Boolean).join(' / ')),
        h('h1',null,C.name),
        h('p',{class:'hl-slogan'},C.tag),
        heroTxt?h('p',null,heroTxt):null,
        h('div',{class:'hl-acts'},C.tel?h('a',{class:'hl-btn hl-rust',href:C.tel},ico('phone',18,''),C.phoneTxt):null,
          C.items.length?h('button',{type:'button',class:'hl-btn hl-line-w',onclick:()=>scrollTo('w-menu')},'See the menu'):null)),
      rv?heroRevRotate(C):null),
    C.hero,'linear-gradient(0deg,rgba(8,10,10,.92) 0%,rgba(8,10,10,.55) 45%,rgba(8,10,10,.12) 100%)');
  const strip=h('div',{class:'hl-strip'},
    h('div',null,h('small',null,'Today'),h('b',null,C.today?(openNow?'Open '+C.today:'Closed today'):'Call for hours')),
    (C.addr||C.city)?h('div',null,h('small',null,'Find us'),h('b',null,[C.addr,city].filter(Boolean).join(', '))):null,
    pts[0]?h('div',null,h('small',null,'Ride in'),h('b',null,pts[0])):null,
    C.phoneTxt?h('div',null,h('small',null,'Call'),h('b',null,C.phoneTxt)):null);

  /* weekly specials: day rail on the left, big stage on the right */
  const days=C.x.week.filter(w=>w&&typeof w==='object'&&w.title).slice(0,8);
  let wi=(()=>{ for(let k=0;k<7;k++){ const d=(todayIx()+k)%7; const f=days.findIndex(w=>dayOf(w.day)===d); if(f>=0) return f; } return 0; })(), timer=null;
  const stage=h('div',{class:'hl-stage'}), rail=h('div',{class:'hl-rail',role:'tablist'});
  const stop=()=>{ if(timer){clearInterval(timer);timer=null;} };
  const paint=()=>{ const w=days[wi], di=dayOf(w.day);
    stage.replaceChildren(
      bg(h('div',{class:'hl-stage-p ph'},h('b',null,String(w.day||'').toUpperCase()),di===todayIx()?h('em',null,'Today'):null),okUrl(w.photo)||C.venue(wi)),
      h('div',{class:'hl-stage-t'},h('h3',null,w.title),w.time?h('div',{class:'hl-time'},ico('i-clock',16,''),w.time):null,
        w.detail?h('p',null,w.detail):null,w.note?h('small',null,w.note):null,
        h('div',{class:'hl-acts'},C.tel?h('a',{class:'hl-btn hl-rust hl-sm',href:C.tel},ico('phone',16,''),'Call ahead'):null,
          days.length>1?h('button',{type:'button',class:'hl-btn hl-line hl-sm',onclick:()=>{wi=(wi+1)%days.length;paint();stop();}},'Next special'):null)));
    rail.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===wi)); };
  days.forEach((w,k)=>rail.append(h('button',{type:'button',onclick:()=>{wi=k;paint();stop();}},h('b',null,String(w.day||'').slice(0,3).toUpperCase()),h('span',null,w.short||w.title),w.time?h('small',null,w.time):null)));
  paint();
  if(days.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches) timer=setInterval(()=>{wi=(wi+1)%days.length;paint();},7000);
  const b=C.x.banner&&typeof C.x.banner==='object'&&C.x.banner.title?C.x.banner:null;
  const week=sec('w-events','hl-week',head('Every day is a reason to ride in','This week at the Holler'.replace('the Holler',C.name.replace(/^The /,'the '))),
    h('div',{class:'hl-weekgrid'},rail,stage),
    b?h('div',{class:'hl-banner'},h('span',null,'Once a month'),h('b',null,b.title),b.detail?h('p',null,b.detail):null):null);

  /* signature burger: poster plus a trail of numbered steps */
  const f=C.x.feature&&typeof C.x.feature==='object'&&C.x.feature.title?C.x.feature:null;
  const steps=f&&Array.isArray(f.steps)?f.steps.filter(x=>typeof x==='string').slice(0,8):[];
  const boss=f?sec('w-feature','hl-boss',
    h('div',{class:'hl-poster'},
      h('div',{class:'hl-poster-t'},f.badge?h('span',{class:'hl-tag'},f.badge):null,f.kick?h('small',null,f.kick):null,h('h2',null,f.title),
        f.desc?h('p',null,f.desc):null,f.source?h('em',null,f.source):null,
        C.tel?h('a',{class:'hl-btn hl-rust',href:C.tel},ico('phone',18,''),'Order: '+C.phoneTxt):null),
      bg(h('div',{class:'hl-poster-p ph'}),okUrl(f.photo)||C.hero)),
    steps.length?h('div',{class:'hl-steps'},h('h3',null,f.howTitle||'How it works'),f.howSub?h('p',null,f.howSub):null,
      h('ol',null,steps.map((t,k)=>h('li',null,h('b',null,String(k+1)),h('span',null,t)))),
      h('div',{class:'hl-acts'},f.note?h('p',{class:'hl-note'},f.note):null,okUrl(f.link)?h('a',{class:'hl-btn hl-line hl-sm',href:f.link,target:'_blank',rel:'noopener'},f.linkText||'Contest rules'):null)):null):null;

  /* menu: category chips, rider picks, then a two-column board */
  let menu=null;
  if(C.items.length){
    const board=h('div',{class:'hl-board2'});
    const show=k=>{ board.replaceChildren(...G.map[k].map(i=>h('div',{class:'hl-mi'+(i.photo?' has':'')},
      i.photo?bg(h('div',{class:'hl-mi-p ph'}),i.photo):null,
      h('div',{class:'hl-mi-t'},h('div',{class:'r'},h('b',null,i.name),i.price?h('span',null,i.price):null),i.desc?h('p',null,heat(i.desc)):null)))); };
    const chips=h('div',{class:'hl-chips'},G.names.slice(0,8).map((k,ix)=>{ const bt=h('button',{type:'button',class:ix?null:'on'},k); bt.addEventListener('click',()=>{ chips.querySelectorAll('button').forEach(x=>x.classList.remove('on')); bt.classList.add('on'); show(k); }); return bt; }));
    show(G.names[0]);
    const picks=pickFavs(C);
    menu=sec('w-menu','hl-menu',utvArt(),head('Food and drinks','The Menu',openNow?'Kitchen and bar open today '+C.today:null),
      picks.length?h('div',{class:'hl-picks'},h('small',null,'Rider picks'),picks.map((i,ix)=>h('article',null,bg(h('div',{class:'ph'}),C.itemPic(i)||C.venue(ix)),h('div',null,h('b',null,i.name),i.group&&i.group!=='Menu'?h('span',null,i.group):null)))):null,
      chips,board);
  }

  /* photo mosaic */
  const gal=C.own.length>=3?sec('w-gal','hl-gal',head(C.x.galKick||'Straight from the Holler','Photos'),
    h('div',{class:'hl-mosaic'},C.own.slice(0,8).map((u,ix)=>bg(h('button',{type:'button',class:'ph','aria-label':'Open photo gallery',onclick:()=>gallery(C.own,'Photos from '+C.name,ix)}),u)),
      C.own.length>8?h('button',{type:'button',class:'hl-all',onclick:()=>gallery(C.own,'Photos from '+C.name,8)},'See all '+C.own.length+' photos'):null)):null;

  /* story and trail riders side by side */
  const camp=sec('w-camp','hl-camp',
    h('div',{class:'hl-story'},bg(h('div',{class:'ph'}),C.storyPic||C.own[0]||C.hero),
      h('div',{class:'b'},h('small',null,'Our story'),h('h2',null,'Welcome to '+C.name),h('p',null,storyTxt||C.about),
        C.tel?h('a',{class:'hl-btn hl-rust hl-sm',href:C.tel},ico('phone',16,''),C.phoneTxt):null)),
    ride.title?h('div',{class:'hl-ride'},bg(h('div',{class:'ph'}),okUrl(ride.photo)||C.hero),
      h('div',{class:'b'},h('small',null,ride.kick||'Trail riders welcome'),h('h2',null,ride.title),ride.text?h('p',null,ride.text):null,
        pts.length?h('ul',null,pts.map(t=>h('li',null,ico('check',14,''),t))):null,
        C.maps?h('a',{class:'hl-btn hl-line-w hl-sm',href:C.maps,target:'_blank',rel:'noopener'},ico('map',16,''),'Directions'):null)):null);

  /* reviews as a swipeable row */
  const revs=C.reviews.length?sec('w-reviews','hl-revs',
    h('div',{class:'hl-revs-h'},head('What riders and regulars say','Reviews'),C.reviewsSource?h('div',{class:'hl-score'},stars(5),h('span',null,C.reviewsSource)):null),
    h('div',{class:'hl-revrow'},C.reviews.map(r=>h('figure',null,h('i',{'aria-hidden':'true'},'“'),h('blockquote',null,r.text),h('figcaption',null,stars(r.stars||5),r.name)))),
    C.reviewLink?h('div',{class:'hl-acts hl-c'},h('a',{class:'hl-btn hl-line hl-sm',href:C.reviewLink,target:'_blank',rel:'noopener'},'Read them on Google')):null):null;

  /* trailhead info board */
  const street=(C.addr.match(/\d+\s+(.+)/)||[])[1]||'MAIN ST';
  const visit=sec('w-visit','hl-visit',head('Plan your stop','Find Us'),
    h('div',{class:'hl-vgrid'},
      h('div',{class:'hl-sign'},h('div',{class:'hl-sign-h'},'Hours'),C.hasHours?h('div',{class:'hl-hrs'},DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,C.hours[i]||'Closed')))):h('p',null,'Call for hours')),
      h('div',{class:'hl-find'},h('h3',null,C.name),h('address',null,C.addr,h('br'),C.city),
        pts.length?h('p',null,pts[0]):null,
        h('div',{class:'hl-acts'},C.tel?h('a',{class:'hl-btn hl-rust hl-sm',href:C.tel},ico('phone',16,''),C.phoneTxt):null,C.maps?h('a',{class:'hl-btn hl-line hl-sm',href:C.maps,target:'_blank',rel:'noopener'},ico('map',16,''),'Directions'):null),
        socials(C)),
      h('div',{class:'hl-map wx-map'},mapBox(street.toUpperCase().slice(0,22),C.maps))));

  const foot=h('footer',{class:'hl-foot'},h('div',{class:'in'},C.logo?h('img',{src:C.logo,alt:C.name}):h('b',null,C.name),
    h('span',null,'© '+new Date().getFullYear()+' '+C.name+(C.addr?' · '+[C.addr,C.city].filter(Boolean).join(', '):'')),h('span',null,'Site by Riverbend Web Co.')));
  const main=h('div',{class:'hl-main'},top,nav,hero,strip,week,boss,menu,gal,camp,revs,visit,foot);
  const page=h('div',{class:'demo western on v-trail hl'},side,main);
  if('IntersectionObserver' in window) setTimeout(()=>{ const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) stopBtns.forEach(b=>b.classList.toggle('on',b.dataset.id===e.target.id)); }),{rootMargin:'-45% 0px -50% 0px'}); links.forEach(([id])=>{ const el=document.getElementById(id); if(el) io.observe(el); }); },0);
  Object.keys(C.bg).forEach(k=>{ if(/^[a-z]{2,12}$/.test(k)&&okUrl(C.bg[k])) page.style.setProperty('--bg-'+k,cssUrl(C.bg[k])); });
  return page;
}
/* Trailhead hero review: cycles through every review with a fade and dots */
function heroRevRotate(C){
  const list=C.reviews.slice(0,8); let i=0, t=null;
  const q=h('blockquote',null,'“'+short(list[0].text,120)+'”'), who=h('figcaption',null,list[0].name);
  const show=k=>{ i=k; card.classList.add('fade'); setTimeout(()=>{ q.textContent='“'+short(list[i].text,120)+'”'; who.textContent=list[i].name; if(dots) dots.querySelectorAll('button').forEach((b,n)=>b.classList.toggle('on',n===i)); card.classList.remove('fade'); },350); };
  const restart=()=>{ if(t) clearInterval(t); if(list.length>1) t=setInterval(()=>show((i+1)%list.length),6000); };
  const dots=list.length>1?h('div',{class:'hl-dots'},list.map((r,k)=>h('button',{type:'button','aria-label':'Show review '+(k+1),class:k?null:'on',onclick:()=>{ show(k); restart(); }}))):null;
  const card=h('figure',{class:'hl-hero-rev'},h('div',{class:'st'},stars(5)),q,who,dots);
  restart();
  return card;
}
/* ===================== BAYOU (Fat Tuesday's: dim bar, Mardi Gras confetti, party gator) ===================== */
const BY_GATOR="<svg viewBox=\"-40 0 470 200\" aria-hidden=\"true\"><defs>  <linearGradient id=\"gb\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#5f7d3e\"/><stop offset=\".3\" stop-color=\"#40602e\"/><stop offset=\".7\" stop-color=\"#25391d\"/><stop offset=\"1\" stop-color=\"#121d0f\"/></linearGradient>  <linearGradient id=\"gk\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#8aa862\"/><stop offset=\"1\" stop-color=\"#3b5a2b\"/></linearGradient>  <linearGradient id=\"gj\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#b2ab72\" stop-opacity=\"0\"/><stop offset=\".25\" stop-color=\"#b2ab72\" stop-opacity=\".5\"/><stop offset=\"1\" stop-color=\"#b2ab72\" stop-opacity=\".5\"/></linearGradient><linearGradient id=\"gl\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d6d097\" stop-opacity=\"0\"/><stop offset=\".6\" stop-color=\"#b9b27a\" stop-opacity=\".35\"/><stop offset=\"1\" stop-color=\"#a39d62\" stop-opacity=\".7\"/></linearGradient>  <radialGradient id=\"ge\" cx=\".4\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#ffe27a\"/><stop offset=\".6\" stop-color=\"#d9a21b\"/><stop offset=\"1\" stop-color=\"#8c5d0b\"/></radialGradient>  <pattern id=\"gs\" width=\"8\" height=\"6\" patternUnits=\"userSpaceOnUse\"><path d=\"M0 6 Q4 .6 8 6\" fill=\"none\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".55\"/><path d=\"M-4 3 Q0 -2 4 3\" fill=\"none\" stroke=\"#0f1a0b\" stroke-width=\".5\" opacity=\".3\"/></pattern>  <clipPath id=\"gc\"><path d=\"M10 134 C30 128 56 110 94 97 C130 89 170 86 205 88 C232 90 252 95 270 99 C300 103 340 104 378 106 C396 107 411 112 412 119 C412 127 405 133 392 133 C352 136 312 137 280 141 C254 145 238 155 205 155 C160 155 120 152 90 149 C60 146 30 141 10 134Z\"/></clipPath>  <filter id=\"gsh\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"140%\"><feGaussianBlur stdDeviation=\"4\"/></filter></defs>  <ellipse cx=\"190\" cy=\"172\" rx=\"215\" ry=\"9\" fill=\"#000\" opacity=\".5\" filter=\"url(#gsh)\"/>  <!-- legs -->  <path d=\"M84 146 C80 154 74 158 64 160 L60 164 L68 166 L66 170 L78 169 L86 166 L98 163 C100 156 102 150 104 145Z\" fill=\"#25391d\" stroke=\"#0f1a0b\" stroke-width=\"1.300\" stroke-linejoin=\"round\"/>  <path d=\"M64 160 l-6 4 M69 165 l-5 5 M78 168 l-1 6\" stroke=\"#e3dcc0\" stroke-width=\"1.500\" stroke-linecap=\"round\"/>  <path d=\"M206 150 C202 158 196 162 186 164 L182 168 L190 170 L188 174 L200 173 L208 170 L222 167 C224 160 226 154 228 148Z\" fill=\"#2c4522\" stroke=\"#0f1a0b\" stroke-width=\"1.300\" stroke-linejoin=\"round\"/>  <path d=\"M186 164 l-6 4 M191 169 l-5 5 M200 172 l-1 6\" stroke=\"#e3dcc0\" stroke-width=\"1.500\" stroke-linecap=\"round\"/>  <!-- tail -->  <path d=\"M14 133 C-4 138 -22 146 -38 160 C-24 156 -6 152 14 144Z\" fill=\"#25391d\" stroke=\"#0f1a0b\" stroke-width=\"1.200\" stroke-linejoin=\"round\"/>  <!-- body -->  <path d=\"M10 134 C30 128 56 110 94 97 C130 89 170 86 205 88 C232 90 252 95 270 99 C300 103 340 104 378 106 C396 107 411 112 412 119 C412 127 405 133 392 133 C352 136 312 137 280 141 C254 145 238 155 205 155 C160 155 120 152 90 149 C60 146 30 141 10 134Z\" fill=\"url(#gb)\" stroke=\"#0f1a0b\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/>  <g clip-path=\"url(#gc)\">    <rect x=\"0\" y=\"118\" width=\"430\" height=\"42\" fill=\"url(#gl)\"/>    <rect x=\"0\" y=\"80\" width=\"430\" height=\"90\" fill=\"url(#gs)\"/>    <path d=\"M30 118 C80 100 170 92 260 99 C330 104 380 105 410 112\" fill=\"none\" stroke=\"#a9c47c\" stroke-width=\"2.4\" opacity=\".4\"/>    <path d=\"M40 124 C90 108 170 100 255 106\" fill=\"none\" stroke=\"#0f1a0b\" stroke-width=\"7\" opacity=\".12\"/>  </g>  <g><path transform=\"translate(49.0 123.1)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(59.5 117.3)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(70.0 113.7)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(80.5 110.2)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(91.0 106.7)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(101.5 104.1)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(112.0 102.5)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(122.5 100.8)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(133.0 99.1)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(143.5 97.8)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(154.0 97.4)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(164.5 96.9)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(175.0 96.4)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(185.5 96.0)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(196.0 97.1)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(206.5 98.2)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(217.0 99.2)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(227.5 100.4)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(238.0 102.1)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/><path transform=\"translate(248.5 103.8)\" d=\"M-4 1 L-2.4 -3.4 Q0 -5 2.4 -3.4 L4 1 Q0 2.8 -4 1Z\" fill=\"#2c4521\" stroke=\"#0f1a0b\" stroke-width=\".8\" opacity=\".85\"/></g><g><g transform=\"translate(44.0 118.4) rotate(-29.1)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(54.5 112.6) rotate(-29.1)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(65.0 107.8) rotate(-18.4)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(75.5 104.3) rotate(-18.4)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(86.0 100.8) rotate(-18.4)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(96.5 97.4) rotate(-13.2)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(107.0 95.8) rotate(-9.0)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(117.5 94.1) rotate(-9.0)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(128.0 92.4) rotate(-9.0)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(138.5 90.7) rotate(-7.0)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(149.0 90.1) rotate(-2.5)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(159.5 89.6) rotate(-2.5)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(170.0 89.2) rotate(-2.5)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(180.5 88.7) rotate(-2.5)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(191.0 89.1) rotate(5.7)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(201.5 90.2) rotate(5.7)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(212.0 91.2) rotate(5.7)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(222.5 92.3) rotate(6.4)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(233.0 93.8) rotate(9.2)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(243.5 95.5) rotate(9.2)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g><g transform=\"translate(254.0 97.2) rotate(9.2)\"><path d=\"M-4.6 1.2 L-2.6 -4.2 Q0 -6.2 2.6 -4.2 L4.6 1.2 Q0 3.2 -4.6 1.2Z\" fill=\"url(#gk)\" stroke=\"#0f1a0b\" stroke-width=\".9\"/><path d=\"M0 -4.6 L0 1.4\" stroke=\"#0f1a0b\" stroke-width=\".7\" opacity=\".6\"/></g></g>  <!-- lower jaw -->  <path d=\"M283 118 C300 123 340 123.500 405 124.500 L405 128 C411 126 412 122 412 119 C412 127 405 133 392 133 C352 136 312 137 280 141 C282 132 283 124 283 118Z\" fill=\"url(#gj)\"/>  <!-- mouth -->  <path d=\"M283 116 C300 121 340 121.600 405 122.400\" fill=\"none\" stroke=\"#0e1409\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>  <g><path d=\"M298.4 121.0 L300.0 126.8 L301.6 121.0Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M306.0 121.1 L307.6 124.3 L309.2 121.1Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M313.6 121.2 L315.2 124.4 L316.8 121.2Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M321.2 121.3 L322.8 126.3 L324.4 121.3Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M328.8 121.4 L330.4 124.6 L332.0 121.4Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M336.4 121.5 L338.0 125.5 L339.6 121.5Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M344.0 121.5 L345.6 126.5 L347.2 121.5Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M351.6 121.6 L353.2 124.8 L354.8 121.6Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M359.2 121.7 L360.8 124.9 L362.4 121.7Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M366.8 121.8 L368.4 126.8 L370.0 121.8Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M374.4 121.9 L376.0 125.9 L377.6 121.9Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M382.0 122.0 L383.6 125.2 L385.2 122.0Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M389.6 122.1 L391.2 127.1 L392.8 122.1Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/><path d=\"M397.2 122.2 L398.8 125.4 L400.4 122.2Z\" fill=\"#f1ead2\" stroke=\"#8d8564\" stroke-width=\".35\"/></g><g><path d=\"M302.4 122.2 L303.8 119.6 L305.2 122.2Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M310.0 122.3 L311.4 118.3 L312.8 122.3Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M317.6 122.4 L319.0 119.8 L320.4 122.4Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M325.2 122.5 L326.6 119.9 L328.0 122.5Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M332.8 122.6 L334.2 120.0 L335.6 122.6Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M340.4 122.7 L341.8 118.7 L343.2 122.7Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M348.0 122.7 L349.4 120.1 L350.8 122.7Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M355.6 122.8 L357.0 120.2 L358.4 122.8Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M363.2 122.9 L364.6 120.3 L366.0 122.9Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M370.8 123.0 L372.2 119.0 L373.6 123.0Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M378.4 123.1 L379.8 120.5 L381.2 123.1Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M386.0 123.2 L387.4 120.6 L388.8 123.2Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M393.6 123.3 L395.0 120.7 L396.4 123.3Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/><path d=\"M401.2 123.4 L402.6 119.4 L404.0 123.4Z\" fill=\"#e8e0c4\" stroke=\"#8d8564\" stroke-width=\".3\"/></g>  <!-- nostril bump -->  <ellipse cx=\"400\" cy=\"108.500\" rx=\"6.500\" ry=\"4.200\" fill=\"#35542a\" stroke=\"#0f1a0b\" stroke-width=\"1.100\"/><ellipse cx=\"401\" cy=\"108\" rx=\"2.200\" ry=\"1.300\" fill=\"#0b1007\"/>  <!-- eye ridge and eye -->  <path d=\"M268 100 C272 88 292 86 300 98 C292 96 280 97 268 100Z\" fill=\"#40603101\" />  <ellipse cx=\"285\" cy=\"95.500\" rx=\"14\" ry=\"8.200\" fill=\"#3a5a2b\" stroke=\"#0f1a0b\" stroke-width=\"1.300\"/>  <ellipse cx=\"285\" cy=\"94.800\" rx=\"8.600\" ry=\"5.600\" fill=\"url(#ge)\" stroke=\"#0f1a0b\" stroke-width=\"1\"/>  <ellipse cx=\"285.500\" cy=\"94.800\" rx=\"1.700\" ry=\"5.100\" fill=\"#050703\"/>  <ellipse cx=\"282.500\" cy=\"92.300\" rx=\"2.200\" ry=\"1.300\" fill=\"#fff\" opacity=\".85\"/>  <path d=\"M276 92 Q285 86 294 92\" fill=\"none\" stroke=\"#0f1a0b\" stroke-width=\"1.600\" stroke-linecap=\"round\"/>  <!-- brow ridge texture -->  <path d=\"M300 99 C320 102 345 103 372 105\" fill=\"none\" stroke=\"#0f1a0b\" stroke-width=\".9\" opacity=\".5\"/>  <!-- beads -->  <path d=\"M236 93 Q262 150 252 136\" fill=\"none\" stroke=\"#120d17\" stroke-width=\"1.200\" opacity=\".0\"/>  <g><circle cx=\"233.9\" cy=\"95.4\" r=\"4.1\" fill=\"#F2C230\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"232.6\" cy=\"94.1\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"232.3\" cy=\"104.3\" r=\"4.1\" fill=\"#9B4FCF\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"231.0\" cy=\"103.0\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"231.7\" cy=\"113.4\" r=\"4.1\" fill=\"#3DBB5A\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"230.4\" cy=\"112.1\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"232.5\" cy=\"122.6\" r=\"4.1\" fill=\"#F2C230\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"231.2\" cy=\"121.3\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"235.9\" cy=\"130.9\" r=\"4.1\" fill=\"#9B4FCF\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"234.6\" cy=\"129.6\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"242.8\" cy=\"137.0\" r=\"4.1\" fill=\"#3DBB5A\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"241.5\" cy=\"135.7\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"251.6\" cy=\"139.3\" r=\"4.1\" fill=\"#F2C230\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"250.3\" cy=\"138.0\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"260.9\" cy=\"139.1\" r=\"4.1\" fill=\"#9B4FCF\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"259.6\" cy=\"137.8\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"270.0\" cy=\"137.5\" r=\"4.1\" fill=\"#3DBB5A\" stroke=\"#120d17\" stroke-width=\".9\"/><circle cx=\"268.7\" cy=\"136.2\" r=\"1.2\" fill=\"#fff\" opacity=\".7\"/></g>  </svg>";
/* static SVG confetti: no motion, and it hugs the edges of its box so it never sits behind text */
function byConfetti(n,band,op){
  const d=h('div',{class:'by-confetti','aria-hidden':'true'}); let seed=n*7919+13; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const cols=['#F2C230','#9B4FCF','#3DBB5A','#F2C230','#E8E2F0']; let g='';
  for(let i=0;i<n;i++){ const x=rnd()*100, y=rnd()*100, c=cols[i%cols.length], r=Math.round(rnd()*360);
    if(x>band&&x<100-band&&y>band&&y<100-band){ i--; continue; }
    if(i%3===0) g+='<circle cx="'+x.toFixed(1)+'%" cy="'+y.toFixed(1)+'%" r="'+(2.2+rnd()*1.6).toFixed(1)+'" fill="'+c+'"/>';
    else if(i%3===1) g+='<rect x="'+x.toFixed(1)+'%" y="'+y.toFixed(1)+'%" width="7" height="11" rx="1.5" fill="'+c+'" style="transform:rotate('+r+'deg);transform-box:fill-box;transform-origin:center"/>';
    else g+='<rect x="'+x.toFixed(1)+'%" y="'+y.toFixed(1)+'%" width="3" height="17" rx="1.5" fill="'+c+'" style="transform:rotate('+r+'deg);transform-box:fill-box;transform-origin:center"/>'; }
  d.innerHTML='<svg width="100%" height="100%" aria-hidden="true" opacity="'+(op||.9)+'">'+g+'</svg>'; return d; }
/* gold fleur-de-lis ornament for section headings */
const BY_FLEUR='<svg viewBox="0 0 120 28" aria-hidden="true"><defs><linearGradient id="fl1" x1="0" x2="1"><stop offset="0" stop-color="#F2C230" stop-opacity="0"/><stop offset="1" stop-color="#F2C230" stop-opacity=".85"/></linearGradient><linearGradient id="fl2" x1="1" x2="0"><stop offset="0" stop-color="#F2C230" stop-opacity="0"/><stop offset="1" stop-color="#F2C230" stop-opacity=".85"/></linearGradient></defs>'+
 '<rect x="2" y="13.200" width="42" height="1.600" fill="url(#fl1)"/><rect x="76" y="13.200" width="42" height="1.600" fill="url(#fl2)"/>'+
 '<g fill="#F2C230" stroke="#8a6a0c" stroke-width=".6" stroke-linejoin="round"><path d="M60 1.500C64.500 6.500 65.500 12 60 20C54.500 12 55.500 6.500 60 1.500Z"/><path d="M57 14.500C51 8 43.500 9.500 44 15.500C44.500 20.500 50.500 21.500 54.500 18.500C51.500 18.500 49.500 16.500 50.500 14.500C52.500 13.500 55 13.500 57 14.500Z"/><path d="M63 14.500C69 8 76.500 9.500 76 15.500C75.500 20.500 69.500 21.500 65.500 18.500C68.500 18.500 70.500 16.500 69.500 14.500C67.500 13.500 65 13.500 63 14.500Z"/><rect x="54.500" y="19" width="11" height="2.600" rx="1.200"/><path d="M60 21.500L60 26M55.500 26.500Q60 22.500 64.500 26.500Q60 25 55.500 26.500Z"/></g></svg>';
function byOrn(){ const d=h('span',{class:'by-orn','aria-hidden':'true'}); d.innerHTML=BY_FLEUR; return d; }
function nextFatTuesday(){ const now=new Date(); for(let y=now.getFullYear();y<now.getFullYear()+3;y++){ const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),hh=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-hh-k)%7,m=Math.floor((a+11*hh+22*l)/451),mo=Math.floor((hh+l-7*m+114)/31),da=((hh+l-7*m+114)%31)+1; const easter=new Date(y,mo-1,da); const ft=new Date(easter); ft.setDate(ft.getDate()-47); ft.setHours(15,0,0,0); if(ft>now) return ft; } return null; }
/* ---- Bayou helpers: live hours, status pill, weekly specials ---- */
const BY_TZ='America/Chicago';
function byNow(){
  try{ const p=new Intl.DateTimeFormat('en-US',{timeZone:BY_TZ,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()); const g=t=>(p.find(x=>x.type===t)||{}).value;
    const d=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(g('weekday')); return {d:d<0?todayIx():d,m:(+g('hour'))*60+(+g('minute'))}; }
  catch(e){ const n=new Date(); return {d:todayIx(),m:n.getHours()*60+n.getMinutes()}; }
}
function byParse(s){
  const m=String(s||'').match(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\s*(?:-|\u2013|\u2014|to)\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?/i); if(!m) return null;
  const t=(hh,mi,ap)=>((+hh%12)+(/p/i.test(ap)?12:0))*60+(+(mi||0));
  const o=t(m[1],m[2],m[3]); let c=t(m[4],m[5],m[6]); if(c<=o) c+=1440; return {o,c};
}
function byFmt(min){ min=((min%1440)+1440)%1440; let hh=Math.floor(min/60); const mm=min%60, ap=hh>=12?'PM':'AM'; hh=hh%12||12; return hh+':'+String(mm).padStart(2,'0')+' '+ap; }
const byRange=p=>byFmt(p.o)+' – '+byFmt(p.c);
function byStatus(C){
  const n=byNow(), cur=byParse(C.hours[n.d]), prev=byParse(C.hours[(n.d+6)%7]);
  if(prev&&prev.c>1440&&n.m<prev.c-1440) return {state:'open',label:'Open now',hrs:'Until '+byFmt(prev.c)};
  if(cur&&n.m>=cur.o&&n.m<cur.c) return {state:'open',label:'Open now',hrs:'Today '+byRange(cur)};
  if(cur&&n.m<cur.o) return {state:'soon',label:'Opens today',hrs:'Today '+byRange(cur)};
  for(let k=1;k<=7;k++){ const d=(n.d+k)%7, p=byParse(C.hours[d]); if(p) return {state:'closed',label:cur?'Closed now':'Closed today',hrs:'Opens '+(k===1?'tomorrow':DAYS[d])+' '+byFmt(p.o)}; }
  return C.today&&!/closed/i.test(C.today)?{state:'open',label:'Open today',hrs:C.today}:{state:'unknown',label:'',hrs:''};
}
function byWeekly(C){
  const w=Array.isArray(C.x.weekly)?C.x.weekly:[]; if(w.length<7) return [];
  const pair=o=>({t:String((o||{}).t||''),d:String((o||{}).d||'')});
  return w.slice(0,7).map(x=>({food:pair((x||{}).food),drink:pair((x||{}).drink),strip:String((x||{}).strip||'')}));
}
function byPill(C){
  const el=h('div',{class:'by-pill'});
  const paint=()=>{ const s=byStatus(C);
    el.replaceChildren(
      s.label?h('span',{class:'st '+s.state},h('i'),h('b',null,s.label),s.hrs?h('span',{class:'hr'},s.hrs):null):null,
      (s.label&&C.addr)?h('span',{class:'sep','aria-hidden':'true'}):null,
      C.addr?h(C.maps?'a':'span',{class:'ad',href:C.maps||null,target:C.maps?'_blank':null,rel:C.maps?'noopener':null,'aria-label':C.maps?('Open '+C.addr+' in Google Maps'):null},ico('pin',14,''),C.addr):null); };
  paint(); setInterval(paint,60000); return el;
}
function byVip(){
  let mode='email';
  const input=h('input',{type:'email',id:'vip-c',name:'contact',autocomplete:'email',inputmode:'email',placeholder:'you@email.com',maxlength:'120',required:'required','aria-describedby':'vip-msg'});
  const label=h('label',{for:'vip-c'},'Email address');
  const fine=h('p',{class:'fine'},'Event updates and drink deals only. Unsubscribe any time.');
  const msg=h('p',{class:'msg',id:'vip-msg',role:'status','aria-live':'polite'});
  const consent=h('input',{type:'checkbox',id:'vip-ok',required:'required'});
  const seg=h('div',{class:'by-seg',role:'group','aria-label':'How should we reach you'});
  const mk=(k,txt)=>{ const b=h('button',{type:'button',class:k===mode?'on':null,'aria-pressed':k===mode?'true':'false',onclick:()=>set(k)},txt); b.dataset.k=k; return b; };
  seg.append(mk('email','Email'),mk('sms','Text'));
  function set(k){ mode=k; seg.querySelectorAll('button').forEach(b=>{ const on=b.dataset.k===k; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
    input.value=''; msg.textContent=''; msg.className='msg';
    if(k==='sms'){ input.type='tel'; input.setAttribute('inputmode','tel'); input.setAttribute('autocomplete','tel'); input.placeholder='563-555-0123'; label.textContent='Mobile number'; fine.textContent='By joining you agree to get recurring texts about events and drink deals. Msg and data rates may apply. Reply STOP to opt out.'; }
    else{ input.type='email'; input.setAttribute('inputmode','email'); input.setAttribute('autocomplete','email'); input.placeholder='you@email.com'; label.textContent='Email address'; fine.textContent='Event updates and drink deals only. Unsubscribe any time.'; } }
  const form=h('form',{class:'by-vip-f',novalidate:'novalidate',onsubmit:e=>{ e.preventDefault();
    const v=String(input.value||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,120);
    const ok=mode==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v):(()=>{ const d=v.replace(/\D/g,''); return d.length===10||(d.length===11&&d[0]==='1'); })();
    if(!ok){ msg.className='msg err'; msg.textContent=mode==='email'?'Please enter a valid email address.':'Please enter a 10 digit mobile number.'; input.focus(); return; }
    if(!consent.checked){ msg.className='msg err'; msg.textContent='Please check the box to join the list.'; consent.focus(); return; }
    msg.className='msg info'; msg.textContent='Preview only: this form is not connected yet, so nothing was sent. On the live site, signups go straight to the owner’s list.'; }},
    h('span',{class:'by-kick'},'How should we reach you?'),seg,
    h('div',{class:'by-fld'},label,input),
    h('label',{class:'by-chk',for:'vip-ok'},consent,h('span',null,'Yes, send me Mardi Gras updates and drink deals.')),
    fine,
    h('button',{type:'submit',class:'by-btn by-gold by-full'},'Join the VIP List'),msg);
  return form;
}
function bayou(C){
  const G=groups(C.items,'Menu');
  const name=C.name, logo=okUrl(C.x.logo);
  const sec=(id,cls,...k)=>h('section',{class:'by-sec rv '+(cls||''),id},...k);
  const head=(kick,title,sub)=>h('div',{class:'by-head'},byOrn(),h('span',{class:'by-kick'},kick),h('h2',null,title),sub?h('p',null,sub):null);
  const wk=byWeekly(C), orderUrl=okUrl(C.x.order);

  /* hero: live status pill, special strip, 50/50 button row */
  let stripEl=null;
  if(wk.length){
    const n=byNow(); let ix=n.d, tonight=true;
    if(!byParse(C.hours[n.d])){ tonight=false; for(let k=1;k<=7;k++){ const d=(n.d+k)%7; if(byParse(C.hours[d])||!C.hasHours){ ix=d; break; } } }
    else { const st=byStatus(C); tonight=st.state!=='closed'; }
    const w=wk[ix];
    if(w&&w.strip) stripEl=h('button',{type:'button',class:'by-strip',onclick:()=>scrollTo('b-drinks')},
      h('span',{class:'k'},ico('i-flame',18,''),tonight?'Tonight’s Special':DAYS[ix]+'’s Special'),h('b',null,w.strip),ico('arrow',18,''));
  }
  const hero=h('section',{class:'by-hero',id:'b-top'},
    h('div',{class:'by-bulbs t','aria-hidden':'true'}),
    h('div',{class:'by-hero-in'},
      h('div',{class:'by-hero-t'},
        h('span',{class:'by-kick'},'University Ave · Dubuque · Since the 90s'),
        byPill(C),
        logo?h('img',{class:'by-logo',src:logo,alt:name}):h('h1',null,name),
        h('h1',{class:'by-sr'},name),
        h('p',{class:'by-tag'},C.tag),
        h('div',{class:'by-hero-acts'},stripEl,
          h('div',{class:'by-row2'},
            h('button',{type:'button',class:'by-btn by-line',onclick:()=>scrollTo('b-menu')},'The Menu'),
            orderUrl?h('a',{class:'by-btn by-gold',href:orderUrl,target:'_blank',rel:'noopener'},'Order Carry Out'):(C.tel?h('a',{class:'by-btn by-gold',href:C.tel},'Call to Order'):null)))),
      h('div',{class:'by-hero-pic'},bg(h('div',{class:'ph'}),C.hero),byConfetti(34,16,.9),h('span',{class:'by-gator'})))
  );
  hero.querySelector('.by-gator').innerHTML=BY_GATOR;

  const ticker=(Array.isArray(C.x.ticker)?C.x.ticker:[]).filter(t=>typeof t==='string');
  const tick=ticker.length?h('div',{class:'by-ticker','aria-label':'Specials'},h('div',{class:'by-ticker-in'},[...ticker,...ticker].map(t=>h('span',null,t)))):null;

  /* 7 day food and drink specials switcher */
  let weekEl=null;
  if(wk.length){
    let cur=byNow().d; const today=cur;
    const panel=h('div',{class:'by-day',role:'tabpanel',id:'by-wp'});
    const tabs=h('div',{class:'by-wtabs',role:'tablist','aria-label':'Specials by day'},DAYS.map((d,i)=>{
      const b=h('button',{type:'button',role:'tab',id:'by-wt'+i,'aria-controls':'by-wp',class:'c'+(i%3),onclick:()=>set(i)},h('span',{class:'f'},d),h('span',{class:'s'},SHORT[i]),i===today?h('em',null,'Today'):null); return b; }));
    function set(i){ cur=i;
      tabs.querySelectorAll('button').forEach((b,k)=>{ b.classList.toggle('on',k===i); b.setAttribute('aria-selected',k===i?'true':'false'); b.tabIndex=k===i?0:-1; });
      const w=wk[i], hp=byParse(C.hours[i]);
      panel.setAttribute('aria-labelledby','by-wt'+i);
      panel.replaceChildren(
        h('div',{class:'by-day-h'},h('b',null,DAYS[i]),h('span',null,hp?('Open '+byRange(hp)):(C.hours[i]||'Closed'))),
        h('div',{class:'by-day-g'},
          h('div',{class:'by-dc food'},h('small',null,'Food special'),h('h3',null,w.food.t),h('p',null,w.food.d)),
          h('div',{class:'by-dc drink'},h('small',null,'Drink special'),h('h3',null,w.drink.t),h('p',null,w.drink.d)))); }
    tabs.addEventListener('keydown',e=>{ const k={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!k) return; e.preventDefault(); const nx=(cur+k+7)%7; set(nx); tabs.children[nx].focus(); });
    set(cur); weekEl=h('div',{class:'by-week'},tabs,panel);
  }
  const nights=(Array.isArray(C.x.nights)?C.x.nights:[]).filter(n=>n&&n.day&&!(weekEl&&/friday/i.test(n.day)));
  const drinks=(weekEl||nights.length)?sec('b-drinks','by-drinks',head('Throw me something, mister',weekEl?'Food and Drink Specials':'Drink Nights and Specials',C.x.nightsNote||null),
    weekEl,
    nights.length?h('div',{class:'by-always'},weekEl?h('span',{class:'by-kick'},'Always on the board'):null,
      h('div',{class:'by-coins'},nights.map((n,ix)=>h('div',{class:'by-coin c'+(ix%3),tabindex:'0'},
        h('div',{class:'f'},h('small',null,n.day),h('b',null,n.title),n.price?h('em',null,n.price):null),
        h('div',{class:'b'},h('b',null,n.title),h('p',null,n.text||'')))))):null,
    C.tel?h('div',{class:'by-acts by-c'},h('a',{class:'by-btn by-gold',href:C.tel},ico('phone',18,''),'Call for tonight\'s special')):null):null;

  const favs=(Array.isArray(C.x.favs)?C.x.favs:[]).filter(f=>f&&f.name&&okUrl(f.photo));
  const favEl=favs.length?sec('b-favs','by-favs',head('Straight from the kitchen','House Favorites','Real plates from real nights at Fats.'),
    h('div',{class:'by-throws'},favs.map((f,ix)=>{ const it=C.items.find(i=>i.name===f.name)||{};
      return h('figure',{class:'by-throw',style:'--d:'+(ix%2?14:0)+'px'},
        bg(h('div',{class:'ph'}),okUrl(f.photo)),
        h('figcaption',null,h('div',{class:'r'},h('b',null,f.name),it.price?h('span',null,it.price):null),it.desc?h('p',null,it.desc):(f.note?h('p',null,f.note):null))); }))):null;

  let menu=null;
  if(C.items.length){
    const body=h('div',{class:'by-menu-b'});
    const show=k=>body.replaceChildren(...G.map[k].map(i=>h('div',{class:'by-mi'},h('div',{class:'r'},h('b',null,heat(i.name)),h('i'),h('span',null,i.price||'Ask')),i.desc?h('p',null,heat(i.desc)):null)));
    const tabs=h('div',{class:'by-tabs'},G.names.map((k,ix)=>{ const b=h('button',{type:'button',class:(ix?'':'on ')+'c'+(ix%3)},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k); }); return b; }));
    const st=Math.max(0,G.names.findIndex(k=>G.map[k].length>3)); tabs.querySelectorAll('button').forEach((x,i)=>x.classList.toggle('on',i===st)); show(G.names[st]);
    menu=sec('b-menu','by-menu',head('Down South and up the street','The Menu','Gumbo, po\' boys, burgers and late night bites. Prices from their ordering menu.'),tabs,body,
      orderUrl?h('div',{class:'by-acts by-c'},h('a',{class:'by-btn by-gold',href:orderUrl,target:'_blank',rel:'noopener'},'Order Carry Out')):null);
  }

  const ft=nextFatTuesday();
  let mardi=null;
  if(ft&&C.x.mardi){
    const nums=['days','hours','mins'].map(k=>h('div',null,h('b',{'data-k':k},'0'),h('small',null,k)));
    const tickCd=()=>{ const ms=Math.max(0,ft-new Date()); const v={days:Math.floor(ms/864e5),hours:Math.floor(ms/36e5)%24,mins:Math.floor(ms/6e4)%60}; nums.forEach(n=>{ const b=n.querySelector('b'); b.textContent=v[b.dataset.k]; }); };
    tickCd(); setInterval(tickCd,30000);
    mardi=sec('b-mardi','by-mardi',byConfetti(26,8,.5),
      h('div',{class:'by-mardi-in'},
        h('div',null,h('span',{class:'by-kick'},'The biggest night of the year'),h('h2',null,'Fat Tuesday at Fat Tuesday\'s'),
          h('p',null,C.x.mardi),
          h('p',{class:'by-date'},ft.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}))),
        h('div',{class:'by-cd'},nums)));
  }

  /* Mardi Gras and VIP list signup */
  const vip=sec('b-vip','by-vip',
    h('div',{class:'by-vip-in'},
      h('div',null,h('span',{class:'by-kick'},'Mardi Gras and VIP list'),h('h2',null,'Get on the list.'),
        h('p',null,'Be first to hear about the Fat Tuesday party, the Friday special and the week’s drink deals. No spam, just the good stuff.'),
        h('ul',null,h('li',null,ico('check',16,''),'Mardi Gras party news before anyone else'),h('li',null,ico('check',16,''),'Weekly drink and food deals'),h('li',null,ico('check',16,''),'Choose email or text'))),
      byVip()));

  const photos=C.own.slice(0,12);
  const caps=Array.isArray(C.x.caps)?C.x.caps:[];
  const gal=photos.length?sec('b-photos','by-photos',head('Around the bar','Photos'),
    h('div',{class:'by-grid'},photos.map((u,ix)=>h('button',{type:'button',class:'by-ph g'+(ix%7),'aria-label':'Open photo',onclick:()=>gallery(photos,name,ix)},bg(h('div',{class:'ph'}),u),caps[ix]?h('span',null,caps[ix]):null)))):null;

  /* reviews: three real guest reviews, preferring ones about gumbo, po' boys and Mardi Gras */
  const rank=r=>(/gumbo/i.test(r.text)?4:0)+(/po.?boy/i.test(r.text)?4:0)+(/mardi/i.test(r.text)?4:0)+(/fat tuesday/i.test(r.text)?2:0);
  const picks=C.reviews.map((r,i)=>[r,i]).sort((a,b)=>rank(b[0])-rank(a[0])||a[1]-b[1]).slice(0,3).map(x=>x[0]);
  const score=(String(C.reviewsSource||'').match(/\d\.\d/)||[''])[0];
  const revs=picks.length?sec('b-revs','by-revs',head('Word on University Ave','Reviews',null),
    h('div',{class:'by-rsum'},score?h('b',null,score):null,stars(5),h('span',null,String(C.reviewsSource||'').replace(/^\d\.\d\s*stars?\s*/i,''))),
    h('div',{class:'by-quotes'},picks.map((r,ix)=>h('figure',{class:'by-q c'+(ix%3)},stars(r.stars||5),h('blockquote',null,'“'+r.text+'”'),h('figcaption',null,r.name,h('small',null,'Google review'))))),
    (C.reviewLink||C.maps)?h('div',{class:'by-acts by-c'},h('a',{class:'by-btn by-line',href:C.reviewLink||C.maps,target:'_blank',rel:'noopener'},'Read more reviews on Google')):null):null;

  /* footer location card: kitchen vs bar hours, phone, address, socials, map */
  const nowD=byNow().d;
  const hrsRow=(d,v,on)=>h('div',{class:on?'today':null},h('span',null,d),h('span',null,v));
  const barHrs=h('div',{class:'by-hrs'},DAYS.map((d,i)=>{ const p=byParse(C.hours[i]); return hrsRow(d,p?byRange(p):(C.hours[i]||'Closed'),i===nowD); }));
  const kit=Array.isArray(C.x.kitchen)&&C.x.kitchen.length===7?C.x.kitchen:null;
  const kitHrs=h('div',{class:'by-hrs'},kit?DAYS.map((d,i)=>hrsRow(d,kit[i]||'Closed',i===nowD)):[hrsRow('Late night menu','Until close',false)]);
  const kNote=typeof C.x.kitchenNote==='string'&&C.x.kitchenNote?h('p',{class:'by-hnote'},C.x.kitchenNote):null;
  const d10=C.phone.replace(/\D/g,'').slice(-10), phoneDash=d10.length===10?d10.slice(0,3)+'-'+d10.slice(3,6)+'-'+d10.slice(6):C.phoneTxt;
  const addrFull=[C.addr,C.city].filter(Boolean).join(', ');
  const visit=sec('b-visit','by-visit',
    h('div',{class:'by-loc'},
      h('div',{class:'by-loc-top'},h('span',{class:'by-kick'},'Pull up a stool'),h('h2',null,'Hours & Location')),
      h('div',{class:'by-loc-grid'},
        h('div',{class:'by-loc-info'},h('h3',null,name),
          addrFull?h(C.maps?'a':'span',{class:'by-addr',href:C.maps||null,target:C.maps?'_blank':null,rel:C.maps?'noopener':null},ico('pin',20,''),h('span',null,addrFull)):null,
          C.tel?h('a',{class:'by-bigtel',href:C.tel},ico('phone',22,''),phoneDash):null,
          h('div',{class:'by-acts'},C.maps?h('a',{class:'by-btn by-gold',href:C.maps,target:'_blank',rel:'noopener'},ico('map',18,''),'Get Directions'):null,orderUrl?h('a',{class:'by-btn by-line',href:orderUrl,target:'_blank',rel:'noopener'},'Order Carry Out'):null),
          (C.fb||C.ig)?h('div',{class:'by-soc'},C.fb?h('a',{href:C.fb,target:'_blank',rel:'noopener'},ico('i-fb',18,''),'Facebook'):null,C.ig?h('a',{href:C.ig,target:'_blank',rel:'noopener'},ico('i-ig',18,''),'Instagram'):null):null),
        h('div',{class:'by-loc-hrs'},
          h('div',{class:'by-hcard kit'},h('div',{class:'by-hcard-h'},h('b',null,'Kitchen Hours')),kitHrs,kNote),
          h('div',{class:'by-hcard bar'},h('div',{class:'by-hcard-h'},h('b',null,'Bar Hours'),h('span',null,'Open til 2')),barHrs)),
        h('div',{class:'by-map wx-map'},mapBox('UNIVERSITY AVE',C.maps,true)))));

  const foot=h('footer',{class:'by-foot'},h('div',{class:'by-bulbs','aria-hidden':'true'}),h('div',{class:'in'},logo?h('img',{src:logo,alt:''}):h('b',null,name),
    h('span',null,'© '+new Date().getFullYear()+' '+name+' · '+[C.addr,C.city].filter(Boolean).join(', ')),h('span',null,'Site by Riverbend Web Co.')));

  /* nav last, so it only links to sections that exist */
  const has={'b-drinks':!!drinks,'b-menu':!!menu,'b-revs':!!revs,'b-visit':true};
  const links=[['b-drinks','Specials'],['b-menu','Menu'],[mardi?'b-mardi':'b-vip','Mardi Gras'],['b-revs','Reviews'],['b-visit','Hours & Map']].filter(([id])=>has[id]!==false);
  const lk=([id,l])=>h('button',{type:'button',class:id==='b-visit'?'hm':null,onclick:()=>scrollTo(id)},l);
  const nav=h('header',{class:'by-nav'},h('div',{class:'by-nav-in'},
    h('a',{class:'by-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('b-top');}},logo?h('img',{src:logo,alt:name}):h('b',null,name)),
    h('nav',{class:'by-links'},links.map(lk)),
    C.tel?h('a',{class:'by-btn by-gold by-sm',href:C.tel},ico('phone',16,''),h('span',null,C.phoneTxt)):null),
    h('nav',{class:'by-mtabs','aria-label':'Sections'},links.map(lk)));
  return h('div',{class:'demo western on by'},nav,hero,tick,drinks,favEl,menu,gal,revs,mardi,vip,visit,foot);
}
/* ===================== DINER (Dottie's: counter, stools, guest checks) ===================== */
/* ===================== BUZ (coffee + energy: bright, playful, easy menu) ===================== */
let bzN=0;
const BZ_CAT={'Hot':'#FF7A59','Iced':'#4CC3FF','Tea':'#3DDBA5','Energy':'#FF4FA3','Blended Drinks':'#B69CFF'};
const BZ_KIND={'Hot':'hot','Iced':'iced','Tea':'mug','Energy':'iced','Blended Drinks':'blend'};
const BZ_FALL=['#FF7A59','#4CC3FF','#3DDBA5','#FF4FA3','#B69CFF','#FFD23F'];
const bzHex=v=>/^[0-9a-fA-F]{6}$/.test(v||'')?'#'+v:'';
function bzCup(kind,c1,c2,energy){
  const g='bz'+(++bzN), ink='#111', sk='rgba(17,17,17,.55)';
  const sticker=y=>'<circle cx="50" cy="'+y+'" r="11" fill="#fff" stroke="rgba(17,17,17,.3)" stroke-width=".8"/><text x="50" y="'+(y+3.7)+'" text-anchor="middle" font-family="Archivo,Arial Black,sans-serif" font-weight="800" font-size="10" letter-spacing="-.5" fill="#111">BUZ</text>';
  const defs='<defs><linearGradient id="'+g+'d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient>'+
    '<linearGradient id="'+g+'g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".25" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>'+
    '<linearGradient id="'+g+'p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f1f1f4"/><stop offset="1" stop-color="#cfcfd6"/></linearGradient>'+
    '<linearGradient id="'+g+'c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e4e0e6"/></linearGradient></defs>';
  const shadow='<ellipse cx="50" cy="132" rx="30" ry="4" fill="#000" opacity=".16"/>';
  const cube=(x,y,r)=>'<rect x="'+x+'" y="'+y+'" width="13" height="13" rx="3" fill="#fff" fill-opacity=".38" stroke="#fff" stroke-opacity=".85" stroke-width="1" transform="rotate('+r+' '+(x+6.5)+' '+(y+6.5)+')"/>';
  let b='';
  if(kind==='hot'||kind==='mug'){
    const body='M24 46 L76 46 L70 124 Q69.5 128 65 128 L35 128 Q30.5 128 30 124Z';
    b=shadow+'<path d="'+body+'" fill="url(#'+g+'p)" stroke="'+sk+'" stroke-width="1.4" stroke-linejoin="round"/>'+
      '<path d="M25.4 68 L74.6 68 L72.4 104 L27.6 104Z" fill="'+c1+'"/><path d="M25.4 68 L74.6 68 L72.4 104 L27.6 104Z" fill="url(#'+g+'g)"/>'+sticker(86)+
      '<path d="M19 40 Q19 33 27 33 L73 33 Q81 33 81 40 L80 47 L20 47Z" fill="#202024" stroke="#000" stroke-width="1"/><path d="M24 38 Q50 35 76 38" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="62" cy="36" rx="5" ry="1.6" fill="#000" opacity=".6"/>'+
      '<path d="M40 24 Q36 17 41 10 M50 24 Q46 16 51 8 M60 24 Q56 17 61 10" fill="none" stroke="#9aa0a6" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
    if(kind==='mug') b+='<path d="M52 36 Q64 28 72 20" fill="none" stroke="#6b6b70" stroke-width="1"/><rect x="68" y="12" width="14" height="10" rx="1.5" fill="#fff" stroke="'+sk+'" stroke-width="1" transform="rotate(20 75 17)"/>';
  } else if(kind==='blend'){
    const body='M21 64 L79 64 L72 124 Q71.5 128.5 66 128.5 L34 128.5 Q28.5 128.5 28 124Z';
    b=shadow+'<clipPath id="'+g+'k"><path d="'+body+'"/></clipPath><g clip-path="url(#'+g+'k)"><rect x="0" y="66" width="100" height="70" fill="url(#'+g+'d)"/><ellipse cx="50" cy="66" rx="30" ry="3" fill="#fff" opacity=".35"/><path d="M26 80 Q40 74 50 84 T74 80" fill="none" stroke="'+c2+'" stroke-width="3" opacity=".5"/><rect x="24" y="68" width="6" height="64" fill="#fff" opacity=".3"/></g>'+
      '<path d="'+body+'" fill="url(#'+g+'g)" stroke="'+sk+'" stroke-width="1.5" stroke-linejoin="round"/>'+sticker(100)+
      '<path d="M22 64 Q19 30 50 27 Q81 30 78 64Z" fill="#fff" fill-opacity=".14" stroke="'+sk+'" stroke-width="1.3"/>'+
      '<path d="M26 62 Q23 44 36 40 Q40 32 52 33 Q66 34 66 42 Q76 46 74 62Z" fill="url(#'+g+'c)" stroke="rgba(17,17,17,.18)" stroke-width="1"/><path d="M32 50 Q50 40 70 52 M30 58 Q50 48 72 60" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>'+
      '<path d="M30 46 Q44 52 58 44 T72 54" fill="none" stroke="'+c2+'" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>'+
      '<path d="M54 42 L62 6" stroke="#1f1f1f" stroke-width="5" stroke-linecap="round"/><path d="M53 40 L60 12" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>';
  } else {
    const body='M22 42 L78 42 L71.5 122 Q71 127 65 127 L35 127 Q29 127 28.5 122Z';
    b=shadow+'<clipPath id="'+g+'k"><path d="'+body+'"/></clipPath><g clip-path="url(#'+g+'k)"><rect x="0" y="60" width="100" height="72" fill="url(#'+g+'d)"/><ellipse cx="50" cy="60" rx="30" ry="3.2" fill="#fff" opacity=".4"/>'+cube(31,54,-14)+cube(52,60,12)+cube(36,80,8)+cube(54,92,-10)+
      (energy?'<g fill="#fff" fill-opacity=".7"><circle cx="36" cy="70" r="1.4"/><circle cx="62" cy="76" r="1.8"/><circle cx="46" cy="98" r="1.5"/><circle cx="60" cy="108" r="1.3"/><circle cx="40" cy="112" r="1.7"/><circle cx="66" cy="94" r="1.2"/><circle cx="33" cy="94" r="1.1"/></g>':'')+
      '<rect x="24" y="46" width="6" height="84" fill="#fff" opacity=".32"/></g>'+
      '<path d="'+body+'" fill="url(#'+g+'g)" stroke="'+sk+'" stroke-width="1.5" stroke-linejoin="round"/>'+sticker(98)+
      '<path d="M19 42 Q19 35 26 35 L74 35 Q81 35 81 42Z" fill="#fff" fill-opacity=".7" stroke="'+sk+'" stroke-width="1.3"/><ellipse cx="50" cy="42" rx="31" ry="4" fill="#fff" fill-opacity=".55" stroke="'+sk+'" stroke-width="1.2"/>'+
      '<path d="M57 38 L67 5" stroke="#1f1f1f" stroke-width="5" stroke-linecap="round"/><path d="M56 36 L64 10" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>'+
      (energy?'<g transform="translate(76 22)"><circle r="11" fill="#FFD23F" stroke="'+ink+'" stroke-width="1.6"/><path d="M2 -8 L-5 2 L0 2 L-2 8 L5 -2 L0 -2Z" fill="'+ink+'"/></g>':'');
  }
  return '<svg viewBox="0 0 100 140" aria-hidden="true">'+defs+b+'</svg>';
}
function bzArt(kind,c1,c2,cls,energy){ const d=h('div',{class:cls||'bz-art','aria-hidden':'true'}); d.innerHTML=bzCup(kind,c1,c2,energy); return d; }
function bzMark(C,cls){
  const lu=okUrl(C.x.logoUrl);
  if(C.logo||lu) return h('span',{class:cls+' img'},h('img',{src:C.logo||lu,alt:C.name}));
  const d=h('span',{class:cls,role:'img','aria-label':C.name+' logo'});
  d.innerHTML='<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#fff" stroke="#111" stroke-width="6"/><text x="60" y="76" text-anchor="middle" font-family="Archivo,Arial Black,sans-serif" font-weight="800" font-size="46" letter-spacing="-2" fill="#111">BUZ</text></svg>';
  return d;
}
function bzSizes(s){ return String(s||'').split('|').map(p=>p.trim()).filter(Boolean).map(p=>{ const m=p.match(/^(.*?)\s*(\$[\d.,]+)\s*$/); return m?[m[1],m[2]]:['',p]; }); }
function bzLightbox(list,caps,start){
  let i=start; const prev=document.activeElement;
  const img=h('img',{alt:''}), cap=h('p',{class:'bz-lb-cap'}), cnt=h('span',{class:'bz-lb-n'});
  const ov=h('div',{class:'bz-lb',role:'dialog','aria-modal':'true','aria-label':'Photo gallery'});
  const show=n=>{ i=(n+list.length)%list.length; img.src=list[i]; img.alt=caps[i]||'Photo'; cap.textContent=caps[i]||''; cnt.textContent=(i+1)+' / '+list.length; };
  const key=e=>{ if(e.key==='Escape') close(); else if(e.key==='ArrowRight') show(i+1); else if(e.key==='ArrowLeft') show(i-1); };
  const close=()=>{ ov.remove(); document.removeEventListener('keydown',key); document.body.style.overflow=''; if(prev&&prev.focus) prev.focus(); };
  const x=h('button',{type:'button',class:'bz-lb-x','aria-label':'Close',onclick:close},'Close');
  const pv=h('button',{type:'button',class:'bz-lb-a l','aria-label':'Previous photo',onclick:()=>show(i-1)},'\u2039');
  const nx=h('button',{type:'button',class:'bz-lb-a r','aria-label':'Next photo',onclick:()=>show(i+1)},'\u203A');
  let sx=null; ov.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; },{passive:true});
  ov.addEventListener('touchend',e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx; sx=null; if(Math.abs(dx)>50) show(i+(dx<0?1:-1)); });
  ov.addEventListener('click',e=>{ if(e.target===ov||e.target.classList.contains('bz-lb-stage')) close(); });
  ov.append(x,h('div',{class:'bz-lb-stage'},pv,img,nx),h('div',{class:'bz-lb-bar'},cap,cnt));
  document.body.append(ov); document.body.style.overflow='hidden'; document.addEventListener('keydown',key); show(i); x.focus();
}
function buz(C){
  const raw=Array.isArray(C.x.menu)&&C.x.menu.length?C.x.menu.map(m=>({cat:String(m.cat||'Menu'),n:String(m.n||''),s:String(m.s||''),c:String(m.c||''),note:String(m.note||'')})):C.items.map(i=>({cat:i.group||'Menu',n:i.name,s:i.price?String(i.price):'',c:'',note:i.desc||''}));
  const menu=raw.filter(m=>m.n);
  const cats=[]; menu.forEach(m=>{ if(!cats.includes(m.cat)) cats.push(m.cat); });
  const catC=(k,i)=>BZ_CAT[k]||BZ_FALL[(i||0)%BZ_FALL.length];
  const catK=k=>BZ_KIND[k]||'iced';
  const name=C.name||'BUZ';
  const st=byStatus(C);

  /* nav */
  const stEl=h('span',{class:'bz-st'});
  const paint=()=>{ const s=byStatus(C); stEl.className='bz-st '+(s.state||''); stEl.replaceChildren(...(s.label?[h('i'),h('b',null,s.label),s.hrs?h('em',null,s.hrs):null].filter(Boolean):[])); };
  paint(); setInterval(paint,60000);
  const links=[C.specials.length?['z-seasonal','Seasonal']:null,menu.length?['z-menu','Menu']:null,menu.some(m=>bzSizes(m.s).length)?['z-build','Build']:null,C.own.length?['z-gallery','Gallery']:null,['z-about','About'],['z-visit','Visit']].filter(Boolean);
  const nav=h('header',{class:'bz-nav'},h('div',{class:'bz-nav-in'},
    h('a',{class:'bz-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('z-top');}},bzMark(C,'bz-mk sm'),h('b',null,name)),
    h('nav',{class:'bz-links'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))),
    stEl,
    C.maps?h('a',{class:'bz-btn ink sm',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',15,''),h('span',null,'Directions')):null),
    h('nav',{class:'bz-mlinks','aria-label':'Sections'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));

  /* hero */
  const heroCups=[['hot','#FF7A59','#C2410C'],['iced','#4CC3FF','#2563EB'],['blend','#B69CFF','#7C3AED'],['mug','#3DDBA5','#059669']];
  const hero=h('section',{class:'bz-hero',id:'z-top'},
    h('div',{class:'bz-hero-in'},
      h('div',{class:'bz-hero-t'},
        bzMark(C,'bz-mk lg'),
        h('h1',null,C.tag||('Coffee and energy in downtown Dubuque.')),
        C.about?h('p',null,short(C.about,170)):null,
        h('div',{class:'bz-cta'},
          menu.length?h('button',{type:'button',class:'bz-btn ink',onclick:()=>scrollTo('z-menu')},'See the menu'):null,
          C.maps?h('a',{class:'bz-btn line',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Get directions'):null)),
      C.own.length>=3?h('div',{class:'bz-hero-art ph3'},C.own.slice(0,3).map((u,i)=>h('button',{type:'button',class:'bz-hp p'+i,'aria-label':'Open photo',onclick:()=>scrollTo('z-gallery')},bg(h('span'),u)))):h('div',{class:'bz-hero-art','aria-hidden':'true'},heroCups.map(([k,a,b],i)=>bzArt(k,a,b,'bz-hc c'+i)))));

  /* quick info */
  const tiles=[
    C.hasHours?h('div',{class:'bz-tile t1'},h('small',null,'Today'),h('b',null,st.hrs?st.hrs.replace(/^Today /,''):(C.today||'See hours')),h('span',null,st.label||'')):null,
    C.addr?h('a',{class:'bz-tile t2',href:C.maps||null,target:C.maps?'_blank':null,rel:'noopener'},h('small',null,'Find us'),h('b',null,C.addr),h('span',null,C.city||'')):null,
    C.phoneTxt?h('a',{class:'bz-tile t3',href:C.tel||null},h('small',null,'Call'),h('b',null,C.phoneTxt),h('span',null,'Walk-up counter')):null
  ].filter(Boolean);
  const info=tiles.length?h('section',{class:'bz-info'},h('div',{class:'bz-wrap bz-tiles'},tiles)):null;

  /* menu */
  let menuEl=null;
  if(menu.length){
    let cur='All', q='';
    const grid=h('div',{class:'bz-grid'}), empty=h('p',{class:'bz-empty',hidden:''},'No drinks match that search.');
    const tabs=h('div',{class:'bz-tabs',role:'group','aria-label':'Menu categories'});
    const search=h('input',{type:'search',class:'bz-search',placeholder:'Search drinks',autocomplete:'off','aria-label':'Search drinks'});
    const card=(m)=>{ const i=cats.indexOf(m.cat), col=catC(m.cat,i); const cc=m.c.split(',').map(bzHex);
      return h('article',{class:'bz-card',style:'--cc:'+col},
        bzArt(catK(m.cat),cc[0]||col,cc[1]||cc[0]||col,'bz-art',m.cat==='Energy'),
        h('div',{class:'bz-card-b'},h('span',{class:'bz-cat'},m.cat),h('h4',null,m.n),m.note?h('p',null,m.note):null,
          h('ul',{class:'bz-sz'},bzSizes(m.s).map(([a,b])=>h('li',null,a?h('span',null,a):null,h('b',null,b)))))); };
    const draw=()=>{ const t=q.trim().toLowerCase();
      const list=menu.filter(m=>(cur==='All'||m.cat===cur)&&(!t||m.n.toLowerCase().includes(t)||m.cat.toLowerCase().includes(t)));
      grid.replaceChildren(...list.map(card)); empty.hidden=list.length>0;
      [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===cur))); };
    ['All',...cats].forEach((k,i)=>{ const b=h('button',{type:'button',class:'bz-tab','data-k':k,style:'--cc:'+(k==='All'?'#111':catC(k,i-1)),onclick:()=>{cur=k;draw();}},h('i'),k); tabs.append(b); });
    search.addEventListener('input',()=>{ q=search.value; draw(); });
    draw();
    const tags=Array.isArray(C.x.tags)?C.x.tags.filter(t=>typeof t==='string').slice(0,12):[];
    menuEl=h('section',{class:'bz-sec bz-menu',id:'z-menu'},h('div',{class:'bz-wrap'},
      h('h2',null,'The Menu'),h('p',{class:'bz-sub'},'Pick a category or search. Every drink shows its sizes and prices.'),
      h('div',{class:'bz-bar'},tabs,search),grid,empty,
      tags.length?h('div',{class:'bz-also'},h('h3',null,'Also at the window'),h('div',{class:'bz-tags'},tags.map((t,i)=>h('span',{style:'--cc:'+BZ_FALL[i%BZ_FALL.length]},t)))):null));
  }

  /* seasonal and limited drinks (uses the Studio's Specials & events) */
  const seasonal=C.specials.length?h('section',{class:'bz-sec bz-season',id:'z-seasonal'},h('div',{class:'bz-wrap'},
    h('h2',null,'Seasonal & limited drinks'),h('p',{class:'bz-sub'},'These come and go. Ask what is on at the window.'),
    h('div',{class:'bz-sgrid'},C.specials.slice(0,8).map((s,i)=>h('article',{class:'bz-scard',style:'--cc:'+BZ_FALL[i%BZ_FALL.length]},
      s.photos[0]?bg(h('div',{class:'bz-sph'}),s.photos[0]):bzArt('iced',BZ_FALL[i%BZ_FALL.length],'#111','bz-sph art'),
      h('div',{class:'bz-sb'},s.when?h('span',{class:'bz-cat'},s.when):null,h('h3',null,s.title),s.detail?h('p',null,s.detail):null)))))):null;

  /* build your BUZ */
  let builder=null;
  const bItems=menu.filter(m=>bzSizes(m.s).length);
  if(bItems.length){
    const flavors=(Array.isArray(C.x.flavors)?C.x.flavors:[]).filter(t=>typeof t==='string').slice(0,14).map(t=>{ const [n,c]=t.split('|'); const cc=(c||'').split(',').map(bzHex); return {n:n.trim(),a:cc[0]||'',b:cc[1]||cc[0]||''}; }).filter(f=>f.n);
    const milks=(Array.isArray(C.x.milks)?C.x.milks:['Regular milk','Alternative milk']).filter(t=>typeof t==='string').slice(0,6);
    const S={d:0,s:0,f:-1,m:0};
    const out=h('div',{class:'bz-bout'}); const rows=h('div',{class:'bz-bsteps'});
    const chips=(label,opts,get,set)=>{ const row=h('div',{class:'bz-brow'},h('h3',null,label),h('div',{class:'bz-chips',role:'group','aria-label':label},opts.map((o,i)=>h('button',{type:'button',class:'bz-chip','aria-pressed':String(get()===i),onclick:()=>{ set(i); draw(); }},o)))); return row; };
    const dRow=()=>{ const wrap=h('div',{class:'bz-brow'},h('h3',null,'1. Pick a drink'));
      cats.forEach((cat,ci)=>{ const idx=bItems.map((m,i)=>m.cat===cat?i:-1).filter(i=>i>=0); if(!idx.length) return;
        wrap.append(h('div',{class:'bz-grp',style:'--cc:'+catC(cat,ci)},h('span',{class:'bz-gl'},h('i'),cat==='Energy'?'Energy drinks':cat),
          h('div',{class:'bz-chips',role:'group','aria-label':cat},idx.map(i=>h('button',{type:'button',class:'bz-chip','aria-pressed':String(S.d===i),onclick:()=>{ S.d=i; S.s=0; draw(); }},bItems[i].n))))); });
      return wrap; };
    const draw=()=>{
      const it=bItems[S.d], sz=bzSizes(it.s); if(S.s>=sz.length) S.s=0;
      const isEn=it.cat==='Energy', noMilk=isEn||/^hot tea$/i.test(it.n), noFlav=isEn;
      const ci=cats.indexOf(it.cat), col=catC(it.cat,ci), cc=it.c.split(',').map(bzHex);
      const fl=(!noFlav&&S.f>=0)?flavors[S.f]:null;
      const c1=(fl&&fl.a)||cc[0]||col, c2=(fl&&fl.b)||cc[1]||cc[0]||col;
      const line1=(sz[S.s][0]?sz[S.s][0]+' ':'')+it.n;
      const line2=[fl?fl.n:null,noMilk?null:milks[S.m]].filter(Boolean).join(' \u00B7 ');
      const txt=['My BUZ order:',line1,isEn?'Energy drink':'',line2,'Menu price '+sz[S.s][1]].filter(Boolean).join('\n');
      const copy=h('button',{type:'button',class:'bz-btn ink'},'Copy my order'); const note=h('p',{class:'bz-bnote','aria-live':'polite'},isEn?'Menu price shown.':'Menu price shown. Ask at the window about flavor and milk.');
      copy.addEventListener('click',()=>{ const done=()=>{ note.textContent='Copied. Show it at the window.'; }; try{ navigator.clipboard.writeText(txt).then(done,()=>{ note.textContent='Show this order at the window.'; }); }catch(e){ note.textContent='Show this order at the window.'; } });
      out.replaceChildren(bzArt(catK(it.cat),c1,c2,'bz-bcup',isEn),h('div',{class:'bz-bres'},h('span',{class:'bz-cat',style:'--cc:'+col},isEn?'Energy drink':it.cat),h('small',null,'Your BUZ'),h('b',null,line1),line2?h('span',null,line2):null,isEn?h('span',{class:'bz-bsub'},'Made with zero-sugar, zero-calorie Bang Energy'):null,h('strong',null,sz[S.s][1]),copy,note));
      let n=2; const lab=t=>(n++)+'. '+t;
      rows.replaceChildren(...[dRow(),
        chips(lab('Pick a size'),sz.map(p=>(p[0]||'Regular')+'  '+p[1]),()=>S.s,i=>{S.s=i;}),
        (!noFlav&&flavors.length)?chips(lab('Pick a flavor'),['No flavor',...flavors.map(f=>f.n)],()=>S.f+1,i=>{S.f=i-1;}):null,
        noMilk?null:chips(lab('Pick a milk'),milks,()=>S.m,i=>{S.m=i;})].filter(Boolean));
    };
    draw();
    builder=h('section',{class:'bz-sec bz-build',id:'z-build'},h('div',{class:'bz-wrap'},h('h2',null,'Build your BUZ'),h('p',{class:'bz-sub'},'Mix a drink, see your price, then show it at the window.'),h('div',{class:'bz-bgrid'},rows,out)));
  }

  /* gift cards */
  const gift=(C.x.gift&&typeof C.x.gift==='object'&&C.x.gift.title)?h('section',{class:'bz-gift'},h('div',{class:'bz-wrap bz-gift-in'},
    okUrl(C.x.gift.photo)?bg(h('div',{class:'bz-gph'}),C.x.gift.photo):null,
    h('div',null,h('h2',null,String(C.x.gift.title)),C.x.gift.text?h('p',null,String(C.x.gift.text)):null))):null;

  /* walk from campus */
  const camps=(Array.isArray(C.x.campuses)?C.x.campuses:[]).filter(c=>c&&c.n&&c.q).slice(0,5);
  const walk=(camps.length&&C.addr)?h('section',{class:'bz-sec bz-walk'},h('div',{class:'bz-wrap'},h('h2',null,'Walking over from campus?'),h('p',{class:'bz-sub'},'Tap your school for walking directions to the window.'),
    h('div',{class:'bz-camps'},camps.map((c,i)=>h('a',{class:'bz-camp',style:'--cc:'+BZ_FALL[(i+2)%BZ_FALL.length],href:'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(String(c.q))+'&destination='+encodeURIComponent([C.addr,C.city].filter(Boolean).join(', '))+'&travelmode=walking',target:'_blank',rel:'noopener'},ico('pin',18,''),h('b',null,String(c.n)),h('span',null,'Walking directions')))))):null;

  /* follow */
  const follow=(C.fb||C.ig)?h('div',{class:'bz-follow'},h('b',null,'Follow BUZ for new drinks'),h('div',{class:'bz-cta'},C.ig?h('a',{class:'bz-btn ink',href:C.ig,target:'_blank',rel:'noopener'},ico('i-ig',18,''),'Instagram'):null,C.fb?h('a',{class:'bz-btn line',href:C.fb,target:'_blank',rel:'noopener'},ico('i-fb',18,''),'Facebook'):null)):null;

  /* energy band */
  const eng=menu.filter(m=>m.cat==='Energy');
  const band=C.x.bandTitle?h('section',{class:'bz-band'},h('div',{class:'bz-wrap bz-band-in'},
    h('div',null,h('h2',null,C.x.bandTitle),C.x.bandText?h('p',null,String(C.x.bandText)):null),
    eng.length?h('div',{class:'bz-cans','aria-hidden':'true'},eng.slice(0,3).map(m=>bzArt('iced',bzHex(m.c.split(',')[0])||'#FF4FA3',bzHex(m.c.split(',')[1])||'#2563EB','bz-bc',true))):null)):null;

  /* about */
  const facts=Array.isArray(C.x.facts)?C.x.facts.filter(f=>f&&f.k&&f.v).slice(0,6):[];
  const about=h('section',{class:'bz-sec',id:'z-about'},h('div',{class:'bz-wrap bz-about'},
    h('div',null,h('h2',null,'About '+name),C.about?C.about.split(/\n+/).map(t=>h('p',null,t)):null),
    facts.length?h('dl',{class:'bz-facts'},facts.map((f,i)=>h('div',{style:'--cc:'+BZ_FALL[i%BZ_FALL.length]},h('dt',null,String(f.k)),h('dd',null,String(f.v))))):null));

  /* gallery (only if the owner has real photos) */
  const caps=Array.isArray(C.x.caps)?C.x.caps.map(t=>typeof t==='string'?t:''):[];
  const gal=C.own.length?h('section',{class:'bz-sec bz-gal',id:'z-gallery'},h('div',{class:'bz-wrap'},h('h2',null,'Gallery'),h('p',{class:'bz-sub'},'Tap a photo to see it full size.'),
    h('div',{class:'bz-photos'},C.own.slice(0,12).map((u,i)=>h('button',{type:'button',class:'bz-gt'+(i===0?' big':''),'aria-label':'Open photo '+(i+1)+(caps[i]?': '+caps[i]:''),onclick:()=>bzLightbox(C.own.slice(0,12),caps,i)},bg(h('span',{class:'bz-ph'}),u),caps[i]?h('em',null,caps[i]):null))),follow)):null;

  /* visit */
  const visit=h('section',{class:'bz-sec bz-visit',id:'z-visit'},h('div',{class:'bz-wrap bz-vgrid'},
    C.hasHours?h('div',{class:'bz-card2 hrs'},h('h3',null,'Hours'),h('div',{class:'bz-hrs'},hoursRows(C))):null,
    h('div',{class:'bz-card2 loc'},h('h3',null,'Find us'),
      h('p',{class:'bz-addr'},C.addr?h('b',null,C.addr):null,C.city?h('span',null,C.city):null),
      C.x.note?h('p',{class:'bz-note'},String(C.x.note)):null,
      h('div',{class:'bz-cta'},C.maps?h('a',{class:'bz-btn ink',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Get directions'):null,C.tel?h('a',{class:'bz-btn line',href:C.tel},ico('phone',16,''),C.phoneTxt):null),
      socials(C))));

  const foot=h('footer',{class:'bz-foot'},h('div',{class:'bz-wrap bz-foot-in'},bzMark(C,'bz-mk sm'),h('span',null,h('b',null,name),[C.addr,C.city].filter(Boolean).length?' · '+[C.addr,C.city].filter(Boolean).join(', '):''),socials(C)));
  return h('div',{class:'demo bz on'},nav,hero,info,seasonal,menuEl,builder,band,gal,gift,walk,about,visit,foot);
}

/* ===================== FADE BABE (barbershop + hair studio) ===================== */
function fdStatus(C){
  const n=byNow(), t=String(C.hours[n.d]||'');
  if(/appoint/i.test(t)) return {state:'soon',label:'By appointment today',hrs:'Call to book'};
  return byStatus(C);
}
function fdMark(C,cls){
  const u=okUrl(C.x.logoUrl);
  return h('span',{class:'fd-mk '+(cls||'')},u?h('img',{src:u,alt:''}):h('b',null,String(C.name||'F').slice(0,1)));
}
const FD_ICONS={
 scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L21 19M8.5 16.5L21 5"/>',
 clipper:'<path d="M8 3h8v5l-1.5 2v11h-5V10L8 8z"/><path d="M10.5 6h3"/>',
 beard:'<path d="M2 10c3-3 6-2.5 10 .5 4-3 7-3.5 10-.5-1 5.5-5 7-10 3.5-5 3.5-9 2-10-3.5z"/>',
 drop:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
 spark:'<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
 eye:'<path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>'
};
function fdIcon(k){ const s=h('span',{class:'fd-ic','aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(FD_ICONS[k]||FD_ICONS.scissors)+'</svg>'; return s; }
function fade(C){
  const name=C.name||'Fade Babe';
  const svc=(Array.isArray(C.x.svc)?C.x.svc:[]).filter(s=>s&&s.g&&s.t).slice(0,4).map(s=>({g:String(s.g),d:s.d?String(s.d):'',t:String(s.t).split('|').map(t=>t.trim()).filter(Boolean)}));
  const perks=(Array.isArray(C.x.perks)?C.x.perks:[]).filter(p=>p&&p.t).slice(0,4);
  const prods=(Array.isArray(C.x.prods)?C.x.prods:[]).filter(t=>typeof t==='string').slice(0,8);
  const stats=(Array.isArray(C.x.stats)?C.x.stats:[]).filter(f=>f&&f.k&&f.v).slice(0,4);
  const faq=(Array.isArray(C.x.faq)?C.x.faq:[]).filter(f=>f&&f.q&&f.a).slice(0,8);
  const quick=(Array.isArray(C.x.quick)?C.x.quick:[]).filter(q=>q&&q.n).slice(0,6);
  const caps=Array.isArray(C.x.caps)?C.x.caps.map(t=>typeof t==='string'?t:''):[];
  const own=C.own, pick=n=>(Number.isInteger(n)&&own[n])?own[n]:'';
  const heroI=Number.isInteger(C.x.hero)?C.x.hero:0;
  const aboutI=(Array.isArray(C.x.ab)?C.x.ab:[]).filter(n=>Number.isInteger(n)&&own[n]).slice(0,2);
  const st=fdStatus(C);
  let openPanel=null;

  const stEl=h('span',{class:'fd-st'});
  const paint=()=>{ const s=fdStatus(C); stEl.className='fd-st '+(s.state||''); stEl.replaceChildren(...(s.label?[h('i'),h('b',null,s.label),s.hrs?h('em',null,s.hrs):null].filter(Boolean):[])); };
  paint(); setInterval(paint,60000);
  const links=[svc.length?['f-split','Services']:null,own.length?['f-gallery','Work']:null,['f-about','About'],faq.length?['f-faq','FAQ']:null,['f-visit','Visit']].filter(Boolean);
  const nav=h('header',{class:'fd-nav'},h('div',{class:'fd-nav-in'},
    h('nav',{class:'fd-links'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))),
    h('a',{class:'fd-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('f-top');}},fdMark(C,'sm'),h('b',null,name)),
    h('div',{class:'fd-nav-r'},stEl,C.tel?h('a',{class:'fd-btn red sm',href:C.tel},ico('phone',15,''),h('span',null,'Call')):null)),
    h('nav',{class:'fd-mlinks','aria-label':'Sections'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));

  /* hero: one big photo, serif headline, service icon row */
  const hero=h('section',{class:'fd-hero',id:'f-top'},
    bg(h('div',{class:'fd-hero-ph','aria-hidden':'true'}),pick(heroI)),
    h('div',{class:'fd-wrap fd-hero-in'},
      h('div',{class:'fd-hero-t'},
        h('span',{class:'fd-kick'},C.category||'Barbershop and hair studio'),
        h('h1',null,C.x.headline?String(C.x.headline):name),
        h('p',{class:'fd-lead'},C.tag||''),
        h('div',{class:'fd-cta'},
          C.tel?h('a',{class:'fd-btn red',href:C.tel},ico('phone',16,''),'Call '+C.phoneTxt):null,
          C.maps?h('a',{class:'fd-btn ghost',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Get directions'):null))),
    quick.length?h('div',{class:'fd-wrap'},h('div',{class:'fd-quick',role:'list'},quick.map(q=>h('button',{type:'button',role:'listitem',onclick:()=>{ scrollTo('f-split'); if(openPanel&&(q.p==='a'||q.p==='b')) openPanel(q.p); }},fdIcon(q.i),h('span',null,String(q.n)))))):null);

  /* brands row */
  const brands=prods.length?h('section',{class:'fd-brands'},h('div',{class:'fd-wrap'},
    h('p',{class:'fd-bq'},'Products we use and carry.'+(C.x.prodNote?' '+String(C.x.prodNote):'')),
    h('div',{class:'fd-bn'},prods.map(t=>h('span',null,t))))):null;

  /* about with overlapping photos and stats */
  const paras=String(C.about||'').split(/\n+/).filter(Boolean);
  const about=h('section',{class:'fd-sec fd-light fd-about3',id:'f-about'},h('div',{class:'fd-wrap fd-ab-grid'},
    aboutI.length?h('div',{class:'fd-ab-ph'},
      bg(h('div',{class:'fd-ab-a'}),own[aboutI[0]]),
      aboutI[1]?bg(h('div',{class:'fd-ab-b'}),own[aboutI[1]]):null,
      stats[0]?h('div',{class:'fd-ab-box'},h('b',null,String(stats[0].v)),h('span',null,String(stats[0].k))):null):null,
    h('div',{class:'fd-ab-t'},
      h('span',{class:'fd-kick dark'},'About us'),
      h('h2',null,C.x.aboutTitle?String(C.x.aboutTitle):('About '+name)),
      paras.map(t=>h('p',null,t)),
      stats.length>1?h('dl',{class:'fd-stats'},stats.slice(1).map(f=>h('div',null,h('dd',null,String(f.v)),h('dt',null,String(f.k))))):null,
      h('div',{class:'fd-cta'},C.tel?h('a',{class:'fd-btn red',href:C.tel},ico('phone',16,''),'Call '+C.phoneTxt):null))));

  /* services: split-screen barbershop | hair studio */
  const idxA=Array.isArray(C.x.pa)?C.x.pa.filter(n=>Number.isInteger(n)&&own[n]):own.map((u,i)=>i).filter(i=>i%2===0);
  const idxB=Array.isArray(C.x.pb)?C.x.pb.filter(n=>Number.isInteger(n)&&own[n]):own.map((u,i)=>i).filter(i=>i%2===1);
  const sideDefs=svc.length>=2?[{k:'a',g:svc.slice(0,1),idx:idxA},{k:'b',g:svc.slice(1),idx:idxB}]:[];
  let split=null;
  if(sideDefs.length){
    const els=[];
    const setOpen=k=>{ split.dataset.open=k||''; els.forEach(e=>{ const on=e.k===k; e.btn.setAttribute('aria-expanded',String(on)); e.btn.textContent=on?'Close':e.label; e.more.hidden=!on; e.pn.classList.toggle('on',on); }); };
    openPanel=k=>setOpen(k);
    const panel=(d,i)=>{ const main=d.g[0], more=d.g.slice(1);
      const id='fd-more-'+d.k, label=d.k==='a'?'See barbershop services':'See studio services';
      const btn=h('button',{type:'button',class:'fd-btn '+(d.k==='a'?'red':'light'),'aria-expanded':'false','aria-controls':id},label);
      const moreEl=h('div',{class:'fd-pn-more',id,hidden:''},
        h('ul',{class:'fd-pn-ul'},main.t.map(t=>h('li',null,t))),
        more.map(m=>h('div',{class:'fd-pn-sub'},h('h3',null,m.g),m.d?h('p',null,m.d):null,h('ul',{class:'fd-pn-ul'},m.t.map(t=>h('li',null,t))))),
        d.idx.length?h('div',{class:'fd-pn-thumbs'},d.idx.slice(0,4).map(n=>h('button',{type:'button','aria-label':'Open photo: '+(caps[n]||('photo '+(n+1))),onclick:()=>bzLightbox(own.slice(0,12),caps,n)},bg(h('span'),own[n])))):null,
        C.tel?h('a',{class:'fd-btn '+(d.k==='a'?'red':'light'),href:C.tel},ico('phone',16,''),'Call '+C.phoneTxt):null);
      const pn=h('article',{class:'fd-pn '+d.k},
        bg(h('div',{class:'fd-pn-bg','aria-hidden':'true'}),own[d.idx[0]]),
        h('div',{class:'fd-pn-in'},h('span',{class:'fd-pn-n'},'0'+(i+1)),h('h2',null,main.g),main.d?h('p',{class:'fd-pn-d'},main.d):null,btn,moreEl));
      const rec={k:d.k,btn,more:moreEl,pn,label};
      btn.addEventListener('click',()=>setOpen(split.dataset.open===d.k?'':d.k));
      els.push(rec); return pn; };
    split=h('section',{class:'fd-split',id:'f-split','data-open':''},sideDefs.map(panel));
  }
  const services=split?h('div',{class:'fd-services'},
    h('div',{class:'fd-wrap fd-sv-h'},h('span',{class:'fd-kick'},'What we do'),h('h2',null,'Pick your chair'),h('p',null,'Call or stop in for pricing and to book.')),split):null;

  /* moving gallery: slides drift by themselves, pause on hover or with the button */
  let gal=null;
  if(own.length){
    const all=own.slice(0,12).map((u,i)=>i);
    const early=[heroI,...aboutI,...sideDefs.map(d=>d.idx[0])];
    const ordered=all.filter(i=>!early.includes(i)).concat(all.filter(i=>early.includes(i)));
    const list=ordered.map(i=>own[i]), gcaps=ordered.map(i=>caps[i]||'');
    const slide=(i,clone)=>h('figure',{class:'fd-slide','aria-hidden':clone?'true':null},
      h('button',{type:'button',tabindex:clone?'-1':null,'aria-label':'Open photo '+(i+1)+(gcaps[i]?': '+gcaps[i]:''),onclick:()=>bzLightbox(list,gcaps,i)},bg(h('span'),list[i])),
      gcaps[i]?h('figcaption',null,gcaps[i]):null);
    const idxs=list.map((u,i)=>i);
    const track=h('div',{class:'fd-marq-track'},idxs.map(i=>slide(i,false)),idxs.map(i=>slide(i,true)));
    track.style.animationDuration=Math.max(30,list.length*7)+'s';
    const marq=h('div',{class:'fd-marq'},track);
    const pbtn=h('button',{type:'button',class:'fd-pause','aria-pressed':'false'},'Pause');
    pbtn.addEventListener('click',()=>{ const on=!marq.classList.contains('paused'); marq.classList.toggle('paused',on); pbtn.setAttribute('aria-pressed',String(on)); pbtn.textContent=on?'Play':'Pause'; });
    gal=h('section',{class:'fd-sec fd-dark fd-gal',id:'f-gallery'},
      h('div',{class:'fd-wrap fd-gal-h'},h('div',null,h('span',{class:'fd-kick'},'Recent work'),h('h2',null,'The work'),h('p',{class:'fd-sub'},'Cuts and color from the chair. Tap a photo to see it full size.')),pbtn),
      marq,
      (C.fb||C.ig)?h('div',{class:'fd-wrap'},h('div',{class:'fd-follow'},h('b',null,'See more on social'),h('div',{class:'fd-cta'},C.ig?h('a',{class:'fd-btn red',href:C.ig,target:'_blank',rel:'noopener'},ico('i-ig',18,''),'Instagram'):null,C.fb?h('a',{class:'fd-btn ghost',href:C.fb,target:'_blank',rel:'noopener'},ico('i-fb',18,''),'Facebook'):null))):null);
  }

  /* perks band */
  const pole=()=>h('div',{class:'fd-pole','aria-hidden':'true'});
  const FD_PK={
    coffee:'<path d="M8 22h26v14a10 10 0 0 1-10 10h-6A10 10 0 0 1 8 36z"/><path d="M34 26h4a6 6 0 0 1 0 12h-4"/><path d="M15 6c-3 4 3 5 0 10M22 6c-3 4 3 5 0 10M29 6c-3 4 3 5 0 10"/>',
    beer:'<path d="M10 14h24v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z"/><path d="M34 20h5a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-5"/><path d="M10 14c0-5 5-7 8-5 3-4 10-3 11 2 3 0 5 1 5 3"/><path d="M18 22v18M26 22v18"/>',
    tv:'<rect x="4" y="8" width="40" height="28" rx="3"/><path d="M16 44h16M24 36v8"/><path d="M10 14h12"/>',
    star:'<path d="m24 6 5.4 11 12.1 1.7-8.8 8.5 2.1 12-10.8-5.7-10.8 5.7 2.1-12-8.8-8.5L18.6 17z"/>'};
  const pkIco=t=>{ const k=/coffee|tea|cafe/i.test(t)?'coffee':/beer|drink|bar/i.test(t)?'beer':/tv|screen|game|sport/i.test(t)?'tv':'star'; const s=h('span',{class:'fd-pk-i','aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+FD_PK[k]+'</svg>'; return s; };
  const band=perks.length?h('section',{class:'fd-band',id:'f-shop'},pole(),
    h('div',{class:'fd-wrap'},h('span',{class:'fd-band-k'},'While you wait'),
      h('ul',{class:'fd-band-in'},perks.map(p=>h('li',null,pkIco(String(p.t)),h('span',null,String(p.t)))))),pole()):null;

  /* FAQ */
  const faqEl=faq.length?h('section',{class:'fd-sec fd-light fd-faq',id:'f-faq'},h('div',{class:'fd-wrap fd-faq-grid'},
    h('div',null,h('span',{class:'fd-kick dark'},'Good to know'),h('h2',null,'Frequently asked questions'),
      h('div',{class:'fd-qa'},faq.map((f,i)=>h('details',i===0?{open:''}:null,h('summary',null,String(f.q)),h('p',null,String(f.a)))))),
    h('aside',{class:'fd-ask'},
      bg(h('div',{class:'fd-ask-ph','aria-hidden':'true'}),pick(Number.isInteger(C.x.faqPh)?C.x.faqPh:5)),
      h('div',{class:'fd-ask-in'},h('h3',null,'Have a question?'),h('p',null,'Call or stop by and we will help you out.'),
        C.tel?h('a',{class:'fd-btn red',href:C.tel},ico('phone',16,''),C.phoneTxt):null)))):null;

  /* visit: week strip over a real map */
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const short=v=>{ const t=String(v||'').trim(); if(!t) return ['Closed','']; if(/appoint/i.test(t)) return ['By','appt.']; const m=t.match(/(\d{1,2}(?::\d{2})?\s*[ap]m)\s*(?:-|to|–)\s*(\d{1,2}(?::\d{2})?\s*[ap]m)/i); return m?[m[1].replace(/\s/g,''),m[2].replace(/\s/g,'')]:[t,'']; };
  const visit=h('section',{class:'fd-visit',id:'f-visit'},
    C.addr?h('div',{class:'fd-map'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'})):null,
    h('div',{class:'fd-wrap fd-vwrap'},h('div',{class:'fd-vcard'},
      h('h2',null,'Visit'),
      C.hasHours?h('div',{class:'fd-week',role:'list','aria-label':'Weekly hours'},DAYS.map((day,i)=>{ const [o,c]=short(C.hours[i]); return h('div',{class:'fd-day'+(i===todayIx()?' today':'')+(/appoint/i.test(String(C.hours[i]||''))?' appt':''),role:'listitem'},h('small',null,SHORT[i]),h('b',null,o),c?h('span',null,c):null); })):null,
      h('div',{class:'fd-vrow'},
        h('p',{class:'fd-addr'},C.addr?h('b',null,C.addr):null,C.city?h('span',null,C.city):null),
        h('div',{class:'fd-cta'},C.maps?h('a',{class:'fd-btn red',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Directions'):null,C.tel?h('a',{class:'fd-btn line',href:C.tel},ico('phone',16,''),C.phoneTxt):null)),
      C.x.note?h('p',{class:'fd-note'},String(C.x.note)):null,
      socials(C))));

  const foot=h('footer',{class:'fd-foot'},h('div',{class:'fd-wrap fd-foot-in'},fdMark(C,'sm'),h('span',null,h('b',null,name),[C.addr,C.city].filter(Boolean).length?' · '+[C.addr,C.city].filter(Boolean).join(', '):''),socials(C)),
    h('div',{class:'fd-wrap fd-legal'},h('span',null,'© '+new Date().getFullYear()+' '+name),h('span',null,'Site by Riverbend Web Co.')));
  return h('div',{class:'demo fd on'},nav,hero,brands,about,services,gal,band,faqEl,visit,foot);
}

/* ===================== WELBORN (painting + drywall contractor) ===================== */
const WB_ART={
 drywall:'<svg viewBox="0 0 120 96" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><g fill="rgba(255,255,255,.16)"><path d="M14 70l62-12 30 10-62 12z"/><path d="M14 70v8l30 10v-8M44 80l62-12v8L44 88"/></g><g fill="rgba(255,255,255,.3)"><path d="M14 52l62-12 30 10-62 12z"/><path d="M14 52v8l30 10v-8M44 62l62-12v8L44 70"/></g><g fill="#fff"><path d="M14 34l62-12 30 10-62 12z"/><path d="M14 34v8l30 10v-8M44 44l62-12v8L44 52"/></g></svg>',
 repair:'<svg viewBox="0 0 120 96" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="8" y="8" width="104" height="80" fill="rgba(255,255,255,.14)"/><path d="M30 8l10 18-12 14 14 16-8 16-6 16"/><rect x="62" y="28" width="38" height="36" fill="#fff" stroke="none"/><path d="M62 28h38v36H62z" stroke-dasharray="5 4"/><path d="M58 76h40l6-8H64z" fill="rgba(255,255,255,.3)"/><path d="M104 68l8-8"/></svg>',
 paint:'<svg viewBox="0 0 120 96" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="8" y="8" width="104" height="80" fill="rgba(255,255,255,.14)"/><rect x="8" y="44" width="62" height="44" fill="rgba(255,255,255,.4)" stroke="none"/><rect x="26" y="10" width="76" height="24" rx="5" fill="#fff" stroke="none"/><path d="M102 22h8v26H58v10"/><rect x="52" y="56" width="12" height="30" rx="3" fill="#fff" stroke="none"/></svg>',
 shop:'<svg viewBox="0 0 120 96" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"><rect x="12" y="8" width="96" height="16" fill="rgba(255,255,255,.2)"/><path d="M8 26h104l-8 16H16z" fill="#fff" stroke="none"/><path d="M36 26l-4 16M60 26v16M84 26l4 16" stroke="rgba(0,0,0,.35)" stroke-width="3"/><rect x="14" y="46" width="92" height="42" fill="rgba(255,255,255,.12)"/><rect x="22" y="53" width="34" height="35" fill="rgba(255,255,255,.2)"/><rect x="68" y="53" width="28" height="35" fill="#fff" stroke="none"/><circle cx="73" cy="72" r="2" fill="#0B0F14" stroke="none"/></svg>'
};
const WB_ART_ORDER=['drywall','repair','paint','shop'];
const WB_FIND_ICO={
 crack:'<rect x="6" y="6" width="36" height="36"/><path d="M20 6l5 9-6 7 7 8-4 12"/>',
 water:'<path d="M24 6c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22z"/><path d="M18 30a6 6 0 0 0 6 6"/>',
 hole:'<rect x="6" y="6" width="36" height="36"/><circle cx="24" cy="24" r="8" stroke-dasharray="4 3"/><path d="M12 38l6-6M36 12l-4 4"/>',
 peel:'<path d="M6 6h24l12 12v24H6z"/><path d="M30 6v12h12"/><path d="M14 30h14M14 37h20"/>',
 color:'<rect x="8" y="8" width="30" height="12" rx="3"/><path d="M38 14h4v12H22v6"/><rect x="19" y="32" width="6" height="12" rx="2"/>',
 walls:'<path d="M6 32l20-5 16 5-20 5z"/><path d="M6 24l20-5 16 5-20 5z"/><path d="M6 16l20-5 16 5-20 5z"/>'
};
const WB_PROBLEMS=[
 {k:'crack',t:'Cracks or seams',svc:'Repairs',why:'Cracks and taped seams are fixed as a drywall repair.'},
 {k:'water',t:'Water stain or damage',svc:'Repairs',why:'Stains and damaged ceilings are a repair job. Customers have had ceilings fixed after water damage, including vaulted ceilings.'},
 {k:'hole',t:'Holes or dents',svc:'Repairs',why:'Holes and dents are patched and finished as a drywall repair.'},
 {k:'peel',t:'Peeling or worn paint',svc:'Interior paint',why:'Peeling or worn paint is an interior painting job.'},
 {k:'color',t:'Fresh coat or new color',svc:'Interior paint',why:'A fresh coat or new color is an interior painting job, including trim and ceilings.'},
 {k:'walls',t:'New walls or a remodel',svc:'Drywall',why:'New walls are hung, taped and finished as drywall work, and can be painted by the same crew.'}
];
const WB_ROOMS=['Living room','Kitchen','Bedroom','Bathroom','Stairs or hallway','Garage or basement','High or vaulted ceiling','Store or office'];
function wbFinder(C,call,fbBtn){
  let prob=null, room=null;
  const intro=[['1','Tap the problem'],['2','Tap the room'],['3','Get your match']];
  const steps=intro.map(([n,t])=>h('li',null,h('b',null,n),h('span',null,t)));
  const stepsEl=h('ol',{class:'wb-fsteps','aria-label':'How it works'},steps);
  const hint=h('p',{class:'wb-fhint','aria-live':'polite'});
  const pBtns=WB_PROBLEMS.map(p=>{ const ic=h('span',{class:'wb-fic','aria-hidden':'true'}); ic.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+WB_FIND_ICO[p.k]+'</svg>';
    const b=h('button',{type:'button',class:'wb-fp','aria-pressed':'false',onclick:()=>{ prob=p; render(); }},ic,h('span',null,p.t)); return b; });
  const rBtns=WB_ROOMS.map(r=>{ const b=h('button',{type:'button',class:'wb-fr','aria-pressed':'false',onclick:()=>{ room=r; render(); }},r); b._r=r; return b; });
  const result=h('div',{class:'wb-fres',hidden:'','aria-live':'polite'});
  const p2=h('div',{class:'wb-fblock'},h('h3',null,h('span',null,'2'),'Which room?'),h('div',{class:'wb-frs'},rBtns));
  function render(){
    pBtns.forEach(b=>{ const on=prob&&b._p===prob; b.classList.toggle('on',!!on); b.setAttribute('aria-pressed',String(!!on)); });
    rBtns.forEach(b=>{ const on=room===b._r; b.classList.toggle('on',on); b.setAttribute('aria-pressed',String(on)); });
    p2.classList.toggle('dim',!prob);
    const stage=!prob?0:!room?1:2;
    steps.forEach((li,i)=>{ li.classList.toggle('now',i===stage); li.classList.toggle('done',i<stage); });
    hint.textContent=stage===0?'Start here: tap the problem that looks most like yours.':stage===1?'Good. Now tap the room it is in.':'Here is your match. Send it to '+(C.x.owner||'Tyler')+' with one tap.';
    if(stage<2){ result.hidden=true; result.replaceChildren(); return; }
    const svc=(room==='Store or office'&&prob.svc!=='Drywall')?prob.svc+' and Commercial':prob.svc;
    const summary='Hi, I found you on your website. Problem: '+prob.t+'. Room: '+room+'. Can I get an estimate? My name is ';
    const copied=h('span',{class:'wb-fcopied',role:'status'});
    const enc=encodeURIComponent(summary);
    const textBtn=C.tel?h('a',{class:'wb-btn blue',href:C.tel.replace(/^tel:/,'sms:')+'?&body='+enc},ico('chat',16,''),'Text '+(C.x.owner||'Tyler')):null;
    const mailBtn=C.email?h('a',{class:'wb-btn line',href:'mailto:'+C.email+'?subject='+encodeURIComponent('Estimate request: '+prob.t)+'&body='+enc},'Email '+(C.x.owner||'Tyler')):null;
    const copy=h('button',{type:'button',class:'wb-fcopy',onclick:()=>{ const done=()=>{ copied.textContent='Copied. Paste it into your message.'; }; try{ navigator.clipboard.writeText(summary).then(done,()=>{ copied.textContent='Copy not available. Please type it in your message.'; }); }catch(e){ copied.textContent='Copy not available. Please type it in your message.'; } }},'Copy my request to paste');
    result.hidden=false;
    result.replaceChildren(
      h('div',{class:'wb-fres-l'},h('span',{class:'wb-tape light'},'Your match'),h('h3',null,svc),h('p',null,h('b',null,'You picked: '),prob.t+' in '+room.toLowerCase()+'.'),h('p',null,prob.why),(room==='Store or office')?h('p',null,'We also do commercial work, including storefronts and offices.'):null,h('p',{class:'wb-ftip'},'Tip: add a photo of the problem when you message. It helps.')),
      h('div',{class:'wb-fres-r'},h('p',{class:'wb-fnext'},'Send it to '+(C.x.owner||'Tyler')),h('p',{class:'wb-fsub'},'Text is the fastest. Your picks are filled in for you.'),
        h('div',{class:'wb-cta'},textBtn,fbBtn('line','Message on Facebook'),mailBtn),
        h('div',{class:'wb-fmore'},copy,h('button',{type:'button',class:'wb-freset',onclick:()=>{ prob=null; room=null; render(); }},'Start over')),copied,
        h('p',{class:'wb-fdemo'},'In the finished site, you can also attach photos here and send straight to '+(C.x.owner||'Tyler')+'.')));
    if(stage===2&&!matchMedia('(prefers-reduced-motion: reduce)').matches) result.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  const sec=h('section',{class:'wb-sec wb-mist wb-finder',id:'w-finder'},h('div',{class:'wb-wrap'},
    h('div',{class:'wb-sh'},h('span',{class:'wb-tape'},'Fix-it finder'),h('h2',null,'What needs fixing?'),h('p',null,'Answer two quick questions and we will show you the right service. It takes about ten seconds.')),
    stepsEl,hint,
    h('div',{class:'wb-fblock'},h('h3',null,h('span',null,'1'),'What is the problem?'),h('div',{class:'wb-fps'},pBtns)),
    p2,result));
  render();
  return sec;
}
function wbLogo(C,cls){ const u=okUrl(C.x.logoUrl); return u?h('img',{class:'wb-logo '+(cls||''),src:u,alt:C.name||'Logo'}):h('b',{class:'wb-logo-t'},C.name||''); }
function welborn(C){
  const name=C.name||'Welborn Painting & Drywall';
  const A=k=>Array.isArray(C.x[k])?C.x[k]:[];
  const svc=A('svc').filter(s=>s&&s.g&&s.t).slice(0,4).map(s=>({g:String(s.g),d:s.d?String(s.d):'',t:String(s.t).split('|').map(t=>t.trim()).filter(Boolean)}));
  const stats=A('stats').filter(f=>f&&f.k&&f.v).slice(0,4);
  const revs=A('rev').filter(r=>r&&r.t&&r.n).slice(0,3);
  const faq=A('faq').filter(f=>f&&f.q&&f.a).slice(0,8);
  const caps=A('caps').map(t=>typeof t==='string'?t:'');
  const tags=A('tags').map(t=>typeof t==='string'?t:'');
  const own=C.own;
  const heroIx=A('hero').filter(n=>Number.isInteger(n)&&own[n]).slice(0,3);
  const headParts=String(C.x.headline||'Smooth walls.|Clean lines.').split('|');
  const links=[C.x.finder===false?null:['w-finder','Fix-it finder'],svc.length?['w-services','Services']:null,own.length?['w-work','Our work']:null,revs.length?['w-reviews','Reviews']:null,faq.length?['w-faq','FAQ']:null,['w-contact','Contact']].filter(Boolean);
  const call=(cls,label)=>C.tel?h('a',{class:'wb-btn '+cls,href:C.tel},ico('phone',16,''),label||('Call '+C.phoneTxt)):null;
  const fbBtn=(cls,label)=>C.fb?h('a',{class:'wb-btn '+cls,href:C.fb,target:'_blank',rel:'noopener'},ico('i-fb',16,''),label||'Message us on Facebook'):null;

  const top=h('div',{class:'wb-top'},h('div',{class:'wb-wrap wb-top-in'},
    h('span',null,String(C.x.strip||'Licensed and insured · Residential and commercial')),
    C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  const nav=h('header',{class:'wb-nav'},h('div',{class:'wb-wrap wb-nav-in'},
    h('a',{class:'wb-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('w-top');},'aria-label':name},wbLogo(C,'sm'),(()=>{ const u=okUrl(C.x.logoUrl); const ic=u&&/logo\.png$/.test(u)?u.replace(/logo\.png$/,'icon.png'):''; return ic?h('span',{class:'wb-brand-m'},h('img',{class:'wb-ic',src:ic,alt:''}),h('span',{class:'wb-bn'},h('b',null,'Welborn'),h('i',null,'Painting & Drywall'))):null; })()),
    h('nav',{class:'wb-links'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))),
    call('blue sm','Call')),
    h('nav',{class:'wb-mlinks','aria-label':'Sections'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));

  /* hero: headline with a painted stroke, photo collage with a roller wipe */
  const hero=h('section',{class:'wb-hero',id:'w-top'},h('div',{class:'wb-wrap wb-hero-g'},
    h('div',{class:'wb-hero-t'},
      h('span',{class:'wb-tape'},C.cat||'Painting and drywall'),
      h('h1',null,h('span',null,headParts[0]),headParts[1]?[h('br'),h('span',{class:'wb-stroke'},headParts[1])]:null),
      h('p',{class:'wb-lead'},C.tag||''),
      h('div',{class:'wb-cta'},call('blue'),fbBtn('line')),
      stats.length?h('ul',{class:'wb-trust'},stats.slice(0,3).map(s=>h('li',null,h('b',null,String(s.v)),h('span',null,String(s.k))))):null),
    heroIx.length?h('div',{class:'wb-hero-ph','aria-hidden':'true'},
      h('div',{class:'wb-hp wb-hp-a'},bg(h('span'),own[heroIx[0]]),h('i',{class:'wb-roll'})),
      heroIx[1]!=null?h('div',{class:'wb-hp wb-hp-b'},bg(h('span'),own[heroIx[1]])):null,
      heroIx[2]!=null?h('div',{class:'wb-hp wb-hp-c'},bg(h('span'),own[heroIx[2]])):null,
      h('div',{class:'wb-corner'})):null));

  const finder=C.x.finder===false?null:wbFinder(C,call,fbBtn);

  /* band */
  const words=A('band').filter(t=>typeof t==='string'&&t).slice(0,9);
  const band=words.length?h('section',{class:'wb-band','aria-hidden':'true'},h('div',{class:'wb-wrap wb-band-in'},words.map((t,i)=>[i?h('i'):null,h('span',null,t)]))):null;

  /* services: paint chip cards */
  const chipCols=['#3981F0','#0B0F14','#6B7A90','#1B5FD6'];
  const services=svc.length?h('section',{class:'wb-sec wb-mist',id:'w-services'},h('div',{class:'wb-wrap'},
    h('div',{class:'wb-sh'},h('span',{class:'wb-tape'},'What we do'),h('h2',null,C.x.svcTitle?String(C.x.svcTitle):'Pick your finish'),C.x.svcSub?h('p',null,String(C.x.svcSub)):null),
    h('div',{class:'wb-chips'},svc.map((s,i)=>h('article',{class:'wb-chip'},
      h('div',{class:'wb-chip-top',style:'background:'+chipCols[i%chipCols.length]},(()=>{ const a=h('span',{class:'wb-art','aria-hidden':'true'}); a.innerHTML=WB_ART[WB_ART_ORDER[i%4]]; return a; })(),h('b',null,String(i+1).padStart(2,'0')),h('h3',null,s.g)),
      h('div',{class:'wb-chip-body'},s.d?h('p',null,s.d):null,h('ul',null,s.t.map(t=>h('li',null,t))),C.tel?h('a',{class:'wb-chip-call',href:C.tel},'Call for an estimate'):null)))))):null;

  /* work: gallery that slides on its own */
  let work=null;
  if(own.length){
    const all=own.slice(0,12).map((u,i)=>i);
    const ordered=all.filter(i=>!heroIx.includes(i)).concat(all.filter(i=>heroIx.includes(i)));
    const list=ordered.map(i=>own[i]), gcaps=ordered.map(i=>caps[i]||''), gtags=ordered.map(i=>tags[i]||'');
    const n=list.length, EX=3;
    const slide=(i,clone)=>h('figure',{class:'wb-slide','aria-hidden':clone?'true':null},
      h('button',{type:'button',tabindex:clone?'-1':null,'aria-label':'Open photo '+(i+1)+(gcaps[i]?': '+gcaps[i]:''),onclick:()=>bzLightbox(list,gcaps,i)},bg(h('span',{class:'wb-ph'}),list[i])),
      (gtags[i]||gcaps[i])?h('figcaption',null,gtags[i]?h('em',null,gtags[i]):null,gcaps[i]?h('b',null,gcaps[i]):null):null);
    const track=h('div',{class:'wb-track'});
    for(let i=0;i<n;i++) track.append(slide(i,false));
    for(let i=0;i<EX;i++) track.append(slide(i%n,true));
    const view=h('div',{class:'wb-view',tabindex:'0','aria-label':'Photo slider'},track);
    const cnt=h('span',{class:'wb-cnt'});
    const dots=h('div',{class:'wb-dots'},list.map((u,i)=>h('button',{type:'button','aria-label':'Show photo '+(i+1),onclick:()=>{ go(i); user(); }})));
    let idx=0, per=3, paused=matchMedia('(prefers-reduced-motion: reduce)').matches, hold=false, timer=null;
    const place=()=>{ track.style.transform='translateX(-'+(idx*100/(n+EX))+'%)'; const a=((idx%n)+n)%n; cnt.textContent=String(a+1).padStart(2,'0')+' / '+String(n).padStart(2,'0'); [...dots.children].forEach((d,i)=>d.classList.toggle('on',i===a)); };
    const size=()=>{ per=innerWidth<700?1:innerWidth<1060?2:3; track.style.width=((n+EX)*100/per)+'%'; [...track.children].forEach(s=>s.style.flexBasis=(100/(n+EX))+'%'); };
    const anim=on=>{ track.style.transition=on?'transform .8s cubic-bezier(.65,0,.3,1)':'none'; };
    function go(i){ anim(true); idx=i; place(); }
    track.addEventListener('transitionend',e=>{ if(e.target!==track) return; if(idx>=n){ anim(false); idx-=n; place(); void track.offsetWidth; } });
    const next=()=>go(idx+1);
    const prev=()=>{ if(idx<=0){ anim(false); idx=n; place(); void track.offsetWidth; } go(idx-1); };
    const pbtn=h('button',{type:'button',class:'wb-pause','aria-pressed':String(paused)},paused?'Play':'Pause');
    const setPaused=v=>{ paused=v; pbtn.setAttribute('aria-pressed',String(v)); pbtn.textContent=v?'Play':'Pause'; };
    const user=()=>{ if(!paused) restart(); };
    const restart=()=>{ clearInterval(timer); timer=setInterval(()=>{ if(!paused&&!hold&&!document.hidden) next(); },3800); };
    pbtn.addEventListener('click',()=>setPaused(!paused));
    view.addEventListener('mouseenter',()=>{ hold=true; }); view.addEventListener('mouseleave',()=>{ hold=false; });
    view.addEventListener('focusin',()=>{ hold=true; }); view.addEventListener('focusout',()=>{ hold=false; });
    let sx=null; view.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; hold=true; },{passive:true});
    view.addEventListener('touchend',e=>{ hold=false; if(sx==null) return; const dx=e.changedTouches[0].clientX-sx; sx=null; if(Math.abs(dx)>45){ dx<0?next():prev(); user(); } });
    view.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){ next(); user(); } else if(e.key==='ArrowLeft'){ prev(); user(); } });
    size(); place(); addEventListener('resize',size); restart();
    work=h('section',{class:'wb-sec wb-ink wb-work',id:'w-work'},
      h('div',{class:'wb-wrap wb-work-h'},
        h('div',null,h('span',{class:'wb-tape'},'Recent jobs'),h('h2',null,C.x.workTitle?String(C.x.workTitle):'Our work'),h('p',{class:'wb-sub'},C.x.workSub?String(C.x.workSub):'Photos from our jobs. They change on their own, or use the arrows. Tap a photo to see it full size.')),
        h('div',{class:'wb-ctl'},cnt,h('button',{type:'button',class:'wb-arw','aria-label':'Previous photo',onclick:()=>{ prev(); user(); }},'‹'),h('button',{type:'button',class:'wb-arw','aria-label':'Next photo',onclick:()=>{ next(); user(); }},'›'),pbtn)),
      h('div',{class:'wb-wrap wb-wide'},view),
      h('div',{class:'wb-wrap'},dots),
      C.fb?h('div',{class:'wb-wrap'},h('div',{class:'wb-follow'},h('b',null,'See more jobs on Facebook'),fbBtn('blue',(C.x.short||'Welborn')+' on Facebook'))):null);
  }

  /* reviews */
  const reviews=revs.length?h('section',{class:'wb-sec',id:'w-reviews'},h('div',{class:'wb-wrap'},
    h('div',{class:'wb-sh'},h('span',{class:'wb-tape'},'Customer reviews'),h('h2',null,C.x.revTitle?String(C.x.revTitle):'What customers say'),C.x.revNote?h('p',null,String(C.x.revNote)):null),
    h('div',{class:'wb-revs'},revs.map(r=>h('figure',{class:'wb-rev'},h('blockquote',null,String(r.t)),h('figcaption',null,h('b',null,String(r.n)),r.w?h('span',null,String(r.w)):null)))))):null;

  /* about + stats */
  const paras=String(C.about||'').split(/\n+/).filter(Boolean);
  const about=h('section',{class:'wb-sec wb-mist wb-about',id:'w-about'},h('div',{class:'wb-wrap wb-ab-g'},
    h('div',null,h('span',{class:'wb-tape'},'About'),h('h2',null,C.x.aboutTitle?String(C.x.aboutTitle):('About '+name)),paras.map(t=>h('p',null,t)),h('div',{class:'wb-cta'},call('blue'),fbBtn('line'))),
    stats.length?h('dl',{class:'wb-facts'},stats.map(f=>h('div',null,h('dd',null,String(f.v)),h('dt',null,String(f.k))))):null));

  /* faq */
  const faqEl=faq.length?h('section',{class:'wb-sec',id:'w-faq'},h('div',{class:'wb-wrap wb-faq-g'},
    h('div',null,h('span',{class:'wb-tape'},'Good to know'),h('h2',null,'Common questions')),
    h('div',{class:'wb-qa'},faq.map((f,i)=>h('details',i===0?{open:''}:null,h('summary',null,String(f.q)),h('p',null,String(f.a))))))):null;

  /* contact */
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const contact=h('section',{class:'wb-contact',id:'w-contact'},
    h('div',{class:'wb-wrap wb-ct-g'},
      h('div',{class:'wb-ct-card'},
        h('span',{class:'wb-tape light'},'Get an estimate'),
        h('h2',null,C.x.ctTitle?String(C.x.ctTitle):'Tell us about your walls.'),
        h('p',null,C.x.ctText?String(C.x.ctText):'Call or message us about your project.'),
        C.tel?h('a',{class:'wb-phone',href:C.tel},C.phoneTxt):null,
        h('div',{class:'wb-cta'},fbBtn('light'),C.maps?h('a',{class:'wb-btn ghostl',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Map'):null),
        C.x.note?h('p',{class:'wb-note'},String(C.x.note)):null,
        socials(C)),
      (C.city||C.addr)?h('div',{class:'wb-map'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map of '+(C.city||name),referrerpolicy:'no-referrer-when-downgrade'})):null));

  const foot=h('footer',{class:'wb-foot'},h('div',{class:'wb-wrap wb-foot-in'},h('span',{class:'wb-plate'},wbLogo(C,'sm')),h('span',null,[C.cat,C.city].filter(Boolean).join(' · ')),socials(C)),
    h('div',{class:'wb-wrap wb-legalw'},h('div',{class:'wb-legal'},h('span',null,'© '+new Date().getFullYear()+' '+name),h('span',null,'Site by Riverbend Web Co.'))));
  return h('div',{class:'demo wb on'},top,nav,hero,finder,band,services,work,reviews,about,faqEl,contact,foot);
}

/* ===================== BIG BILL'S: chalkboard deli with a sandwich builder ===================== */
const BB_OPT={
  bread:[['Pretzel roll','#8A4B22'],['Croissant','#E2A33B'],['Bagel','#C98F4E'],['Wheat','#A8733A'],['White','#F0D9A6']],
  meat:[['Corned beef','#C45A68'],['Roast beef','#9A3B33'],['Turkey','#E9B9A2'],['Chicken salad','#F3E6B5'],['Veggie','']],
  cheese:[['Swiss','#F6D45E'],['Cheddar','#F0A238'],['Provolone','#FFF0B5'],['No cheese','']],
  tops:[['Lettuce','#5BAE4C'],['Tomato','#E0432F'],['Onion','#B67BC9'],['Pickles','#7FA53A'],['Sauerkraut','#E4EAB8'],['Peppers','#D63A2A']],
  sauce:[['Mustard','#E8B400'],['Mayo','#FFFEF2'],['Horseradish','#EEF1E4'],['Thousand Island','#F08A5D'],['Honey mustard','#E9A81A']],
  heat:[['Toasted'],['Cold']],
  side:[['Homemade chips','#F2C14E'],['Tomato soup','#D2462B'],['Corned beef & cabbage soup','#E9D9A6'],['No side','']],
  drink:[['Coffee','#6B3F1D'],['Latte','#B07844'],['Cold brew','#4A2A14'],['No drink','']]};
const BB_PRICE_DEF={meat:{'Corned beef':9.5,'Roast beef':9.5,'Turkey':9,'Chicken salad':8.75,'Veggie':8},bread:{'Pretzel roll':1,'Croissant':1,'Bagel':.75,'Wheat':0,'White':0},cheese:{'Swiss':.75,'Cheddar':.75,'Provolone':.75,'No cheese':0},tops:{'Lettuce':0,'Tomato':0,'Onion':0,'Pickles':0,'Sauerkraut':.5,'Peppers':.5},sauce:{},heat:{},side:{'Homemade chips':1.75,'Tomato soup':3.5,'Corned beef & cabbage soup':4.25,'No side':0},drink:{'Coffee':2.5,'Latte':4.25,'Cold brew':3.75,'No drink':0}};
let BB_UID=0;
function bbSvg(s,cls,wide){
  const id='bb'+(++BB_UID)+'_', W=300, defs=[]; let y=252, n=0; const out=[];
  const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const hx=a=>'#'+a.map(v=>clamp(v).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>{ const A=rgb(a),B=rgb(b); return hx(A.map((v,i)=>v+(B[i]-v)*t)); };
  const lt=(c,t)=>mix(c,'#ffffff',t), dk=(c,t)=>mix(c,'#000000',t);
  let gi=0;
  const grad=(c,a,b)=>{ const g=id+'g'+(gi++); defs.push('<linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+lt(c,a==null?.22:a)+'"/><stop offset=".55" stop-color="'+c+'"/><stop offset="1" stop-color="'+dk(c,b==null?.24:b)+'"/></linearGradient>'); return 'url(#'+g+')'; };
  const hgrad=(c)=>{ const g=id+'g'+(gi++); defs.push('<linearGradient id="'+g+'" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+dk(c,.18)+'"/><stop offset=".3" stop-color="'+lt(c,.12)+'"/><stop offset=".7" stop-color="'+c+'"/><stop offset="1" stop-color="'+dk(c,.2)+'"/></linearGradient>'); return 'url(#'+g+')'; };
  let rs=7; const rnd=()=>{ rs=(rs*9301+49297)%233280; return rs/233280; };
  const col=(g,nm)=>{ const f=BB_OPT[g].find(o=>o[0]===nm); return f?f[1]:'#999'; };
  const wave=(x0,x1,yy,amp,k,ph,steps)=>{ const P=[]; steps=steps||44; for(let i=0;i<=steps;i++){ const t=i/steps; P.push([x0+(x1-x0)*t,yy+amp*Math.sin(ph+t*Math.PI*2*k)]); } return P; };
  const pts=P=>P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L');
  const band=(yy,hh,amp,k,ph,x0,x1)=>{ const T=wave(x0,x1,yy,amp,k,ph), B=wave(x0,x1,yy+hh,amp,k,ph+1.7).reverse(); return {d:'M'+pts(T)+' Q'+(x1+7)+','+(yy+hh/2)+' '+B[0][0]+','+B[0][1]+' L'+pts(B)+' Q'+(x0-7)+','+(yy+hh/2)+' '+T[0][0]+','+T[0][1]+'Z', top:'M'+pts(T), bot:'M'+pts(B.slice().reverse())}; };
  const L=(inner,h2)=>{ out.push('<g class="bbl" style="--i:'+(n++)+'">'+inner+'</g>'); y-=h2; };
  const shine=(top)=>'<path d="'+top+'" fill="none" stroke="#fff" stroke-width="1.6" opacity=".38" stroke-linecap="round"/>';
  const toasted=s.heat==='Toasted';
  const bc0=col('bread',s.bread), bc=toasted?mix(bc0,'#8A4B12',.22):bc0;
  const sliced=(s.bread==='Wheat'||s.bread==='White'), crumb=s.bread==='White'?'#FBF1D6':'#D9B27A';
  /* heel */
  if(sliced){
    const h2=22, yy=y-h2; L('<rect x="44" y="'+yy+'" width="212" height="'+h2+'" rx="7" fill="'+grad(dk(bc,.25),.1,.3)+'"/><rect x="49" y="'+(yy+3)+'" width="202" height="'+(h2-7)+'" rx="4" fill="'+(toasted?mix(crumb,'#B07A2E',.45):crumb)+'"/><g fill="'+dk(crumb,.18)+'" opacity=".35">'+Array.from({length:14},()=>'<circle cx="'+(56+rnd()*188).toFixed(0)+'" cy="'+(yy+5+rnd()*(h2-10)).toFixed(0)+'" r="'+(0.8+rnd()*1.2).toFixed(1)+'"/>').join('')+'</g>',h2);
  } else {
    const h2=30, yy=y-h2; let ex='';
    if(s.bread==='Croissant') ex='<g fill="none" stroke="'+dk(bc,.3)+'" stroke-width="2" opacity=".55">'+[70,100,130,160,190,220].map(x=>'<path d="M'+x+' '+(yy+2)+' q-6 '+(h2/2)+' 4 '+(h2-4)+'"/>').join('')+'</g>';
    L('<path d="M42 '+yy+'h216v'+(h2-16)+'q0 '+16+' -18 16H60q-18 0-18-16z" fill="'+grad(dk(bc,.12),.12,.3)+'"/>'+ex+'<path d="M52 '+(yy+h2-10)+'h196" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".16"/><path d="M42 '+yy+'h216" stroke="'+dk(bc,.35)+'" stroke-width="3" opacity=".5"/>',h2);
  }
  /* spread */
  if(s.sauce){ const c=col('sauce',s.sauce), b=band(y-8,7,1.6,5,.4,38,262); const drips=[62,118,188,236].map((x,i)=>'<path d="M'+x+' '+(y-3)+'q3 '+(7+i%2*5)+' 6 0z" fill="'+grad(c,.1,.15)+'"/>').join('');
    L('<path d="'+b.d+'" fill="'+grad(c,.3,.2)+'"/>'+drips+shine(b.top),6); }
  /* meat */
  if(s.meat==='Veggie'){
    const h2=14, b=band(y-h2,h2,2,6,1,40,260); const av='#8DBE4F';
    let cuc=''; for(let i=0;i<6;i++){ const cx=66+i*34; cuc+='<ellipse cx="'+cx+'" cy="'+(y-h2-3)+'" rx="17" ry="6.5" fill="'+grad('#5E9B3A',.1,.3)+'"/><ellipse cx="'+cx+'" cy="'+(y-h2-4)+'" rx="12" ry="3.6" fill="#CFE6A0" opacity=".8"/>'; }
    L('<path d="'+b.d+'" fill="'+grad(av,.2,.28)+'"/><path d="'+b.top+'" stroke="#3F6B26" stroke-width="2.5" fill="none" opacity=".5"/>'+cuc,h2+4);
  } else if(s.meat==='Chicken salad'){
    const h2=28, yy=y-h2, c=col('meat',s.meat); let bump='<path d="M44 '+y+'Q34 '+(y-h2/2)+' 44 '+(yy+12)+'';
    for(let x=44;x<256;x+=17.6) bump+=' q8.8 -'+(10+rnd()*6).toFixed(0)+' 17.6 0';
    bump+=' Q266 '+(y-h2/2)+' 256 '+y+'z" fill="'+grad(c,.2,.26)+'"/>';
    let chunks=''; for(let i=0;i<34;i++){ const r=rnd(), cx=48+rnd()*204, cy=yy+10+rnd()*(h2-8), t=r<.5?['#FFFBEA',.9]:r<.75?['#D9BF7A',.8]:r<.88?['#8FBF5A',.9]:['#B02A3A',.95]; chunks+=t[0]==='#8FBF5A'?'<rect x="'+cx.toFixed(0)+'" y="'+cy.toFixed(0)+'" width="6" height="3" rx="1" fill="'+t[0]+'" opacity="'+t[1]+'"/>':'<ellipse cx="'+cx.toFixed(0)+'" cy="'+cy.toFixed(0)+'" rx="'+(3+rnd()*3).toFixed(1)+'" ry="'+(2+rnd()*2).toFixed(1)+'" fill="'+t[0]+'" opacity="'+t[1]+'"/>'; }
    L(bump+chunks,h2-4);
  } else {
    const nm=s.meat, c=col('meat',nm), amp=nm==='Turkey'?4:3, k=nm==='Turkey'?4:3, h2=15;
    let g='';
    [[y-h2-8,0.2],[y-h2+2,1.9]].forEach(([yy,ph],i)=>{ const b=band(yy,h2,amp,k,ph,36+i*4,264-i*4); g+='<path d="'+b.d+'" fill="'+grad(i?dk(c,.08):c,.2,.28)+'"/><path d="'+b.d+'" fill="none" stroke="'+dk(c,.4)+'" stroke-width="1.8" opacity=".55"/>'+shine(b.top);
      if(nm==='Corned beef') g+='<g fill="none" stroke="#FFD9DF" stroke-width="1.8" stroke-linecap="round" opacity=".55">'+[0,1,2,3].map(j=>'<path d="M'+(56+j*52+i*20)+' '+(yy+5+j%2*4)+' q12 -5 26 2"/>').join('')+'</g>';
      if(nm==='Roast beef') g+='<path d="M44 '+(yy+h2)+'H256" stroke="#5A2620" stroke-width="3" opacity=".35"/><g fill="#C46A5E" opacity=".35">'+[70,120,180,230].map(x=>'<ellipse cx="'+x+'" cy="'+(yy+6)+'" rx="12" ry="2.5"/>').join('')+'</g>';
      if(nm==='Turkey') g+='<g fill="none" stroke="#fff" stroke-width="1.4" opacity=".4">'+[0,1,2,3,4].map(j=>'<path d="M'+(50+j*44)+' '+(yy+4)+' q8 6 0 11"/>').join('')+'</g>'; });
    L(g,h2+9);
  }
  /* cheese */
  if(s.cheese!=='No cheese'){ const c=col('cheese',s.cheese), h2=8, b=band(y-h2,h2,0.8,2,.6,36,264);
    const m2=toasted?9:0, gg=grad(c,.1,.2);
    const dl='<path d="M36 '+y+'q-1 '+(12+m2)+' 5 '+(16+m2)+' 4-8 8-16z" fill="'+gg+'"/><path d="M264 '+y+'q1 '+(11+m2)+' -5 '+(15+m2)+' -4-8 -8-15z" fill="'+gg+'"/><path d="M142 '+y+'q4 '+(9+m2)+' 10 '+(11+m2)+' 4-6 6-11z" fill="'+gg+'"/>'+(toasted?'<path d="M96 '+y+'q3 '+(10+m2)+' 8 '+(8+m2)+' 3-6 4-8zM204 '+y+'q3 '+(12+m2)+' 8 '+(9+m2)+' 3-6 4-9z" fill="'+gg+'"/>':'');
    let holes=''; if(s.cheese==='Swiss') holes='<g fill="'+dk(c,.28)+'" opacity=".75">'+[[78,4.5],[130,3.5],[190,5],[232,3.5]].map(p=>'<ellipse cx="'+p[0]+'" cy="'+(y-4)+'" rx="'+p[1]+'" ry="'+(p[1]*.8)+'"/>').join('')+'</g>';
    L('<path d="'+b.d+'" fill="'+grad(c,.3,.22)+'"/>'+dl+holes+shine(b.top),h2-1); }
  /* toppings in the order picked */
  s.tops.forEach(t=>{ const c=col('tops',t);
    if(t==='Lettuce'){ const h2=16; const b1=band(y-h2-3,h2,5,7,0,34,266), b2=band(y-h2+2,h2-4,4,6,2.2,38,262);
      L('<path d="'+b1.d+'" fill="'+grad(dk(c,.15),.1,.3)+'"/><path d="'+b2.d+'" fill="'+grad(lt(c,.1),.3,.2)+'"/><g fill="none" stroke="#E8F7C8" stroke-width="1.3" opacity=".55">'+[60,110,160,210].map(x=>'<path d="M'+x+' '+(y-h2+4)+' q5 5 2 10"/>').join('')+'</g>'+shine(b2.top),h2-2);
    } else if(t==='Tomato'){ const h2=13; let g=''; for(let i=0;i<4;i++){ const x=46+i*48+(i%2)*4, yy=y-h2+(i%2?1:-1); g+='<rect x="'+x+'" y="'+yy+'" width="56" height="'+h2+'" rx="6.5" fill="'+grad(c,.18,.3)+'"/><rect x="'+(x+3)+'" y="'+(yy+3)+'" width="50" height="'+(h2-6)+'" rx="3.5" fill="#F26A4F" opacity=".7"/><g fill="#FFE7A8" opacity=".9"><ellipse cx="'+(x+16)+'" cy="'+(yy+h2/2)+'" rx="2.4" ry="1.4"/><ellipse cx="'+(x+30)+'" cy="'+(yy+h2/2+.5)+'" rx="2.4" ry="1.4"/><ellipse cx="'+(x+43)+'" cy="'+(yy+h2/2)+'" rx="2.4" ry="1.4"/></g>'; } L(g,h2);
    } else if(t==='Onion'){ const h2=9; let g='<path d="'+band(y-h2,h2,1,5,0,44,256).d+'" fill="'+grad('#E9D3F0',.3,.2)+'"/>'; g+='<g fill="none" stroke="'+dk(c,.05)+'" stroke-width="1.8" opacity=".85">'+[56,92,128,164,200,232].map((x,i)=>'<path d="M'+x+' '+(y-h2+1)+' q'+(8+i%2*3)+' -'+(7+i%3*2)+' '+(18)+' 2"/>').join('')+'</g>'; L(g,h2-1);
    } else if(t==='Pickles'){ const h2=13; let g=''; for(let i=0;i<7;i++){ const cx=58+i*31, yy=y-h2/2+(i%2?-1:1); g+='<ellipse cx="'+cx+'" cy="'+yy+'" rx="17" ry="'+(h2/2)+'" fill="'+grad('#5B8A22',.05,.3)+'"/><ellipse cx="'+cx+'" cy="'+(yy-.5)+'" rx="13.5" ry="'+(h2/2-2)+'" fill="#B7D366"/><ellipse cx="'+cx+'" cy="'+(yy-.5)+'" rx="7" ry="2" fill="#E6F2B8" opacity=".8"/>'; } L(g,h2-1);
    } else if(t==='Sauerkraut'){ const h2=14, b=band(y-h2,h2,3,6,.8,40,260); let g='<path d="'+b.d+'" fill="'+grad('#DDE59E',.2,.25)+'"/><g fill="none" stroke="#F3F7C8" stroke-width="2" stroke-linecap="round" opacity=".9">'; for(let i=0;i<14;i++){ const x=48+i*15.5; g+='<path d="M'+x+' '+(y-h2+3+(i%3)*3)+' q6 -4 12 1 t10 -1"/>'; } g+='</g><path d="'+b.bot+'" stroke="#A9B35C" stroke-width="1.6" fill="none" opacity=".6"/>'; L(g,h2-2);
    } else if(t==='Peppers'){ const h2=12; let g=''; for(let i=0;i<7;i++){ const x=50+i*30, cc=i%2?'#3F9B3F':'#D63A2A'; g+='<path d="M'+x+' '+(y-1)+'q10 -'+(h2+2)+' 26 0l-7 0q-6 -'+(h2-5)+' -12 0z" fill="'+grad(cc,.2,.3)+'" transform="rotate('+((i%3)-1)*4+' '+(x+13)+' '+y+')"/>'; } L(g,h2-5);
    }
  });
  /* top */
  if(sliced){ const h2=34, yy=y-h2; L('<path d="M44 '+y+'V'+(yy+16)+'q0 -16 20 -16h172q20 0 20 16V'+y+'z" fill="'+grad(dk(bc,.25),.12,.3)+'"/><rect x="50" y="'+(yy+6)+'" width="200" height="'+(h2-9)+'" rx="6" fill="'+(toasted?mix(crumb,'#B07A2E',.45):crumb)+'"/><path d="M60 '+(yy+4)+'q90 -6 180 0" stroke="#fff" stroke-width="3" opacity=".3" fill="none" stroke-linecap="round"/><g fill="'+dk(crumb,.18)+'" opacity=".35">'+Array.from({length:16},()=>'<circle cx="'+(58+rnd()*184).toFixed(0)+'" cy="'+(yy+9+rnd()*(h2-18)).toFixed(0)+'" r="'+(0.8+rnd()*1.2).toFixed(1)+'"/>').join('')+'</g>',h2);
  } else {
    const h2=52, yy=y-h2; let ex='';
    if(s.bread==='Pretzel roll') ex='<g fill="none" stroke="'+lt(bc,.28)+'" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="M105 '+(yy+14)+'l14 16M140 '+(yy+9)+'l14 20M176 '+(yy+14)+'l14 16"/></g><g fill="#fff" opacity=".92">'+Array.from({length:22},()=>{ const px=82+rnd()*136, py=yy+10+rnd()*28; return '<rect x="'+px.toFixed(0)+'" y="'+py.toFixed(0)+'" width="'+(3+rnd()*2).toFixed(1)+'" height="2.2" rx=".8" transform="rotate('+(rnd()*90).toFixed(0)+' '+px.toFixed(0)+' '+py.toFixed(0)+')"/>'; }).join('')+'</g>';
    if(s.bread==='Croissant') ex='<g fill="none" stroke="'+dk(bc,.32)+'" stroke-width="2.2" opacity=".6">'+[72,100,128,156,184,212].map(x=>'<path d="M'+x+' '+(yy+h2-2)+' q-'+(10+(x%3)*2)+' -'+(h2-12)+' '+(x<150?12:-4)+' -'+(h2-6)+'"/>').join('')+'</g><g fill="none" stroke="'+lt(bc,.35)+'" stroke-width="2" opacity=".5">'+[86,114,142,170,198].map(x=>'<path d="M'+x+' '+(yy+h2-3)+' q-8 -'+(h2-16)+' 4 -'+(h2-10)+'"/>').join('')+'</g>';
    if(s.bread==='Bagel') ex='<g fill="#FFF4D2">'+Array.from({length:26},()=>{ const px=84+rnd()*132, py=yy+12+rnd()*26; return '<ellipse cx="'+px.toFixed(0)+'" cy="'+py.toFixed(0)+'" rx="3.2" ry="1.6" transform="rotate('+(rnd()*180).toFixed(0)+' '+px.toFixed(0)+' '+py.toFixed(0)+')"/>'; }).join('')+'</g>';
    const grill=toasted?'<g stroke="#3B1D08" stroke-width="4.5" stroke-linecap="round" opacity=".38"><path d="M92 '+(yy+30)+'l22 -20M122 '+(yy+30)+'l24 -22M154 '+(yy+30)+'l24 -22M186 '+(yy+30)+'l22 -20"/></g>':'';
    L('<path d="M42 '+y+'V'+(yy+30)+'Q42 '+yy+' 150 '+yy+'Q258 '+yy+' 258 '+(yy+30)+'V'+y+'z" fill="'+hgrad(bc)+'"/><path d="M42 '+y+'V'+(yy+30)+'Q42 '+yy+' 150 '+yy+'Q258 '+yy+' 258 '+(yy+30)+'V'+y+'z" fill="'+grad(bc,.2,.3)+'" opacity=".55"/>'+ex+grill+'<path d="M64 '+(yy+20)+'Q100 '+(yy+4)+' 160 '+(yy+4)+'" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".3"/><path d="M42 '+y+'h216" stroke="'+dk(bc,.4)+'" stroke-width="3" opacity=".5"/>',h2);
  }
  const top=y, vb=Math.min(top-52,140), X0=wide?-62:-16, WW=wide?424:332;
  const sh=id+'sh', cl=id+'cl', cr=id+'cr';
  const stackG=out.join('');
  const paper='<g><path d="M6 249L294 249L306 266L-6 266Z" fill="#F3F5F0" opacity=".96"/><path d="M6 249L294 249L306 266L-6 266Z" fill="none" stroke="#C9D1CB" stroke-width="1.4"/><path d="M40 252L34 264M120 252L116 264M200 252L206 264M262 252L270 264" stroke="#D3DAD5" stroke-width="1.2"/><path d="M-6 266L306 266" stroke="#9FA9A3" stroke-width="2" opacity=".5"/></g>';
  let crumbs='<g fill="#B9803F" opacity=".75">'; for(let i=0;i<12;i++){ crumbs+='<ellipse cx="'+(10+rnd()*280).toFixed(0)+'" cy="'+(252+rnd()*11).toFixed(0)+'" rx="'+(1+rnd()*1.6).toFixed(1)+'" ry="'+(0.8+rnd()).toFixed(1)+'"/>'; } crumbs+='</g>';
  const pickle='<g transform="rotate(-5 190 258)"><rect x="150" y="252" width="66" height="12" rx="6" fill="'+grad('#5B8A22',.05,.3)+'"/><rect x="156" y="254" width="54" height="3" rx="1.5" fill="#B7D366" opacity=".8"/><g fill="#9DBB4A">'+[162,172,182,192,202].map((x,i)=>'<circle cx="'+x+'" cy="'+(259+(i%2))+'" r="1.4"/>').join('')+'</g></g>';
  const toothY=top+4;
  const pick='<g transform="rotate(-7 118 '+toothY+')"><rect x="116.8" y="'+(toothY-44)+'" width="2.4" height="58" rx="1.2" fill="#E8C98B" stroke="#B88A3A" stroke-width=".6"/><path d="M119.2 '+(toothY-44)+'h38l-6 6.5 6 6.5h-38z" fill="#F5B800"/><path d="M119.2 '+(toothY-44)+'h7v13h-7z" fill="#D8372B"/><text x="128.5" y="'+(toothY-34)+'" font-family="Arial,sans-serif" font-size="6.6" font-weight="800" fill="#14201A">BILL’S</text></g>';
  let steam=''; if(toasted){ steam='<g class="bbsteam" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round">'+[80,150,214].map((x,i)=>'<path class="bbst" style="animation-delay:'+(i*0.6)+'s" d="M'+x+' '+(top-4)+'c-9 -9 9 -15 0 -26c-8 -9 8 -14 2 -24"/>').join('')+'</g>'; }
  const half=(cp,tr)=>'<g'+(tr?' transform="'+tr+'"':'')+'><g clip-path="url(#'+cp+')">'+stackG+'</g></g>';
  const cut=half(cl,'')+half(cr,'translate(9 0) rotate(1.8 230 252)');
  const clips='<clipPath id="'+cl+'"><path d="M-200 -200H168L136 330H-200Z"/></clipPath><clipPath id="'+cr+'"><path d="M168 -200H500V330H136Z"/></clipPath>';
  const slots=wide?bbDrink(s.drink)+bbSide(s.side):'';
  return '<svg class="'+(cls||'')+'" viewBox="'+X0+' '+vb+' '+WW+' '+(272-vb)+'" role="img" aria-label="Your sandwich" preserveAspectRatio="xMidYMax meet"><defs>'+defs.join('')+clips+'<radialGradient id="'+sh+'"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="150" cy="262" rx="150" ry="9" fill="url(#'+sh+')"/>'+paper+crumbs+slots+cut+pickle+pick+steam+'</svg>';
}
function bbDrink(k){
  if(!k||k==='No drink') return '';
  const st='<g class="bbsteam" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path class="bbst" d="M-34 196c-6 -7 6 -11 0 -19"/><path class="bbst" style="animation-delay:.5s" d="M-22 196c-6 -7 6 -11 0 -19"/></g>';
  if(k==='Coffee') return '<g transform="translate(-52 0)"><path d="M0 214h44v20a18 18 0 0 1-18 18H18a18 18 0 0 1-18-18z" fill="#fff" stroke="#C9D1CB" stroke-width="1.5"/><path d="M44 222h6a9 9 0 0 1 0 18h-8" fill="none" stroke="#fff" stroke-width="5"/><path d="M4 218h36v7H4z" fill="#3A2312"/><rect x="2" y="238" width="40" height="5" fill="#F5B800" opacity=".9"/></g>'+st.replace(/-34/g,'-30').replace(/-22/g,'-18').replace(/196/g,'210').replace(/177/g,'191');
  if(k==='Latte') return '<g transform="translate(-54 0)"><path d="M0 206h46l-3 40a8 8 0 0 1-8 7H11a8 8 0 0 1-8-7z" fill="#EFE7DA" opacity=".95" stroke="#C9D1CB" stroke-width="1.5"/><path d="M4 210h38l-1.5 14h-35z" fill="#F7F1E6"/><path d="M23 222c-6 -4 -9 -9 -4 -11 3-1 4 1 4 3 0-2 1-4 4-3 5 2 2 7 -4 11z" fill="#7A4A22"/><path d="M5 226h36l-2 18a6 6 0 0 1-6 5H13a6 6 0 0 1-6-5z" fill="#B07844"/></g>';
  return '<g transform="translate(-52 0)"><path d="M2 204h44l-5 46a5 5 0 0 1-5 4H12a5 5 0 0 1-5-4z" fill="#CFE4F2" opacity=".55" stroke="#9FB9CA" stroke-width="1.5"/><path d="M6 216h36l-3 33a4 4 0 0 1-4 3H13a4 4 0 0 1-4-3z" fill="#4A2A14"/><g fill="#EAF6FF" opacity=".75"><rect x="12" y="220" width="9" height="9" rx="2" transform="rotate(12 16 224)"/><rect x="26" y="226" width="10" height="9" rx="2" transform="rotate(-10 30 230)"/><rect x="16" y="236" width="9" height="8" rx="2"/></g><rect x="0" y="200" width="48" height="6" rx="3" fill="#E8EEF2" stroke="#9FB9CA"/><path d="M30 202L36 176" stroke="#D8372B" stroke-width="3" stroke-linecap="round"/></g>';
}
function bbSide(k){
  if(!k||k==='No side') return '';
  if(k==='Homemade chips') return '<g transform="translate(300 0)"><path d="M0 232h60l-8 22H8z" fill="#D8372B"/><path d="M10 232l-4-10M30 232l-2-12M50 232l4-11" stroke="#D8372B" stroke-width="2"/><g stroke="#B9791C" stroke-width="1"><ellipse cx="14" cy="222" rx="13" ry="7" fill="#F2C14E" transform="rotate(-20 14 222)"/><ellipse cx="32" cy="216" rx="14" ry="7" fill="#F5CE66" transform="rotate(12 32 216)"/><ellipse cx="48" cy="223" rx="12" ry="7" fill="#EFB83C" transform="rotate(25 48 223)"/><ellipse cx="26" cy="228" rx="12" ry="6" fill="#F5CE66" transform="rotate(-6 26 228)"/></g><path d="M0 232h60" stroke="#fff" stroke-width="2" opacity=".5"/></g>';
  const tom=k==='Tomato soup'; const broth=tom?'#D2462B':'#E9D9A6';
  return '<g transform="translate(298 0)"><g class="bbsteam" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path class="bbst" d="M20 214c-6 -7 6 -11 0 -19"/><path class="bbst" style="animation-delay:.5s" d="M34 214c-6 -7 6 -11 0 -19"/></g><path d="M0 222h64a32 32 0 0 1-32 32A32 32 0 0 1 0 222z" fill="#fff" stroke="#C9D1CB" stroke-width="1.5"/><ellipse cx="32" cy="222" rx="30" ry="6" fill="'+broth+'"/>'+(tom?'<path d="M20 221q12 -4 24 0" stroke="#FFD9C8" stroke-width="2" fill="none" opacity=".8"/>':'<g><rect x="16" y="219" width="6" height="4" rx="1.5" fill="#C45A68"/><rect x="30" y="221" width="6" height="4" rx="1.5" fill="#C45A68"/><rect x="40" y="219" width="7" height="3" rx="1.5" fill="#8FBF5A"/></g>')+'<rect x="6" y="238" width="52" height="4" fill="#F5B800" opacity=".9"/></g>';
}
function bbShade(c,t){ const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)); const k=t>0?255:0, a=Math.abs(t); return '#'+v.map(x=>Math.round(x+(k-x)*a).toString(16).padStart(2,'0')).join(''); }
function bbIcon(g,n){
  const o=(BB_OPT[g].find(q=>q[0]===n)||[])[1]||'#999', D=t=>bbShade(o,-t), Lg=t=>bbShade(o,t);
  const wrap=b=>'<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">'+b+'</svg>';
  const hl=(d,w)=>'<path d="'+d+'" fill="none" stroke="#fff" stroke-width="'+(w||3)+'" stroke-linecap="round" opacity=".4"/>';
  if(g==='side'){
    if(n==='Homemade chips') return wrap('<path d="M8 36h48l-6 20H14z" fill="#D8372B"/><path d="M8 36h48" stroke="#fff" stroke-width="3" opacity=".6"/><g stroke="#B9791C" stroke-width="1.2"><ellipse cx="20" cy="30" rx="12" ry="7" fill="#F2C14E" transform="rotate(-20 20 30)"/><ellipse cx="38" cy="24" rx="13" ry="7" fill="#F7D069" transform="rotate(14 38 24)"/><ellipse cx="46" cy="33" rx="11" ry="6.5" fill="#EFB83C" transform="rotate(25 46 33)"/><ellipse cx="30" cy="36" rx="12" ry="6" fill="#F7D069"/></g>');
    if(n==='No side') return wrap('<circle cx="32" cy="32" r="20" fill="none" stroke="#9AA8A0" stroke-width="4"/><path d="M18 46L46 18" stroke="#9AA8A0" stroke-width="4" stroke-linecap="round"/>');
    const tom=n==='Tomato soup', br=tom?'#D2462B':'#E9D9A6';
    return wrap('<g fill="none" stroke="#9AA8A0" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M24 16c-5 -6 5 -9 0 -14"/><path d="M38 16c-5 -6 5 -9 0 -14"/></g><path d="M6 28h52a26 26 0 0 1-26 26A26 26 0 0 1 6 28z" fill="#fff" stroke="#C9D1CB" stroke-width="2"/><ellipse cx="32" cy="28" rx="26" ry="6" fill="'+br+'"/>'+(tom?'<path d="M18 27q14 -5 28 0" stroke="#FFD9C8" stroke-width="2.4" fill="none"/>':'<rect x="16" y="25" width="7" height="5" rx="2" fill="#C45A68"/><rect x="30" y="27" width="7" height="4" rx="2" fill="#C45A68"/><rect x="42" y="25" width="8" height="4" rx="2" fill="#8FBF5A"/>')+'<rect x="10" y="40" width="44" height="4" fill="#F5B800"/>');
  }
  if(g==='drink'){
    if(n==='No drink') return wrap('<circle cx="32" cy="32" r="20" fill="none" stroke="#9AA8A0" stroke-width="4"/><path d="M18 46L46 18" stroke="#9AA8A0" stroke-width="4" stroke-linecap="round"/>');
    if(n==='Coffee') return wrap('<g fill="none" stroke="#9AA8A0" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M22 14c-5 -6 5 -9 0 -13"/><path d="M34 14c-5 -6 5 -9 0 -13"/></g><path d="M8 22h38v18a16 16 0 0 1-16 16H24A16 16 0 0 1 8 40z" fill="#fff" stroke="#C9D1CB" stroke-width="2"/><path d="M46 28h5a8 8 0 0 1 0 16h-7" fill="none" stroke="#fff" stroke-width="5"/><path d="M46 28h5a8 8 0 0 1 0 16h-7" fill="none" stroke="#C9D1CB" stroke-width="1.4"/><path d="M11 26h32v6H11z" fill="#3A2312"/><rect x="9" y="46" width="36" height="4" fill="#F5B800"/>');
    if(n==='Latte') return wrap('<path d="M8 14h40l-4 36a8 8 0 0 1-8 7H20a8 8 0 0 1-8-7z" fill="#EFE7DA" stroke="#C9D1CB" stroke-width="2"/><path d="M12 18h32l-2 12H14z" fill="#F7F1E6"/><path d="M28 28c-7 -4 -10 -9 -5 -11 3-1 5 1 5 3 0-2 2-4 5-3 5 2 2 7 -5 11z" fill="#7A4A22"/><path d="M13 32h30l-2 18a6 6 0 0 1-6 5H21a6 6 0 0 1-6-5z" fill="#B07844"/><path d="M48 22h4a7 7 0 0 1 0 14h-5" fill="none" stroke="#EFE7DA" stroke-width="4"/>');
    return wrap('<path d="M32 4L40 34" stroke="#D8372B" stroke-width="3.4" stroke-linecap="round"/><path d="M12 22h36l-5 34a4 4 0 0 1-4 3H21a4 4 0 0 1-4-3z" fill="#CFE4F2" opacity=".7" stroke="#9FB9CA" stroke-width="2"/><path d="M15 30h30l-3 25H18z" fill="#4A2A14"/><g fill="#EAF6FF" opacity=".8"><rect x="19" y="34" width="10" height="10" rx="2" transform="rotate(12 24 39)"/><rect x="31" y="40" width="11" height="10" rx="2" transform="rotate(-10 36 45)"/></g><rect x="10" y="18" width="40" height="6" rx="3" fill="#E8EEF2" stroke="#9FB9CA" stroke-width="1.6"/>');
  }
  if(g==='bread'){
    if(n==='Pretzel roll') return wrap('<path d="M7 46V34Q7 13 32 13Q57 13 57 34V46Q57 52 51 52H13Q7 52 7 46Z" fill="'+o+'"/><path d="M7 44h50" stroke="'+D(.35)+'" stroke-width="3" opacity=".5"/>'+hl('M14 32Q22 20 36 19',4)+'<g fill="#fff">'+[[24,28],[34,24],[43,30],[30,34],[46,38],[20,38]].map(p=>'<rect x="'+p[0]+'" y="'+p[1]+'" width="4" height="2.4" rx="1" transform="rotate('+(p[0]*7%90)+' '+p[0]+' '+p[1]+')"/>').join('')+'</g>');
    if(n==='Croissant') return wrap('<path d="M4 42Q6 18 32 14Q58 18 60 42Q52 32 46 40Q39 28 32 38Q25 28 18 40Q12 32 4 42Z" fill="'+o+'"/><g fill="none" stroke="'+D(.32)+'" stroke-width="2" opacity=".7"><path d="M18 40Q18 26 24 18"/><path d="M26 36Q26 24 29 16"/><path d="M38 36Q38 24 35 16"/><path d="M46 40Q46 26 40 18"/></g>'+hl('M10 34Q14 24 24 19',3));
    if(n==='Bagel') return wrap('<path fill-rule="evenodd" d="M32 8a24 24 0 1 0 .01 0ZM32 24a8 8 0 1 1-.01 0Z" fill="'+o+'"/><circle cx="32" cy="32" r="8" fill="none" stroke="'+D(.3)+'" stroke-width="2" opacity=".6"/>'+hl('M14 24Q20 14 32 12',3)+'<g fill="#FFF4D2">'+[[16,34],[20,46],[44,46],[48,32],[40,14],[22,18],[30,52],[50,40]].map(p=>'<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="2.8" ry="1.4" transform="rotate('+(p[0]*11%180)+' '+p[0]+' '+p[1]+')"/>').join('')+'</g>');
    const crumb=n==='White'?'#FBF1D6':'#D9B27A';
    return wrap('<path d="M10 56V28Q4 26 6 16Q8 6 22 6H42Q56 6 58 16Q60 26 54 28V56Z" fill="'+D(.28)+'"/><path d="M15 52V27Q11 25 12 18Q14 11 23 11H41Q50 11 52 18Q53 25 49 27V52Z" fill="'+crumb+'"/><g fill="'+bbShade(crumb,-.2)+'" opacity=".4"><circle cx="26" cy="22" r="1.2"/><circle cx="38" cy="30" r="1.3"/><circle cx="30" cy="40" r="1.2"/><circle cx="42" cy="44" r="1"/><circle cx="22" cy="36" r="1"/></g>');
  }
  if(g==='meat'){
    if(n==='Chicken salad') return wrap('<path d="M6 48Q4 32 18 28Q20 14 34 18Q50 14 52 30Q62 36 58 48Z" fill="'+o+'"/><path d="M6 48h52" stroke="'+D(.3)+'" stroke-width="3" opacity=".4"/><g>'+[[18,38,'#fff'],[28,30,'#D9BF7A'],[38,40,'#fff'],[46,34,'#B02A3A'],[24,44,'#B02A3A'],[34,26,'#8FBF5A'],[48,44,'#D9BF7A'],[14,44,'#8FBF5A']].map(p=>'<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="4" ry="2.6" fill="'+p[2]+'" opacity=".92"/>').join('')+'</g>');
    if(n==='Veggie') return wrap('<path d="M32 6C48 12 54 30 46 46Q40 58 32 58Q24 58 18 46C10 30 16 12 32 6Z" fill="#3F6B26"/><path d="M32 11C44 16 48 30 42 43Q38 53 32 53Q26 53 22 43C16 30 20 16 32 11Z" fill="#B7D366"/><circle cx="32" cy="40" r="9" fill="#7A4A22"/><circle cx="29" cy="37" r="2.6" fill="#fff" opacity=".35"/>');
    const fat=n==='Corned beef'?'<g fill="none" stroke="#FFD9DF" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M14 30q6 -4 12 0"/><path d="M30 38q8 -5 14 0"/><path d="M40 28q5 -3 10 0"/></g>':n==='Turkey'?'<g fill="none" stroke="#fff" stroke-width="1.8" opacity=".5"><path d="M18 26q5 6 0 14"/><path d="M34 24q5 6 0 16"/><path d="M48 26q5 6 0 14"/></g>':'<path d="M8 42Q18 52 30 44T58 42" fill="none" stroke="'+D(.45)+'" stroke-width="3" opacity=".45"/>';
    return wrap('<path d="M5 28Q15 14 27 26T49 26T60 24V42Q50 56 38 44T16 44T5 44Z" fill="'+o+'"/><path d="M5 28Q15 14 27 26T49 26T60 24V42Q50 56 38 44T16 44T5 44Z" fill="none" stroke="'+D(.4)+'" stroke-width="2" opacity=".6"/>'+fat+hl('M10 28Q16 20 25 27',2.5));
  }
  if(g==='cheese'){
    if(n==='No cheese') return wrap('<circle cx="32" cy="32" r="20" fill="none" stroke="#9AA8A0" stroke-width="4"/><path d="M18 46L46 18" stroke="#9AA8A0" stroke-width="4" stroke-linecap="round"/>');
    const holes=n==='Swiss'?'<g fill="'+D(.28)+'" opacity=".75"><ellipse cx="24" cy="26" rx="4.5" ry="3.6"/><ellipse cx="40" cy="36" rx="3.5" ry="3"/><ellipse cx="26" cy="42" rx="2.6" ry="2.2"/></g>':'';
    return wrap('<path d="M8 20L52 14L58 40L14 50Z" fill="'+o+'"/><path d="M8 20L52 14L58 40L14 50Z" fill="none" stroke="'+D(.3)+'" stroke-width="2"/><path d="M52 14L58 40L46 36Z" fill="'+D(.16)+'" opacity=".7"/>'+holes+hl('M12 22L50 17',2.5));
  }
  if(g==='tops'){
    if(n==='Lettuce') return wrap('<path d="M8 40Q4 30 12 24Q10 14 22 14Q28 6 38 12Q52 10 52 24Q62 30 54 40Q58 52 44 52Q34 60 24 52Q10 54 8 40Z" fill="'+o+'"/><path d="M32 52Q30 34 34 18M32 40Q22 34 18 28M32 34Q42 28 46 22" fill="none" stroke="#E8F7C8" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>');
    if(n==='Tomato') return wrap('<circle cx="32" cy="32" r="24" fill="'+D(.12)+'"/><circle cx="32" cy="32" r="20" fill="'+bbShade(o,.2)+'"/><circle cx="32" cy="32" r="5" fill="#F9C9B8"/><g fill="#FFE7A8">'+[[22,24],[42,24],[22,42],[42,42],[32,17],[32,47]].map(p=>'<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="4" ry="2.6"/>').join('')+'</g>'+hl('M16 24Q20 14 30 11',3));
    if(n==='Onion') return wrap('<ellipse cx="32" cy="32" rx="24" ry="22" fill="#E9D3F0" stroke="'+o+'" stroke-width="3"/><ellipse cx="32" cy="32" rx="17" ry="15" fill="none" stroke="'+o+'" stroke-width="2.6"/><ellipse cx="32" cy="32" rx="10" ry="8" fill="none" stroke="'+o+'" stroke-width="2.4"/><ellipse cx="32" cy="32" rx="3.4" ry="2.4" fill="'+o+'"/>');
    if(n==='Pickles') return wrap('<circle cx="32" cy="32" r="24" fill="#4F7A1E"/><circle cx="32" cy="32" r="19" fill="#B7D366"/><circle cx="32" cy="32" r="9" fill="#DDEBA6"/><g fill="#FFF8C9">'+[[32,24],[24,34],[40,34],[32,41],[27,28],[38,28]].map(p=>'<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="2" ry="1.3"/>').join('')+'</g>');
    if(n==='Sauerkraut') return wrap('<g fill="none" stroke-linecap="round"><path d="M8 20Q20 10 30 20T56 18" stroke="#E4EAB8" stroke-width="6"/><path d="M6 32Q18 22 30 32T58 30" stroke="#D3DB9A" stroke-width="6"/><path d="M8 44Q20 34 32 44T56 42" stroke="#E4EAB8" stroke-width="6"/><path d="M12 54Q24 46 34 54T54 52" stroke="#C9D186" stroke-width="5"/></g>');
    return wrap('<circle cx="32" cy="32" r="22" fill="none" stroke="#D63A2A" stroke-width="9"/><circle cx="32" cy="32" r="22" fill="none" stroke="#fff" stroke-width="2" opacity=".25" stroke-dasharray="30 120"/><circle cx="32" cy="32" r="9" fill="none" stroke="#3F9B3F" stroke-width="5"/>');
  }
  if(g==='sauce'){
    return wrap('<path d="M25 26h14l4 8v20Q43 58 39 58H25Q21 58 21 54V34Z" fill="'+o+'" stroke="'+D(.35)+'" stroke-width="2"/><path d="M28 26V14l2-6h4l2 6v12" fill="'+D(.2)+'" stroke="'+D(.45)+'" stroke-width="2" stroke-linejoin="round"/><rect x="24" y="36" width="16" height="12" rx="2" fill="#fff" opacity=".55"/>'+hl('M25 38v12',2.5));
  }
  if(n==='Toasted') return wrap('<path d="M32 4C36 16 50 22 50 38A18 18 0 0 1 14 38C14 30 20 26 22 18C26 22 28 24 28 28C32 22 32 12 32 4Z" fill="#F5792A"/><path d="M32 30C34 36 42 38 42 46A10 10 0 0 1 22 46C22 42 26 40 28 36C30 38 30 38 30 40C32 38 32 34 32 30Z" fill="#FFC93B"/>');
  return wrap('<g stroke="#5AA9E6" stroke-width="4" stroke-linecap="round" fill="none"><path d="M32 6V58M9.5 19L54.5 45M9.5 45L54.5 19"/><path d="M26 10l6 5 6-5M26 54l6-5 6 5M8 25l8 1-2 8M56 39l-8-1 2-8M8 39l8-1-2-8M56 25l-8 1 2 8" stroke-width="3"/></g>');
}
function bbStatus(C){
  try{
    const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date());
    const g=t=>(f.find(p=>p.type===t)||{}).value;
    const di={Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5,Sun:6}[g('weekday')]; const now=(+g('hour')%24)*60+(+g('minute'));
    const DN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const rx=/(\d{1,2})(?::(\d\d))?\s*(am|pm)\s*(?:-|–|to)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)/i;
    const par=s=>{ const m=rx.exec(s||''); if(!m) return null; const cv=(h2,mi,ap)=>((+h2%12)+(/pm/i.test(ap)?12:0))*60+(+mi||0); return [cv(m[1],m[2],m[3]),cv(m[4],m[5],m[6])]; };
    const fm=t=>{ const h2=Math.floor(t/60), m=t%60, ap=h2>=12?'pm':'am', hh=h2%12||12; return hh+(m?':'+String(m).padStart(2,'0'):'')+' '+ap; };
    const td=par(C.hours[di]);
    if(td&&now>=td[0]&&now<td[1]) return {open:true,text:'Open now',sub:'until '+fm(td[1])+(now<11*60?' · breakfast served until 11 am':'')};
    if(td&&now<td[0]) return {open:false,text:'Opens today',sub:'at '+fm(td[0])};
    for(let k=1;k<=7;k++){ const d=(di+k)%7, t=par(C.hours[d]); if(t) return {open:false,text:'Closed now',sub:'opens '+(k===1?'tomorrow':DN[d])+' at '+fm(t[0])}; }
  }catch(e){}
  return null;
}
function bbCup(K){
  const sc={Small:.86,Medium:1,Large:1.14}[K.size]||1, iced=K.served==='Iced';
  const base=K.drink==='Cold brew'?'#2B170A':'#3A2312';
  const milky=K.milk!=='No milk'; const liq=K.drink==='Latte'?(milky?'#B07844':base):(milky?'#7A4A22':base);
  const fl={Vanilla:'#F6E7B4',Caramel:'#C98A2B',Hazelnut:'#8A5A2B'}[K.flavor];
  let o='<svg viewBox="0 -14 220 244" class="bb-cupsvg" role="img" aria-label="Your coffee"><ellipse cx="110" cy="214" rx="78" ry="8" fill="#000" opacity=".3"/><g transform="translate(110 214) scale('+sc+') translate(-110 -214)">';
  if(iced){
    o+='<path d="M66 40h88l-9 164a8 8 0 0 1-8 7H83a8 8 0 0 1-8-7z" fill="#CFE4F2" opacity=".5" stroke="#9FB9CA" stroke-width="3"/><path d="M71 78h78l-7 126a6 6 0 0 1-6 5H84a6 6 0 0 1-6-5z" fill="'+liq+'"/>'+
      '<g fill="#EAF6FF" opacity=".78"><rect x="84" y="84" width="26" height="24" rx="5" transform="rotate(10 97 96)"/><rect x="112" y="98" width="28" height="24" rx="5" transform="rotate(-8 126 110)"/><rect x="88" y="124" width="24" height="22" rx="5" transform="rotate(6 100 135)"/></g>'+(fl?'<path d="M72 80q20 10 38 0t38 0" stroke="'+fl+'" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>':'')+
      '<rect x="60" y="30" width="100" height="14" rx="7" fill="#E8EEF2" stroke="#9FB9CA" stroke-width="2.4"/><path d="M118 34L136 -2" stroke="#D8372B" stroke-width="7" stroke-linecap="round"/><path d="M84 56l4 70" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".4"/>';
  } else {
    o+='<g class="bbsteam" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path class="bbst" d="M84 62c-9 -10 9 -17 0 -28"/><path class="bbst" style="animation-delay:.5s" d="M112 58c-9 -10 9 -17 0 -28"/><path class="bbst" style="animation-delay:1s" d="M140 62c-9 -10 9 -17 0 -28"/></g>'+
      '<path d="M56 84h100v52a46 46 0 0 1-46 46h-8a46 46 0 0 1-46-46z" fill="#fff" stroke="#C9D1CB" stroke-width="3"/><path d="M156 100h12a22 22 0 0 1 0 44h-18" fill="none" stroke="#fff" stroke-width="12"/><path d="M156 100h12a22 22 0 0 1 0 44h-18" fill="none" stroke="#C9D1CB" stroke-width="3"/>'+
      '<ellipse cx="106" cy="88" rx="46" ry="9" fill="'+liq+'"/>'+(K.drink==='Latte'&&milky?'<path d="M106 92c-14 -8 -20 -16 -9 -19 6 -2 9 2 9 6 0 -4 3 -8 9 -6 11 3 5 11 -9 19z" fill="#F7F1E6"/>':'')+(fl?'<path d="M70 88q18 -9 36 0t36 0" stroke="'+fl+'" stroke-width="5" fill="none" stroke-linecap="round"/>':'')+
      '<rect x="58" y="150" width="96" height="9" fill="#F5B800" opacity=".95"/>';
  }
  return o+'</g></svg>';
}
function bigbill(C){
  const name=C.name||"Big Bill's Sandwich Shop and Coffee Bar";
  const A=k=>Array.isArray(C.x[k])?C.x[k]:[];
  const facts=A('facts').filter(f=>f&&f.k&&f.v).slice(0,4);
  const menu=A('menu').filter(m=>m&&m.g&&m.t).slice(0,6).map(m=>({g:String(m.g),n:m.n?String(m.n):'',t:String(m.t).split('|').map(t=>t.trim()).filter(Boolean)}));
  const why=A('why').filter(w=>w&&w.k&&w.t).slice(0,4);
  const heads=String(C.x.headline||'Big sandwiches.|Real coffee.').split('|');
  const call=(cls,label)=>C.tel?h('a',{class:'bb-btn '+cls,href:C.tel},ico('phone',16,''),label||('Call '+C.phoneTxt)):null;
  const fbBtn=(cls,label)=>C.fb?h('a',{class:'bb-btn '+cls,href:C.fb,target:'_blank',rel:'noopener'},ico('i-fb',16,''),label||'Message on Facebook'):null;
  const links=[['b-build','Build one'],['b-coffee','Coffee'],menu.length?['b-menu','Menu']:null,['b-group','Groups'],['b-visit','Visit']].filter(Boolean);
  const logoU=okUrl(C.x.logoUrl);
  const mark=()=>logoU?h('img',{class:'bb-logo',src:logoU,alt:name}):h('span',{class:'bb-word'},h('b',null,'Big Bill’s'),h('i',null,'Sandwich Shop & Coffee Bar'));
  const top=h('div',{class:'bb-top'},h('div',{class:'bb-wrap bb-top-in'},h('span',null,String(C.x.strip||'Breakfast and lunch in downtown Galena')),C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  const nav=h('header',{class:'bb-nav'},h('div',{class:'bb-wrap bb-nav-in'},
    h('a',{class:'bb-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('b-top');},'aria-label':name},mark()),
    h('nav',{class:'bb-links'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))),
    call('mu sm','Call')),
    h('nav',{class:'bb-mlinks','aria-label':'Sections'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));
  const DEF={bread:'Pretzel roll',meat:'Corned beef',cheese:'Swiss',tops:['Lettuce','Pickles'],sauce:'Mustard',heat:'Toasted'};
  const art=h('div',{class:'bb-heroart','aria-hidden':'true'});
  art.innerHTML=bbSvg(DEF,'bb-stack')+'<svg class="bb-mug" viewBox="0 0 120 120"><path class="bb-steam" d="M40 28c-8 8 8 10 0 20M60 24c-8 8 8 10 0 20M80 28c-8 8 8 10 0 20" fill="none" stroke="#EAF0EC" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M24 56h72v28a26 26 0 0 1-26 26H50a26 26 0 0 1-26-26z" fill="#F5B800"/><path d="M96 64h8a14 14 0 0 1 0 28h-10" fill="none" stroke="#F5B800" stroke-width="8"/><rect x="24" y="56" width="72" height="9" fill="#000" opacity=".12"/></svg>';
  const st=bbStatus(C);
  const hero=h('section',{class:'bb-hero',id:'b-top'},h('div',{class:'bb-wrap bb-hero-g'},
    h('div',{class:'bb-hero-t'},
      h('span',{class:'bb-tag'},C.cat||'Sandwich shop and coffee bar'),
      h('h1',null,h('span',null,heads[0]),heads[1]?[h('br'),h('em',null,heads[1])]:null),
      h('p',{class:'bb-lead'},C.tag||''),
      h('div',{class:'bb-cta'},h('button',{type:'button',class:'bb-btn mu',onclick:()=>scrollTo('b-build')},'Build your sandwich'),call('ghost')),
      st?h('p',{class:'bb-open'},h('span',{class:'bb-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub):(C.today?h('p',{class:'bb-open'},h('b',null,'Open today '),C.today):null)),
    art));
  const band=h('section',{class:'bb-band','aria-hidden':'true'},h('div',{class:'bb-wrap bb-band-in'},A('band').filter(t=>typeof t==='string'&&t).slice(0,8).map((t,i)=>[i?h('i'):null,h('span',null,t)])));

  /* ===== the sandwich station ===== */
  const money=n=>'$'+n.toFixed(2);
  const PR=(()=>{ const o={}; Object.keys(BB_PRICE_DEF).forEach(g=>{ o[g]=Object.assign({},BB_PRICE_DEF[g]); const x=C.x.prices&&typeof C.x.prices==='object'?C.x.prices[g]:null; if(x&&typeof x==='object') Object.keys(x).forEach(k=>{ if(typeof x[k]==='number'&&x[k]>=0&&x[k]<100) o[g][k]=x[k]; }); }); return o; })();
  const pOf=(g,v)=>(PR[g]&&PR[g][v])||0;
  const S={bread:DEF.bread,meat:DEF.meat,cheese:DEF.cheese,tops:DEF.tops.slice(),sauce:DEF.sauce,heat:DEF.heat,side:'No side',drink:'No drink'};
  const STEPS=[['bread','Bread','Pick a bread',false],['meat','Meat','Pick a meat',false],['cheese','Cheese','Add cheese',false],['tops','Toppings','Pile on the toppings',true],['sauce','Spread','Choose a spread',false],['heat','Finish','Toasted or cold?',false],['combo','Combo','Make it a combo',false]];
  let step=0, diet='all', custom='', zoom=false;
  const NONVEG={meat:['Corned beef','Roast beef','Turkey','Chicken salad'],side:['Corned beef & cabbage soup']};
  const NONVEGAN={cheese:['Swiss','Cheddar','Provolone'],sauce:['Mayo','Honey mustard','Thousand Island','Horseradish'],bread:['Croissant'],drink:['Latte'],side:['Tomato soup','Corned beef & cabbage soup'],meat:NONVEG.meat};
  const okD=(g,v)=>diet==='all'||!((NONVEG[g]||[]).includes(v)||(diet==='vegan'&&(NONVEGAN[g]||[]).includes(v)));
  const fix=()=>{ ['bread','meat','cheese','sauce','side','drink'].forEach(g=>{ if(!okD(g,S[g])){ const fb={meat:'Veggie',cheese:'No cheese',side:'No side',drink:'No drink'}[g]; const f=fb||(BB_OPT[g].map(o=>o[0]).find(v=>okD(g,v))||''); S[g]=f; } }); S.tops=S.tops.filter(t=>okD('tops',t)); };
  const lines=()=>{ const L=[[S.meat+' sandwich',pOf('meat',S.meat)]]; if(pOf('bread',S.bread)) L.push([S.bread,pOf('bread',S.bread)]); if(S.cheese!=='No cheese'&&pOf('cheese',S.cheese)) L.push([S.cheese+' cheese',pOf('cheese',S.cheese)]); S.tops.forEach(t=>{ if(pOf('tops',t)) L.push([t,pOf('tops',t)]); }); if(S.side!=='No side') L.push([S.side,pOf('side',S.side)]); if(S.drink!=='No drink') L.push([S.drink,pOf('drink',S.drink)]); return L; };
  const total=()=>lines().reduce((a,l)=>a+l[1],0);
  const tag=(g,v)=>{ const p=pOf(g,v); if(g==='meat') return money(p); if(g==='sauce'||g==='heat') return 'Free'; if(v==='No side'||v==='No drink') return 'No charge'; return p?(g==='side'||g==='drink'?money(p):'+'+money(p)):'Free'; };
  const phrase=()=>{ const b=S.bread.toLowerCase(); const parts=[S.meat+' on '+(/roll|bagel|croissant/.test(b)?'a '+b:b)];
    if(S.cheese!=='No cheese') parts.push(S.cheese.toLowerCase()); S.tops.forEach(t=>parts.push(t.toLowerCase())); if(S.sauce) parts.push(S.sauce.toLowerCase()); parts.push(S.heat.toLowerCase()); if(S.side!=='No side') parts.push('with '+S.side.toLowerCase()); if(S.drink!=='No drink') parts.push('and a '+S.drink.toLowerCase()); return parts; };
  const auto=()=>'The '+S.meat+' '+(S.bread==='Pretzel roll'?'Pretzel':S.bread==='Croissant'?'Croissant':S.bread==='Bagel'?'Bagel':'Stack');
  const sname=()=>custom||auto();
  const PRESETS=[['reuben','Reuben-style',{bread:'Wheat',meat:'Corned beef',cheese:'Swiss',tops:['Sauerkraut'],sauce:'Thousand Island',heat:'Toasted'}],['roast','Roast and cheddar',{bread:'Pretzel roll',meat:'Roast beef',cheese:'Cheddar',tops:['Onion','Lettuce'],sauce:'Horseradish',heat:'Toasted'}],['chicken','Chicken salad croissant',{bread:'Croissant',meat:'Chicken salad',cheese:'Provolone',tops:['Lettuce','Tomato'],sauce:'Mayo',heat:'Cold'}],['garden','Garden veggie',{bread:'Bagel',meat:'Veggie',cheese:'Provolone',tops:['Lettuce','Tomato','Onion','Peppers','Pickles'],sauce:'Honey mustard',heat:'Cold'}]];
  const applyP=o=>{ Object.assign(S,o); S.tops=o.tops.slice(); custom=''; nameIn.value=''; fix(); draw(); };
  const rand=a=>a[Math.floor(Math.random()*a.length)];
  const surprise=()=>{ const pk=g=>rand(BB_OPT[g].map(o=>o[0]).filter(v=>okD(g,v))); S.bread=pk('bread'); S.meat=pk('meat'); S.cheese=pk('cheese'); S.sauce=pk('sauce'); S.heat=rand(['Toasted','Cold']); const t=BB_OPT.tops.map(o=>o[0]).filter(v=>okD('tops',v)).sort(()=>Math.random()-.5); S.tops=t.slice(0,2+Math.floor(Math.random()*3)); custom=''; nameIn.value=''; draw(); };
  /* saved sandwiches */
  const validS=s=>s&&typeof s==='object'&&['bread','meat','cheese','sauce','heat','side','drink'].every(g=>BB_OPT[g].some(o=>o[0]===s[g]))&&Array.isArray(s.tops);
  let saved=[]; try{ saved=JSON.parse(localStorage.getItem('bbSaved')||'[]').filter(v=>v&&typeof v.n==='string'&&validS(v.s)).slice(0,5); }catch(e){ saved=[]; }
  const persist=()=>{ try{ localStorage.setItem('bbSaved',JSON.stringify(saved)); }catch(e){} };
  const notice=h('span',{class:'bb-copied',role:'status'});
  const savedRow=h('div',{class:'bb-saved'});
  const renderSaved=()=>{ savedRow.replaceChildren(...(saved.length?[h('b',null,'My saved sandwiches')].concat(saved.map((v,i)=>h('span',{class:'bb-sv'},h('button',{type:'button',onclick:()=>{ Object.assign(S,v.s); S.tops=v.s.tops.filter(t=>BB_OPT.tops.some(o=>o[0]===t)); custom=v.n; nameIn.value=v.n; draw(); }},v.n),h('button',{type:'button','aria-label':'Delete '+v.n,class:'x',onclick:()=>{ saved.splice(i,1); persist(); renderSaved(); }},'×')))):[])); };
  /* persistent stage pieces */
  const mini=h('div',{class:'bb-mini','aria-hidden':'true'});
  const tabs=h('ol',{class:'bb-tabs'}), panel=h('div',{class:'bb-panel'}), navb=h('div',{class:'bb-bnav'});
  const stage=h('aside',{class:'bb-stage'});
  const artBox=h('div',{class:'bb-art',role:'button',tabindex:'0','aria-label':'Zoom in or out on your sandwich',onclick:()=>{ zoom=!zoom; plate.classList.toggle('zoom',zoom); },onkeydown:e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); zoom=!zoom; plate.classList.toggle('zoom',zoom); } }});
  const plate=h('div',{class:'bb-plate'},artBox,h('div',{class:'bb-cutb','aria-hidden':'true'}));
  const nameH=h('h3'); const nameIn=h('input',{class:'bb-nm',type:'text',maxlength:'28',placeholder:'Name your sandwich','aria-label':'Name your sandwich',oninput:e=>{ custom=e.target.value.trim(); nameH.textContent=sname(); mini.children[1]&&(mini.children[1].textContent=sname()); }});
  const chipsUl=h('ul',{class:'bb-tk-l'}), priceBox=h('div',{class:'bb-price'});
  const summary=()=>"Hi, I'd like to order a "+sname()+": "+phrase().join(', ')+". Estimated "+money(total())+" before tax. My name is ";
  const flash=t=>{ notice.textContent=t; };
  const copyText=(t,ok)=>{ try{ navigator.clipboard.writeText(t).then(()=>flash(ok),()=>flash('Copy not available here.')); }catch(e){ flash('Copy not available here.'); } };
  const actions=h('div',{class:'bb-tk-a'},call('mu','Call it in'),fbBtn('line','Message us'),
    h('div',{class:'bb-tk-s'},
      h('button',{type:'button',class:'bb-copy',onclick:()=>copyText(summary(),'Copied. Paste it into your message.')},'Copy my order'),
      h('button',{type:'button',class:'bb-copy',onclick:()=>{ saved.unshift({n:sname(),s:JSON.parse(JSON.stringify(S))}); saved=saved.slice(0,5); persist(); renderSaved(); flash('Saved on this device.'); }},'Save for next time'),
      h('button',{type:'button',class:'bb-copy',onclick:()=>{ const t='I built “'+sname()+'” at '+name+': '+phrase().join(', ')+' ('+money(total())+' est.)'; if(navigator.share){ navigator.share({title:sname(),text:t,url:location.href}).catch(()=>{}); } else copyText(t+' '+location.href,'Copied. Paste it to share.'); }},'Share it')));
  stage.append(h('div',{class:'bb-st-h'},h('span',null,'Your sandwich'),h('i',null,'Sample')),plate,h('span',{class:'bb-zh'},'Tap the sandwich to zoom'),nameH,nameIn,chipsUl,priceBox,actions,notice,savedRow,
    h('p',{class:'bb-fine'},'Sample builder with sample prices, before tax. Real menu prices and ingredients are set with the owner. Ask the shop about allergens. In the finished site, this sends your order straight to the counter.'));
  const pick=(g,v,multi)=>{ if(multi){ const i=S.tops.indexOf(v); if(i>=0) S.tops.splice(i,1); else S.tops.push(v); } else S[g]=v; if(!multi&&custom==='') nameIn.value=''; draw(); };
  const tile=(g,o,multi)=>{ const on=multi?S.tops.includes(o[0]):S[g]===o[0], dis=!okD(g,o[0]);
    const t=h('button',{type:'button',class:'bb-tile'+(on?' on':'')+(dis?' off':''),role:multi?'checkbox':'radio','aria-checked':String(on),'aria-disabled':dis?'true':null,disabled:dis?'':null,onclick:()=>pick(g,o[0],multi)},h('span',{class:'bb-ti'}),h('b',null,o[0]),h('em',{class:'bb-tp'},dis?(diet==='vegan'?'Not vegan':'Not vegetarian'):tag(g,o[0])),h('i',{class:'bb-ck','aria-hidden':'true'},'✓'));
    t.firstChild.innerHTML=bbIcon(g,o[0]); return t; };
  const dietBar=h('div',{class:'bb-diet',role:'group','aria-label':'Diet filter'},h('span',null,'Show'),...[['all','Everything'],['veg','Vegetarian'],['vegan','Vegan']].map(([k,l])=>h('button',{type:'button','data-d':k,onclick:()=>{ diet=k; fix(); draw(); }},l)));
  const presetBar=h('div',{class:'bb-presets'},h('span',null,'Try one'),...PRESETS.map(p=>h('button',{type:'button',onclick:()=>applyP(p[2])},p[1])),h('button',{type:'button',class:'sur',onclick:surprise},'Surprise me'));
  const drawBench=()=>{
    dietBar.querySelectorAll('button').forEach(b=>{ const k=b.dataset.d==='veg'?'veg':b.dataset.d; b.classList.toggle('on',k===diet); b.setAttribute('aria-pressed',String(k===diet)); });
    tabs.replaceChildren(...STEPS.map((s,i)=>h('li',null,h('button',{type:'button',class:(i===step?'on ':'')+(i<step?'done':''),'aria-current':i===step?'step':null,onclick:()=>{ step=i; drawBench(); }},h('span',null,i<step?'✓':String(i+1)),s[1]))));
    const [g,,title,multi]=STEPS[step];
    if(g==='combo') panel.replaceChildren(h('h3',null,title,h('small',null,'optional')),h('h4',null,'Add a side'),h('div',{class:'bb-tiles',role:'radiogroup','aria-label':'Side'},BB_OPT.side.map(o=>tile('side',o,false))),h('h4',null,'Add a drink'),h('div',{class:'bb-tiles',role:'radiogroup','aria-label':'Drink'},BB_OPT.drink.map(o=>tile('drink',o,false))));
    else panel.replaceChildren(h('h3',null,title,multi?h('small',null,'pick as many as you like'):null),h('div',{class:'bb-tiles',role:multi?'group':'radiogroup','aria-label':title},BB_OPT[g].map(o=>tile(g,o,multi))));
    navb.replaceChildren(
      step>0?h('button',{type:'button',class:'bb-btn line dark',onclick:()=>{ step--; drawBench(); }},'Back'):h('span'),
      step<STEPS.length-1?h('button',{type:'button',class:'bb-btn mu',onclick:()=>{ step++; drawBench(); }},'Next: '+STEPS[step+1][1]):h('button',{type:'button',class:'bb-btn mu',onclick:()=>{ stage.scrollIntoView({behavior:'smooth',block:'center'}); }},'See my ticket'));
  };
  const draw=()=>{
    artBox.innerHTML=bbSvg(S,'bb-live',true); plate.classList.toggle('zoom',zoom);
    nameH.textContent=sname();
    chipsUl.replaceChildren(...phrase().map(t=>h('li',null,t.charAt(0).toUpperCase()+t.slice(1))));
    priceBox.replaceChildren(h('ul',null,lines().map(l=>h('li',null,h('span',null,l[0]),h('b',null,money(l[1]))))),h('div',{class:'bb-total'},h('span',null,'Your total'),h('b',null,money(total()))));
    mini.innerHTML=bbSvg(S,'bb-minisvg')+'<b></b><em></em>'; mini.children[1].textContent=sname(); mini.children[2].textContent=money(total());
    flash(''); drawBench();
  };
  const dly=C.x.daily&&typeof C.x.daily==='object'&&C.x.daily.name?C.x.daily:null;
  const dP=dly?PRESETS.find(p=>p[0]===dly.preset):null;
  const dailyEl=dly?h('div',{class:'bb-daily'},h('span',{class:'bb-tag'},'Sandwich of the day'),h('div',null,h('b',null,String(dly.name)),dly.text?h('span',null,String(dly.text)):null),dP?h('button',{type:'button',class:'bb-btn mu sm',onclick:()=>{ applyP(dP[2]); stage.scrollIntoView({behavior:'smooth',block:'center'}); }},'Build it'):null):null;
  const build=h('section',{class:'bb-sec bb-build',id:'b-build'},h('div',{class:'bb-wrap'},
    h('div',{class:'bb-sh'},h('span',{class:'bb-tag'},'Build your own'),h('h2',null,C.x.buildTitle?String(C.x.buildTitle):'Stack your own sandwich'),h('p',null,'Pick one step at a time, or grab a favorite below. Your sandwich builds on the board while you choose, then call it in or message it to the shop.')),
    dailyEl,
    h('div',{class:'bb-bg'},h('div',{class:'bb-bench'},mini,presetBar,dietBar,tabs,panel,navb,h('p',{class:'bb-dnote'},'Favorites are our ideas, not the shop’s recipes. Diet filter is a sample; always ask the shop about ingredients.')),stage)));
  renderSaved(); draw();

  /* ===== coffee builder ===== */
  const KP={drink:{'Drip coffee':2.5,'Latte':4.25,'Cold brew':3.75},size:{Small:0,Medium:.5,Large:1},milk:{'No milk':0,'Whole':0,'2%':0,'Oat':.6,'Almond':.6},flavor:{None:0,Vanilla:.5,Caramel:.5,Hazelnut:.5},served:{Hot:0,Iced:0}};
  const K={drink:'Latte',size:'Medium',milk:'Whole',flavor:'None',served:'Hot'};
  const kfix=()=>{ if(K.drink==='Cold brew') K.served='Iced'; };
  const kTotal=()=>Object.keys(KP).reduce((a,g)=>a+(KP[g][K[g]]||0),0);
  const kText=()=>K.size+' '+K.served.toLowerCase()+' '+K.drink.toLowerCase()+(K.milk!=='No milk'?' with '+K.milk.toLowerCase()+' milk':'')+(K.flavor!=='None'?', '+K.flavor.toLowerCase()+' syrup':'');
  const kCupBox=h('div',{class:'bb-cupbox'}), kLines=h('ul',null), kTot=h('div',{class:'bb-total'}), kNote=h('span',{class:'bb-copied',role:'status'});
  const kGroups=h('div',{class:'bb-kg'}), kH=h('h3');
  const kDraw=()=>{ kfix();
    kGroups.replaceChildren(...[['drink','Drink'],['size','Size'],['milk','Milk'],['flavor','Flavor'],['served','Served']].map(([g,t])=>h('div',{class:'bb-kgrp'},h('h4',null,t),h('div',{class:'bb-kchips',role:'radiogroup','aria-label':t},Object.keys(KP[g]).map(v=>{ const dis=g==='served'&&K.drink==='Cold brew'&&v==='Hot'; return h('button',{type:'button',class:'bb-kc'+(K[g]===v?' on':''),role:'radio','aria-checked':String(K[g]===v),disabled:dis?'':null,onclick:()=>{ K[g]=v; kDraw(); }},v,KP[g][v]?h('i',null,' +'+money(KP[g][v])):(g==='drink'?h('i',null,' '+money(KP.drink[v])):null)); })))));
    kCupBox.innerHTML=bbCup(K); kNote.textContent=''; kH.textContent='Your '+K.drink.toLowerCase();
    kLines.replaceChildren(...[[K.size+' '+K.drink,KP.drink[K.drink]+KP.size[K.size]]].concat(K.milk!=='No milk'&&KP.milk[K.milk]?[[K.milk+' milk',KP.milk[K.milk]]]:[]).concat(K.flavor!=='None'?[[K.flavor+' syrup',KP.flavor[K.flavor]]]:[]).map(l=>h('li',null,h('span',null,l[0]),h('b',null,money(l[1])))));
    kTot.replaceChildren(h('span',null,'Your total'),h('b',null,money(kTotal())));
  };
  const coffee=h('section',{class:'bb-sec bb-coffee',id:'b-coffee'},h('div',{class:'bb-wrap'},
    h('div',{class:'bb-sh light'},h('span',{class:'bb-tag'},'Coffee bar'),h('h2',null,'Build your coffee'),h('p',null,'Lattes and cold brew are on the menu. Mix yours, see the price, then show it at the counter.')),
    h('div',{class:'bb-kwrap'},kGroups,h('aside',{class:'bb-kcard'},h('div',{class:'bb-st-h'},h('span',null,'Your coffee'),h('i',null,'Sample')),kCupBox,kH,kLines,kTot,
      h('div',{class:'bb-tk-a'},call('mu','Call it in'),h('button',{type:'button',class:'bb-btn line',onclick:()=>{ try{ navigator.clipboard.writeText("Hi, I'd like a "+kText()+". Estimated "+money(kTotal())+" before tax. My name is ").then(()=>{ kNote.textContent='Copied. Paste it into your message.'; },()=>{ kNote.textContent='Copy not available here.'; }); }catch(e){ kNote.textContent='Copy not available here.'; } }},'Copy my order')),kNote,
      h('p',{class:'bb-fine'},'Sample options and prices. Ask the shop what is on the coffee menu today.')))));
  kDraw();

  /* ===== menu board ===== */
  const board=menu.length?h('section',{class:'bb-sec bb-menu',id:'b-menu'},h('div',{class:'bb-wrap'},
    h('div',{class:'bb-sh light'},h('span',{class:'bb-tag'},'On the board'),h('h2',null,C.x.menuTitle?String(C.x.menuTitle):'What people order'),h('p',null,C.x.menuSub?String(C.x.menuSub):'Favorites customers mention. Ask at the counter for today’s full menu and prices.')),
    h('div',{class:'bb-board'},menu.map(m=>h('article',{class:'bb-col'},h('h3',null,m.g),m.n?h('p',{class:'bb-cn'},m.n):null,h('ul',null,m.t.map(t=>h('li',null,t)))))))):null;

  /* ===== group orders ===== */
  const G={size:'6 to 10',kind:'Box lunches',when:'',notes:''};
  const gSum=()=>"Hi, I'd like to ask about "+G.kind.toLowerCase()+" for "+G.size+" people"+(G.when?' on '+G.when:'')+(G.notes?'. '+G.notes:'')+'. My name is ';
  const gNote=h('span',{class:'bb-copied',role:'status'}), gOut=h('p',{class:'bb-gsum'});
  const gUpd=()=>{ gOut.textContent=gSum(); gNote.textContent=''; };
  const sel=(label,key,opts)=>h('label',{class:'bb-fld'},h('span',null,label),(()=>{ const s=h('select',{onchange:e=>{ G[key]=e.target.value; gUpd(); }},opts.map(o=>h('option',{value:o,selected:o===G[key]?'':null},o))); return s; })());
  const gForm=h('div',{class:'bb-gform'},
    sel('How many people','size',['1 to 5','6 to 10','11 to 20','21 to 40','More than 40']),
    sel('What do you need','kind',['Box lunches','Sandwich platters','Breakfast for a group','Coffee for a crowd','Picnic lunches']),
    h('label',{class:'bb-fld'},h('span',null,'Day you need it'),h('input',{type:'date',onchange:e=>{ G.when=e.target.value; gUpd(); }})),
    h('label',{class:'bb-fld wide'},h('span',null,'Anything else'),h('textarea',{rows:'2',maxlength:'160',placeholder:'Pickup time, allergies, tour group, office lunch',oninput:e=>{ G.notes=e.target.value.trim(); gUpd(); }})));
  const groups=h('section',{class:'bb-sec bb-groups',id:'b-group'},h('div',{class:'bb-wrap'},
    h('div',{class:'bb-sh'},h('span',{class:'bb-tag'},'Groups'),h('h2',null,'Feeding a crowd?'),h('p',null,'Planning a tour group, office lunch, picnic or party? Tell us what you need and the shop will confirm what is possible.')),
    h('div',{class:'bb-gwrap'},gForm,h('aside',{class:'bb-gcard'},h('div',{class:'bb-st-h'},h('span',null,'Your request'),h('i',null,'Sample')),gOut,
      h('div',{class:'bb-tk-a'},call('mu','Call to ask'),fbBtn('line','Message us'),h('button',{type:'button',class:'bb-copy',onclick:()=>{ try{ navigator.clipboard.writeText(gSum()).then(()=>{ gNote.textContent='Copied. Paste it into your message.'; },()=>{ gNote.textContent='Copy not available here.'; }); }catch(e){ gNote.textContent='Copy not available here.'; } }},'Copy my request')),gNote,
      h('p',{class:'bb-fine'},'Group orders are a sample feature. The owner decides what the shop offers. In the finished site, this sends your request straight to the shop.')))));
  gUpd();

  const whyEl=why.length?h('section',{class:'bb-sec',id:'b-why'},h('div',{class:'bb-wrap'},
    h('div',{class:'bb-sh'},h('span',{class:'bb-tag'},'Why Bill’s'),h('h2',null,C.x.whyTitle?String(C.x.whyTitle):'Why people keep coming back'),C.x.whySub?h('p',null,String(C.x.whySub)):null),
    h('div',{class:'bb-why'},why.map((w,i)=>h('article',{class:'bb-wc'},h('b',null,String(i+1).padStart(2,'0')),h('h3',null,String(w.k)),h('p',null,String(w.t))))))):null;
  const stats=facts.length?h('section',{class:'bb-facts'},h('div',{class:'bb-wrap'},h('ul',null,facts.map(f=>h('li',null,h('b',null,String(f.v)),h('span',null,String(f.k))))))):null;
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const gpics=A('gallery').map(g=>g&&okUrl(g.u)?{u:okUrl(g.u),c:String(g.c||'')}:null).filter(Boolean).slice(0,10);
  let gal=null;
  if(gpics.length>1){
    const track=h('div',{class:'bb-gtrack',tabindex:'0','aria-label':'Photos from the shop'}), step=()=>{ const f=track.firstElementChild; return f?f.getBoundingClientRect().width+14:300; };
    const lb=h('div',{class:'bb-lb',role:'dialog','aria-label':'Photo'},h('button',{type:'button',class:'bb-lbx','aria-label':'Close photo'},'Close'),h('img',{alt:''}),h('p',null,''));
    const closeLb=()=>{ lb.classList.remove('on'); };
    lb.addEventListener('click',closeLb); document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeLb(); });
    gpics.forEach(g=>{ const im=h('img',{src:g.u,alt:g.c||'Photo from '+name});
      track.append(h('figure',{class:'bb-gi'},h('button',{type:'button','aria-label':'Enlarge photo: '+(g.c||'photo'),onclick:()=>{ lb.querySelector('img').src=g.u; lb.querySelector('img').alt=g.c||''; lb.querySelector('p').textContent=g.c; lb.classList.add('on'); }},im),g.c?h('figcaption',null,g.c):null)); });
    const go=d=>{ const max=track.scrollWidth-track.clientWidth; if(d>0&&track.scrollLeft>=max-4) track.scrollTo({left:0,behavior:'smooth'}); else if(d<0&&track.scrollLeft<=4) track.scrollTo({left:max,behavior:'smooth'}); else track.scrollBy({left:d*step(),behavior:'smooth'}); };
    let hold=false; const stop=()=>{ hold=true; };
    ['mouseenter','focusin','touchstart','pointerdown'].forEach(ev=>track.addEventListener(ev,stop,{passive:true}));
    if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){ const tm=setInterval(()=>{ if(!track.isConnected){ clearInterval(tm); return; } if(!hold) go(1); },4200); }
    gal=h('section',{class:'bb-sec bb-gal',id:'b-gallery'},h('div',{class:'bb-wrap'},
      h('div',{class:'bb-gh'},h('div',null,h('span',{class:'bb-tag'},'Around the shop'),h('h2',null,'Fresh out of the kitchen')),
        h('div',{class:'bb-garr'},h('button',{type:'button','aria-label':'Previous photo',onclick:()=>{ stop(); go(-1); }},'\u2039'),h('button',{type:'button','aria-label':'Next photo',onclick:()=>{ stop(); go(1); }},'\u203A'))),
      track),lb);
  }
  const visit=h('section',{class:'bb-sec bb-visit',id:'b-visit'},h('div',{class:'bb-wrap bb-visit-g'},
    h('div',null,h('span',{class:'bb-tag'},'Visit'),h('h2',null,C.x.visitTitle?String(C.x.visitTitle):'Come on in'),
      st?h('p',{class:'bb-open dark'},h('span',{class:'bb-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub):null,
      C.x.visitText?h('p',null,String(C.x.visitText)):null,
      addrTxt?h('p',{class:'bb-addr'},addrTxt):null,
      C.hasHours?h('div',{class:'bb-hrs'},osHours(C).map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v)))):null,
      h('div',{class:'bb-cta'},call('mu'),C.maps?h('a',{class:'bb-btn line',href:C.maps,target:'_blank',rel:'noopener'},ico('pin',16,''),'Get directions'):null),
      socials(C)),
    addrTxt?h('div',{class:'bb-map'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+C.name,referrerpolicy:'no-referrer-when-downgrade'})):null));
  const foot=h('footer',{class:'bb-foot'},h('div',{class:'bb-wrap bb-foot-in'},h('b',null,name),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('em',null,'© '+new Date().getFullYear()+' '+name)));
  return h('div',{class:'demo bb on'},top,nav,hero,band,build,coffee,board,gal,groups,stats,whyEl,visit,foot);
}

const DN_ICON={
 gift:'<svg viewBox="0 0 64 64"><rect x="10" y="26" width="44" height="30" rx="3" fill="#fff" stroke="currentColor" stroke-width="3"/><rect x="6" y="18" width="52" height="10" rx="2" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M32 18v38" stroke="currentColor" stroke-width="5"/><path d="M32 18c-6-10-18-10-14-2 2 4 10 2 14 2zM32 18c6-10 18-10 14-2-2 4-10 2-14 2z" fill="none" stroke="currentColor" stroke-width="3"/><text x="44" y="48" font-size="14" font-weight="800" fill="currentColor" font-family="sans-serif">?</text></svg>',
 gravy:'<svg viewBox="0 0 64 64"><path d="M8 32h40c0 10-8 16-20 16S8 42 8 32z" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M48 34c6-1 9-5 10-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M16 52h24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 32c4-4 8 2 12-2s8 2 12-2 6 2 8 0" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M22 22c-2-4 2-6 0-10M30 22c-2-4 2-6 0-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>',
 flame:'<svg viewBox="0 0 64 64"><path d="M32 6c4 12 16 16 16 32a16 16 0 0 1-32 0c0-8 4-12 6-16 2 6 4 8 6 8-2-10 2-18 4-24z" fill="#fff" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 30c3 6 8 8 8 14a8 8 0 0 1-16 0c0-4 4-8 8-14z" fill="currentColor" opacity=".25"/><path d="M10 58h44" stroke="currentColor" stroke-width="3" stroke-dasharray="6 4"/></svg>',
 swirl:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M32 32c0-3 4-3 4 0s-4 7-8 6-6-6-4-10 8-7 13-5 8 9 5 14-10 9-16 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 22c4-2 6 2 10 0M40 48c4-2 6 2 10 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity=".5"/></svg>',
 steam:'<svg viewBox="0 0 64 64"><ellipse cx="32" cy="46" rx="26" ry="8" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M14 44c4-8 32-8 36 0" fill="currentColor" opacity=".25"/><path d="M22 30c-3-5 3-7 0-12M32 30c-3-5 3-7 0-12M42 30c-3-5 3-7 0-12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
 cup:'<svg viewBox="0 0 64 64"><path d="M12 26h34v14a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M46 30h4a6 6 0 0 1 0 12h-4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M22 20c-2-4 2-6 0-10M32 20c-2-4 2-6 0-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M8 58h44" stroke="currentColor" stroke-width="3"/></svg>',
 potato:'<svg viewBox="0 0 64 64"><path d="M10 40c0-12 14-22 28-20s18 10 16 20-14 14-26 12S10 50 10 40z" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M18 38l8-4M28 44l10-6M36 32l10-2M20 46l6-2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>'
};
function dnIcon(k){ const d=h('span',{class:'dn-ico'}); d.innerHTML=DN_ICON[k]||DN_ICON.cup; return d; }
/* counter with chrome stools that spin */
function dnCounter(){
  const n=7, w=760, gap=w/n; let st='';
  for(let i=0;i<n;i++){ const x=gap*i+gap/2; st+='<g class="stool" style="animation-delay:'+(i*.35)+'s"><rect x="'+(x-3)+'" y="150" width="6" height="58" fill="url(#chr)"/><ellipse cx="'+x+'" cy="210" rx="22" ry="6" fill="url(#chr)"/><ellipse cx="'+x+'" cy="146" rx="30" ry="10" fill="#8E1620"/><ellipse cx="'+x+'" cy="141" rx="30" ry="10" fill="#C42633"/><ellipse cx="'+(x-8)+'" cy="138" rx="10" ry="3" fill="#fff" opacity=".35"/><rect x="'+(x-31)+'" y="141" width="62" height="5" fill="url(#chr)"/></g>'; }
  const d=h('div',{class:'dn-counter','aria-hidden':'true'});
  d.innerHTML='<svg viewBox="0 40 760 180" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="chr" x1="0" x2="1"><stop offset="0" stop-color="#8A9097"/><stop offset=".45" stop-color="#F4F6F8"/><stop offset="1" stop-color="#7B8188"/></linearGradient><pattern id="chk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#1E1A1A"/><rect x="10" y="10" width="10" height="10" fill="#1E1A1A"/><rect x="10" width="10" height="10" fill="#fff"/><rect y="10" width="10" height="10" fill="#fff"/></pattern></defs><rect x="0" y="40" width="760" height="14" rx="4" fill="url(#chr)"/><rect x="0" y="54" width="760" height="58" fill="#B3202A"/><rect x="0" y="62" width="760" height="4" fill="#fff" opacity=".25"/><rect x="0" y="104" width="760" height="8" fill="url(#chr)"/><rect x="0" y="112" width="760" height="8" fill="url(#chk)"/>'+st+'</svg>';
  return d;
}
function diner(C){
  const G=groups(C.items,'Menu');
  const city=C.city.split(',')[0];
  const openNow=C.today&&!/closed/i.test(C.today);
  const sec=(id,cls,...k)=>h('section',{class:'dn-sec rv '+(cls||''),id},...k);
  const head=(script,title,sub)=>h('div',{class:'dn-head'},h('span',{class:'dn-script'},script),h('h2',null,title),sub?h('p',null,sub):null);

  const name=C.name.replace(/^Dotties\b/,"Dottie's");
  const lk=([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l);
  const nav=h('header',{class:'dn-nav'},h('div',{class:'dn-nav-in'},
    h('nav',{class:'dn-links l'},[['d-special','Daily Special'],['d-favs','Favorites'],['d-menu','Menu']].map(lk)),
    h('a',{class:'dn-logo',href:'#',onclick:e=>{e.preventDefault();scrollTo('d-top');}},name),
    h('nav',{class:'dn-links r'},[['d-snaps','Snapshots'],['d-revs','Reviews'],['d-visit','Hours']].map(lk)),
    C.tel?h('a',{class:'dn-mcall',href:C.tel,'aria-label':'Call '+C.phoneTxt},ico('phone',18,'')):null),
    h('nav',{class:'dn-mtabs','aria-label':'Sections'},[['d-special','Special'],['d-favs','Favorites'],['d-menu','Menu'],['d-snaps','Photos'],['d-revs','Reviews'],['d-visit','Hours']].map(lk)));

  const bell=h('span',{class:'dn-bellart','aria-hidden':'true'}); bell.innerHTML='<svg viewBox="0 0 120 90"><defs><linearGradient id="bchr" x1="0" x2="1"><stop offset="0" stop-color="#7B8188"/><stop offset=".4" stop-color="#FAFBFC"/><stop offset="1" stop-color="#6E747B"/></linearGradient></defs><rect x="54" y="4" width="12" height="8" rx="3" fill="url(#bchr)"/><rect x="58" y="10" width="4" height="10" fill="#6E747B"/><path d="M18 72a42 42 0 0 1 84 0z" fill="url(#bchr)"/><path d="M34 52c4-12 14-20 26-22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><rect x="8" y="72" width="104" height="14" rx="4" fill="#1E1A1A"/><rect x="8" y="72" width="104" height="4" fill="#3A3434"/></svg>';
  const tent=h('button',{type:'button',class:'dn-tent',onclick:()=>scrollTo('d-menu')},h('span',{class:'f'},h('span',{class:'t'},'Menu'),h('span',{class:'s'},'Breakfast and lunch'),h('span',{class:'g'},'Read it ',h('b',null,'→'))));
  const callEl=C.tel?h('a',{class:'dn-bell',href:C.tel},bell,h('span',{class:'dn-bell-t'},h('small',null,'Ring the counter'),h('b',null,C.phoneTxt))):null;
  const sign=h('div',{class:'dn-mini'},h('small',null,openNow?'Open today':'Closed today'),h('b',null,openNow?C.today:'See you Tuesday'),h('span',null,'Hours ↓'));
  sign.addEventListener('click',()=>scrollTo('d-visit'));
  const hero=h('section',{class:'dn-hero',id:'d-top'},
    h('div',{class:'dn-marquee'},
      h('div',{class:'dn-neon'},h('span',null,'Meals'),h('i'),h('span',null,'Lunches')),
      h('h1',null,name),
      h('p',{class:'dn-tag'},C.tag)),
    h('div',{class:'dn-bar'},h('div',{class:'dn-props'},tent,callEl,sign),dnCounter(),
      h('span',{class:'dn-hint'},'Hover a stool, they still spin')),
    h('div',{class:'dn-booth'},
      h('i',{class:'dn-seat l'}),
      h('div',{class:'dn-table'},
        h('div',{class:'dn-window'},bg(h('div',{class:'ph'}),C.storyPic||C.hero),h('span',null,(C.addr||'')+' · '+city)),
        h('div',{class:'dn-booth-t'},h('span',{class:'dn-script'},'Pull up a stool'),
          h('h2',null,'Breakfast and lunch on Central Avenue'),
          h('p',null,C.about.replace(C.tag,'').trim()))),
      h('i',{class:'dn-seat r'})));

  const sp=C.x.special&&typeof C.x.special==='object'?C.x.special:{};
  const special=sec('d-special','dn-board-sec',
    h('div',{class:'dn-board'},h('div',{class:'dn-board-in'},
      h('small',null,'Today at '+name),h('b',null,sp.title||'Daily Special'),
      h('span',null,sp.line1||'Ask your server'),h('span',null,sp.line2||'or check the board'))),
    h('div',{class:'dn-board-t'},head('Stop in and try our','Daily Special'),h('p',null,sp.text||'There is a special on the board every morning.'),
      C.tel?h('a',{class:'dn-btn dn-red',href:C.tel},ico('phone',18,''),'Call for today\'s special'):null));

  const favs=(Array.isArray(C.x.favs)?C.x.favs:[]).filter(f=>f&&f.name).slice(0,6);
  const memphis=h('div',{class:'dn-memphis','aria-hidden':'true'}); memphis.innerHTML='<i class="m1"></i><i class="m2"></i><i class="m3"></i><i class="m4"></i><i class="m5"></i><i class="m6"></i>';
  const favEl=favs.length?sec('d-favs','dn-favs-sec',memphis,head('Order up','House Favorites','The plates regulars come back for.'),
    h('div',{class:'dn-checks'},favs.map((f,ix)=>{ const it=C.items.find(i=>i.name===f.name)||{};
      return h('article',{class:'dn-check'},
        h('div',{class:'dn-check-h'},h('span',null,'Guest check'),h('span',null,'No. '+(1041+ix))),
        h('div',{class:'dn-check-b'},dnIcon(f.icon),h('div',null,h('h3',null,f.name),f.quip?h('em',null,f.quip):null,it.desc?h('p',null,it.desc):null)),
        h('div',{class:'dn-check-f'},h('span',null,'Total'),h('b',null,it.price||'Ask'))); }))):null;

  let menu=null;
  if(C.items.length){
    const page=h('div',{class:'dn-page'});
    const favN=(Array.isArray(C.x.favs)?C.x.favs:[]).map(f=>f&&f.name);
    const show=k=>{ page.replaceChildren(h('div',{class:'dn-page-h'},h('small',null,'Dottie\'s Cafe · '+(G.names.indexOf(k)+1)+' of '+G.names.length),h('h3',null,k)),...G.map[k].map(i=>{ const fav=favN.indexOf(i.name)>=0; return h('div',{class:'dn-mi'+(fav?' hfav':'')},h('div',{class:'r'},h('b',null,i.name,fav?h('em',{class:'dn-star'},'House favorite'):null),h('i'),i.price?h('span',null,i.price):h('span',{class:'ask'},'Ask')),i.desc?h('p',null,i.desc):null); }),h('div',{class:'dn-page-f'},'Bottomless coffee · Breakfast served all day')); };
    const tabs=h('div',{class:'dn-tabs'},G.names.map((k,ix)=>{ const b=h('button',{type:'button',class:ix?null:'on'},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k); }); return b; }));
    show(G.names[0]);
    menu=sec('d-menu','dn-menu',head('Breakfast and lunch','The Menu','Big portions, old-fashioned prices.'),h('div',{class:'dn-book'},tabs,page));
  }

  const snaps=C.own.length?sec('d-snaps','dn-snaps',head('Around the cafe','Snapshots'),
    h('div',{class:'dn-polas'},C.own.slice(0,12).map((u,ix)=>{ const cap=(C.x.caps||[])[ix]||''; const big=C.x.hd===true?C.own.map(v=>v.replace(/(\.jpe?g)$/i,'-hd$1')):C.own; return h('button',{type:'button',class:'dn-pola',style:'--r:'+([-3,2,-1.5,3,-2.5,1.5,-2,2.5,-1][ix%9])+'deg','aria-label':'Open photo',onclick:()=>gallery(big,'Dottie\'s Cafe',ix)},bg(h('div',{class:'ph'}),u),cap?h('span',null,cap):null); }))):null;

  const story=sec('d-story','dn-story',bg(h('div',{class:'ph'}),C.storyPic||C.own[0]||C.hero),
    h('div',{class:'b'},h('span',{class:'dn-script'},'Our story'),h('h2',null,'A hometown counter on Central Avenue'),h('p',null,C.about),
      C.tel?h('a',{class:'dn-btn dn-red dn-sm',href:C.tel},ico('phone',16,''),C.phoneTxt):null));

  const revs=C.reviews.length?sec('d-revs','dn-revs',head('Overheard at the counter','Reviews',C.reviewsSource||null),
    h('div',{class:'dn-napkins'},C.reviews.slice(0,6).map(r=>h('figure',{class:'dn-napkin'},stars(r.stars||5),h('blockquote',null,'“'+r.text+'”'),h('figcaption',null,r.name)))),
    C.reviewLink?h('div',{class:'dn-acts dn-c'},h('a',{class:'dn-btn dn-line dn-sm',href:C.reviewLink,target:'_blank',rel:'noopener'},'Read more on Google')):null):null;

  const street=(C.addr.match(/\d+\s+(.+)/)||[])[1]||'MAIN ST';
  const visit=sec('d-visit','dn-visit',head('Come on in','Hours and Location'),
    h('div',{class:'dn-vgrid'},
      h('div',{class:'dn-sign'},h('div',{class:'dn-sign-h'},'OPEN'),h('div',{class:'dn-hrs'},DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,C.hours[i]||'Closed'))))),
      h('div',{class:'dn-find'},h('h3',null,name),h('address',null,C.addr,h('br'),C.city),
        (C.x.notes||[]).length?h('ul',null,C.x.notes.slice(0,5).map(t=>h('li',null,t))):null,
        h('div',{class:'dn-acts'},C.tel?h('a',{class:'dn-btn dn-red dn-sm',href:C.tel},ico('phone',16,''),C.phoneTxt):null,C.maps?h('a',{class:'dn-btn dn-line dn-sm',href:C.maps,target:'_blank',rel:'noopener'},ico('map',16,''),'Directions'):null)),
      h('div',{class:'dn-map wx-map'},mapBox(street.toUpperCase().slice(0,22),C.maps))));

  const foot=h('footer',{class:'dn-foot'},h('i',{class:'dn-checker'}),h('div',{class:'in'},h('b',null,name),
    h('span',null,'© '+new Date().getFullYear()+' '+name+' · '+[C.addr,C.city].filter(Boolean).join(', ')),h('span',null,'Site by Riverbend Web Co.')));
  return h('div',{class:'demo western on dn'},nav,hero,special,favEl,menu,snaps,revs,visit,foot);
}
/* Hero review card: best review first, gently rotates through the top three */
function heroReview(C){
  const top=C.reviews.slice(0,3); let i=0;
  const q=h('blockquote',null,'“'+short(top[0].text,150)+'”'), who=h('span',null,top[0].name);
  const card=h('div',{class:'wx-hrev'},h('div',{class:'row'},stars(5),h('small',null,'Guest reviews')),q,h('div',{class:'row'},who,h('button',{type:'button',onclick:()=>scrollTo('w-reviews')},'Read more reviews')));
  if(top.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(()=>{ i=(i+1)%top.length; card.classList.add('fade'); setTimeout(()=>{ q.textContent='“'+short(top[i].text,150)+'”'; who.textContent=top[i].name; card.classList.remove('fade'); },350); },7000);
  return card;
}
/* Simple photo viewer for a special's pictures */
function gallery(list,title,start){
  let i=start||0; const im=h('img',{alt:title,src:list[i]});
  const go=d=>{ i=(i+d+list.length)%list.length; im.src=list[i]; cnt.textContent=(i+1)+' / '+list.length; };
  const cnt=h('span',null,(i+1)+' / '+list.length);
  const close=()=>{ box.remove(); document.removeEventListener('keydown',key); };
  const key=e=>{ if(e.key==='Escape') close(); if(e.key==='ArrowRight') go(1); if(e.key==='ArrowLeft') go(-1); };
  const box=h('div',{class:'wx-lb'+(document.querySelector('.dn')?' wx-lb-big':''),role:'dialog','aria-label':title,onclick:e=>{ if(e.target===box) close(); }},
    h('div',{class:'in'},h('div',{class:'bar'},h('b',null,title),cnt,h('button',{type:'button','aria-label':'Close',onclick:close},'Close')),im,
      list.length>1?h('div',{class:'nav'},h('button',{type:'button',onclick:()=>go(-1)},'Previous'),h('button',{type:'button',onclick:()=>go(1)},'Next')):null));
  document.addEventListener('keydown',key); document.body.append(box);
}
/* Text with a small chili icon after the word "spicy" */
const CHILI='<svg class="wx-heat" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3.5c.6 1.2.4 2.4-.4 3.3 2.7.5 4.4 2.6 4.1 5.6-.5 5-5.7 8.6-12.7 8.6-.9 0-1.3-1-.6-1.6 3.3-2.6 4.4-5.2 4.9-8.2.3-2 1.6-3.4 3.4-3.9-.2-.9-.6-1.7-1.3-2.3" fill="currentColor"/><path d="M14 6.8c.6-.9 1.6-1.4 2.7-1.3" fill="none" stroke="#3F6212" stroke-width="2" stroke-linecap="round"/></svg>';
function heat(text){
  const parts=String(text||'').split(/(spicy\s+\S+?)(?=[\s,.;:!]|$)/i);
  if(parts.length<2) return text;
  const out=[]; parts.forEach((p,ix)=>{ if(!p) return; if(ix%2){ const w=h('span',{class:'wx-spicy',title:'Spicy'},p); const i=document.createElement('span'); i.innerHTML=CHILI; w.append(i.firstChild); out.push(w); } else out.push(p); });
  return out;
}
function rgba(hx,a){ const n=parseInt(hx.slice(1),16); return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'; }

/* ===================== OSTERIA (fine Italian: candlelit, wine and gold, plating intro) ===================== */
function osSvg(markup,cls){ const d=h('div',{class:cls,'aria-hidden':'true'}); d.innerHTML=markup; return d; }
const OS_SPRIG_OLD='<svg viewBox="0 0 120 24"><path d="M2 12h116" stroke="currentColor" stroke-width="1"/><g fill="currentColor"><ellipse cx="30" cy="7" rx="7" ry="2.6" transform="rotate(-25 30 7)"/><ellipse cx="44" cy="17" rx="7" ry="2.6" transform="rotate(25 44 17)"/><ellipse cx="58" cy="7" rx="7" ry="2.6" transform="rotate(-25 58 7)"/><ellipse cx="72" cy="17" rx="7" ry="2.6" transform="rotate(25 72 17)"/><ellipse cx="86" cy="7" rx="7" ry="2.6" transform="rotate(-25 86 7)"/><circle cx="98" cy="13" r="3"/></g></svg>';
const OS_INTRO_PHOTO='1645112411341-6c4fd023714a'; /* real fettuccine Alfredo (Unsplash) */
const OS_SPRIG='<svg viewBox="0 0 120 8"><path d="M0 4h50M70 4h50" stroke="currentColor" stroke-width="1"/><rect x="56" y="0" width="8" height="8" transform="rotate(45 60 4)" fill="none" stroke="currentColor" stroke-width="1"/></svg>';
const OS_ICO={
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3l1.5 4.5-2 1.2a11 11 0 0 0 6.8 6.8l1.2-2L20 16v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
function osIco(k){ const d=h('span',{class:'os-ico','aria-hidden':'true'}); d.innerHTML=OS_ICO[k]; return d; }
function osHours(C){
  const S=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], out=[]; let i=0;
  while(i<7){ const v=(C.hours[i]||'').trim()||'Closed'; let j=i; while(j+1<7&&((C.hours[j+1]||'').trim()||'Closed')===v) j++;
    out.push({days:i===j?S[i]:(j===i+1?S[i]+' & '+S[j]:S[i]+' to '+S[j]),v,today:todayIx()>=i&&todayIx()<=j}); i=j+1; }
  return out;
}
function osIntro(C){
  try{ if(sessionStorage.getItem('osIntro_'+C.name)) return; }catch(e){}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pic=C.x&&typeof C.x.introPhoto==='string'&&/^https:\/\//.test(C.x.introPhoto)?C.x.introPhoto:U(OS_INTRO_PHOTO).replace('w=1400','w=2000');
  const photo=h('div',{class:'os-intro-pic'}); photo.style.backgroundImage=cssUrl(pic);
  const box=h('div',{class:'os-intro',role:'presentation'},photo,
    h('div',{class:'os-steam2','aria-hidden':'true'},h('i'),h('i'),h('i')),
    h('div',{class:'os-intro-txt'},h('span',{class:'os-eyebrow'},'Benvenuti'),h('b',null,C.name||''),osSvg(OS_SPRIG,'os-sprig')));
  const done=()=>{ if(!box.isConnected||box.classList.contains('out')) return; box.classList.add('out'); document.documentElement.classList.remove('os-lock'); setTimeout(()=>box.remove(),300); try{ sessionStorage.setItem('osIntro_'+C.name,'1'); }catch(e){} };
  box.addEventListener('click',done);
  document.documentElement.classList.add('os-lock');
  document.body.append(box);
  const img=new Image(); let started=false;
  const go=()=>{ if(started) return; started=true; box.classList.add('go'); setTimeout(done,1500); };
  img.onload=go; img.onerror=()=>done(); img.src=pic;
  setTimeout(()=>{ if(!started) done(); },1800); /* slow connection: skip straight to the site */
}
function osteria(C){
  const G=groups(C.items,'Menu');
  const nav=h('header',{class:'os-nav'},h('div',{class:'os-nav-in'},
    C.logo?h('img',{src:C.logo,alt:C.name,class:'os-logo'}):h('span',{class:'os-brand'},C.name),
    h('nav',{class:'os-links'},C.items.length?jump('os-menu','Menu'):null,C.own.length>1?jump('os-gallery','Gallery'):null,jump('os-visit','Visit')),
    jump('os-reserve','Reserve a Table','os-btn gold sm')));
  const city=C.city.split(',')[0];
  const hero=bg(h('section',{class:'os-hero'},h('div',{class:'os-hero-in'},
    h('span',{class:'os-eyebrow'},[C.cat||'Italian Kitchen',city].filter(Boolean).join(' · ')),
    h('h1',null,C.name),
    C.tag?h('p',{class:'os-tag'},C.tag):null,
    osSvg(OS_SPRIG,'os-sprig'),
    h('div',{class:'os-cta'},jump('os-reserve','Reserve a Table','os-btn gold'),C.items.length?jump('os-menu','View the Menu','os-btn ghost'):null),
    C.today?h('p',{class:'os-today'},'Open today · '+C.today):null)),
    C.hero,'linear-gradient(180deg,rgba(31,22,17,.4) 0%,rgba(31,22,17,.55) 55%,rgba(31,22,17,1) 100%),radial-gradient(circle at 50% 35%,rgba(201,163,91,.16),rgba(0,0,0,0) 60%)');
  const story=C.about?h('section',{class:'os-sec os-story'},h('div',{class:'os-wrap os-story-in'},
    bg(h('div',{class:'os-story-pic rv'}),C.storyPic||C.pic(1)),
    h('div',{class:'rv'},h('span',{class:'os-eyebrow'},'La Nostra Storia'),h('h2',null,'Welcome to the table'),
      h('p',{class:'os-about'},C.about),C.phoneTxt?h('a',{class:'os-link',href:C.tel||null},'Call '+C.phoneTxt):null))):null;
  let menu=null;
  if(C.items.length){
    const list=h('div',{class:'os-menu-list'});
    const show=k=>list.replaceChildren(...G.map[k].map(i=>h('div',{class:'os-item'},
      C.itemPic(i)&&i.photo?bg(h('div',{class:'os-item-pic'}),i.photo):null,
      h('div',{class:'os-item-b'},h('div',{class:'os-item-top'},h('b',null,i.name),h('span',{class:'os-dots'}),i.price?h('span',{class:'os-price'},i.price):null),i.desc?h('p',null,i.desc):null))));
    const tabs=G.names.length>1?h('div',{class:'os-tabs',role:'tablist'},G.names.map((k,ix)=>{ const b=h('button',{type:'button',class:ix?null:'on'},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k); }); return b; })):null;
    show(G.names[0]);
    menu=h('section',{class:'os-sec os-menu',id:'os-menu'},h('div',{class:'os-wrap'},
      h('div',{class:'os-head rv'},h('span',{class:'os-eyebrow'},'Il Menu'),h('h2',null,'From our kitchen'),osSvg(OS_SPRIG,'os-sprig')),tabs,list));
  }
  const pics=C.own.length?C.own.slice(0,7):[];
  const gal=pics.length>1?h('section',{class:'os-sec os-gal',id:'os-gallery'},h('div',{class:'os-wrap'},
    h('div',{class:'os-head rv'},h('span',{class:'os-eyebrow'},'La Sala'),h('h2',null,'A look inside')),
    h('div',{class:'os-grid'},pics.map((u,i)=>{ const t=bg(h('button',{type:'button',class:'os-ph g'+i,'aria-label':'Open photo '+(i+1)}),u); t.addEventListener('click',()=>gallery(pics,C.name,i)); return t; })))):null;
  const revs=C.reviews.length?h('section',{class:'os-sec os-revs'},h('div',{class:'os-wrap'},
    h('div',{class:'os-head rv'},h('span',{class:'os-eyebrow'},'Dicono di Noi'),h('h2',null,'What guests say')),
    h('div',{class:'os-rev-grid'},C.reviews.slice(0,3).map(r=>h('figure',{class:'os-rev rv'},h('blockquote',null,'“'+short(r.text,260)+'”'),h('figcaption',null,r.name)))),
    C.reviewsSource?h('p',{class:'os-src'},C.reviewsSource):null)):null;
  const ok=h('div',{class:'os-ok'},h('h3',null,'Grazie! Your request is in.'),h('p',null,'This is a preview. On your live site, reservation requests go straight to your inbox.'));
  const form=bookingForm(C,'os-form',ok,[['Your Name','text','Jane Smith'],['Phone or Email','text','(563) 555-0100'],['Date','date',''],['Guests','text','2']]);
  const reserve=h('section',{class:'os-sec os-reserve',id:'os-reserve'},h('div',{class:'os-wrap os-res-in'},
    h('div',{class:'rv'},h('span',{class:'os-eyebrow'},'Prenota'),h('h2',null,'Reserve your table'),h('p',null,'Date night, family dinner or a celebration. Tell us when and we will have your table ready.'),
      C.phoneTxt?h('a',{class:'os-btn gold',href:C.tel||null},'Or call '+C.phoneTxt):null),
    h('div',{class:'os-card rv'},form,ok)));
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const cards=h('div',{class:'os-info'},
    addrTxt?h('div',{class:'os-info-c rv'},osIco('pin'),h('small',null,'Address'),h('p',null,addrTxt),C.maps?h('a',{class:'os-arrow',href:C.maps,target:'_blank',rel:'noopener'},'Get directions',osIco('arrow')):null):null,
    C.phoneTxt?h('div',{class:'os-info-c rv'},osIco('phone'),h('small',null,'Reservations'),h('p',null,h('a',{href:C.tel||null},C.phoneTxt)),jump('os-reserve',h('span',null,'Book online'),'os-arrow')):null,
    C.hasHours?h('div',{class:'os-info-c rv'},osIco('clock'),h('small',null,'Hours'),h('div',{class:'os-hrs'},osHours(C).map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v))))):null);
  const map=addrTxt?h('div',{class:'os-map rv'},
    h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+C.name,referrerpolicy:'no-referrer-when-downgrade'}),
    h('div',{class:'os-map-card'},h('b',null,C.name),h('span',null,addrTxt),C.maps?h('a',{class:'os-btn gold sm',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null)):null;
  const visit=h('section',{class:'os-sec os-visit',id:'os-visit'},h('div',{class:'os-wrap'},
    h('div',{class:'os-head rv'},h('span',{class:'os-eyebrow'},'Vieni a Trovarci'),h('h2',null,'Visit us')),cards,map));
  const foot=h('footer',{class:'os-foot'},h('div',{class:'os-wrap os-foot-in'},
    h('div',null,h('span',{class:'os-brand'},C.name),addrTxt?h('small',null,addrTxt):null),
    h('nav',{class:'os-foot-nav'},C.items.length?jump('os-menu','Menu'):null,jump('os-reserve','Reservations'),jump('os-visit','Visit')),
    socials(C)),
    h('div',{class:'os-wrap os-foot-b'},h('small',null,'\u00A9 '+new Date().getFullYear()+' '+C.name),C.phoneTxt?h('a',{href:C.tel||null},C.phoneTxt):null));
  return h('div',{class:'demo os'},nav,hero,story,menu,gal,revs,reserve,visit,foot);
}

/* ===================== OSTERIA v2 (fine dining: script wordmark, cream pages, serif type) ===================== */
function o2Bar(pg){
  const bar=pg.querySelector('.o2-bar'), hero=pg.querySelector('.o2-hero');
  if(!bar||!hero||!('IntersectionObserver' in window)) return;
  new IntersectionObserver(es=>es.forEach(e=>bar.classList.toggle('on',!e.isIntersecting)),{rootMargin:'-80px 0px 0px 0px'}).observe(hero);
}
function osteria2(C){
  const city=C.city.split(',')[0];
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const G=groups(C.items,'Menu');
  const pics=C.own.slice();
  const items=[C.items.length?['Food & Drink','Our Menu','o2-menu']:null,pics.length>1?['Take a Look','Gallery','o2-gal']:null,['Find a Table','Reservations','o2-res'],['Come Visit','Location','o2-visit']].filter(Boolean);
  const heroNav=h('nav',{class:'o2-hnav'},items.map(([sc,sub,id])=>jump(id,[h('i',null,sc),h('small',null,sub)])));
  const hero=h('section',{class:'o2-hero'},bg(h('div',{class:'o2-hero-bg'}),C.hero),h('div',{class:'o2-hero-shade'}),heroNav,
    h('div',{class:'o2-hero-c'},h('h1',{class:'o2-mark'},C.name),h('p',{class:'o2-sub'},[C.cat||'Italian Restaurant',city].filter(Boolean).join(' · ')),
      C.today?h('p',{class:'o2-open'},'Open today '+C.today):null));
  const bar=h('header',{class:'o2-bar'},h('div',{class:'o2-bar-in'},jump('o2-top',C.name,'o2-bar-mark'),
    h('nav',{class:'o2-bar-nav'},items.map(([,sub,id])=>jump(id,sub))),jump('o2-res','Reserve','o2-pill')));
  const paras=String(C.about||'').split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean);
  const intro=h('section',{class:'o2-intro',id:'o2-top'},h('div',{class:'o2-w o2-narrow rv'},
    h('h2',null,C.tag||('Welcome to '+C.name+'.')),paras[0]?h('p',{class:'o2-lead'},paras[0]):null,
    C.items.length?jump('o2-menu','Explore the menu','o2-ul'):null));
  const trio=pics.length>=3?h('div',{class:'o2-w o2-trio rv'},[pics[1]||pics[0],pics[0],pics[2]].map((u,i)=>{ const b=bg(h('button',{type:'button',class:'o2-ph t'+i,'aria-label':'Open photo'}),u); b.addEventListener('click',()=>gallery(pics,C.name,0)); return b; })):null;
  const rule=()=>h('div',{class:'o2-w'},h('hr',{class:'o2-rule'}));
  let menu=null;
  if(C.items.length){
    const leads=['Start with','Enjoy','Savor','Share','Save room for','Sip on','Try our'];
    const tabs=h('div',{class:'o2-tabs',role:'tablist'});
    const panel=h('div',{class:'o2-panel',role:'tabpanel'});
    const show=(k,ix)=>{
      const lead=/dessert|dolci|sweet/i.test(k)?'Save room for':/drink|wine|cocktail|bar|beer/i.test(k)?'Sip on':leads[ix%5];
      [...tabs.children].forEach((t,j)=>{ t.classList.toggle('on',j===ix); t.setAttribute('aria-selected',j===ix?'true':'false'); });
      panel.classList.remove('in');
      panel.replaceChildren(h('div',{class:'o2-panel-h'},h('i',null,lead),h('h3',null,k)),
        h('div',{class:'o2-items'},G.map[k].map(i=>h('div',{class:'o2-it'},h('div',{class:'o2-it-top'},h('b',null,i.name),h('span',{class:'o2-dots','aria-hidden':'true'}),i.price?h('span',null,i.price):null),i.desc?h('p',null,i.desc):null))));
      requestAnimationFrame(()=>panel.classList.add('in'));
    };
    G.names.forEach((k,ix)=>{ const t=h('button',{type:'button',role:'tab',class:'o2-tab'},k); t.addEventListener('click',()=>{ show(k,ix); if(tabs.scrollWidth>tabs.clientWidth) t.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'}); }); tabs.append(t); });
    show(G.names[0],0);
    menu=h('section',{class:'o2-sec',id:'o2-menu'},
      h('div',{class:'o2-w o2-two rv'},h('small',{class:'o2-label'},'Our Menu'),h('p',{class:'o2-big'},paras[1]||('From handmade pasta to the last sweet bite, here is what '+C.name+' is serving.'))),
      h('div',{class:'o2-w o2-menu-box rv'},G.names.length>1?tabs:null,panel));
  }
  const gal=pics.length>1?h('section',{class:'o2-sec o2-gal',id:'o2-gal'},
    h('div',{class:'o2-w o2-two rv'},h('small',{class:'o2-label'},'Gallery'),h('p',{class:'o2-big'},'A look inside '+C.name+'.')),
    h('div',{class:'o2-w o2-grid'},pics.slice(0,6).map((u,i)=>{ const b=bg(h('button',{type:'button',class:'o2-ph g'+i,'aria-label':'Open photo '+(i+1)}),u); b.addEventListener('click',()=>gallery(pics,C.name,i)); return b; }))):null;
  const revs=C.reviews.length?h('section',{class:'o2-sec'},h('div',{class:'o2-w o2-revs'},C.reviews.slice(0,3).map(r=>h('figure',{class:'rv'},h('blockquote',null,'“'+short(r.text,220)+'”'),h('figcaption',null,r.name)))),
    C.reviewsSource?h('p',{class:'o2-src'},C.reviewsSource):null):null;
  const ok=h('div',{class:'o2-ok'},h('h3',null,'Grazie, your request is in.'),h('p',null,'This is a preview. On your live site, reservation requests go straight to your inbox.'));
  const form=bookingForm(C,'o2-form',ok,[['Your Name','text','Jane Smith'],['Phone or Email','text','(563) 555-0100'],['Date','date',''],['Guests','text','2']]);
  const res=h('section',{class:'o2-res',id:'o2-res'},pics.length?bg(h('div',{class:'o2-res-bg'}),pics[2]||pics[0]):null,h('div',{class:'o2-w o2-res-in'},
    h('div',{class:'rv'},h('i',{class:'o2-script'},'Find a Table'),h('h2',null,'Reserve your evening'),h('p',null,'Date night, family dinner or a celebration. Send a request and we will have your table ready.'),
      C.phoneTxt?h('a',{class:'o2-ul light',href:C.tel||null},'Or call '+C.phoneTxt):null),
    h('div',{class:'o2-card rv'},form,ok)));
  const visit=h('section',{class:'o2-sec',id:'o2-visit'},
    h('div',{class:'o2-w o2-two rv'},h('small',{class:'o2-label'},'Location'),h('p',{class:'o2-big'},addrTxt?('Find us at '+addrTxt+'.'):'Come see us.')),
    h('div',{class:'o2-w o2-visit'},
      h('div',{class:'o2-info rv'},
        C.hasHours?h('div',null,h('small',{class:'o2-label'},'Hours'),h('div',{class:'o2-hrs'},osHours(C).map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v))))):null,
        C.phoneTxt?h('div',null,h('small',{class:'o2-label'},'Call'),h('a',{class:'o2-phone',href:C.tel||null},C.phoneTxt)):null,
        C.maps?h('a',{class:'o2-ul',href:C.maps,target:'_blank',rel:'noopener'},'Get directions'):null),
      addrTxt?h('div',{class:'o2-map rv'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+C.name,referrerpolicy:'no-referrer-when-downgrade'})):null));
  const foot=h('footer',{class:'o2-foot'},h('div',{class:'o2-w o2-foot-in'},
    h('span',{class:'o2-foot-mark'},C.name),
    h('div',{class:'o2-foot-cols'},
      addrTxt?h('div',null,h('small',null,'Visit'),h('p',null,addrTxt)):null,
      C.phoneTxt?h('div',null,h('small',null,'Call'),h('p',null,h('a',{href:C.tel||null},C.phoneTxt))):null,
      h('div',null,h('small',null,'Explore'),h('div',{class:'o2-foot-nav'},items.map(([,sub,id])=>jump(id,sub))))),
    socials(C),h('small',{class:'o2-copy'},'© '+new Date().getFullYear()+' '+C.name)));
  return h('div',{class:'demo o2'},hero,bar,intro,trio,rule(),menu,gal,revs,res,visit,foot);
}

/* ===================== CLOUD (vape / smoke shop retail, clean e-commerce look) ===================== */
/* ===================== ZEPHYR (windows & doors, copper on charcoal) ===================== */
const ZP_ICO={
  win:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16"/></svg>',
  door:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><circle cx="14.5" cy="12" r=".9" fill="currentColor"/></svg>',
  glass:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 14l6-6M10 17l7-7"/></svg>',
  mirror:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="10" rx="6" ry="7.5"/><path d="M12 17.5V21M8.5 21h7M9.5 7.5l2-2"/></svg>',
  shop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M4 21V9h16v12M4 9l2-5h12l2 5"/><path d="M10 21v-6h4v6"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v11h14V10"/><rect x="10" y="13" width="4" height="4"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};
function zpIco(k){ const d=h('span',{class:'zp-ico','aria-hidden':'true'}); d.innerHTML=ZP_ICO[k]||ZP_ICO.win; return d; }
function zpIcoFor(n){ n=String(n||'').toLowerCase(); return /mirror/.test(n)?'mirror':/glass/.test(n)?'glass':/commercial|store|business/.test(n)?'shop':/door/.test(n)?'door':/home|residential/.test(n)?'home':'win'; }
/* ===================== BECWAR (tile showroom) ===================== */
const BW_MAT=[
  {id:'carrara',n:'White marble look',c:'#ECEFF0',k:'marble',gl:1,j:.04},
  {id:'slate',n:'Charcoal slate look',c:'#3B4146',k:'slate',j:.07},
  {id:'concrete',n:'Soft gray concrete look',c:'#A2A7A8',k:'concrete',j:.05},
  {id:'oak',n:'Warm oak wood look',c:'#B58657',k:'wood',j:.09},
  {id:'white',n:'Glossy white',c:'#F4F6F6',k:'glaze',gl:1,j:.04},
  {id:'sage',n:'Sage glaze',c:'#8CA48E',k:'glaze',gl:1,j:.06},
  {id:'navy',n:'Deep blue glaze',c:'#26405E',k:'glaze',gl:1,j:.06},
  {id:'terra',n:'Terracotta',c:'#B65D39',k:'terra',j:.09},
  {id:'black',n:'Matte black',c:'#1F2224',k:'matte',j:.05},
  {id:'mist',n:'Blue gray glaze',c:'#7B95A7',k:'glaze',gl:1,j:.06}];
const BW_LAY=[['grid','Grid'],['brick','Brick'],['stack','Stacked'],['herring','Herringbone'],['diag','Diagonal']];
const BW_GROUT=[['white','White','#F1F3F3'],['light','Light gray','#B9BFC2'],['char','Charcoal','#454A4E'],['match','Matches tile','']];
const BW_SIZE=[['s','Small'],['m','Medium'],['l','Large']];
const BW_SURF=[['wall','Shower wall'],['back','Backsplash'],['floor','Floor']];
function bwRng(seed){ let s=(seed|0)||1; return ()=>{ s=(Math.imul(s,1664525)+1013904223)|0; return ((s>>>8)&0xffff)/0xffff; }; }
function bwShade(hex,t){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=(n>>8)&255,b=n&255; const f=t<0?0:255, a=Math.abs(t); const c=v=>Math.max(0,Math.min(255,Math.round(v+(f-v)*a))).toString(16).padStart(2,'0'); return '#'+c(r)+c(g)+c(b); }
/* ---------- realistic tile engine (procedural textures + perspective room) ---------- */
const BWN=(()=>{ const P=new Uint8Array(512); let s=90210; const r=()=>{ s=(Math.imul(s,1664525)+1013904223)|0; return (s>>>8)&255; };
  const a=[]; for(let i=0;i<256;i++) a.push(i); for(let i=255;i>0;i--){ const j=r()%(i+1); const t=a[i]; a[i]=a[j]; a[j]=t; } for(let i=0;i<512;i++) P[i]=a[i&255];
  const val=(x,y)=>{ const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi, X=xi&255, Y=yi&255, u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
    const g=(i,j)=>P[P[(X+i)&255]+((Y+j)&255)]/255; return (g(0,0)*(1-u)+g(1,0)*u)*(1-v)+(g(0,1)*(1-u)+g(1,1)*u)*v; };
  const fbm=(x,y,o)=>{ let amp=.5,f=1,t=0,n=0; for(let i=0;i<o;i++){ t+=amp*val(x*f,y*f); n+=amp; amp*=.5; f*=2.03; } return t/n; };
  return {val,fbm}; })();
const bwHex=h=>{ const n=parseInt(h.slice(1),16); return [n>>16,(n>>8)&255,n&255]; };
const BW_SLABS={}, BW_SS=320;
function bwCv(w,h){ const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
function bwSlab(m){
  if(BW_SLABS[m.id]) return BW_SLABS[m.id];
  const S=BW_SS, c=bwCv(S,S), x=c.getContext('2d'), im=x.createImageData(S,S), d=im.data, B=bwHex(m.c), F=BWN.fbm, rr=bwRng(m.id.length*977+m.c.charCodeAt(2));
  for(let y=0;y<S;y++){ for(let px=0;px<S;px++){ const nx=px/S, ny=y/S; let r=B[0],g=B[1],b=B[2], L=0;
    if(m.k==='marble'){ const cl=F(nx*3,ny*3,4); L=(cl-.5)*.1;
      const wx=F(nx*2,ny*2,3), wy=F(nx*2+7,ny*2+3,3), n=F(nx*3+wx*1.9,ny*3+wy*1.9,4), n2=F(nx*5+wy*2.2+11,ny*5+wx*2.2,3);
      const v=Math.min(.8,Math.pow(1-Math.abs(n-.5)*2,24)*.8+Math.pow(1-Math.abs(n2-.5)*2,40)*.4);
      r+=(150-r)*v; g+=(160-g)*v; b+=(170-b)*v; }
    else if(m.k==='slate'){ const cl=F(nx*4,ny*7,4), st=F(nx*1.5,ny*16,3); L=(cl-.5)*.42+(st-.5)*.3; }
    else if(m.k==='concrete'){ const lo=F(nx*2,ny*2,5), mid=F(nx*14,ny*14,3); L=(lo-.5)*.28+(mid-.5)*.16; if(rr()>.994) L-=.22; }
    else if(m.k==='wood'){ const warp=F(nx*1.5,ny*5,3)*7, ring=Math.sin((ny*26+warp)*6.2832)*.5+.5, fine=F(nx*3,ny*46,3); L=(fine-.5)*.34+(ring-.5)*.14; const gdk=Math.pow(ring,7)*.4; r+=(104-r)*gdk; g+=(64-g)*gdk; b+=(34-b)*gdk; if(F(nx*9,ny*3,2)>.74){ L-=.1; } }
    else if(m.k==='terra'){ L=(F(nx*5,ny*5,4)-.5)*.4+(F(nx*22,ny*22,2)-.5)*.14; if(rr()>.99) L-=.2; }
    else if(m.k==='matte'){ L=(F(nx*6,ny*6,3)-.5)*.1; if(rr()>.993) L+=.12; }
    else { L=(F(nx*3,ny*3,3)-.5)*.07; }
    const f=1+L; const o=(y*S+px)*4; d[o]=Math.max(0,Math.min(255,r*f)); d[o+1]=Math.max(0,Math.min(255,g*f)); d[o+2]=Math.max(0,Math.min(255,b*f)); d[o+3]=255; } }
  x.putImageData(im,0,0); BW_SLABS[m.id]=c; return c;
}
const BW_DIM={grid:{s:.1,m:.305,l:.61},brick:{s:.075,m:.1,l:.15},stack:{s:.075,m:.1,l:.15},herring:{s:.05,m:.075,l:.1},diag:{s:.15,m:.305,l:.61}};
function bwBuildTex(m,lay,sz,gk,gw,Wm,Hm,ppm,seed){
  const W=Math.round(Wm*ppm), H=Math.round(Hm*ppm), c=bwCv(W,H), x=c.getContext('2d'), slab=bwSlab(m), S=BW_SS, wood=m.k==='wood';
  const gcol=(BW_GROUT.find(g=>g[0]===gk)||BW_GROUT[1])[2]||bwShade(m.c,-.3), gp=(gw==='wide'?.009:.0045)*ppm, rng=bwRng((seed||1)*7919+m.id.length*131+lay.length*17);
  x.fillStyle=gcol; x.fillRect(0,0,W,H);
  const tile=(tx,ty,tw,th,vert,cull)=>{
    const X=tx+gp/2, Y=ty+gp/2, w=tw-gp, hh=th-gp; if(w<=1||hh<=1) return; if(cull&&(X>W||Y>H||X+w<0||Y+hh<0)) return;
    x.save(); x.shadowColor='rgba(0,0,0,.5)'; x.shadowBlur=gp*1.3+1; x.shadowOffsetY=gp*.3; x.fillStyle=m.c; x.fillRect(X,Y,w,hh); x.restore();
    x.save(); x.beginPath(); x.rect(X,Y,w,hh); x.clip();
    const L1=vert?hh:w, L2=vert?w:hh, sw=Math.min(S,L1), sh=Math.min(S,L2), sx=rng()*(S-sw), sy=rng()*(S-sh);
    if(vert){ x.translate(X+w/2,Y+hh/2); x.rotate(Math.PI/2); x.drawImage(slab,sx,sy,sw,sh,-hh/2,-w/2,hh,w); }
    else x.drawImage(slab,sx,sy,sw,sh,X,Y,w,hh);
    x.restore(); x.save(); x.beginPath(); x.rect(X,Y,w,hh); x.clip();
    const j=(rng()-.5)*(m.j||.05); x.fillStyle=j>0?'rgba(255,255,255,'+j+')':'rgba(0,0,0,'+(-j)+')'; x.fillRect(X,Y,w,hh);
    if(m.gl){ const g=x.createLinearGradient(X,Y,X+w*.8,Y+hh*.9); g.addColorStop(0,'rgba(255,255,255,.22)'); g.addColorStop(.45,'rgba(255,255,255,0)'); g.addColorStop(1,'rgba(0,0,0,.07)'); x.fillStyle=g; x.fillRect(X,Y,w,hh); }
    x.restore();
    const lw=Math.max(1,ppm/320); x.lineWidth=lw; x.strokeStyle=m.gl?'rgba(255,255,255,.4)':'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(X+lw/2,Y+hh); x.lineTo(X+lw/2,Y+lw/2); x.lineTo(X+w,Y+lw/2); x.stroke();
    x.strokeStyle='rgba(0,0,0,.26)'; x.beginPath(); x.moveTo(X+w-lw/2,Y); x.lineTo(X+w-lw/2,Y+hh-lw/2); x.lineTo(X,Y+hh-lw/2); x.stroke();
  };
  const D=(BW_DIM[lay]||BW_DIM.grid)[sz]||.3;
  if(lay==='diag'){ x.save(); x.translate(W/2,H/2); x.rotate(-Math.PI/4); const ts=D*ppm, R=Math.hypot(W,H)/2+ts, n=Math.ceil(R/ts);
    for(let j=-n;j<=n;j++) for(let i=-n;i<=n;i++) tile(i*ts-ts/2,j*ts-ts/2,ts,ts,false,false); x.restore(); }
  else if(lay==='herring'){ const L=wood?5:2, q=(wood?D*1.3:D)*ppm, Wq=W/q, Hq=H/q, off=wood?[-5,-4]:[-3,-2], a0=2*L, b0=-(2*L-1);
    for(let j=-(L+3);j<=Hq+L+3;j++){ const base=b0*j, i0=Math.ceil((-3*L-base)/a0), i1=Math.floor((Wq+3*L-base)/a0);
      for(let i=i0;i<=i1;i++){ const ox=i*a0+base, oy=j; tile(ox*q,oy*q,L*q,q,false,true); tile((ox+off[0])*q,(oy+off[1])*q,q,L*q,true,true); } } }
  else { let tw,th,shift,rowsJ=false;
    if(wood){ th=D*1.4*ppm; tw=th*6; } else if(lay==='grid'){ tw=th=D*ppm; } else { th=D*ppm; tw=th*2; }
    for(let r=0,y=0;y<H+th;r++,y+=th){ const o=wood?(lay==='stack'?0:rng()*tw):(lay==='brick'?(r%2)*tw/2:0);
      for(let xx=-o-(o?tw:0);xx<W+tw;xx+=tw) tile(xx,y,tw,th,false,true); } }
  return c;
}
const BW_TEXC={};
function bwTex(kind,d,Wm,Hm,ppm){ const key=kind+JSON.stringify(d)+ppm; if(BW_TEXC[key]) return BW_TEXC[key]; const keys=Object.keys(BW_TEXC); if(keys.length>14) delete BW_TEXC[keys[0]];
  return (BW_TEXC[key]=bwBuildTex(bwMat(d.m),d.l,d.s,d.g,d.w,Wm,Hm,ppm,kind.length)); }
const BW_G={ch:1.35,RW:1.5,RH:2.4,Zb:4,Zn:1.6,f:520,cx:480,cy:276};
function bwGeo(k){ const g=BW_G, f=g.f*k, cx=g.cx*k, cy=g.cy*k, P=(X,Y,Z)=>[cx+f*X/Z,cy-f*(Y-g.ch)/Z]; return {k,f,cx,cy,P,g}; }
let BW_NOISE=null;
function bwNoise(){ if(BW_NOISE) return BW_NOISE; const c=bwCv(160,160), x=c.getContext('2d'), im=x.createImageData(160,160), r=bwRng(4242); for(let i=0;i<160*160;i++){ const v=Math.round(r()*255); im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v; im.data[i*4+3]=255; } x.putImageData(im,0,0); return (BW_NOISE=c); }
function bwPoly(ctx,pts){ ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); }
function bwIn(pts,x,y){ let o=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ if(((pts[i][1]>y)!==(pts[j][1]>y))&&(x<(pts[j][0]-pts[i][0])*(y-pts[i][1])/(pts[j][1]-pts[i][1])+pts[i][0])) o=!o; } return o; }
function bwZones(){ const G=bwGeo(1), P=G.P, g=G.g, Zn=1.3;
  return {wall:[[P(-g.RW,g.RH,g.Zb),P(-g.RW,0,g.Zb),P(-g.RW,0,Zn),P(-g.RW,g.RH,Zn)],[P(-g.RW,g.RH,g.Zb),P(-.55,g.RH,g.Zb),P(-.55,0,g.Zb),P(-g.RW,0,g.Zb)]],
    back:[[P(-.4,1.5,g.Zb),P(1.4,1.5,g.Zb),P(1.4,.92,g.Zb),P(-.4,.92,g.Zb)]],
    floor:[[P(-g.RW,0,g.Zb),P(g.RW,0,g.Zb),P(g.RW,0,Zn),P(-g.RW,0,Zn)]]}; }
function bwRoom(cv,D,light,T){
  const k=cv.width/960, W=cv.width, H=cv.height, ctx=cv.getContext('2d'), G=bwGeo(k), P=G.P, f=G.f, cx=G.cx, cy=G.cy, g=G.g, ch=g.ch, RW=g.RW, RH=g.RH, Zb=g.Zb, Zn=g.Zn;
  const fm=bwMat(D.floor.m), wm=bwMat(D.wall.m), bm=bwMat(D.back.m), warm=light==='warm';
  ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high'; ctx.clearRect(0,0,W,H);
  const B0=P(-RW,RH,Zb), B1=P(RW,0,Zb), bx0=B0[0], by0=B0[1], bx1=B1[0], by1=B1[1], Z1=1.3;
  const lin=(x0,y0,x1,y1,stops)=>{ const gr=ctx.createLinearGradient(x0,y0,x1,y1); stops.forEach(s=>gr.addColorStop(s[0],s[1])); return gr; };
  const rad=(x0,y0,r0,x1,y1,r1,stops)=>{ const gr=ctx.createRadialGradient(x0,y0,r0,x1,y1,r1); stops.forEach(s=>gr.addColorStop(s[0],s[1])); return gr; };
  const paint=warm?['#D8D2CC','#E4DED8']:['#D3DBDF','#E1E8EB'];
  /* ceiling */
  bwPoly(ctx,[P(-RW,RH,Zb),P(RW,RH,Zb),P(RW,RH,Z1),P(-RW,RH,Z1)]); ctx.fillStyle=lin(0,0,0,by0,[[0,'#C9D1D5'],[1,'#EEF2F4']]); ctx.fill();
  [[-.7,2.5],[.7,2.5],[-.7,3.4],[.7,3.4]].forEach(a=>{ const c=P(a[0],RH,a[1]), rx=.09*f/a[1], gl=ctx.createRadialGradient(c[0],c[1],0,c[0],c[1],rx*5); gl.addColorStop(0,warm?'rgba(255,225,170,.55)':'rgba(255,255,255,.4)'); gl.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=gl; ctx.fillRect(c[0]-rx*5,c[1]-rx*5,rx*10,rx*10); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.ellipse(c[0],c[1],rx,rx*.3,0,0,7); ctx.fill(); });
  /* right wall (paint, window) */
  bwPoly(ctx,[P(RW,RH,Zb),P(RW,RH,Z1),P(RW,0,Z1),P(RW,0,Zb)]); ctx.fillStyle=lin(W,0,bx1,0,[[0,paint[0]],[1,paint[1]]]); ctx.fill();
  const win=[P(RW,2.15,3.5),P(RW,2.15,2.6),P(RW,1.2,2.6),P(RW,1.2,3.5)];
  bwPoly(ctx,win); ctx.fillStyle='#F8FBFC'; ctx.fill(); bwPoly(ctx,win); ctx.fillStyle=lin(win[0][0],win[0][1],win[2][0],win[2][1],[[0,warm?'#2B3A52':'#EAF6FD'],[1,warm?'#1B2538':'#BFE0F2']]); ctx.fill();
  ctx.strokeStyle='#F4F6F7'; ctx.lineWidth=5*k; bwPoly(ctx,win); ctx.stroke(); ctx.lineWidth=2.5*k; ctx.beginPath(); const mp=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2], t1=mp(win[0],win[1]), t2=mp(win[3],win[2]); ctx.moveTo(t1[0],t1[1]); ctx.lineTo(t2[0],t2[1]); ctx.stroke();
  bwPoly(ctx,[P(RW,.12,Zb),P(RW,.12,Z1),P(RW,0,Z1),P(RW,0,Zb)]); ctx.fillStyle='#F2F4F5'; ctx.fill();
  /* back wall paint */
  ctx.fillStyle=lin(0,by0,0,by1,[[0,paint[1]],[1,paint[0]]]); ctx.fillRect(bx0,by0,bx1-bx0,by1-by0);
  /* shower wall: left wall columns */
  const wt=T.wall, ppmW=wt.width/3.35, thW=wt.height;
  for(let x=0;x<bx0;x++){ const Z=f*RW/(cx-x-.5), top=cy-f*(RH-ch)/Z, bot=cy+f*ch/Z, s=Math.max(0,Z-Zn), dz=Z*Z/(f*RW), sw=Math.max(1,dz*ppmW), sx=Math.min(Math.max(0,s*ppmW-sw/2),wt.width-sw); ctx.drawImage(wt,sx,0,sw,thW,x,top,1.4,bot-top); }
  const xs=P(-.55,0,Zb)[0]; ctx.drawImage(wt,2.4*ppmW,0,.95*ppmW,thW,bx0,by0,xs-bx0,by1-by0);
  /* backsplash */
  const bt=T.back, bp0=P(-.4,1.5,Zb), bp1=P(1.4,.92,Zb); ctx.drawImage(bt,0,0,bt.width,bt.height,bp0[0],bp0[1],bp1[0]-bp0[0],bp1[1]-bp0[1]);
  ctx.fillStyle='rgba(0,0,0,.12)'; ctx.fillRect(bp0[0],bp0[1],bp1[0]-bp0[0],2.5*k);
  /* floor scanlines */
  const ft=T.floor, ppmF=ft.width/3, y0=Math.ceil(by1);
  for(let y=y0;y<H;y++){ const Z=f*ch/(y+.5-cy), xl=Math.max(0,cx-f*RW/Z), xr=Math.min(W,cx+f*RW/Z), dz=Z*Z/(f*ch), sh=Math.max(1,dz*ppmF), v=Math.min(Math.max(0,(Zb-Z)*ppmF-sh/2),ft.height-sh);
    const u0=Math.max(0,((xl-cx)*Z/f+RW)*ppmF), u1=Math.min(ft.width,((xr-cx)*Z/f+RW)*ppmF); if(u1>u0&&xr>xl) ctx.drawImage(ft,u0,v,u1-u0,sh,xl,y,xr-xl,1.4); }
  /* niche + shower fittings (frontal at back wall) */
  { const n0=P(-1.4,1.72,Zb), n1=P(-1.08,1.22,Zb), nw=n1[0]-n0[0], nh=n1[1]-n0[1];
    ctx.save(); ctx.beginPath(); ctx.rect(n0[0],n0[1],nw,nh); ctx.clip(); ctx.drawImage(wt,(2.4+.1)*ppmW,0,.32*ppmW,thW*.2,n0[0],n0[1],nw,nh); ctx.fillStyle='rgba(0,0,0,.4)'; ctx.fillRect(n0[0],n0[1],nw,nh);
    ctx.fillStyle=lin(0,n0[1],0,n0[1]+nh*.45,[[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(n0[0],n0[1],nw,nh); ctx.fillStyle=lin(n0[0],0,n0[0]+nw*.3,0,[[0,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(n0[0],n0[1],nw,nh); ctx.restore();
    ctx.fillStyle='rgba(255,255,255,.6)'; ctx.fillRect(n0[0]-1*k,n1[1]-1*k,nw+2*k,2.5*k); ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=1.2*k; ctx.strokeRect(n0[0],n0[1],nw,nh);
    [[.22,.1,'#F4F6F7'],[.6,.075,'#5FA5AC']].forEach(b=>{ const bw=nw*.2, bh=nh*(.4+b[1]*3), bx=n0[0]+nw*b[0], by=n1[1]-bh-1.5*k; ctx.fillStyle=b[2]; ctx.beginPath(); ctx.roundRect?ctx.roundRect(bx,by,bw,bh,3*k):ctx.rect(bx,by,bw,bh); ctx.fill(); ctx.fillStyle='#8B969C'; ctx.fillRect(bx+bw*.3,by-5*k,bw*.4,5*k); ctx.fillStyle='rgba(255,255,255,.4)'; ctx.fillRect(bx+bw*.15,by+3*k,bw*.15,bh*.6); }); }
  { const v=P(-1,1.12,Zb), r=.05*f/Zb, gr=rad(v[0]-r*.3,v[1]-r*.3,r*.1,v[0],v[1],r,[[0,'#fff'],[.6,'#C5CED3'],[1,'#8F9BA1']]); ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(v[0],v[1],r,0,7); ctx.fill(); ctx.fillStyle='#98A4AA'; ctx.fillRect(v[0]-r*.15,v[1]-r*1.5,r*.3,r*3); }
  { const a=P(-1,2.08,3.98), b=P(-1,2.08,3.62), hd=P(-1,2.04,3.6), rx=.1*f/3.6; ctx.strokeStyle='#C7D0D5'; ctx.lineWidth=.028*f/3.8; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.lineCap='butt';
    ctx.fillStyle=rad(hd[0]-rx*.3,hd[1]-rx*.1,rx*.1,hd[0],hd[1],rx,[[0,'#fff'],[1,'#9BA7AD']]); ctx.beginPath(); ctx.ellipse(hd[0],hd[1],rx,rx*.28,0,0,7); ctx.fill(); }
  /* mirror and light bar */
  { const m0=P(0,2.18,Zb), m1=P(1,1.58,Zb), mw=m1[0]-m0[0], mh=m1[1]-m0[1]; ctx.fillStyle='rgba(0,0,0,.18)'; ctx.fillRect(m0[0]-2*k,m0[1]+3*k,mw+4*k,mh+4*k);
    ctx.fillStyle=lin(m0[0],m0[1],m1[0],m1[1],[[0,warm?'#E8DFD3':'#E9F3F7'],[.55,warm?'#CFC6BC':'#C6D6DD'],[1,warm?'#B9B0A7':'#AFC2CB']]); ctx.fillRect(m0[0],m0[1],mw,mh);
    ctx.fillStyle='rgba(255,255,255,.38)'; bwPoly(ctx,[[m0[0]+mw*.12,m0[1]],[m0[0]+mw*.3,m0[1]],[m0[0]+mw*.1,m1[1]],[m0[0]-mw*.08,m1[1]]]); ctx.fill(); bwPoly(ctx,[[m0[0]+mw*.4,m0[1]],[m0[0]+mw*.46,m0[1]],[m0[0]+mw*.26,m1[1]],[m0[0]+mw*.2,m1[1]]]); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.75)'; ctx.lineWidth=1.6*k; ctx.strokeRect(m0[0]+.8*k,m0[1]+.8*k,mw-1.6*k,mh-1.6*k);
    const l0=P(.12,2.3,Zb), l1=P(.88,2.25,Zb); ctx.fillStyle=lin(0,l1[1],0,l1[1]+60*k,[[0,warm?'rgba(255,214,150,.55)':'rgba(255,255,255,.4)'],[1,'rgba(255,255,255,0)']]); ctx.fillRect(l0[0],l1[1],l1[0]-l0[0],60*k); ctx.fillStyle='#D5DCE0'; ctx.fillRect(l0[0],l0[1],l1[0]-l0[0],l1[1]-l0[1]); ctx.fillStyle='#FFF7E0'; ctx.fillRect(l0[0]+2*k,l1[1]-3*k,l1[0]-l0[0]-4*k,3*k); }
  /* reflections on floor: back wall + shower wall */
  const gloss=fm.gl?.3:(fm.k==='wood'?.12:.06);
  const reflect=(sx,sy,sw,sh,axis,alpha,fade)=>{ if(sh<2||sw<2) return; const rc=bwCv(sw,sh), rx=rc.getContext('2d'); rx.translate(0,sh); rx.scale(1,-1); rx.drawImage(cv,sx,sy,sw,sh,0,0,sw,sh); rx.setTransform(1,0,0,1,0,0); rx.globalCompositeOperation='destination-in'; const gr=rx.createLinearGradient(0,0,0,sh); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(Math.min(1,fade/sh),'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,0)'); rx.fillStyle=gr; rx.fillRect(0,0,sw,sh);
    ctx.save(); bwPoly(ctx,[P(-RW,0,Zb),P(RW,0,Zb),P(RW,0,Z1),P(-RW,0,Z1)]); ctx.clip(); ctx.globalAlpha=alpha; ctx.drawImage(rc,sx,axis); ctx.restore(); };
  reflect(Math.round(bx0),Math.round(by0),Math.round(bx1-bx0),Math.round(by1-by0),by1,gloss,150*k);
  /* vanity cabinet and counter */
  { const Zf=3.45, c0=P(-.4,.88,Zf), c1=P(1.4,.1,Zf), kk=P(1.4,0,3.55), tk0=P(-.4,.1,3.55);
    ctx.save(); ctx.shadowColor='rgba(0,0,0,.5)'; ctx.shadowBlur=16*k; ctx.shadowOffsetY=9*k; ctx.fillStyle='#2B424C'; ctx.fillRect(c0[0],c0[1],c1[0]-c0[0],c1[1]-c0[1]); ctx.restore();
    ctx.fillStyle='#1B2A31'; ctx.fillRect(c0[0]+3*k,c1[1],c1[0]-c0[0]-6*k,kk[1]-c1[1]);
    ctx.fillStyle=lin(0,c0[1],0,c1[1],[[0,'#41606C'],[1,'#2F4852']]); ctx.fillRect(c0[0],c0[1],c1[0]-c0[0],c1[1]-c0[1]);
    const cw=c1[0]-c0[0], ch2=c1[1]-c0[1], dw=cw/2; for(let i=0;i<2;i++){ const dx=c0[0]+i*dw; ctx.strokeStyle='rgba(0,0,0,.45)'; ctx.lineWidth=1.6*k; ctx.strokeRect(dx+1*k,c0[1]+1*k,dw-2*k,ch2-2*k); ctx.strokeStyle='rgba(255,255,255,.14)'; ctx.lineWidth=1.2*k; ctx.strokeRect(dx+dw*.08,c0[1]+ch2*.1,dw*.84,ch2*.8);
      ctx.fillStyle='#D9E0E4'; const hx=i?dx+dw*.12:dx+dw*.88; ctx.fillRect(hx-1.5*k,c0[1]+ch2*.12,3*k,ch2*.22); }
    ctx.fillStyle=lin(c0[0],0,c1[0],0,[[0,'rgba(0,0,0,.25)'],[.5,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.3)']]); ctx.fillRect(c0[0],c0[1],cw,ch2);
    const ct=[P(-.42,.92,Zb),P(1.42,.92,Zb),P(1.42,.92,3.4),P(-.42,.92,3.4)]; bwPoly(ctx,ct); ctx.fillStyle=lin(0,ct[0][1],0,ct[2][1],[[0,'#E9EDEF'],[1,'#FAFBFB']]); ctx.fill();
    const ce=P(-.42,.92,3.4), cf=P(1.42,.88,3.4); ctx.fillStyle='#DDE3E6'; ctx.fillRect(ce[0],ce[1],cf[0]-ce[0],cf[1]-ce[1]); ctx.fillStyle='rgba(255,255,255,.7)'; ctx.fillRect(ce[0],ce[1],cf[0]-ce[0],1.2*k);
    const sp=[]; for(let t=0;t<40;t++){ const a=t/40*6.2832; sp.push(P(.5+.36*Math.cos(a),.92,3.74+.2*Math.sin(a))); } bwPoly(ctx,sp); ctx.fillStyle=lin(0,sp[10][1],0,sp[30][1],[[0,'#B9C3C8'],[1,'#EDF1F2']]); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,.25)'; ctx.lineWidth=1.4*k; ctx.stroke();
    const dn=P(.5,.92,3.78); ctx.fillStyle='#8F9BA1'; ctx.beginPath(); ctx.ellipse(dn[0],dn[1],4*k,1.6*k,0,0,7); ctx.fill();
    const fb=P(.5,.92,3.93), ft2=P(.5,1.14,3.93), fs=P(.5,1.12,3.72); ctx.strokeStyle='#BAC4C9'; ctx.lineCap='round'; ctx.lineWidth=.03*f/3.9; ctx.beginPath(); ctx.moveTo(fb[0],fb[1]); ctx.lineTo(ft2[0],ft2[1]); ctx.lineTo(fs[0],fs[1]); ctx.stroke(); ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=1.2*k; ctx.beginPath(); ctx.moveTo(fb[0]-1.5*k,fb[1]); ctx.lineTo(ft2[0]-1.5*k,ft2[1]); ctx.stroke(); ctx.lineCap='butt';
    [.38,.62].forEach(X=>{ const h0=P(X,.92,3.9), h1=P(X,1.0,3.9); ctx.fillStyle='#C9D2D7'; ctx.fillRect(h0[0]-3*k,h1[1],6*k,h0[1]-h1[1]); });
    { const so=P(1.17,.92,3.8), so2=P(1.17,1.1,3.8), r=.035*f/3.8; ctx.fillStyle='#F4F6F6'; ctx.beginPath(); ctx.roundRect?ctx.roundRect(so[0]-r,so2[1],r*2,so[1]-so2[1],r*.6):ctx.rect(so[0]-r,so2[1],r*2,so[1]-so2[1]); ctx.fill(); ctx.fillStyle='#98A4AA'; ctx.fillRect(so[0]-r*.3,so2[1]-6*k,r*.6,6*k); }
    { const pl=P(-.22,.92,3.8), pr=.05*f/3.8; ctx.fillStyle='#C25B33'; ctx.fillRect(pl[0]-pr,pl[1]-pr*1.2,pr*2,pr*1.2); ['#3F7A4A','#4F9158','#2E6A3C'].forEach((c,i)=>{ ctx.fillStyle=c; ctx.beginPath(); ctx.ellipse(pl[0]+(i-1)*pr*.6,pl[1]-pr*(2+i*.3),pr*.55,pr*1.1,(i-1)*.5,0,7); ctx.fill(); }); }
    reflect(Math.round(c0[0]-8*k),Math.round(c0[1]-70*k),Math.round(cw+16*k),Math.round(c1[1]-c0[1]+70*k),c1[1],gloss*.8,110*k); }
  /* shower glass */
  { const gl=[P(-.55,2.05,Zb),P(-.55,2.05,2.5),P(-.55,0,2.5),P(-.55,0,Zb)]; bwPoly(ctx,gl); ctx.fillStyle=lin(gl[0][0],0,gl[1][0],0,[[0,'rgba(225,240,246,.16)'],[1,'rgba(225,240,246,.07)']]); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.2)'; bwPoly(ctx,[P(-.55,1.9,3.3),P(-.55,1.9,3.0),P(-.55,.4,3.0),P(-.55,.4,3.3)]); ctx.fill(); bwPoly(ctx,[P(-.55,1.9,2.85),P(-.55,1.9,2.78),P(-.55,.4,2.78),P(-.55,.4,2.85)]); ctx.fill();
    ctx.strokeStyle='#C4CED3'; ctx.lineWidth=3.2*k; ctx.beginPath(); ctx.moveTo(gl[1][0],gl[1][1]); ctx.lineTo(gl[2][0],gl[2][1]); ctx.moveTo(gl[0][0],gl[0][1]); ctx.lineTo(gl[1][0],gl[1][1]); ctx.stroke(); ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=1*k; ctx.beginPath(); ctx.moveTo(gl[1][0]+1.5*k,gl[1][1]); ctx.lineTo(gl[2][0]+1.5*k,gl[2][1]); ctx.stroke();
    const h0=P(-.55,1.5,2.62), h1=P(-.55,.95,2.62); ctx.strokeStyle='#DCE3E6'; ctx.lineWidth=4*k; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(h0[0],h0[1]); ctx.lineTo(h1[0],h1[1]); ctx.stroke(); ctx.lineCap='butt'; }
  /* lighting: shading on tile walls, corners, floor */
  ctx.save(); bwPoly(ctx,[P(-RW,RH,Zb),P(-RW,0,Zb),P(-RW,0,Z1),P(-RW,RH,Z1)]); ctx.clip(); ctx.fillStyle=lin(0,0,bx0,0,[[0,'rgba(0,0,0,.22)'],[1,'rgba(0,0,0,.03)']]); ctx.fillRect(0,0,bx0+2,H); ctx.fillStyle=lin(0,by0-120*k,0,by0+40*k,[[0,'rgba(0,0,0,.2)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(0,0,bx0+2,by0+40*k); ctx.restore();
  ctx.fillStyle=lin(bx0-2*k,0,bx0+26*k,0,[[0,'rgba(0,0,0,.22)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(bx0,by0,30*k,by1-by0);
  ctx.fillStyle=lin(0,by0,0,by0+40*k,[[0,'rgba(0,0,0,.2)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(bx0,by0,bx1-bx0,40*k);
  ctx.save(); bwPoly(ctx,[P(RW,RH,Zb),P(RW,RH,Z1),P(RW,0,Z1),P(RW,0,Zb)]); ctx.clip(); ctx.fillStyle=lin(bx1,0,W,0,[[0,'rgba(0,0,0,.05)'],[1,'rgba(0,0,0,.26)']]); ctx.fillRect(bx1,0,W-bx1,H); ctx.restore();
  ctx.save(); bwPoly(ctx,[P(-RW,0,Zb),P(RW,0,Zb),P(RW,0,Z1),P(-RW,0,Z1)]); ctx.clip();
  ctx.fillStyle=lin(0,by1,0,H,[[0,'rgba(0,0,0,.28)'],[.35,'rgba(0,0,0,.05)'],[1,'rgba(0,0,0,0)']]); ctx.fillRect(0,by1,W,H-by1);
  ctx.fillStyle=lin(0,0,bx0+(0-bx0)*0,0,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,0)']]);
  ctx.fillStyle=rad(cx,by1+(H-by1)*.55,0,cx,by1+(H-by1)*.55,W*.62,[[0,warm?'rgba(255,232,190,.22)':'rgba(255,255,255,.2)'],[1,'rgba(255,255,255,0)']]); ctx.globalCompositeOperation='screen'; ctx.fillRect(0,by1,W,H-by1); ctx.globalCompositeOperation='source-over';
  if(!warm){ ctx.globalCompositeOperation='screen'; const wp=[P(RW,0,2.5),P(RW,0,3.5),P(.1,0,3.95),P(.1,0,3.0)]; bwPoly(ctx,wp); ctx.fillStyle=rad(P(RW,0,3)[0],P(RW,0,3)[1],0,P(RW,0,3)[0],P(RW,0,3)[1],f*1.2/3,[[0,'rgba(255,255,255,.3)'],[1,'rgba(255,255,255,0)']]); ctx.fill(); ctx.globalCompositeOperation='source-over'; }
  ctx.restore();
  /* light colour, vignette, grain */
  if(warm){ ctx.globalCompositeOperation='multiply'; ctx.fillStyle='rgba(255,208,150,.5)'; ctx.fillRect(0,0,W,H); ctx.globalCompositeOperation='source-over'; }
  else { ctx.globalCompositeOperation='screen'; ctx.fillStyle='rgba(215,232,255,.07)'; ctx.fillRect(0,0,W,H); ctx.globalCompositeOperation='source-over'; }
  ctx.fillStyle=rad(cx,cy*.9,H*.35,cx,cy*.9,W*.78,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.3)']]); ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='overlay'; ctx.globalAlpha=.06; ctx.fillStyle=ctx.createPattern(bwNoise(),'repeat'); ctx.fillRect(0,0,W,H); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
}
function bwClose(cv,tex,light){ const ctx=cv.getContext('2d'), W=cv.width, H=cv.height; ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,W,H); ctx.imageSmoothingQuality='high'; ctx.drawImage(tex,0,0,tex.width,tex.height,0,0,W,H);
  const g=ctx.createRadialGradient(W*.5,H*.45,H*.25,W*.5,H*.5,W*.75); g.addColorStop(0,'rgba(255,255,255,.08)'); g.addColorStop(1,'rgba(0,0,0,.3)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  if(light==='warm'){ ctx.globalCompositeOperation='multiply'; ctx.fillStyle='rgba(255,208,150,.5)'; ctx.fillRect(0,0,W,H); ctx.globalCompositeOperation='source-over'; } }

const BW_PRESETS=[
  ['Spa',{wall:{m:'carrara',l:'brick',s:'m',g:'light',w:'fine'},back:{m:'carrara',l:'brick',s:'s',g:'light',w:'fine'},floor:{m:'slate',l:'grid',s:'m',g:'char',w:'fine'}}],
  ['Modern dark',{wall:{m:'black',l:'stack',s:'m',g:'char',w:'fine'},back:{m:'slate',l:'stack',s:'m',g:'char',w:'fine'},floor:{m:'concrete',l:'grid',s:'l',g:'light',w:'fine'}}],
  ['Farmhouse',{wall:{m:'white',l:'brick',s:'m',g:'light',w:'fine'},back:{m:'sage',l:'brick',s:'s',g:'white',w:'fine'},floor:{m:'oak',l:'herring',s:'m',g:'match',w:'fine'}}],
  ['Bold color',{wall:{m:'navy',l:'brick',s:'m',g:'white',w:'fine'},back:{m:'terra',l:'herring',s:'s',g:'char',w:'fine'},floor:{m:'white',l:'diag',s:'m',g:'light',w:'fine'}}]];
const bwMat=id=>BW_MAT.find(m=>m.id===id)||BW_MAT[0];
const bwLay=id=>(BW_LAY.find(l=>l[0]===id)||BW_LAY[0])[1].toLowerCase();
function bwNow(){ const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()); const g=t=>(p.find(x=>x.type===t)||{}).value; return {wd:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(g('weekday')),min:((+g('hour'))%24)*60+(+g('minute'))}; }
function bwRange(s){ const m=[...String(s||'').matchAll(/(\d{1,2})(?::(\d\d))?\s*(am|pm)/gi)]; if(m.length<2) return null; const f=a=>{ let hh=(+a[1])%12; if(/pm/i.test(a[3])) hh+=12; return hh*60+(+a[2]||0); }; return [f(m[0]),f(m[1])]; }
function bwFmt(min){ const hh=Math.floor(min/60), mm=min%60, h12=hh%12||12; return h12+(mm?':'+String(mm).padStart(2,'0'):'')+' '+(hh>=12?'pm':'am'); }
function bwStatus(C){ if(!C.hasHours) return null; const n=bwNow(), r=bwRange(C.hours[n.wd]);
  if(r&&n.min>=r[0]&&n.min<r[1]) return {open:true,text:'Open now',sub:'until '+bwFmt(r[1])};
  for(let k=0;k<=7;k++){ const ix=(n.wd+k)%7, rr=bwRange(C.hours[ix]); if(rr&&(k>0||n.min<rr[0])) return {open:false,text:'Closed now',sub:'opens '+(k===0?'today':k===1?'tomorrow':DAYS[ix])+' at '+bwFmt(rr[0])}; }
  return null; }

function becwar(C){
  const name=C.name||'Becwar Tile & Marble', x=C.x, num=v=>{ const n=parseFloat(v); return isFinite(n)&&n>0?n:0; };
  const digits=C.phone.replace(/\D/g,'').slice(-10);
  const smsHref=body=>digits.length===10?'sms:+1'+digits+(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body):'';
  const heads=String(x.headline||'See your tile|before it’s set.').split('|');
  const st=bwStatus(C), addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const call=(cls,label)=>C.tel?h('a',{class:'bw-btn '+cls,href:C.tel},ico('phone',16,''),label||('Call '+C.phoneTxt)):null;
  const links=[['w-design','Design a room'],['w-calc','How much tile'],['w-pick','Tile picker'],['w-care','Care tips'],['w-visit','Visit']];
  const markSvg=()=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 28 28'); s.setAttribute('class','bw-tilemark'); s.innerHTML='<rect x="1" y="1" width="12" height="12" fill="#0F5F66"/><rect x="15" y="1" width="12" height="12" fill="#C25B33"/><rect x="1" y="15" width="12" height="12" fill="#10222B"/><rect x="15" y="15" width="12" height="12" fill="#9AB3BC"/>'; return s; };
  const brand=h('a',{class:'bw-brand',href:'#',onclick:e=>{ e.preventDefault(); scrollTo('w-top'); },'aria-label':name},markSvg(),h('span',{class:'bw-wm'},h('b',null,'Becwar'),h('i',null,'Tile & Marble')));
  const nav=h('header',{class:'bw-nav'},h('div',{class:'bw-wrap bw-nav-in'},brand,
    call('ink sm','Call')));
  const top=h('div',{class:'bw-top'},h('div',{class:'bw-wrap bw-top-in'},
    st?h('span',{class:'bw-st'},h('i',{class:'bw-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub):null));

  /* hero swatch board */
  const boardCells=[['carrara','herring','m'],['navy','brick','m'],['terra','grid','m'],['oak','herring','m'],['sage','brick','s'],['slate','diag','m'],['white','stack','m'],['mist','grid','s'],['black','brick','m']];
  const bcv=h('canvas',{role:'img','aria-label':'Tile swatch board with nine sample finishes and layouts'}), board=h('div',{class:'bw-board'},bcv);
  setTimeout(()=>{ const dpr=Math.min(window.devicePixelRatio||1,2); bcv.width=600*dpr; bcv.height=450*dpr; const bx=bcv.getContext('2d'); bx.scale(dpr,dpr); bx.fillStyle='#E7ECEE'; bx.fillRect(0,0,600,450);
    boardCells.forEach((c,i)=>setTimeout(()=>{ if(!bcv.isConnected) return; const m=bwMat(c[0]), X=(i%3)*200, Y=Math.floor(i/3)*150, tx=bwBuildTex(m,c[1],c[2],i%2?'light':'char','fine',.6,.45,560,i+1);
      bx.save(); bx.beginPath(); bx.rect(X+4,Y+4,192,142); bx.clip(); bx.drawImage(tx,0,0,tx.width,tx.height,X+4,Y+4,192,142); bx.fillStyle='rgba(16,34,43,.86)'; bx.fillRect(X+4,Y+120,192,26); bx.fillStyle='#fff'; bx.font='700 11px Manrope,sans-serif'; bx.fillText(m.n+' / '+bwLay(c[1]),X+12,Y+137); bx.restore(); },i*110)); },80);
  const hero=h('section',{class:'bw-hero',id:'w-top'},h('div',{class:'bw-wrap bw-hero-g'},
    h('div',{class:'bw-hero-t'},
      h('span',{class:'bw-kick'},[C.cat||'Tile store and installation',(C.city||'Dubuque, IA')].join(' \u00B7 ')),
      h('h1',null,heads[0],heads[1]?[h('br'),h('em',null,heads[1])]:null),
      h('p',{class:'bw-lead'},C.tag||'Becwar Tile & Marble sells and installs tile in Dubuque. Try layouts, work out how much you need and ask for an estimate, all from your phone.'),
      h('div',{class:'bw-cta'},call('ink')),
      h('ul',{class:'bw-facts'},h('li',null,'American Olean and Marazzi dealer'),h('li',null,'Showers, floors and backsplashes'),h('li',null,'Right on Central Ave in Dubuque'))),
    h('div',{class:'bw-need'},h('span',{class:'bw-needhd'},'What are you looking for?'),h('span',{class:'bw-needsub'},'Tap one to jump right there'),h('div',{class:'bw-needg'},
        [['w-design','Design a room','See tile in a room'],['w-calc','How much tile','Work out the amount'],['w-pick','Tile picker','Find a starting point'],['w-care','Care tips','Grout, stone, floors'],['w-est','Get an estimate','Send us the details'],['w-visit','Visit the store','Hours and directions']].map(([id,l,s])=>h('button',{type:'button',onclick:()=>scrollTo(id)},h('b',null,l),h('small',null,s),h('i',{class:'bw-arr','aria-hidden':'true'},ico('arrow')))))),
    board));

  /* ---------- visualizer ---------- */
  const D={cur:'wall',wall:{m:'carrara',l:'brick',s:'m',g:'light',w:'fine'},back:{m:'white',l:'brick',s:'s',g:'light',w:'fine'},floor:{m:'slate',l:'grid',s:'m',g:'char',w:'fine'},touched:false};
  const V={mode:'room',light:'day',ready:false,pulse:false}, thumbs={};
  const cvs=h('canvas',{class:'bw-cv',role:'img','aria-label':'Bathroom with a tiled shower wall, vanity backsplash and tiled floor, shown in perspective'});
  const ZONE_TAG=[['wall','Shower wall',4,14],['back','Backsplash',50,41],['floor','Floor',44,90]];
  const tagBtns=ZONE_TAG.map(([s,l,x,y])=>h('button',{type:'button',class:'bw-tagb',style:'left:'+x+'%;top:'+y+'%',onclick:()=>select(s)},l));
  const loadEl=h('div',{class:'bw-load'},'Building your room...');
  const sceneBox=h('div',{class:'bw-scene'},cvs,...tagBtns,loadEl), controls=h('div',{class:'bw-ctl'}), sumEl=h('p',{class:'bw-sum'});
  const designText=()=>BW_SURF.map(([s,l])=>{ const d=D[s], m=bwMat(d.m); return l.toLowerCase()+': '+m.n.toLowerCase()+', '+bwLay(d.l)+' layout, '+(BW_GROUT.find(g=>g[0]===d.g)||BW_GROUT[1])[1].toLowerCase()+' grout'; }).join('; ');
  const paintTags=()=>tagBtns.forEach((b,i)=>{ b.classList.toggle('on',ZONE_TAG[i][0]===D.cur); b.style.display=V.mode==='close'?'none':''; });
  const draw=()=>{ sumEl.textContent='Your design: '+designText()+'.'; paintTags(); if(!V.ready) return;
    const dpr=Math.min(window.devicePixelRatio||1,1.5), w=Math.round(960*dpr), hh=Math.round(600*dpr); if(cvs.width!==w){ cvs.width=w; cvs.height=hh; }
    const T={wall:bwTex('wall',D.wall,3.35,2.4,330),back:bwTex('back',D.back,1.8,.58,330),floor:bwTex('floor',D.floor,3,1.95,330)};
    if(V.mode==='close'){ const d=D[D.cur]; bwClose(cvs,bwTex('close'+D.cur,d,1.07,.67,900),V.light); } else bwRoom(cvs,D,V.light,T);
    if(V.pulse&&V.mode==='room'){ const k=cvs.width/960, x=cvs.getContext('2d'), Z=bwZones()[D.cur]; x.save(); x.setLineDash([10*k,7*k]); x.lineWidth=3*k; x.strokeStyle='#E5703F'; Z.forEach(p=>{ bwPoly(x,p.map(q=>[q[0]*k,q[1]*k])); x.stroke(); }); x.restore(); }
    loadEl.style.display='none'; };
  const pulse=()=>{ V.pulse=true; clearTimeout(V.pt); V.pt=setTimeout(()=>{ V.pulse=false; draw(); },1300); };
  const redraw=()=>{ if(V.raf) cancelAnimationFrame(V.raf); V.raf=requestAnimationFrame(()=>{ V.raf=0; draw(); }); };
  const select=s=>{ D.cur=s; pulse(); build(); };
  cvs.addEventListener('click',e=>{ const r=cvs.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*960, y=(e.clientY-r.top)/r.height*600, Z=bwZones(); for(const s of ['back','wall','floor']){ if(Z[s].some(p=>bwIn(p,x,y))){ select(s); return; } } });
  const seg=(items,cur,fn,cls)=>h('div',{class:'bw-seg '+(cls||'')},items.map(([id,l])=>h('button',{type:'button',class:id===cur?'on':null,'aria-pressed':id===cur?'true':'false',onclick:()=>fn(id)},l)));
  const tools=h('div',{class:'bw-tools'});
  const paintTools=()=>tools.replaceChildren(seg([['room','Room view'],['close','Close-up']],V.mode,id=>{ V.mode=id; paintTools(); paintTags(); draw(); }),seg([['day','Daylight'],['warm','Warm light']],V.light,id=>{ V.light=id; paintTools(); draw(); }));
  paintTools();
  const swBg=m=>thumbs[m.id]?'background:url('+thumbs[m.id]+') center/cover':'background:'+m.c;
  const build=()=>{ const d=D[D.cur];
    controls.replaceChildren(
      h('div',{class:'bw-grp'},h('span',{class:'bw-lbl'},'1. Choose a surface'),seg(BW_SURF,D.cur,id=>{ select(id); })),
      h('div',{class:'bw-grp'},h('span',{class:'bw-lbl'},'2. Tile finish ',h('em',null,bwMat(d.m).n)),
        h('div',{class:'bw-sw'},BW_MAT.map(m=>h('button',{type:'button',class:m.id===d.m?'on':null,title:m.n,'aria-label':m.n,'aria-pressed':m.id===d.m?'true':'false',style:swBg(m),onclick:()=>{ d.m=m.id; D.touched=true; build(); }})))),
      h('div',{class:'bw-grp'},h('span',{class:'bw-lbl'},'3. Layout'),seg(BW_LAY,d.l,id=>{ d.l=id; D.touched=true; build(); },'wrap')),
      h('div',{class:'bw-grp bw-two'},h('div',null,h('span',{class:'bw-lbl'},'Tile size'),seg(BW_SIZE,d.s,id=>{ d.s=id; D.touched=true; build(); })),h('div',null,h('span',{class:'bw-lbl'},'Grout lines'),seg([['fine','Fine'],['wide','Wide']],d.w,id=>{ d.w=id; D.touched=true; build(); }))),
      h('div',{class:'bw-grp'},h('span',{class:'bw-lbl'},'Grout color'),h('div',{class:'bw-gr'},BW_GROUT.map(g=>h('button',{type:'button',class:g[0]===d.g?'on':null,'aria-pressed':g[0]===d.g?'true':'false',onclick:()=>{ d.g=g[0]; D.touched=true; build(); }},h('i',{style:'background:'+(g[2]||bwShade(bwMat(d.m).c,-.22))}),g[1]))))
    ); sumEl.textContent='Your design: '+designText()+'.'; paintTags(); if(V.ready){ loadEl.style.display='block'; redraw(); } };
  const applyPreset=p=>{ BW_SURF.forEach(([s])=>{ D[s]=Object.assign({},p[s]); }); D.touched=true; build(); };
  const shuffle=()=>{ const R=a=>a[Math.floor(Math.random()*a.length)]; BW_SURF.forEach(([s])=>{ D[s]={m:R(BW_MAT).id,l:R(BW_LAY)[0],s:R(BW_SIZE)[0],g:R(BW_GROUT)[0],w:'fine'}; }); D.touched=true; build(); };
  const presets=h('div',{class:'bw-pre'},h('span',null,'Start from'),BW_PRESETS.map(p=>h('button',{type:'button',onclick:()=>applyPreset(p[1])},p[0])),h('button',{type:'button',class:'sur',onclick:shuffle},'Surprise me'));
  const design=h('section',{class:'bw-sec',id:'w-design'},h('div',{class:'bw-wrap'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Room visualizer'),h('h2',null,'See the real thing in a real room.'),h('p',null,'Pick a surface, then a finish, layout and grout, and the room redraws with life-like tile. Switch to the close-up to see the grain, shine and grout, or flip the lighting. Finishes shown are samples. Real colors, sizes and styles are in the showroom.')),
    presets,
    h('div',{class:'bw-lab'},h('div',{class:'bw-stage'},tools,sceneBox,sumEl,h('div',{class:'bw-cta2'},h('button',{type:'button',class:'bw-btn ink',onclick:()=>scrollTo('w-est')},'Ask about this design'))),controls)));
  build();
  const startRoom=()=>{ if(V.ready) return; V.ready=true; setTimeout(()=>{ draw(); BW_MAT.forEach((m,i)=>setTimeout(()=>{ const s=bwSlab(m), t=bwCv(72,72); t.getContext('2d').drawImage(s,50,50,170,170,0,0,72,72); thumbs[m.id]=t.toDataURL('image/jpeg',.82); if(i===BW_MAT.length-1) build(); },300+i*70)); },30); };
  if('IntersectionObserver' in window){ const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); startRoom(); } },{rootMargin:'500px 0px'}); setTimeout(()=>io.observe(design),0); } else setTimeout(startRoom,300);

  /* ---------- calculator ---------- */
  const SIZES=[['3 x 6 inch subway',3,6],['4 x 4 inch',4,4],['6 x 6 inch',6,6],['12 x 12 inch',12,12],['12 x 24 inch',12,24],['24 x 24 inch',24,24]];
  const WASTE=[['Straight or grid',10],['Brick or offset',10],['Diagonal',15],['Herringbone',15]];
  const CAL={used:false,text:''};
  const inL=h('input',{type:'number',inputmode:'decimal',min:'0',step:'0.5',value:'8','aria-label':'Length in feet'}), inW=h('input',{type:'number',inputmode:'decimal',min:'0',step:'0.5',value:'5','aria-label':'Width or height in feet'}), inO=h('input',{type:'number',inputmode:'decimal',min:'0',step:'1',value:'0','aria-label':'Openings in square feet'});
  const selS=h('select',{'aria-label':'Tile size'},SIZES.map((s,i)=>h('option',{value:String(i),selected:i===3?'':null},s[0]))), selW=h('select',{'aria-label':'Layout'},WASTE.map((s,i)=>h('option',{value:String(i)},s[0]+' ('+s[1]+'% extra)')));
  const out=h('div',{class:'bw-out'});
  const calc=()=>{ const area=Math.max(0,num(inL.value)*num(inW.value)-(parseFloat(inO.value)||0)), sz=SIZES[+selS.value], wp=WASTE[+selW.value], order=Math.ceil(area*(1+wp[1]/100)), tiles=Math.ceil(order*144/(sz[1]*sz[2]));
    CAL.used=area>0; CAL.text=area>0?'I measured about '+area.toFixed(1).replace(/\.0$/,'')+' sq ft and figure on ordering about '+order+' sq ft ('+tiles+' tiles of '+sz[0]+', '+wp[0].toLowerCase()+' layout).':'';
    out.replaceChildren(h('div',{class:'bw-big'},h('b',null,String(order)),h('span',null,'sq ft to order')),
      h('dl',null,h('div',null,h('dt',null,'Area to tile'),h('dd',null,area.toFixed(1).replace(/\.0$/,'')+' sq ft')),h('div',null,h('dt',null,'Extra for cuts'),h('dd',null,wp[1]+'%')),h('div',null,h('dt',null,'About this many tiles'),h('dd',null,String(tiles))))); };
  [inL,inW,inO,selS,selW].forEach(e=>{ e.addEventListener('input',calc); e.addEventListener('change',calc); });
  const ex=h('div',{class:'bw-ex'},h('span',null,'Example sizes'),[['Bathroom floor',8,5],['Kitchen backsplash',12,1.5],['Shower wall',7,5],['Entry floor',6,4]].map(([l,a,b])=>h('button',{type:'button',onclick:()=>{ inL.value=a; inW.value=b; calc(); }},l+' '+a+' x '+b)));
  const calcSec=h('section',{class:'bw-sec bw-alt',id:'w-calc'},h('div',{class:'bw-wrap bw-2c'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Tile calculator'),h('h2',null,'How much tile do I need?'),h('p',null,'Measure length and width in feet, subtract any tub, window or door openings, and add extra for cuts and breakage. Most jobs need 10 to 15 percent more than the exact area.'),ex,
      h('p',{class:'bw-note'},'Tile is sold in boxes with a set coverage. Bring this number to the store and we can match it to the box.')),
    h('div',{class:'bw-card'},h('div',{class:'bw-fl'},h('label',null,h('span',null,'Length (ft)'),inL),h('label',null,h('span',null,'Width or height (ft)'),inW),h('label',null,h('span',null,'Openings to subtract (sq ft)'),inO),h('label',null,h('span',null,'Tile size'),selS),h('label',{class:'full'},h('span',null,'Layout'),selW)),out)));
  calc();

  /* ---------- picker ---------- */
  const Q1=[['shower','Shower or tub wall'],['bathfloor','Bathroom floor'],['kitchenfloor','Kitchen floor'],['backsplash','Backsplash'],['entry','Entry or mudroom floor']];
  const Q2=[['easy','Easy to keep clean'],['stone','A natural stone look'],['budget','Keeping cost down'],['bold','A bold, standout look']];
  const PK={a:'',b:''};
  const REC={
    shower:['Glazed ceramic or porcelain wall tile','Both stand up to constant water. Ceramic is easy to cut and often costs less. Porcelain is denser and tougher. For the shower floor itself, small tiles have more grout lines, which gives your feet more grip.',['Ask which tile is made for wet areas and which grout and sealer to use.','Ask about a shower floor tile with a good slip rating.']],
    bathfloor:['Porcelain floor tile with a textured finish','Porcelain absorbs very little water and wears well, and a matte or textured surface is less slippery when wet.',['Ask for the slip rating (called DCOF) on any bathroom floor tile.','Ask about heated floor options that work under tile.']],
    kitchenfloor:['Porcelain floor tile, large format or wood look','Porcelain handles heavy foot traffic, spills and dropped pans. Large tiles mean fewer grout lines to clean.',['Ask how flat your subfloor needs to be for large tiles.','Ask about darker grout that hides everyday dirt.']],
    backsplash:['Glazed ceramic tile, often a subway or small format','A glazed surface wipes clean after splatter, and the walls are not walked on, so softer wall tile works well here.',['Ask how many sq ft you need: most backsplashes are small, so extra tile is cheap insurance.','Ask about grout color: it changes the look as much as the tile does.']],
    entry:['Porcelain tile rated for heavy traffic','Entries get grit, salt and wet boots. Porcelain resists scratches and water, and a textured finish helps with traction.',['Ask about slip rating, especially for winter months.','Ask about a darker or patterned tile that hides tracked-in dirt.']]};
  const MOD={easy:'Because easy cleaning matters most: choose a glazed or sealed surface and a grout color a little darker than white. Natural stone and light cement grout need more upkeep.',stone:'For a natural stone look: you can choose real marble or stone, which needs sealing and gentle cleaners, or porcelain that looks like stone with far less upkeep. Ask to see both side by side.',budget:'To keep cost down: ceramic is usually the lower-cost choice, and a simple straight layout takes less labor and wastes less tile than herringbone or diagonal.',bold:'For a bold look: color and pattern do the work. A herringbone or diagonal layout, or a deep glaze color, changes a room more than the price of the tile suggests. Plan for about 15 percent extra for those layouts.'};
  const res=h('div',{class:'bw-res','aria-live':'polite'});
  const showRes=()=>{ if(!PK.a||!PK.b){ res.replaceChildren(h('p',{class:'bw-hint'},'Choose one answer in each row to see a suggestion.')); return; } const r=REC[PK.a];
    res.replaceChildren(h('span',{class:'bw-lbl'},'A good place to start'),h('h3',null,r[0]),h('p',null,r[1]),h('p',null,MOD[PK.b]),h('ul',null,r[2].map(t=>h('li',null,ico('check',14,''),t))),h('p',{class:'bw-note'},'This is general guidance, not a product recommendation. Stop in to see what is on the shelf and ask about your room.')); };
  const qrow=(items,key)=>{ const wrap=h('div',{class:'bw-seg wrap'}); const paint=()=>wrap.replaceChildren(...items.map(([id,l])=>h('button',{type:'button',class:PK[key]===id?'on':null,'aria-pressed':PK[key]===id?'true':'false',onclick:()=>{ PK[key]=id; paint(); showRes(); }},l))); paint(); return wrap; };
  showRes();
  const pick=h('section',{class:'bw-sec',id:'w-pick'},h('div',{class:'bw-wrap bw-2c'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Tile picker'),h('h2',null,'Not sure what kind of tile?'),h('p',null,'Answer two quick questions and get a starting point, plus what to ask when you come in.')),
    h('div',{class:'bw-card'},h('span',{class:'bw-lbl'},'Where is the tile going?'),qrow(Q1,'a'),h('span',{class:'bw-lbl',style:'margin-top:18px'},'What matters most?'),qrow(Q2,'b'),res)));

  /* ---------- services + brands ---------- */
  const SV=[['Custom showers','Walls, floors and niches planned and tiled for a shower that fits your space.'],['Kitchen and bathroom floors','Ceramic and porcelain floor tile, sold and installed.'],['Backsplashes','Tile for behind the stove, sink or bar.'],['Natural stone','Marble and stone floors, listed in directories, with care that fits the material. Ask what is in stock.'],['Tile removal','Old tile taken out before new tile goes down.'],['Grout repair','Cracked or stained grout repaired, so tile you already have looks fresh.']];
  const svc=h('section',{class:'bw-sec bw-alt',id:'w-svc'},h('div',{class:'bw-wrap'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'What we do'),h('h2',null,'Tile sales and installation.')),
    h('div',{class:'bw-svc'},SV.map((s,i)=>h('article',{class:'bw-sc'},h('b',null,String(i+1).padStart(2,'0')),h('h3',null,s[0]),h('p',null,s[1])))),
    h('div',{class:'bw-brands'},h('span',null,'Brands we carry'),h('ul',null,['American Olean','Marazzi','Florida Tile'].map(t=>h('li',null,t))),h('p',null,'American Olean and Marazzi per the Marazzi dealer page. Ask which lines are in stock.'))));

  /* ---------- care ---------- */
  const CARE=[['Grout',['Cement grout is porous. Seal it after it cures and again every year or two, depending on the traffic.','Clean with a pH-neutral cleaner and a soft brush. Harsh scrubbing wears grout down.','Cracked or crumbling grout lets water behind the tile. Have it repaired early.']],
    ['Marble and stone',['Seal natural stone and keep it sealed. Spills such as wine, coffee and oil can stain it.','Use a stone-safe, pH-neutral cleaner. Vinegar, lemon and many bathroom sprays can dull marble.','Put mats at doors to catch grit, which scratches stone.']],
    ['Shower tile',['Squeegee or wipe walls after use to slow soap scum and mildew.','Run the fan or crack a window to dry the room.','Watch the caulk at corners and where the tile meets the tub. Replace it when it cracks or peels.']],
    ['Floors',['Sweep or vacuum first. Grit does more damage than foot traffic.','Mop with a neutral cleaner. Too much soap leaves a film that dulls the surface and holds dirt.','Felt pads under furniture keep chairs from scratching the tile.']]];
  const careBody=h('div',{class:'bw-cb'}), careTabs=h('div',{class:'bw-seg wrap'});
  let careIx=0; const paintCare=()=>{ careTabs.replaceChildren(...CARE.map((c,i)=>h('button',{type:'button',class:i===careIx?'on':null,'aria-pressed':i===careIx?'true':'false',onclick:()=>{ careIx=i; paintCare(); }},c[0]))); careBody.replaceChildren(h('ul',null,CARE[careIx][1].map(t=>h('li',null,ico('check',14,''),t)))); }; paintCare();
  const care=h('section',{class:'bw-sec',id:'w-care'},h('div',{class:'bw-wrap bw-2c'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Care tips'),h('h2',null,'Keep it looking new.'),h('p',null,'Short, general tips for common tile. Different tile and sealers have their own rules, so ask us about yours.')),
    h('div',{class:'bw-card'},careTabs,careBody)));

  /* ---------- estimate ---------- */
  const PJ=['Shower','Floor','Backsplash','Tile removal','Grout repair','Something else'], pj={}, ES={size:'',when:''};
  const nameIn=h('input',{type:'text',placeholder:'Your name','aria-label':'Your name',autocomplete:'name'}), noteIn=h('textarea',{rows:'3',placeholder:'Anything else we should know','aria-label':'Notes'});
  const msgEl=h('pre',{class:'bw-msg'}), actions=h('div',{class:'bw-act'}), cpOk=h('span',{class:'bw-ok',role:'status'});
  const buildMsg=()=>{ const sel=PJ.filter(p=>pj[p]).map(p=>p.toLowerCase()); let t='Hi, I’d like to ask about an estimate for '+(sel.length?sel.join(', '):'a tile project')+(ES.size?', about '+ES.size:'')+(ES.when?'. Timing: '+ES.when.toLowerCase():'')+'.';
    if(D.touched) t+=' I tried a design on your website. '+designText().replace(/^./,c=>c.toUpperCase())+'.'; if(CAL.used) t+=' '+CAL.text; if(noteIn.value.trim()) t+=' '+noteIn.value.trim(); t+=' '+(nameIn.value.trim()?'My name is '+nameIn.value.trim()+'.':'Thanks!'); return t; };
  const paintEst=()=>{ const t=buildMsg(); msgEl.textContent=t; const s=smsHref(t);
    actions.replaceChildren(...[call('ink'),s?h('a',{class:'bw-btn line',href:s},'Text this message'):null,h('button',{type:'button',class:'bw-btn line',onclick:()=>{ const done=()=>{ cpOk.textContent='Copied. Paste it into a text or email.'; }; if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(buildMsg()).then(done,()=>{ cpOk.textContent='Select the message above to copy it.'; }); else cpOk.textContent='Select the message above to copy it.'; }},'Copy message'),C.email?h('a',{class:'bw-btn line',href:'mailto:'+C.email+'?subject='+encodeURIComponent('Estimate request')+'&body='+encodeURIComponent(t)},'Email it'):null].filter(Boolean)); };
  const chips=h('div',{class:'bw-seg wrap'}), paintChips=()=>chips.replaceChildren(...PJ.map(p=>h('button',{type:'button',class:pj[p]?'on':null,'aria-pressed':pj[p]?'true':'false',onclick:()=>{ pj[p]=!pj[p]; paintChips(); paintEst(); }},p)));
  const sizeSel=h('select',{'aria-label':'Project size',onchange:e=>{ ES.size=e.target.value; paintEst(); }},h('option',{value:''},'Not sure yet'),['under 50 sq ft','50 to 150 sq ft','over 150 sq ft'].map(o=>h('option',{value:o},o)));
  const whenSel=h('select',{'aria-label':'Timing',onchange:e=>{ ES.when=e.target.value; paintEst(); }},h('option',{value:''},'Not sure yet'),['As soon as possible','In the next 1 to 3 months','Just planning'].map(o=>h('option',{value:o},o)));
  [nameIn,noteIn].forEach(e=>e.addEventListener('input',paintEst)); paintChips(); paintEst();
  const est=h('section',{class:'bw-sec bw-dark',id:'w-est'},h('div',{class:'bw-wrap bw-2c'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Ask for an estimate'),h('h2',null,'Send us the details in one tap.'),h('p',null,'Tell us about the job. If you tried a design or ran the calculator above, those choices go into the message too. Then call, text or copy it.')),
    h('div',{class:'bw-card'},h('span',{class:'bw-lbl'},'What is the project?'),chips,h('div',{class:'bw-fl'},h('label',null,h('span',null,'About how big?'),sizeSel),h('label',null,h('span',null,'When?'),whenSel),h('label',null,h('span',null,'Name'),nameIn),h('label',{class:'full'},h('span',null,'Notes'),noteIn)),
      h('span',{class:'bw-lbl'},'Your message'),msgEl,actions,cpOk,h('p',{class:'bw-note'},'This preview does not send anything by itself. Your phone opens the call or text for you to review and send.'))));

  /* ---------- visit ---------- */
  const visit=h('section',{class:'bw-sec',id:'w-visit'},h('div',{class:'bw-wrap bw-2c'},
    h('div',{class:'bw-head'},h('span',{class:'bw-kick'},'Visit the store'),h('h2',null,'Come see it in person.'),
      addrTxt?h('p',{class:'bw-addr'},ico('pin',18,''),addrTxt):null,C.tel?h('p',{class:'bw-addr'},ico('phone',18,''),h('a',{href:C.tel},C.phoneTxt)):null,
      h('div',{class:'bw-cta'},call('ink'),C.maps?h('a',{class:'bw-btn line',href:C.maps,target:'_blank',rel:'noopener'},'Get directions'):null),
      h('p',{class:'bw-note'},'Bring photos and measurements of your space, and a sample of any tile you want to match.')),
    h('div',{class:'bw-card bw-hrs'},h('span',{class:'bw-lbl'},'Store hours'),hoursRows(C),h('p',{class:'bw-note'},'Hours are as listed online. Call to confirm before you drive over.'))));
  const foot=h('footer',{class:'bw-foot'},h('div',{class:'bw-wrap bw-foot-in'},h('b',null,name),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('em',null,'© '+new Date().getFullYear()+' '+name)));
  return h('div',{class:'demo bw on'},top,nav,hero,design,calcSec,pick,svc,care,est,visit,foot);
}

/* ===== Bloom Tattoo (dark tattoo studio demo) ===== */
const BLA={
  flower:(n,len,w)=>{ let s=''; for(let i=0;i<n;i++){ s+='<path d="M100 100C'+(100-w)+' '+(100-len*.45)+' '+(100-w*.6)+' '+(100-len)+' 100 '+(100-len)+'C'+(100+w*.6)+' '+(100-len)+' '+(100+w)+' '+(100-len*.45)+' 100 100Z" transform="rotate('+(i*360/n)+' 100 100)"/>'; } for(let i=0;i<n;i++){ s+='<path d="M100 100L100 '+(100-len*.62)+'" transform="rotate('+(i*360/n)+' 100 100)" style="opacity:.55"/>'; } return s+'<circle cx="100" cy="100" r="9"/><circle cx="100" cy="100" r="3" class="f"/>'; },
  rose:()=>{ let d='',t=0; for(let i=0;i<=110;i++){ t=i*.1; const r=2+t*4.6, x=100+r*Math.cos(t*1.0), y=88+r*Math.sin(t)*.88; d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1); }
    return '<path d="'+d+'"/><path d="M42 84C34 128 72 158 100 158C128 158 166 128 158 84"/><path d="M58 70C46 108 74 134 100 134"/><path d="M142 70C154 108 126 134 100 134"/><path d="M100 158C100 172 98 184 104 196"/><path d="M101 176C82 176 70 166 66 154C84 154 98 160 101 176Z"/><path d="M103 186C122 184 134 174 138 162C120 162 106 170 103 186Z"/>'; },
  moth:()=>{ const wing='<path d="M100 92C70 40 14 44 20 98C24 124 70 116 100 102"/><path d="M100 104C74 112 40 146 62 178C86 180 100 146 100 112"/><path d="M52 84C44 90 44 98 52 100"/><path d="M40 70C34 80 34 88 40 92" style="opacity:.6"/><circle cx="66" cy="152" r="4"/>'; return wing+'<g transform="translate(200 0) scale(-1 1)">'+wing+'</g><path d="M100 78L100 150" style="stroke-width:5"/><circle cx="100" cy="76" r="5"/><path d="M96 70C88 52 80 46 70 44"/><path d="M104 70C112 52 120 46 130 44"/>'; },
  dagger:()=>'<path d="M100 14L111 112L100 122L89 112Z"/><path d="M100 22L100 112" style="opacity:.55"/><path d="M66 120C84 134 116 134 134 120"/><path d="M66 120C62 114 62 110 68 108"/><path d="M134 120C138 114 138 110 132 108"/><rect x="95" y="130" width="10" height="34" rx="2"/><path d="M95 140L105 146M95 150L105 156" style="opacity:.6"/><circle cx="100" cy="174" r="8"/><path d="M100 182C100 190 92 196 82 196M100 182C100 190 108 196 118 196" style="opacity:.7"/>',
  snake:()=>'<path d="M54 36C150 30 156 86 102 96C50 106 46 154 146 164" style="stroke-width:7"/><path d="M54 36C150 30 156 86 102 96C50 106 46 154 146 164" style="stroke-width:1.5;stroke:var(--bl-bg,#0c0c0d);opacity:.8"/><path d="M54 36C42 32 36 40 40 48C44 54 54 50 54 36Z"/><circle cx="46" cy="40" r="1.8" class="f"/><path d="M40 52L34 60M40 52L46 60" style="stroke-width:1.5"/><path d="M146 164L156 168L146 172" style="stroke-width:3"/>',
  orn:()=>{ let s='<circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="54" style="opacity:.5"/><circle cx="100" cy="100" r="30"/>'; for(let i=0;i<24;i++){ s+='<path d="M100 '+(i%2?36:26)+'L100 '+(i%2?42:38)+'" transform="rotate('+(i*15)+' 100 100)"/>'; } for(let i=0;i<12;i++){ s+='<path d="M100 70C108 78 108 90 100 98C92 90 92 78 100 70Z" transform="rotate('+(i*30)+' 100 100)" style="opacity:.8"/>'; } return s+'<circle cx="100" cy="100" r="5" class="f"/>'; },
  sphere:()=>{ let s=0x9e3779b9; const rnd=()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; let o=''; for(let i=0;i<1100;i++){ const a=rnd()*6.283, r=Math.sqrt(rnd())*68, x=r*Math.cos(a), y=r*Math.sin(a); const nz=Math.sqrt(Math.max(0,1-(x*x+y*y)/4624)), lit=Math.max(0,(-x*.5-y*.55)/68*.9+nz*.55); if(rnd()>Math.pow(1-lit,1.6)*1.05) continue; o+='<circle cx="'+(100+x).toFixed(1)+'" cy="'+(100+y).toFixed(1)+'" r="'+(0.7+rnd()*.9).toFixed(2)+'" class="f"/>'; } return o; },
  rosebud:()=>'<path d="M100 150C70 140 62 104 80 82C92 68 108 68 120 82C138 104 130 140 100 150Z"/><path d="M82 90C94 100 106 100 118 90"/><path d="M90 78C98 84 104 84 112 78"/><path d="M100 150L100 190"/><path d="M100 172C82 172 70 164 66 152C84 152 98 158 100 172Z"/><path d="M100 182C118 180 130 172 134 160C118 160 104 166 100 182Z"/><path d="M70 96C58 86 56 72 64 62M130 96C142 86 144 72 136 62" style="opacity:.7"/>'
};
function blSvg(markup,cls){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 200 200'); s.setAttribute('class','bl-art'+(cls?' '+cls:'')); s.setAttribute('aria-hidden','true'); s.innerHTML=markup; return s; }

/* ===== Bloom: per-pixel lit skin (limbs + body), tattoos wrapped on real curvature ===== */
const BL_IMG={};
function blInkImg(art,ink,cb){ const key=art+'|'+ink; let e=BL_IMG[key]; if(e&&e.ok){ cb(e.img); return; } if(!e){ e=BL_IMG[key]={ok:false,q:[]}; const img=new Image(); e.img=img; img.onload=()=>{ e.ok=true; e.q.forEach(f=>f(img)); e.q=[]; }; const body=art==='flower'?BLA.flower(7,76,30):BLA[art](); const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="800" height="800"><style>g *{fill:none;stroke:'+ink+';stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round}g .f{fill:'+ink+';stroke:none}</style><g>'+body+'</g></svg>'; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); } e.q.push(cb); }
const blH=(x,y)=>{ let n=(x*374761393+y*668265263)|0; n=(n^(n>>>13))*1274126177|0; return ((n^(n>>>16))>>>0)/4294967296; };
const blSm=t=>t*t*(3-2*t);
function blVN(x,y){ const xi=Math.floor(x), yi=Math.floor(y), fx=blSm(x-xi), fy=blSm(y-yi); const a=blH(xi,yi), b=blH(xi+1,yi), c=blH(xi,yi+1), d=blH(xi+1,yi+1); return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy; }
const blHex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const BL_L=(()=>{ const l=[-.55,-.62,.56], n=Math.hypot(...l); return l.map(v=>v/n); })();
const BL_HV=(()=>{ const h=[BL_L[0],BL_L[1],BL_L[2]+1], n=Math.hypot(...h); return h.map(v=>v/n); })();
function blLight(nx,ny,nz,ao,oil){ const ndl=nx*BL_L[0]+ny*BL_L[1]+nz*BL_L[2]; let w=(ndl+.4)/1.4; w=w<0?0:w>1?1:w; const diff=Math.pow(w,1.15); const sss=Math.max(0,1-Math.abs(ndl-.1)*3.4)*.24; const lum=(.3+diff*.8)*ao; const nh=Math.max(0,nx*BL_HV[0]+ny*BL_HV[1]+nz*BL_HV[2]); const spec=Math.pow(nh,34)*.15*(.7+oil*.6)*(ao>.8?1:ao); const rim=Math.pow(1-nz,3)*.1;
  return [lum+sss*.95, lum+sss*.28, lum-sss*.12+rim*.5, spec+rim*.25]; }

/* limb: a lit cylinder with real taper and muscle bulge, tattoo wrapped round it */
function blLimb(cv,o){
  const W=cv.width, H=cv.height, ctx=cv.getContext('2d'); const sk=blHex(o.skin), ang=(o.ang||0)*Math.PI/180, ca=Math.cos(ang), sa=Math.sin(ang);
  const cx=(o.cx!=null?o.cx:.5)*W, cy=(o.cy!=null?o.cy:.5)*H, R0=o.R0, R1=o.R1!=null?o.R1:o.R0, Lh=o.len||900, bul=o.bulge||[0,0,200];
  const rAt=v=>{ const k=Math.max(0,Math.min(1,(v+Lh)/(2*Lh))); return R0+(R1-R0)*k+bul[1]*Math.exp(-Math.pow((v-bul[0])/bul[2],2)); };
  const finish=(art)=>{
    ctx.clearRect(0,0,W,H);
    if(o.dark!==false){ const g=ctx.createRadialGradient(W*.5,H*.5,20,W*.5,H*.5,Math.max(W,H)*.8); g.addColorStop(0,'#2b2622'); g.addColorStop(.6,'#131211'); g.addColorStop(1,'#050505'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
    const off=document.createElement('canvas'); off.width=W; off.height=H; const oc=off.getContext('2d'); const im=oc.createImageData(W,H), D=im.data;
    const rMean=(R0+R1)/2, pxIn=rMean*2/o.dia, boxPx=o.size*1.5625*pxIn, s0=(o.sx||0)*pxIn, v0=(o.sy||0)*pxIn;
    const flat=!!o.flat;
    for(let py=0;py<H;py++) for(let px=0;px<W;px++){
      const dx=px-cx, dy=py-cy, v=dx*ca+dy*sa, xp=-dx*sa+dy*ca, r=rAt(v); const ax=Math.abs(xp); if(ax>=r) continue;
      const drdv=(rAt(v+1)-rAt(v-1))/2; const t=xp/r, nzr=Math.sqrt(1-t*t); const na=-drdv*nzr, np=t; let nl=Math.hypot(np,na,nzr); const npp=np/nl, naa=na/nl, nzz=nzr/nl;
      const nx=npp*(-sa)+naa*ca, ny=npp*ca+naa*sa, nz=nzz;
      /* albedo: skin with mottling, pores, redness, faint vein */
      const m1=blVN(px*.011,py*.011), m2=blVN(px*.045,py*.045), pore=blH(px,py);
      let k=1+(m1-.5)*.1+(m2-.5)*.05+(pore-.5)*.05; let red=(m1-.5)*.07+(o.red||0);
      let ar=sk[0]*k*(1+red), ag=sk[1]*k*(1-red*.5), ab=sk[2]*k*(1-red*.7);
      if(o.vein){ const vx=Math.sin(v*.011+1.3)*r*.32+r*.12, dv=(xp-vx)/ (r*.09); const vv=Math.exp(-dv*dv); ar*=1-.1*vv; ag*=1-.06*vv; ab*=1+.02*vv; }
      /* tattoo */
      if(art){ const s=r*Math.asin(flat?t*.55:t)/(flat?.55:1); const u=(s-s0)/boxPx+.5, w=(v-v0)/boxPx+.5; if(u>=0&&u<1&&w>=0&&w<1){ const ix=(u*800)|0, iy=(w*800)|0, a=art.d[(iy*800+ix)*4+3]/255; if(a>.01){ const f=Math.max(.1,1-.9*a); const ink=art.ink; ar=ar*(1-a*.93)+ink[0]*a*.9*.15*(ar/255); ag=ag*(1-a*.93)+ink[1]*a*.9*.15*(ag/255); ab=ab*(1-a*.93)+ink[2]*a*.9*.15*(ab/255); ar*=1; } } }
      const edge=Math.min(1,(r-ax)/1.3), ao=.72+.28*Math.pow(nz,.5);
      const L=blLight(nx,ny,nz,ao,blVN(px*.09,py*.09));
      const i=(py*W+px)*4; D[i]=Math.min(255,ar*L[0]+L[3]*255); D[i+1]=Math.min(255,ag*L[1]+L[3]*245); D[i+2]=Math.min(255,ab*L[2]+L[3]*235); D[i+3]=edge*255;
    }
    oc.putImageData(im,0,0);
    if(o.hair){ oc.save(); oc.strokeStyle='rgba(28,20,16,.34)'; oc.lineWidth=.9; oc.lineCap='round'; const n=Math.round(W*H/380); for(let i=0;i<n;i++){ const px=blH(i,7)*W, py=blH(i,13)*H, dx=px-cx, dy=py-cy, v=dx*ca+dy*sa, xp=-dx*sa+dy*ca, r=rAt(v); if(Math.abs(xp)>r*.93) continue; const dir=ang+(blH(i,3)-.5)*.9, L=5+blH(i,5)*6, bend=(blH(i,9)-.5)*3; oc.beginPath(); oc.moveTo(px,py); oc.quadraticCurveTo(px+Math.cos(dir)*L*.5+bend,py+Math.sin(dir)*L*.5-bend,px+Math.cos(dir)*L,py+Math.sin(dir)*L); oc.stroke(); } oc.restore(); }
    ctx.save(); ctx.shadowColor='rgba(0,0,0,.65)'; ctx.shadowBlur=36; ctx.shadowOffsetX=18; ctx.shadowOffsetY=10; ctx.drawImage(off,0,0); ctx.restore(); ctx.drawImage(off,0,0);
  };
  finish(null);
  if(!o.art) return;
  blInkImg(o.art,o.ink,img=>{ try{ const R=document.createElement('canvas'); R.width=R.height=800; const r=R.getContext('2d'); r.translate(400,400); r.rotate((o.rot||0)*Math.PI/180); if('filter' in r) r.filter='blur(1.1px)'; r.drawImage(img,-320,-320,640,640); const d=r.getImageData(0,0,800,800).data; finish({d,ink:blHex(o.ink)}); }catch(e){} });
}

/* ===== Bloom: hand-built SVG human figure (front and back) ===== */
function blPath(pts,open){ const n=pts.length; let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1); const cnt=open?n-1:n; for(let i=0;i<cnt;i++){ const p0=open?pts[Math.max(0,i-1)]:pts[(i-1+n)%n], p1=pts[i], p2=pts[(i+1)%n], p3=open?pts[Math.min(n-1,i+2)]:pts[(i+2)%n]; d+='C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1); } return open?d:d+'Z'; }
const blMix=(hex,f)=>{ const n=parseInt(hex.slice(1),16); let r=n>>16,g=(n>>8)&255,b=n&255; const t=f<0?0:255, k=Math.abs(f); r=Math.round(r+(t-r)*k); g=Math.round(g+(t-g)*k); b=Math.round(b+(t-b)*k); return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1); };
function blFigure(view,skin){
  const M=pts=>pts.map(([x,y])=>[200-x,y]), both=pts=>blPath(pts)+' '+blPath(M(pts)), front=view==='front';
  const dk=blMix(skin,-.5), sd=blMix(skin,-.24), hi=blMix(skin,.2), hi2=blMix(skin,.36);
  const legR=[[141,224],[144,250],[142,280],[136,306],[132,324],[135,344],[129,372],[122,398],[121,413],[127,423],[127,431],[110,432],[105,425],[106,412],[105,395],[106,370],[104,345],[105,324],[106,306],[104,282],[102,256],[101,238]];
  const torsoH=[[113,64],[113,79],[124,89],[143,94],[151,102],[146,116],[140,128],[136,146],[132,162],[131,176],[134,194],[139,212],[140,226],[132,238],[100,246]];
  const torso=torsoH.concat(torsoH.slice(1,-1).reverse().map(([x,y])=>[200-x,y])), torsoFull=[...torsoH.slice(0,-1),[100,246],...torsoH.slice(1,-1).reverse().map(([x,y])=>[200-x,y])];
  const armR=[[147,91],[157,98],[162,114],[161,132],[160,150],[160,168],[158,180],[155,198],[153,214],[152,230],[155,240],[157,254],[154,268],[150,281],[145,282],[141,279],[139,266],[139,250],[140,238],[141,222],[142,200],[142,180],[141,164],[140,146],[140,128],[139,110],[140,98]];
  const headH=[[100,12],[111,14],[118,23],[119,36],[117,50],[112,62],[104,69]];
  const head=[...headH,[100,71],...headH.slice(1).reverse().map(([x,y])=>[200-x,y])].map((p,i)=>p), headP=[[100,12],[111,14],[118,23],[119,36],[117,50],[112,62],[104,69],[100,71],[96,69],[88,62],[83,50],[81,36],[82,23],[89,14]];
  const torsoP=[[113,64],[113,79],[124,89],[143,94],[151,102],[146,116],[140,128],[136,146],[132,162],[131,176],[134,194],[139,212],[140,226],[132,238],[100,246],[68,238],[60,226],[61,212],[66,194],[69,176],[68,162],[64,146],[60,128],[54,116],[49,102],[57,94],[76,89],[87,79],[87,64]];
  let s='<defs><linearGradient id="blG" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="'+dk+'"/><stop offset=".14" stop-color="'+sd+'"/><stop offset=".38" stop-color="'+hi+'"/><stop offset=".6" stop-color="'+skin+'"/><stop offset=".88" stop-color="'+sd+'"/><stop offset="1" stop-color="'+dk+'"/></linearGradient><linearGradient id="blGT" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="'+dk+'"/><stop offset=".08" stop-color="'+sd+'"/><stop offset=".3" stop-color="'+hi+'"/><stop offset=".5" stop-color="'+hi2+'"/><stop offset=".7" stop-color="'+skin+'"/><stop offset=".92" stop-color="'+sd+'"/><stop offset="1" stop-color="'+dk+'"/></linearGradient><radialGradient id="blGH" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="'+hi2+'"/><stop offset=".55" stop-color="'+skin+'"/><stop offset="1" stop-color="'+sd+'"/></radialGradient><radialGradient id="blSh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><filter id="blSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".7"/></filter></defs>';
  s+='<ellipse cx="100" cy="431" rx="62" ry="6" fill="url(#blSh)"/>';
  const part=(d,fill)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+dk+'" stroke-width="1.1" stroke-linejoin="round"/>';
  s+=part(blPath(legR),'url(#blG)')+part(blPath(M(legR)),'url(#blG)');
  s+='<path d="'+blPath(torsoP)+'" fill="url(#blGT)"/>';
  { const sideR=torsoP.slice(0,15), sideL=torsoP.slice(14).concat([torsoP[0]]).reverse(); const o='fill="none" stroke="'+dk+'" stroke-width="1.1" stroke-linecap="round"'; s+='<path d="'+blPath(torsoP.slice(1,14),1)+'" '+o+'/><path d="'+blPath(torsoP.slice(15,28).reverse(),1)+'" '+o+'/>'; }
  /* neck */
  s+='<path d="M88 60L112 60L114 84L86 84Z" fill="url(#blG)" opacity="0"/>';
  s+='<path d="M89 62Q100 70 111 62L113 80Q100 90 87 80Z" fill="'+sd+'" opacity=".55"/>';
  s+=part(blPath(headP),'url(#blGH)');
  s+='<ellipse cx="81.5" cy="42" rx="3.2" ry="6.2" fill="'+sd+'" stroke="'+dk+'" stroke-width=".8"/><ellipse cx="118.5" cy="42" rx="3.2" ry="6.2" fill="'+sd+'" stroke="'+dk+'" stroke-width=".8"/>';
  s+=part(blPath(armR),'url(#blG)')+part(blPath(M(armR)),'url(#blG)');
  s+='<g stroke="'+dk+'" stroke-width=".9" stroke-linecap="round" opacity=".7" fill="none">'+[0,1].map(k=>'<g transform="'+(k?'translate(200 0) scale(-1 1)':'')+'"><path d="M146 268L145 280M150 266L149 279M153 262L153 273"/></g>').join('')+'</g>';
  /* detail: soft shading and muscle lines */
  const sh='stroke="rgba(45,15,5,.30)" stroke-width="1.5" stroke-linecap="round" fill="none"', ln='stroke="rgba(45,15,5,.17)" stroke-width="1.2" stroke-linecap="round" fill="none"', hl='stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-linecap="round" fill="none"';
  const mir=d=>'<path d="'+d+'"/>', both2=(d,m)=>'<g transform="translate(0 0)"><path d="'+d+'"/></g><g transform="translate(200 0) scale(-1 1)"><path d="'+d+'"/></g>';
  let det='<g filter="url(#blSoft)">';
  det+='<g '+sh+'>'+both2('M139 126Q143 118 146 106')+both2('M141 164Q145 172 147 180')+both2('M104 242Q108 262 106 290')+'</g>';
  if(front){
    det+='<g '+sh+'>'+both2('M101 134C112 142 128 140 138 127')+both2('M103 94C116 91 130 93 142 98')+both2('M120 220Q113 232 104 240')+'</g>';
    det+='<g '+ln+'><path d="M100 104L100 150"/>'+both2('M103 160Q112 162 119 159')+both2('M103 174Q112 176 119 173')+both2('M103 188Q112 190 118 187')+'<path d="M100 148L100 200"/>'+both2('M127 142L119 148')+both2('M130 154L121 160')+both2('M131 166L123 171')+both2('M122 232Q124 262 122 296')+both2('M118 236Q126 268 130 300')+'</g>';
    det+='<g '+hl+'>'+both2('M110 106Q122 110 132 106')+both2('M112 154Q116 168 112 184')+both2('M148 124Q146 144 148 160')+both2('M114 270Q116 288 114 304')+both2('M126 346Q128 366 124 388')+'</g>';
    det+='<ellipse cx="100" cy="186" rx="1.8" ry="2.7" fill="rgba(45,15,5,.45)" stroke="none"/>';
    det+='<g '+ln+'>'+both2('M114 312Q122 304 130 312Q130 322 122 324Q114 322 114 312')+both2('M114 330Q112 370 115 408')+'</g>';
  } else {
    det+='<g '+sh+'><path d="M100 90L100 218"/>'+both2('M104 106Q118 110 128 124')+both2('M103 224Q121 236 137 228')+'<path d="M100 220L100 244"/></g>';
    det+='<g '+ln+'>'+both2('M132 128Q124 160 119 192')+both2('M108 96Q124 100 138 98')+both2('M122 232Q124 262 122 296')+'</g>';
    det+='<g '+hl+'>'+both2('M112 114Q122 122 126 136')+both2('M112 150Q118 168 114 188')+both2('M116 238Q132 248 134 262')+both2('M126 346Q128 366 124 388')+'</g>';
    det+='<ellipse cx="92" cy="208" rx="2.4" ry="1.6" fill="rgba(45,15,5,.32)"/><ellipse cx="108" cy="208" rx="2.4" ry="1.6" fill="rgba(45,15,5,.32)"/>';
  }
  det+='</g>';
  s+=det;
  /* hair and face */
  if(front){
    s+='<path d="M79.5 38C74 4 126 4 120.5 38L118.5 29C112 20 88 20 81.5 29Z" fill="#241b16"/><path d="M80 34Q79 41 82 45L83 34Z M120 34Q121 41 118 45L117 34Z" fill="#241b16"/>';
    s+='<path d="M89 37Q94 34.5 98.5 36M111 37Q106 34.5 101.5 36" stroke="#3a2c24" stroke-width="1.3" stroke-linecap="round" fill="none"/><ellipse cx="93" cy="42" rx="3.1" ry="1.5" fill="#2a1f19"/><ellipse cx="107" cy="42" rx="3.1" ry="1.5" fill="#2a1f19"/>';
    s+='<path d="M100 44L98 55Q100 57 102 55" stroke="rgba(45,15,5,.35)" stroke-width="1.3" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="62" rx="6" ry="1.7" fill="rgba(170,70,70,.55)"/><path d="M94 68Q100 73 106 68" stroke="rgba(45,15,5,.18)" stroke-width="1.2" fill="none"/>';
  } else {
    s+='<path d="M80 36C76 6 124 6 120 36C118 50 112 56 100 57C88 56 82 50 80 36Z" fill="#241b16"/>';
  }
  return s;
}

/* ===== Key City Powerwash: water-blue demo ===== */
const KC_NS='http://www.w3.org/2000/svg';
function kcSvg(vb,html,cls,label){ const s=document.createElementNS(KC_NS,'svg'); s.setAttribute('viewBox',vb); if(cls) s.setAttribute('class',cls); if(label){ s.setAttribute('role','img'); s.setAttribute('aria-label',label); } else s.setAttribute('aria-hidden','true'); s.innerHTML=html; return s; }
function kcIcon(d){ return kcSvg('0 0 24 24','<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>','kc-ic'); }
function kcDrop(cls){ return kcSvg('0 0 40 40','<rect width="40" height="40" rx="9" fill="#0B2A43"/><path d="M20 8C15 15 11 19.5 11 24.5a9 9 0 0018 0C29 19.5 25 15 20 8z" fill="#3EB6EA"/><path d="M15.5 25a4.5 4.5 0 004.5 4.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>',cls||'kc-logo'); }
const KC_SURF=[
 {id:'driveway',label:'Driveway & patio',noun:'driveway',ic:'M7 3L4 21M17 3l3 18M12 4v3M12 10v4M12 17v3'},
 {id:'deck',label:'Deck & fence',noun:'deck',ic:'M3 9h18M3 14h18M6 9v11M18 9v11M4 5h16'},
 {id:'siding',label:'House siding',noun:'house',ic:'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6'},
 {id:'roof',label:'Roof',noun:'roof',ic:'M2 12l10-8 10 8M7 16l5-4 5 4M4 20l8-6 8 6'},
 {id:'gutter',label:'Gutters',noun:'gutters',ic:'M3 8h18v4H3zM7 12v8M17 12v8'},
 {id:'barn',label:'Barn & farm',noun:'barn',ic:'M3 21V10l9-6 9 6v11H3zM9 21v-7h6v7M9 14l6 7M15 14l-6 7'}
];
const KC_EXTRA=[['leaf','Leaf removal'],['seal','Sealing'],['repair','Repairs and upkeep']];

function kcWash(C){
  const x=C.x||{}, name=C.name||'Key City Power Wash & Home Maintenance', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const digits=(C.phone||'').replace(/\D/g,'').slice(-10);
  const smsHref=body=>digits.length===10?'sms:+1'+digits+(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body):'';
  const st=bwStatus(C), heads=String(x.headline||'Dirt doesn’t|stand a chance.').split('|');
  const since=+x.since||1996, yrs=Math.max(1,new Date().getFullYear()-since);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go=id=>()=>scrollTo(id);
  const callBtn=(cls,label)=>C.tel?h('a',{class:'kc-btn '+cls,href:C.tel},ico('phone',18,''),label||('Call '+C.phoneTxt)):null;
  const wrap=(...k)=>h('div',{class:'kc-wrap'},k);
  const head=(kick,t,p)=>h('div',{class:'kc-head'},h('span',{class:'kc-kick'},kick),h('h2',null,t),p?h('p',null,p):null);
  /* every section after the cover is covered by a film of grime that the scroll washes away */
  const wsh=(cls,id,...kids)=>h('section',{class:'kc-sec kc-wsh '+cls,id},h('i',{class:'kc-film','aria-hidden':'true'}),h('i',{class:'kc-line','aria-hidden':'true'}),kids);

  /* top + nav */
  const top=h('div',{class:'kc-top'},wrap(st?h('span',{class:'kc-st'},h('i',{class:'kc-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub):h('span',null,'Family-owned pressure washing in Dubuque, Iowa'),C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  const nav=h('header',{class:'kc-nav'},h('div',{class:'kc-wrap kc-nav-in'},
    h('a',{class:'kc-brand',href:'#',onclick:e=>{ e.preventDefault(); scrollTo('kc-top'); }},kcDrop('kc-logo'),h('span',null,h('b',null,'Key City'),h('i',null,'Power Wash & Home Maintenance'))),
    h('nav',{class:'kc-links'},[['kc-svc','Services'],['kc-wash','Estimate'],['kc-work','Our work'],['kc-why','Why us'],['kc-visit','Contact']].map(([id,l])=>h('button',{type:'button',onclick:go(id)},l))),
    h('div',{class:'kc-nav-r'},callBtn('solid sm','Call us'))));

  /* hero: real photo, one-time wash on load */
  const KC_IMG='https://riverbendwebco.com/demo/img/kcpw/';
  const heroPic=(typeof x.heroPhoto==='string'&&/^https:\/\/[^\s"'<>]+$/.test(x.heroPhoto))?x.heroPhoto:KC_IMG+'photo-3.jpg';
  const hero=h('section',{class:'kc-hero kc-wsh',id:'kc-top'},h('i',{class:'kc-film intro','aria-hidden':'true'}),h('i',{class:'kc-line intro','aria-hidden':'true'}),
    h('div',{class:'kc-wrap kc-hero-g'},
      h('div',{class:'kc-hero-t'},
        h('span',{class:'kc-badge'},'Pressure washing in '+(C.city||'Dubuque, IA')),
        h('h1',null,h('span',null,heads[0]),heads[1]?h('span',{class:'em'},heads[1]):null),
        h('p',{class:'kc-lead'},C.tag||'Family-owned pressure washing since '+since+'. We clean homes, businesses and farms around Dubuque.'),
        h('div',{class:'kc-cta'},callBtn('solid'),h('button',{type:'button',class:'kc-btn line',onclick:go('kc-wash')},'Request an estimate')),
        h('ul',{class:'kc-trust'},['Family owned and operated','Serving Dubuque since '+since,'Homes, businesses and farms'].map(t=>h('li',null,kcSvg('0 0 24 24','<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>','kc-ck'),t)))),
      h('figure',{class:'kc-hero-p'},h('img',{src:heroPic,alt:'A gray deck turning golden mid-wash, by '+name,loading:'eager'}),h('figcaption',null,h('b',null,String(x.rating||'4.6')+' on Google'),'A gray deck turning golden mid-wash'))));

  /* stats */
  const stats=[[yrs+' years','serving Dubuque since '+since],['3 property types','homes, businesses and farms'],[String(x.rating||'4.6')+' stars','on Google'],['Family owned','and operated']];
  const statSec=wsh('kc-statsec','kc-stats',wrap(h('div',{class:'kc-stats'},stats.map(([n,l])=>h('div',{class:'kc-stat'},h('b',null,n),h('span',null,l))))));

  /* services */
  const SV=[['House washing','Soft wash cleaning that lifts mold, mildew and algae from siding.','M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6'],
    ['Pressure washing','Driveways, sidewalks, patios, retaining walls and stone.','M12 3C8 9 6 12 6 15a6 6 0 0012 0c0-3-2-6-6-12z'],
    ['Decks and fences','Cleaning, staining and sealing for decks, fences, patios and porches.','M3 9h18M3 14h18M6 9v11M18 9v11M4 5h16'],
    ['Roof cleaning','Clears moss, algae and dark streaks from shingles.','M2 12l10-8 10 8M7 16l5-4 5 4M4 20l8-6 8 6'],
    ['Gutters and downspouts','Cleaned out so water goes where it should.','M3 8h18v4H3zM7 12v8M17 12v8'],
    ['Leaf removal','Fall cleanup so the yard and beds are ready for winter.','M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19L14 10'],
    ['Barns and farms','Washing for barns, outbuildings and other farm buildings.','M3 21V10l9-6 9 6v11H3zM9 21v-7h6v7M9 14l6 7M15 14l-6 7'],
    ['Sealing','Sealing for aggregate sidewalks, patios and decks.','M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],
    ['Repairs and upkeep','Minor repairs and maintenance work around the property.','M14 7a4 4 0 00-5 5L3 18l3 3 6-6a4 4 0 005-5l-3 3-3-3z']];
  const svc=wsh('kc-svcsec','kc-svc',wrap(head('Services','What we clean and maintain','Homes, businesses and farms around Dubuque.'),
    h('div',{class:'kc-cards'},SV.map(([t,p,d])=>h('div',{class:'kc-card'},h('span',{class:'kc-ib'},kcIcon(d)),h('h3',null,t),h('p',null,p))))));

  /* estimate builder */
  let sel=[];
  const KC_DESC={driveway:'Driveways, sidewalks, patios',deck:'Cleaning, staining, sealing',siding:'Soft wash for mold and algae',roof:'Moss, algae and streaks',gutter:'Cleaned out and flowing',barn:'Barns and farm buildings',leaf:'Fall yard cleanup',seal:'Walks, patios and decks',repair:'Small fixes and upkeep'};
  const KC_XI={leaf:'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19L14 10',seal:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',repair:'M14 7a4 4 0 00-5 5L3 18l3 3 6-6a4 4 0 005-5l-3 3-3-3z'};
  const OPT=[...KC_SURF.map(s=>({id:s.id,label:s.label,noun:s.noun,ic:s.ic,surf:1})),...KC_EXTRA.map(([id,l])=>({id,label:l,noun:l.toLowerCase(),ic:KC_XI[id]}))];
  const O=id=>OPT.find(o=>o.id===id);
  const TIP='Please add photos and measurements if you have them.';
  const cnt=h('b',{class:'kc-cnt'},'0'), listEl=h('div',{class:'kc-list'}), tipT=h('span',null,TIP);
  const tip=h('div',{class:'kc-tip'},h('span',{class:'kc-cam'},kcIcon('M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z')),h('div',null,tipT,h('small',null,'Totally optional. They just help the crew quote faster.')));
  let optsEl;
  const estText=h('a',{class:'kc-go',href:'#',onclick:e=>{ if(!sel.length){ e.preventDefault(); tipT.textContent='Select at least one service first.'; tip.classList.add('warn'); } }},'Done: text my request',ico('arrow',20,'')), estCall=callBtn('kc-callw','Or call '+C.phoneTxt);
  const estMsg=()=>{ const a=sel.filter(id=>O(id).surf).map(id=>O(id).noun), e=sel.filter(id=>!O(id).surf).map(id=>O(id).noun); let m='Hi Key City Power Wash, I would like a free estimate'; if(a.length) m+=' for my '+a.join(', ')+(e.length?', plus '+e.join(', '):''); else if(e.length) m+=' for '+e.join(', '); return m+'. (Add photos and measurements here if you have them.) Thank you!'; };
  const opts=OPT.map(o=>h('button',{type:'button',class:'kc-opt','aria-pressed':'false',onclick:()=>toggle(o.id)},h('span',{class:'kc-oi'},kcIcon(o.ic)),h('span',{class:'kc-ot'},h('b',null,o.label),h('i',null,KC_DESC[o.id])),h('span',{class:'kc-oc','aria-hidden':'true'},kcSvg('0 0 24 24','<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>','kc-ckm'))));
  optsEl=h('div',{class:'kc-opts'},opts);
  const req=h('aside',{class:'kc-req'},h('div',{class:'kc-req-h'},h('span',null,'Your request'),cnt),listEl,tip,estText,estCall);
  function toggle(id){ sel=sel.includes(id)?sel.filter(v=>v!==id):sel.concat(id); sync(); }
  function sync(){
    opts.forEach((b,i)=>{ const on=sel.includes(OPT[i].id); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
    cnt.textContent=sel.length; req.classList.toggle('has',sel.length>0);
    listEl.replaceChildren(...(sel.length?sel.map(id=>h('span',{class:'kc-tag'},O(id).label,h('button',{type:'button','aria-label':'Remove '+O(id).label,onclick:()=>toggle(id)},'×'))):[h('p',{class:'kc-empty'},'Select what needs cleaning and it lands here.')]));
    const hr=smsHref(estMsg()); if(hr) estText.setAttribute('href',hr);
    if(sel.length){ tip.classList.remove('warn'); tipT.textContent=TIP; } }
  sync();
  const washSec=wsh('kc-washsec','kc-wash',wrap(head('Request an estimate','What needs cleaning?','Select everything you need. Your text to the crew writes itself.'),h('div',{class:'kc-pickrow'},optsEl,req)));

  /* work gallery */
  const KC_PH=[['photo-3.jpg','A gray deck turning golden mid-wash'],['photo-2.jpg','Before and after: weathered deck boards'],['photo-1.jpg','Cedar steps and railings'],['photo-6.jpg','Staining the deck by hand'],['photo-4.jpg','A clean concrete driveway'],['photo-5.jpg','Driveway and exterior'],['photo-7.jpg','Overlook deck']];
  const gList=((Array.isArray(x.gallery)&&x.gallery.length)?x.gallery.map(u=>[u,'']):KC_PH.map(([f,c])=>[KC_IMG+f,c])).filter(([u])=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)).slice(0,12);
  const gSlides=gList.map(([u,cap],i)=>h('figure',{class:'kc-gs'+(i===0?' on':'')},h('img',{class:'bg',src:u,alt:'','aria-hidden':'true'}),h('img',{class:'fg',src:u,alt:cap||'Job photo '+(i+1)+' by '+name,loading:i?'lazy':'eager'}),cap?h('figcaption',null,cap):null));
  let gc=0, gPaused=false, gT=null, gIn=true;
  const gDots=gSlides.map((_,i)=>h('button',{type:'button',class:'kc-dot2'+(i===0?' on':''),'aria-label':'Show photo '+(i+1),onclick:()=>{ gShow(i); gRestart(); }}));
  const gBar=h('i',{class:'kc-bar2'});
  function gShow(i){ gc=(i+gSlides.length)%gSlides.length; gSlides.forEach((e,k)=>e.classList.toggle('on',k===gc)); gDots.forEach((d,k)=>d.classList.toggle('on',k===gc)); }
  function gRestart(){ gBar.style.animation='none'; void gBar.offsetWidth; gBar.style.animation=''; clearTimeout(gT); if(!gPaused&&!reduce&&gIn) gT=setTimeout(()=>{ if(!gBox.isConnected) return; gShow(gc+1); gRestart(); },5500); }
  const gBox=h('div',{class:'kc-gal',tabindex:'0','aria-roledescription':'carousel','aria-label':'Photo gallery'},h('div',{class:'kc-gstage'},gSlides),
    h('div',{class:'kc-gbar'},h('button',{type:'button',class:'kc-nb','aria-label':'Previous',onclick:()=>{ gShow(gc-1); gRestart(); }},ico('arrow',18,'')),h('div',{class:'kc-dots'},gDots),h('button',{type:'button',class:'kc-nb nxt','aria-label':'Next',onclick:()=>{ gShow(gc+1); gRestart(); }},ico('arrow',18,''))),h('span',{class:'kc-track'},gBar));
  const gPause=v=>{ gPaused=v; if(v) clearTimeout(gT); else gRestart(); };
  gBox.addEventListener('mouseenter',()=>gPause(true)); gBox.addEventListener('mouseleave',()=>gPause(false)); gBox.addEventListener('focusin',()=>gPause(true)); gBox.addEventListener('focusout',()=>gPause(false));
  let gx=null; gBox.addEventListener('touchstart',e=>{ gx=e.touches[0].clientX; },{passive:true}); gBox.addEventListener('touchend',e=>{ if(gx==null) return; const dx=e.changedTouches[0].clientX-gx; if(Math.abs(dx)>40){ gShow(gc+(dx<0?1:-1)); gRestart(); } gx=null; },{passive:true});
  setTimeout(()=>{ if('IntersectionObserver' in window){ new IntersectionObserver(es=>es.forEach(e=>{ gIn=e.isIntersecting; if(gIn) gRestart(); else clearTimeout(gT); })).observe(gBox); } gRestart(); },200);
  const work=wsh('kc-worksec','kc-work',wrap(head('Our work','See the difference','Decks, stairs and driveways.'),gBox));

  /* why us */
  const TH=[['On time','Reviewers say the crew shows up when they said they would.'],['The whole job','House, foundation, chimney, deck, walks and walls all get done.'],['Friendly crew','Customers call the crew professional, polite and easy to work with.'],['Clean finish','They tidy up afterward and put the patio furniture back.']];
  const why=wsh('kc-whysec','kc-why',wrap(head('Why Key City','Local, family owned, and not new at this.'),
    h('div',{class:'kc-said'},TH.map(([t,p])=>h('div',{class:'kc-say'},h('b',null,t),h('p',null,p)))),
    h('p',{class:'kc-note'},'Summarized from public Google, Angi and HomeAdvisor reviews.'),
    h('h3',{class:'kc-sub'},'How it works'),
    h('ol',{class:'kc-steps'},[['Tell us what needs cleaning','Call or text with the job. Photos help.'],['Get a free estimate','We look at the work and tell you the price.'],['We clean, you enjoy','The crew does the work and cleans up when done.']].map(([t,p],i)=>h('li',null,h('span',null,String(i+1)),h('div',null,h('b',null,t),h('p',null,p)))))));

  /* contact */
  const visit=wsh('kc-visitsec','kc-visit',wrap(head('Contact','Ready for a clean place?','Call or text to get started.'),
    h('div',{class:'kc-2c'},
      h('div',{class:'kc-box'},h('span',{class:'kc-lbl'},name),addrTxt?h('p',{class:'kc-addr'},ico('pin',18,''),addrTxt):null,C.tel?h('p',{class:'kc-addr'},ico('phone',18,''),h('a',{href:C.tel},C.phoneTxt)):null,
        h('p',{class:'kc-area'},'Serving Dubuque and the tri-state area: counties in Iowa, Illinois and Wisconsin.'),
        h('div',{class:'kc-cta'},callBtn('solid'),C.maps?h('a',{class:'kc-btn line',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null)),
      C.hasHours?h('div',{class:'kc-box kc-hrs'},h('span',{class:'kc-lbl'},'Hours'),hoursRows(C),h('p',{class:'kc-note'},'Hours are as listed on Google. Call to confirm.')):null)));
  const foot=h('footer',{class:'kc-foot'},wrap(kcDrop('kc-logo'),h('b',null,name),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('em',null,'© '+new Date().getFullYear()+' '+name)));
  const page=h('div',{class:'demo kc on'},top,nav,hero,statSec,svc,washSec,work,why,visit,foot);

  /* scroll wash: a water line pinned low on the screen sweeps down each section, rinsing away the film, with foam, bubbles and spray */
  if(!reduce){
    const secs=[]; /* no scroll wash: bubbles play once on open only */
    const cv=h('canvas',{class:'kc-fx','aria-hidden':'true'}); page.append(cv); const cx=cv.getContext('2d');
    let W=0,H=0,dpr=1; const size=()=>{ dpr=Math.min(2,window.devicePixelRatio||1); W=window.innerWidth; H=window.innerHeight; cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0); };
    size();
    let tick=0, lastY=window.scrollY, dy=0, act=0, raf=0, t0=performance.now(), bubs=[], drops=[], queue=0, acc=0, lastBurst=0, introDone=false, introStart=false;
    const born=performance.now();
    const introDelay=150, introDur=1100, ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    const introK=now=>(now-born-introDelay)/introDur;
    const introY=now=>{ const k=introK(now); if(k<0||k>1) return null; return H+40-(H+110)*ease(k); };
    const heroFilm=hero.querySelector('.kc-film');
    const lines=()=>{ const out=[]; page.querySelectorAll('.kc-wsh.washing .kc-line').forEach(l=>{ const r=l.getBoundingClientRect(); out.push(r.top+r.height/2); }); return out; };
    const emit=(y,k)=>{ const nd=Math.round(2*k);
      for(let i=0;i<nd;i++){ if(drops.length>260) break; const a=Math.PI/2+(Math.random()-.5)*2.2, sp=2.5+Math.random()*6; drops.push({x:Math.random()*W,y:y,vx:Math.cos(a)*sp*.7,vy:Math.sin(a)*sp,r:1+Math.random()*2.4,life:0,max:26+Math.random()*26}); } };
    const frame=now=>{ raf=0; if(!page.isConnected){ cv.remove(); return; }
      const ls=lines(), speed=Math.min(40,Math.abs(dy)); dy*=.82; acc*=.97;
      for(let i=0;i<9&&queue>0;i++,queue--){ if(bubs.length>260) break; const s=8+Math.pow(Math.random(),1.6)*46; bubs.push({x:Math.random()*W,y:H*(.12+Math.random()*.95),r:s,vy:-(1.7+Math.random()*2.8),ph:Math.random()*6.28,wb:.4+Math.random()*1.2,life:0,a:0}); }
      const target=ls.length?Math.min(1,.35+speed/18):0; act+=(target-act)*.12; if(act<.01) act=0;
      cx.clearRect(0,0,W,H);
      const iy=introY(now), ik=introK(now);
      if(!introDone&&ik>=0&&!introStart){ introStart=true; for(let i=0;i<55;i++){ const s=14+Math.pow(Math.random(),1.3)*40; bubs.push({x:Math.random()*W,y:-s-Math.random()*H*.55,r:s,vy:5+Math.random()*4,ph:Math.random()*6.28,wb:.15+Math.random()*.3,life:0,a:1,dn:1}); } }
      if(iy!==null){ const hr=hero.getBoundingClientRect(); const X=Math.max(0,Math.min(hr.height,hr.bottom-iy)); if(heroFilm) heroFilm.style.clipPath='inset(0 0 '+X.toFixed(0)+'px 0)';
        const tt=(now-t0)/1000, grad=cx.createLinearGradient(0,iy,0,H); grad.addColorStop(0,'rgba(120,200,244,.5)'); grad.addColorStop(1,'rgba(200,232,250,.28)');
        cx.beginPath(); cx.moveTo(0,H+4); for(let x=0;x<=W;x+=10){ cx.lineTo(x,iy+Math.sin(x*.02+tt*5)*7+Math.sin(x*.047-tt*3)*4); } cx.lineTo(W,H+4); cx.closePath(); cx.fillStyle=grad; cx.globalAlpha=Math.min(1,(1-ik)*3+.35); cx.fill(); cx.globalAlpha=1;
        for(let x=-10;x<W+10;x+=12){ const n=Math.sin(x*.045+tt*2.6)*.5+Math.sin(x*.11-tt*1.7)*.5; cx.globalAlpha=.9; cx.fillStyle='#FFFFFF'; cx.beginPath(); cx.arc(x,iy+Math.sin(x*.02+tt*5)*7-2,6+(n+1)*5,0,6.283); cx.fill(); }
        cx.globalAlpha=1; }
      else if(!introDone&&ik>1){ introDone=true; if(heroFilm) heroFilm.style.clipPath='inset(0 0 100% 0)'; hero.classList.add('washed'); }
      
      const t=(now-t0)/1000;
      /* foam band along each line */
      if(false) ls.forEach(y=>{ for(let pass=0;pass<2;pass++){ for(let x=-10;x<W+10;x+=pass?15:11){ const n=Math.sin(x*.045+t*2.6+pass*2)*.5+Math.sin(x*.11-t*1.7)*.5; const r=(5+pass*3)+(n+1)*(4+act*4); const yy=y+(pass?6:-2)+Math.sin(x*.03+t*3)*3+n*3; cx.globalAlpha=(pass?.5:.88)*act; cx.fillStyle=pass?'#BFE6FA':'#FFFFFF'; cx.beginPath(); cx.arc(x,yy,r,0,6.283); cx.fill(); } } cx.globalAlpha=1; });
      /* bubbles */
      bubs=bubs.filter(b=>b.dn?b.y<H+b.r+14:b.y>-b.r-12); bubs.forEach(b=>{ b.life++; b.vy+=b.dn?.05:-.012; b.y+=b.vy; b.x+=Math.sin(b.ph+b.life*.05*b.wb)*(b.dn?.4:.9); b.a=Math.min(1,b.a+.12); const r=b.r;
        cx.globalAlpha=b.a; cx.beginPath(); cx.arc(b.x,b.y,r,0,6.283); const g=cx.createRadialGradient(b.x-r*.3,b.y-r*.35,r*.1,b.x,b.y,r); g.addColorStop(0,'rgba(255,255,255,.08)'); g.addColorStop(.75,'rgba(150,215,250,.18)'); g.addColorStop(1,'rgba(255,255,255,.6)'); cx.fillStyle=g; cx.fill(); cx.lineWidth=1.5; cx.strokeStyle='rgba(255,255,255,.92)'; cx.stroke();
        cx.beginPath(); cx.arc(b.x-r*.32,b.y-r*.36,Math.max(1.2,r*.16),0,6.283); cx.fillStyle='rgba(255,255,255,.95)'; cx.fill(); cx.globalAlpha=1; });
      /* spray droplets */
      drops=drops.filter(d=>d.life<d.max); drops.forEach(d=>{ d.life++; d.x+=d.vx; d.y+=d.vy; d.vy+=.26; d.vx*=.985; const a=1-d.life/d.max; cx.globalAlpha=a*.9; cx.fillStyle='#FFFFFF'; cx.beginPath(); cx.arc(d.x,d.y,d.r,0,6.283); cx.fill(); cx.globalAlpha=a*.7; cx.strokeStyle='#6EC8F4'; cx.lineWidth=1; cx.stroke(); cx.globalAlpha=1; });
      if(ls.length||bubs.length||drops.length||act>0||!introDone) raf=requestAnimationFrame(frame); };
    const kick=()=>{ if(!raf) raf=requestAnimationFrame(frame); };
    const run=()=>{ tick=0; if(!page.isConnected){ window.removeEventListener('scroll',onS); window.removeEventListener('resize',onR); cv.remove(); return; }
      const y=window.scrollY; dy+=y-lastY; acc+=Math.abs(y-lastY); lastY=y; const nw=performance.now(); 
      const vh=window.innerHeight, line=vh*.8;
      secs.forEach(s=>{ if(s.done) return; const r=s.el.getBoundingClientRect(); s.h=r.height; if(r.top>vh||r.bottom<0){ if(r.bottom<0){ s.done=true; s.el.classList.add('washed'); } return; }
        const e=Math.max(s.best,Math.min(r.height,line-r.top)); s.best=e; s.el.style.setProperty('--e',e.toFixed(0)+'px');
        s.el.classList.toggle('washing',e>0&&e<r.height); if(e>=r.height-1){ s.done=true; s.el.classList.add('washed'); s.el.classList.remove('washing'); } });
      kick(); };
    const onS=()=>{ if(!tick) tick=requestAnimationFrame(run); };
    const onR=()=>{ size(); onS(); };
    window.addEventListener('scroll',onS,{passive:true}); window.addEventListener('resize',onR); setTimeout(run,60); kick();
  }
  return page;
}

/* ===================== OLD SCHOOL SALOON (schoolhouse look: chalkboard, brick, notebook paper) ===================== */
function oldschool(C){
  const x=C.x||{}, name=C.name||'The Old School Saloon', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const raw=html=>{ const d=document.createElement('div'); d.innerHTML=html; return d.firstChild; };
  const go=id=>()=>scrollTo(id);
  const money=n=>'$'+Number(n).toFixed(2);
  const wrap=(...k)=>h('div',{class:'osl-wrap'},k);
  const callBtn=(cls,label)=>C.tel?h('a',{class:'osl-btn '+cls,href:C.tel},label||('Call '+C.phoneTxt)):null;
  const openNow=C.today&&!/closed/i.test(C.today);
  const P=(x.pizza&&typeof x.pizza==='object')?x.pizza:null;
  const G=groups(C.items,'Menu');
  const notes=(x.groupNotes&&typeof x.groupNotes==='object')?x.groupNotes:{};
  const PH=(x.photos&&typeof x.photos==='object')?x.photos:{};
  const okPh=u=>/^\/demo\/img\/osaloon\/[a-z0-9._-]+$/i.test(u||'')?u:'';
  const fig=(k,cap,alt,cls)=>okPh(PH[k])?h('figure',{class:'osl-ph'+(cls?' '+cls:'')},h('img',{src:okPh(PH[k]),alt:alt,decoding:'async'}),h('figcaption',null,cap)):null;
  const band=(n,t,cls)=>h('div',{class:'osl-band'+(cls?' '+cls:'')},h('span',null,n),h('h2',null,t),h('i',null));

  const okLogo=/^\/demo\/img\/osaloon\/[a-z0-9._-]+$/i.test(x.logo||'')?x.logo:'';
  /* nav */
  const links=[(G.names.length||P)?['osl-menu','Menu']:null,P?['osl-pizza','Build a pizza']:null,['osl-room','The room'],['osl-visit','Visit']].filter(Boolean);
  const nav=h('header',{class:'osl-nav'},wrap(h('div',{class:'osl-nav-in'},
    h('a',{class:'osl-brand',href:'#','aria-label':name,onclick:e=>{ e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'}); }},okLogo?h('img',{class:'osl-logo',src:okLogo,alt:name}):[h('b',null),h('span',{class:'osl-wm'},h('i',null,'Old School'),h('em',null,'Saloon'))]),
    h('nav',{class:'osl-links','aria-label':'Sections'},links.map(([id,t])=>h('button',{type:'button',onclick:go(id)},t))),
    callBtn('osl-btn-sm','Call'))));

  /* hero */
  const heads=String(x.headline||'Class is|in session.').split('|');
  const heroFig=okPh(PH.building)?h('figure',{class:'osl-ph osl-ph-hero'},h('img',{src:okPh(PH.building),alt:'The Old School Saloon: a white two-story schoolhouse with a red roof and a wood balcony over the entrance',decoding:'async'}),h('figcaption',null,'The restored schoolhouse, '+(C.addr||'311 Provost Ave')),h('div',{class:'osl-plaque'},h('b',null,'Restored'),h('span',null,'Schoolhouse'))):null;
  const hero=h('section',{class:'osl-hero'+(heroFig?'':' osl-hero-solo')},wrap(h('div',{class:'osl-hero-in'},
    h('div',{class:'osl-hero-t'},
      h('p',{class:'osl-eyebrow'},(C.city||'Scales Mound, IL')+'  /  Bar & grill'),h('p',{class:'osl-school'},h('b',null,'A restored schoolhouse'),h('span',null,'Burgers, pizza and drinks in a real school building')),
      h('h1',null,heads[0],heads[1]?h('br'):null,heads[1]?h('em',null,heads[1]):null),
      h('p',{class:'osl-lead'},C.tag||'A bar and grill in a restored schoolhouse. Burgers, homemade pizza and friendly service.'),
      h('div',{class:'osl-cta'},callBtn('osl-btn-y'),(G.names.length||P)?h('button',{type:'button',class:'osl-btn osl-btn-l',onclick:go('osl-menu')},'See the menu'):null),
      C.today?h('p',{class:'osl-now'},h('i',{class:openNow?'on':''}),openNow?'Open today  '+C.today:'Closed today'):null),
    heroFig?h('div',{class:'osl-hero-a'},heroFig):null)));
  const strip=h('div',{class:'osl-strip'},wrap(h('ul',null,[['Restored schoolhouse','311 Provost Ave'],['Homemade pizza','Thin or thick crust'],['Dine in or take out','No reservations']].map(([a,b])=>h('li',null,h('b',null,a),h('span',null,b))))));

  /* menu: printed columns on brick */
  const mrow=i=>h('li',{class:'osl-it'},h('div',{class:'osl-row'},h('span',{class:'osl-nm'},i.name),i.price?h('span',{class:'osl-pr'},i.price):null),i.desc?h('p',{class:'osl-ds'},i.desc):null);
  const gcol=g=>h('div',{class:'osl-col'},h('h3',null,g),notes[g]?h('p',{class:'osl-note'},notes[g]):null,h('ul',{class:'osl-list'},G.map[g].map(mrow)));
  const pizzaCol=P?h('div',{class:'osl-col osl-pz'},h('h3',null,P.title||'16" pizza'),
    h('div',{class:'osl-pzh'},h('span'),h('b',null,'Thin'),h('b',null,'Thick')),
    (P.base||[]).map(b=>h('div',{class:'osl-pzr'},h('span',null,b.name),h('b',null,money(b.thin)),h('b',null,money(b.thick)))),
    h('div',{class:'osl-adds'},(P.adds||[]).map(a=>h('p',null,h('b',null,'Add '+money(a.p)),' '+a.list.join(', '))))):null;
  const cols=G.names.map(g=>g==='Pizza'?null:gcol(g)).filter(Boolean);
  const menu=(G.names.length||P)?h('section',{class:'osl-sec osl-menu',id:'osl-menu'},wrap(
    band('01','The menu','osl-band-w'),
    h('div',{class:'osl-cols'},cols,pizzaCol),
    h('p',{class:'osl-fine'},x.menuNote||'Menu shown is from a printed copy. Prices and items may have changed, so call to confirm.'))):null;

  /* pizza builder: order ticket */
  let builder=null;
  if(P&&P.base&&P.base.length){
    const st={pz:0,crust:'thin',tops:new Set()};
    const tops=[]; (P.adds||[]).forEach(a=>a.list.forEach(t=>tops.push({t,p:a.p})));
    const out=h('div',{class:'osl-rcpt'}), say=h('p',{class:'osl-say'});
    const chip=(label,on,fn,dis)=>h('button',{type:'button',class:'osl-chip'+(on?' on':''),'aria-pressed':on?'true':'false',disabled:dis?'':null,onclick:fn},label);
    const pzBox=h('div',{class:'osl-chips'}), crBox=h('div',{class:'osl-chips'}), tpBox=h('div',{class:'osl-chips'}), tpNote=h('p',{class:'osl-tn'});
    const draw=()=>{
      const b=P.base[st.pz], isCheese=st.pz===0;
      pzBox.replaceChildren(...P.base.map((p,i)=>chip(p.name,st.pz===i,()=>{ st.pz=i; if(i!==0) st.tops.clear(); draw(); })));
      crBox.replaceChildren(...['thin','thick'].map(c=>chip(c==='thin'?'Thin crust':'Thick crust',st.crust===c,()=>{ st.crust=c; draw(); })));
      tpBox.replaceChildren(...tops.map(o=>chip(o.t+'  +'+money(o.p),st.tops.has(o.t),()=>{ st.tops.has(o.t)?st.tops.delete(o.t):st.tops.add(o.t); draw(); },!isCheese)));
      tpNote.textContent=isCheese?'Toppings are added to the cheese pizza at the prices on the menu.':'Toppings are priced on the menu for the cheese pizza. Ask when you order if you want to add some to a taco pizza.';
      const base=b[st.crust], chosen=tops.filter(o=>st.tops.has(o.t)), tot=base+chosen.reduce((s,o)=>s+o.p,0);
      const row=(a,c,cls)=>h('div',{class:'osl-rl'+(cls?' '+cls:'')},h('span',null,a),h('b',null,c));
      out.replaceChildren(row('16" '+b.name+', '+st.crust,money(base)),...chosen.map(o=>row('+ '+o.t,money(o.p))),row('Total',money(tot),'t'));
      say.textContent='“One 16-inch '+st.crust+' crust '+b.name.toLowerCase().replace(/^homemade /,'')+(chosen.length?' with '+chosen.map(o=>o.t.toLowerCase()).join(', ').replace(/, ([^,]*)$/,' and $1'):'')+', please.”';
    };
    draw();
    const step=(n,t,...k)=>h('div',{class:'osl-step'},h('b',null,n),h('div',null,h('h3',null,t),k));
    builder=h('section',{class:'osl-sec osl-pizza',id:'osl-pizza'},wrap(
      band('02','Build your pizza'),
      h('div',{class:'osl-form'},
        h('div',{class:'osl-steps'},step('1','Pick a pizza',pzBox),step('2','Pick a crust',crBox),step('3','Add toppings',tpBox,tpNote)),
        h('aside',{class:'osl-ticket'},h('h3',null,'Your order'),out,say,callBtn('osl-btn-r','Call to order '+(C.phoneTxt||'')),h('p',{class:'osl-fine2'},'Prices come from the menu above and do not include tax. Call to confirm.')))));
  }

  /* friday */
  const fry=x.fish!==false?h('section',{class:'osl-fry'},wrap(h('div',{class:'osl-fry-in'},h('h2',null,'Friday fish fry'),h('p',null,(x.fish&&x.fish.text)||'Cod and shrimp, plus a fish and shrimp combo. Call for details.'),callBtn('osl-btn-d','Call')))):null;

  /* the room */
  const A=Array.isArray(x.about3)&&x.about3.length?x.about3:[['Brick, wood and tall windows','A restored schoolhouse with exposed brick walls, hardwood floors and a custom-built bar.'],['Walk in','Limited seating and no reservations, so come on in and grab a seat.'],['Dine in or take out','Eat at the bar or take it with you.']];
  const room=h('section',{class:'osl-sec osl-roomsec',id:'osl-room'},wrap(
    band('03',x.aboutTitle||'The room','osl-band-w'),
    h('div',{class:'osl-room'},
      (PH.bar||PH.brick)?h('div',{class:'osl-gal'},fig('bar','The bar and dining room','The long wood bar with barrel-style stools, pendant lights and string lights','osl-ph-tall'),fig('brick','Exposed brick and arched windows','The brick wall with arched windows and the Old School Saloon sign','osl-ph-sq')):null,
      h('div',{class:'osl-rt'},h('p',{class:'osl-big'},C.about||'The Old School Saloon is a bar and grill in a restored schoolhouse in Scales Mound. Friendly service, generous plates and a laid-back room.'),
        h('ol',{class:'osl-nl'},A.map(([t,p],i)=>h('li',null,h('b',null,String(i+1).padStart(2,'0')),h('div',null,h('h3',null,t),h('p',null,p)))))))));

  /* reviews, only when the studio has real ones */
  const revs=C.reviews.slice(0,3);
  const rv=revs.length?h('section',{class:'osl-sec',id:'osl-rv'},wrap(band('04','What guests say'),h('div',{class:'osl-rvs'},revs.map(r=>h('figure',{class:'osl-rv'},h('blockquote',null,short(r.text,220)),h('figcaption',null,r.name))),h('p',{class:'osl-fine'},'Reviews from Google.')))):null;

  /* visit */
  const hrs=C.hasHours?h('div',{class:'osl-hrs'},h('h3',null,'Hours'),h('div',{class:'osl-sch'},DAYS.map((d,i)=>{ const v=C.hours[i]; const cl=!v||/closed/i.test(v); return h('div',{class:'osl-sr'+(i===todayIx()?' today':'')+(cl?' off':'')},h('span',null,d),h('b',null,cl?'Closed':v)); })),h('p',{class:'osl-fine'},'Hours as listed online. Call to confirm.')):null;
  const info=h('div',{class:'osl-info'},
    C.tel?h('a',{class:'osl-phone',href:C.tel},C.phoneTxt):null,
    addrTxt?h('p',{class:'osl-addr'},addrTxt):null,
    h('div',{class:'osl-cta'},callBtn('osl-btn-r'),C.maps?h('a',{class:'osl-btn osl-btn-k',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null),
    C.fb?h('p',{class:'osl-fb'},h('a',{href:C.fb,target:'_blank',rel:'noopener'},'Find us on Facebook')):null);
  const visit=h('section',{class:'osl-sec osl-visit',id:'osl-visit'},wrap(band('0'+(rv?5:4),'Visit'),h('div',{class:'osl-2c'+(hrs?'':' solo')},info,hrs)));
  /* public-review highlights (paraphrased, no names or ratings), only when the studio has no real reviews */
  const TA='https://www.tripadvisor.com/Restaurant_Review-g36668-d7356788-Reviews-Old_School_Saloon-Scales_Mound_Illinois.html';
  const said=rv?null:h('section',{class:'osl-sec osl-said',id:'osl-said'},wrap(band('05','What guests have said'),
    h('div',{class:'osl-said-in'},
      h('ul',null,[['The pizza','Most of the reviewers bring up the pizza, either as the thing to order or the thing they came back to try.'],['Burgers and bar food','Wings, burgers, fried ravioli and chili all get a mention.'],['Friendly, quick service','Most describe the staff as welcoming and the food as coming out fast.'],['The building','Reviewers notice the old schoolhouse itself, including the large bar and the upstairs space.']].map(([t,p])=>h('li',null,h('b',null,t),h('span',null,p)))),
      h('p',{class:'osl-fine'},'A summary of the five public Tripadvisor reviews, written between 2014 and 2019. These are older reviews, so the menu and hours above are what to go by. ',h('a',{href:TA,target:'_blank',rel:'noopener'},'Read them on Tripadvisor')))));
  const foot=h('footer',{class:'osl-foot'},wrap(h('b',null,name),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('span',{class:'osl-dis'},'Class dismissed. See you again soon.'),h('em',null,'© '+new Date().getFullYear()+' '+name)));

  return h('div',{class:'demo osl on'},nav,hero,strip,menu,builder,fry,room,rv,visit,said,foot);
}

const PC_SVG={
taco:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 44a26 26 0 0 1 52 0z" fill="#F4B400"/><path d="M6 44a26 26 0 0 1 52 0" fill="none" stroke="#D9780A" stroke-width="3"/><path d="M12 36q4-6 8 0t8 0 8 0 8 0 8 0" fill="none" stroke="#3E9B3E" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="31" r="4" fill="#E4570F"/><circle cx="38" cy="29" r="4" fill="#E4570F"/><path d="M16 42h32" stroke="#FFE08A" stroke-width="4" stroke-linecap="round"/></svg>',
chili:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 14c6-8 16-6 18 2 8 4 14 18 6 34-4 8-14 8-22-2-8-10-10-24-2-34z" fill="#E4570F"/><path d="M20 14c-2-4 0-8 4-9" fill="none" stroke="#3E9B3E" stroke-width="5" stroke-linecap="round"/><path d="M30 24c6 6 8 16 4 24" fill="none" stroke="#FFB38A" stroke-width="3" stroke-linecap="round"/></svg>',
margarita:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 12h44L35 36v16h10v4H19v-4h10V36z" fill="#CFF0E6" stroke="#5B34A0" stroke-width="3" stroke-linejoin="round"/><path d="M13 17h38l-9 11H22z" fill="#7BCF5B"/><path d="M8 11h48" stroke="#fff" stroke-width="4" stroke-dasharray="2 3" stroke-linecap="round"/><circle cx="50" cy="12" r="8" fill="#7BCF5B" stroke="#3E9B3E" stroke-width="2"/><path d="M50 4v16M42 12h16" stroke="#3E9B3E" stroke-width="1.5"/></svg>',
avocado:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c10 0 14 14 14 24 4 6 8 10 8 18 0 10-9 16-22 16S10 56 10 46c0-8 4-12 8-18C18 18 22 4 32 4z" fill="#3E7A2C"/><path d="M32 10c7 0 10 11 10 20 3 5 7 8 7 15 0 8-7 12-17 12S15 53 15 45c0-7 4-10 7-15 0-9 3-20 10-20z" fill="#C8E36B"/><circle cx="32" cy="42" r="9" fill="#8A4B1E"/><circle cx="29" cy="39" r="2.5" fill="#B9733A"/></svg>',
corn:'<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="34" cy="30" rx="12" ry="24" transform="rotate(25 34 30)" fill="#F4B400"/><g fill="#FFD95A"><circle cx="28" cy="18" r="3"/><circle cx="36" cy="16" r="3"/><circle cx="32" cy="26" r="3"/><circle cx="40" cy="24" r="3"/><circle cx="28" cy="34" r="3"/><circle cx="36" cy="34" r="3"/><circle cx="44" cy="32" r="3"/><circle cx="34" cy="42" r="3"/></g><path d="M12 58c4-20 12-26 24-26-2 14-10 24-24 26z" fill="#3E9B3E"/><path d="M8 50c6-12 14-16 22-16-2 10-8 16-22 16z" fill="#5CB85C"/></svg>',
beer:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 18h30v36a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#F4B400"/><path d="M44 24h6a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6h-6" fill="none" stroke="#D9780A" stroke-width="5"/><path d="M21 26v26M29 26v26M37 26v26" stroke="#FFE08A" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M12 20a6 6 0 0 1 4-8 7 7 0 0 1 12-3 7 7 0 0 1 12 3 6 6 0 0 1 6 8z" fill="#fff" stroke="#D8C6E8" stroke-width="2"/></svg>',
wine:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6h24c1 16-3 30-12 30S19 22 20 6z" fill="#F6E9FA" stroke="#5B34A0" stroke-width="3" stroke-linejoin="round"/><path d="M21 20h22c-1 10-5 16-11 16S22 30 21 20z" fill="#A3185F"/><path d="M32 36v18M22 56h20" stroke="#5B34A0" stroke-width="4" stroke-linecap="round"/></svg>',
coffee:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 26h34v16a14 14 0 0 1-14 14h-6A14 14 0 0 1 10 42z" fill="#fff" stroke="#5B34A0" stroke-width="3"/><path d="M44 30h4a7 7 0 0 1 0 14h-5" fill="none" stroke="#5B34A0" stroke-width="3"/><ellipse cx="27" cy="26" rx="17" ry="4" fill="#8A4B1E"/><path d="M20 18c-3-4 3-6 0-10M30 18c-3-4 3-6 0-10M40 18c-3-4 3-6 0-10" fill="none" stroke="#B9A6D6" stroke-width="3" stroke-linecap="round"/></svg>',
cocktail:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 10h32c0 10-8 16-8 24s8 10 8 16H16c0-6 8-8 8-16S16 20 16 10z" fill="#FF8FB8" stroke="#A3185F" stroke-width="3" stroke-linejoin="round"/><path d="M40 4l8 16" stroke="#E4570F" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="12" r="5" fill="#E4457B" stroke="#7A1048" stroke-width="2"/><path d="M12 56h40" stroke="#A3185F" stroke-width="4" stroke-linecap="round"/></svg>',
bottle:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M27 4h10v14l7 10v30a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3V28l7-10z" fill="#E0A21B" stroke="#8A5A00" stroke-width="2"/><rect x="22" y="34" width="20" height="14" rx="2" fill="#fff"/><path d="M25 41h14" stroke="#1479AD" stroke-width="3" stroke-linecap="round"/><path d="M27 4h10" stroke="#8A5A00" stroke-width="4"/></svg>',
lime:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#3E9B3E"/><circle cx="32" cy="32" r="22" fill="#E6F6C8"/><g stroke="#7BCF5B" stroke-width="3" stroke-linecap="round"><path d="M32 12v40M12 32h40M18 18l28 28M46 18L18 46"/></g><circle cx="32" cy="32" r="4" fill="#E6F6C8"/></svg>',
orange:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#E4570F"/><circle cx="32" cy="32" r="22" fill="#FFF3E0"/><g fill="#FFA040"><path d="M32 32L32 12a20 20 0 0 1 14 6z"/><path d="M32 32L48 20a20 20 0 0 1 4 16z"/><path d="M32 32l18 6a20 20 0 0 1-12 12z"/><path d="M32 32l6 18a20 20 0 0 1-16 0z"/><path d="M32 32L26 50a20 20 0 0 1-12-12z"/><path d="M32 32L14 36a20 20 0 0 1 4-16z"/><path d="M32 32L18 18a20 20 0 0 1 14-6z" opacity=".0"/></g></svg>'};
const PC_GI={'Drink Specials':'lime','Margaritas':'margarita','Cocktails':'cocktail','Coffee Drinks':'coffee','Imported Beer':'bottle','Domestic Beer':'beer','Draft Beer':'beer','Wine':'wine','Desserts':'orange'};
function pcGi(n){ const k=PC_GI[n]; if(!k)return null; const i=h('span',{class:'pc-gh-i','aria-hidden':'true'}); i.innerHTML=PC_SVG[k]; return i; }
function pcArt(keys,cls){ const d=h('div',{class:cls,'aria-hidden':'true'}); d.innerHTML=keys.map(k=>PC_SVG[k]).join(''); return d; }
function pcFiesta(){ const d=h('div',{class:'pc-fiesta','aria-hidden':'true'}); d.innerHTML=['chili','taco','margarita','avocado','corn','orange','chili'].map(k=>PC_SVG[k]).join('<i></i>').replace(/<i><\/i>/g,'<i></i>'); return d; }
function pcReviews(){
  const S=[['Tender meat, big flavor','Guests keep coming back to the fajitas and the tender, well seasoned meat.','taco','Yelp'],
   ['A hot seafood chimichanga','The seafood chimichanga gets called out for arriving hot and loaded.','chili','Yelp'],
   ['Burritos worth a return trip','One first time guest called the burrito large and full of flavor, and plans to come back.','avocado','Restaurantji'],
   ['Friendly, attentive service','Several reviewers say the staff is friendly and keeps an eye on the table.','orange','Yelp'],
   ['A welcoming owner','Reviewers mention an owner who makes you feel welcome.','corn','Yelp'],
   ['Free chips and salsa, daily drink specials','Chips and salsa come out free, and there are drink specials every day.','margarita','Yelp'],
   ['A table by the river','The downtown Bellevue riverside spot gets a nod from guests.','chili','Yelp']];
  let cur=0,timer=null,paused=false;
  const track=h('div',{class:'pc-rv-track'},S.map(x=>{ const card=h('figure',{class:'pc-rv-card'}); const top=h('div',{class:'pc-rv-top'}); const ic=h('span',{class:'pc-rv-ic'}); ic.innerHTML=PC_SVG[x[2]]; top.appendChild(ic); top.appendChild(h('div',{class:'pc-rv-who'},h('b',null,x[3]+' reviewer'),h('small',null,'Guest review on '+x[3]))); card.appendChild(top); card.appendChild(h('h3',null,x[0])); card.appendChild(h('p',null,x[1])); return h('div',{class:'pc-rv-slide'},card); }));
  const dots=S.map((_,i)=>h('button',{type:'button',class:'pc-rv-dot','aria-label':'Show review theme '+(i+1),onclick:()=>{go(i);}}));
  const go=i=>{ cur=(i+S.length)%S.length; track.style.transform='translateX(-'+(cur*100)+'%)'; dots.forEach((d,k)=>d.classList.toggle('on',k===cur)); };
  const prev=h('button',{type:'button',class:'pc-rv-ar','aria-label':'Previous',onclick:()=>go(cur-1)},'\u2039');
  const next=h('button',{type:'button',class:'pc-rv-ar','aria-label':'Next',onclick:()=>go(cur+1)},'\u203A');
  const sec=h('section',{class:'pc-sec pc-rv',id:'pc-reviews'},h('div',{class:'pc-wrap'},
    h('div',{class:'pc-head'},h('p',null,'Lo que dicen'),h('h2',null,'Guests love it here'),h('span',null,'4.5 out of 5 on Restaurantji (94 reviews) and on Yelp (16 reviews). Themes from public reviews, in our own words.')),
    h('div',{class:'pc-rv-row'},prev,h('div',{class:'pc-rv-view','aria-live':'off'},track),next),
    h('div',{class:'pc-rv-dots'},dots),
    h('p',{class:'pc-rv-src'},'Read them on ',h('a',{href:'https://www.restaurantji.com/ia/bellevue/',target:'_blank',rel:'noopener'},'Restaurantji'),' and ',h('a',{href:'https://startpage.mapquest.com/us/iowa/la-casa-de-pancho-431035452',target:'_blank',rel:'noopener'},'Yelp via MapQuest'),'.')));
  go(0);
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduce){
    ['mouseenter','focusin','touchstart'].forEach(e=>sec.addEventListener(e,()=>{paused=true;}));
    ['mouseleave','focusout','touchend'].forEach(e=>sec.addEventListener(e,()=>{paused=false;}));
    timer=setInterval(()=>{ if(!sec.isConnected){clearInterval(timer);return;} if(!paused)go(cur+1); },4500);
  }
  return sec;
}
function pcGallery(){
  const P=[['p1','Three steak tacos with rice and beans'],['p6','A salt-rimmed margarita with a mini liqueur bottle'],['p3','A burrito cut open'],['p7','A smothered burrito with guacamole and sour cream'],['p5','Street tacos with onion and cilantro'],['p2','A cheese-covered plate with rice'],['p4','Grilled fish over a crisp salad']];
  const mk=p=>h('figure',{class:'pc-gal-it'},h('img',{src:'/demo/img/pancho/'+p[0]+'.jpg',alt:p[1],width:'300',height:'220',decoding:'async'}));
  const track=h('div',{class:'pc-gal-track'},P.concat(P).map(mk));
  const sec=h('section',{class:'pc-gal','aria-label':'Photos of the food and drinks'},track);
  let paused=false,busy=false;
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step=()=>{ if(busy||!sec.isConnected)return; busy=true; const w=track.firstElementChild.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap||0);
    track.style.transition='transform .9s cubic-bezier(.65,0,.25,1)'; track.style.transform='translateX(-'+w+'px)';
    setTimeout(()=>{ track.style.transition='none'; track.appendChild(track.firstElementChild); track.style.transform='none'; busy=false; },950); };
  if(!reduce){
    ['mouseenter','touchstart'].forEach(e=>sec.addEventListener(e,()=>{paused=true;}));
    ['mouseleave','touchend'].forEach(e=>sec.addEventListener(e,()=>{paused=false;}));
    const t=setInterval(()=>{ if(!sec.isConnected){clearInterval(t);return;} if(!paused)step(); },3200);
  }
  return sec;
}
function pcGroup(g,open,money){
  const note=g.note&&!/#/.test(g.note)?g.note:'';
  const panel=h('div',{class:'pc-gp'},h('ul',null,g.items.map(i=>h('li',null,h('div',{class:'pc-it'},h('b',null,String(i.n).replace(/^(?:L)?#\d+\s+/,'')),i.p?h('i',{class:'pc-dots'}):null,i.p?h('em',null,money(i.p)):null),i.d?h('p',null,i.d):null))));
  const btn=h('button',{type:'button',class:'pc-gb','aria-expanded':open?'true':'false'},pcGi(g.name),h('span',{class:'pc-gt'},h('h3',null,g.name),note?h('small',null,note):null),h('span',{class:'pc-gn'},g.items.length+(g.items.length===1?' item':' items')),h('span',{class:'pc-gc','aria-hidden':'true'}));
  panel.hidden=!open;
  btn.onclick=()=>{ const o=btn.getAttribute('aria-expanded')!=='true'; btn.setAttribute('aria-expanded',o?'true':'false'); panel.hidden=!o; };
  return h('div',{class:'pc-grp'},btn,panel);
}
/* ===== Psychic Chakra Center: modern dark layout with full on-page SEO ===== */
const CK_SVC=[
  {id:'medium',g:'People who want to feel connected to someone they have lost, or who are looking for closure.',n:'Medium Reading',p:155,big:1,d:'Aims to connect you with loved ones who have passed, or with spirit guides, offering messages, closure and a sense of healing and new purpose.'},
  {id:'crystal',g:'Questions about your path, relationships or a decision, in a calm, crystal-focused session.',n:'Psychic Reading with Crystal Wands',p:95,big:1,d:'An intuitive reading paired with crystals such as amethyst, quartz and rose quartz, to help clarify messages and offer guidance on personal, emotional or spiritual matters.'},
  {id:'tarot',g:'A specific question, a decision, or a look at what may be ahead.',n:'Tarot Card Reading',p:75,d:'A symbolic card deck used to look at past, present and possible future events, for guidance, self-reflection and emotional insight.'},
  {id:'palm',g:'A first reading, or anyone curious about their personality, strengths and path.',n:'Palm Reading',p:65,d:'Looks at personality traits, strengths and life path, with insight into career, relationships, health and personal growth.'},
  {id:'energy',g:'Feeling drained or out of balance and wanting a calm reset.',n:'Energy Healing and Chakra Balancing',p:0,d:'Sessions that work with your energy centers for calm and balance. Call to ask about pricing and how long a session takes.'}];
const CK_CH=[
  {n:'Root',c:'#F0524F',t:'Grounding and stability',d:'In chakra tradition, the root chakra sits at the base of the spine and relates to safety, stability and feeling at home in your life. People often explore it when things feel uncertain or unsettled.'},
  {n:'Sacral',c:'#FF8A3D',t:'Creativity and emotion',d:'The sacral chakra, just below the navel, is linked to creativity, pleasure and how we feel and move through emotions. People often explore it when they feel stuck or creatively drained.'},
  {n:'Solar Plexus',c:'#F5C451',t:'Confidence and will',d:'Found in the upper belly, the solar plexus chakra is tied to confidence, motivation and personal power. People often explore it when making decisions or building self-trust.'},
  {n:'Heart',c:'#43D18B',t:'Love and compassion',d:'At the center of the chest, the heart chakra is linked to love, compassion and connection, including how you relate to yourself. People often explore it around relationships and healing.'},
  {n:'Throat',c:'#3BB7F0',t:'Voice and honesty',d:'The throat chakra relates to communication and speaking your truth. People often explore it when they have trouble saying what they need or feel unheard.'},
  {n:'Third Eye',c:'#7C6CFF',t:'Intuition and insight',d:'Between the brows, the third eye chakra is linked to intuition, imagination and insight. It is the center many people associate with psychic readings and inner guidance.'},
  {n:'Crown',c:'#C26BFF',t:'Spiritual connection',d:'At the top of the head, the crown chakra is tied to spiritual awareness and a sense of connection to something larger than yourself. People often explore it around purpose and meaning.'}];
function ckSeo(C,faq,svc){
  const name=C.name||'Psychic Chakra Center', city=C.city||'Dubuque, IA', cityShort=city.split(',')[0];
  const title=name+' | Psychic Readings and Energy Healing in '+city;
  const desc=name+' offers palm, tarot, crystal wand and medium readings plus energy healing and chakra balancing at '+(C.addr||'')+' in downtown '+cityShort+'. Open every day. Call '+C.phoneTxt+' to book.';
  document.title=title;
  const meta=(attr,key,val)=>{ let m=document.head.querySelector('meta['+attr+'="'+key+'"]'); if(!m){ m=document.createElement('meta'); m.setAttribute(attr,key); document.head.append(m); } m.setAttribute('content',val); };
  meta('name','description',desc); meta('property','og:title',title); meta('property','og:description',desc); meta('property','og:type','website'); meta('property','og:site_name',name); meta('property','og:locale','en_US');
  meta('name','twitter:card','summary'); meta('name','twitter:title',title); meta('name','twitter:description',desc); meta('name','geo.region','US-IA'); meta('name','geo.placename',cityShort);
  const url=location.origin+location.pathname+location.search.replace(/&?v=[^&]*/,'').replace(/^\?&/,'?');
  let can=document.head.querySelector('link[rel=canonical]'); if(!can){ can=document.createElement('link'); can.rel='canonical'; document.head.append(can); } can.href=url;
  meta('property','og:url',url);
  const hrs=[]; C.hours.forEach((t,i)=>{ const r=bwRange(t); if(r) hrs.push({'@type':'OpeningHoursSpecification',dayOfWeek:DAYS[i],opens:String(Math.floor(r[0]/60)).padStart(2,'0')+':'+String(r[0]%60).padStart(2,'0'),closes:String(Math.floor(r[1]/60)).padStart(2,'0')+':'+String(r[1]%60).padStart(2,'0')}); });
  const lat=parseFloat(C.x.lat), lng=parseFloat(C.x.lng);
  const biz={'@type':['LocalBusiness','ProfessionalService'],'@id':url+'#business',name,description:desc,url,telephone:C.tel?C.tel.replace('tel:',''):undefined,email:C.email||undefined,priceRange:'$65-$155',areaServed:{'@type':'City',name:cityShort+', Iowa'},
    address:{'@type':'PostalAddress',streetAddress:C.addr,addressLocality:cityShort,addressRegion:'IA',postalCode:String(C.x.zip||'52001'),addressCountry:'US'},
    geo:(isFinite(lat)&&isFinite(lng))?{'@type':'GeoCoordinates',latitude:lat,longitude:lng}:undefined,
    openingHoursSpecification:hrs.length?hrs:undefined,sameAs:[C.ig,C.x.tiktok].filter(Boolean),
    hasOfferCatalog:{'@type':'OfferCatalog',name:'Psychic readings and energy healing',itemListElement:svc.map(s=>({'@type':'Offer',itemOffered:{'@type':'Service',name:s.n,description:s.d,areaServed:cityShort+', Iowa'},price:s.p?String(s.p):undefined,priceCurrency:s.p?'USD':undefined}))}};
  const ld={'@context':'https://schema.org','@graph':[biz,{'@type':'FAQPage',mainEntity:faq.map(q=>({'@type':'Question',name:q[0],acceptedAnswer:{'@type':'Answer',text:q[1]}}))},{'@type':'WebSite',name,url}]};
  let s=document.getElementById('ck-ld'); if(!s){ s=document.createElement('script'); s.type='application/ld+json'; s.id='ck-ld'; document.head.append(s); }
  s.textContent=JSON.stringify(ld);
}
function chakra(C){
  const name=C.name||'Psychic Chakra Center', x=C.x, cityShort=(C.city||'Dubuque, IA').split(',')[0];
  const money=n=>'$'+n, st=bwStatus(C), addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const svc=CK_SVC, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const digits=C.phone.replace(/\D/g,'').slice(-10);
  const smsHref=body=>digits.length===10?'sms:+1'+digits+(/iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body):'';
  const faq=[
    ['Where is '+name+' in '+cityShort+'?',name+' is at '+addrTxt+', in downtown '+cityShort+'.'],
    ['What are your hours?','We are open every day, '+(C.hours[0]||'9am - 9pm')+'. Call '+C.phoneTxt+' to book an appointment.'],
    ['How do I book a reading?','Choose a reading on this page, pick a day and time on the calendar, then send Rose a quick text to confirm. You can also call '+C.phoneTxt+(C.email?' or email '+C.email:'')+'.'],
    ['How much does a psychic reading cost in '+cityShort+'?','Palm readings are $65, tarot card readings are $75, psychic readings with crystal wands are $95 and medium readings are $155. Call for pricing on energy healing and chakra balancing.'],
    ['What is a medium reading?',CK_SVC[0].d],
    ['What is a tarot card reading?',CK_SVC[2].d],
    ['What is chakra balancing?','In spiritual tradition, chakras are seven energy centers in the body, and chakra balancing is a practice that works with them for calm, focus and well-being. It is spiritual guidance, not medical advice. Call to ask about sessions.']];
  ckSeo(C,faq,svc);
  const go=id=>e=>{ e.preventDefault(); scrollTo(id); };
  const call=(cls,label)=>C.tel?h('a',{class:'ck-btn '+cls,href:C.tel},ico('phone',16,''),label||('Call '+C.phoneTxt)):null;
  const SV_ICO={
    medium:'<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="6"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8"/>',
    crystal:'<path d="M20 22 32 8l12 14-12 34z"/><path d="M20 22h24M32 8v48M26 22l6 34M38 22l-6 34"/>',
    tarot:'<rect x="17" y="8" width="30" height="48"/><rect x="22" y="13" width="20" height="38"/><path d="M32 22l3 7 7 .6-5.4 4.6 1.8 7.2L32 38l-6.4 3.4 1.8-7.2L22 29.600l7-.6z"/>',
    palm:'<path d="M22 56V30l-4-8a3 3 0 0 1 5-3l3 6V14a3 3 0 0 1 6 0v12V11a3 3 0 0 1 6 0v15V15a3 3 0 0 1 6 0v22c0 10-6 19-14 19z"/><path d="M26 44c4 2 8 1 12-3"/>',
    energy:'<circle cx="32" cy="32" r="8"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7"/>'};
  const svIco=id=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 64 64'); s.setAttribute('class','ck-svi'); s.setAttribute('aria-hidden','true'); s.setAttribute('fill','none'); s.setAttribute('stroke','currentColor'); s.setAttribute('stroke-width','1.2'); s.setAttribute('stroke-linecap','round'); s.setAttribute('stroke-linejoin','round'); s.innerHTML=SV_ICO[id]||''; return s; };
  const mark=()=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 64 64'); s.setAttribute('class','ck-mark'); s.setAttribute('aria-hidden','true'); s.setAttribute('fill','none'); s.setAttribute('stroke','currentColor'); s.setAttribute('stroke-width','1.4'); s.setAttribute('stroke-linecap','round');
    s.innerHTML='<circle cx="32" cy="32" r="29"/><path d="M8 32c7-12 16-18 24-18s17 6 24 18c-7 12-16 18-24 18S15 44 8 32z"/><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="2.600"/><path d="M32 3v6M32 55v6M3 32h0"/>'; return s; };
  const links=[['ck-about','About'],['ck-read','Services'],['ck-quiz','Find yours'],['ck-visit','Contact']];
  const nav=h('header',{class:'ck-nav'},h('div',{class:'ck-nav-in'},
    h('a',{class:'ck-brand',href:'#ck-top',onclick:go('ck-top'),'aria-label':name+' home'},mark(),h('span',{class:'ck-wm'},h('b',null,'Psychic Chakra Center'),h('i',null,cityShort+', Iowa'))),
    h('nav',{class:'ck-links','aria-label':'Main'},links.map(l=>h('a',{href:'#'+l[0],onclick:go(l[0])},l[1]))),
    h('div',{class:'ck-nav-r'},h('button',{type:'button',class:'ck-ownl',onclick:e=>openOwner(e.currentTarget)},'Owner login'),h('a',{class:'ck-btn pri sm',href:'#ck-read',onclick:go('ck-read')},'Book'))));
  /* ---------- hero: text on the left, a large glowing aura on the right ---------- */
  const star=()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 24 24'); v.setAttribute('class','ck-star4'); v.setAttribute('aria-hidden','true'); v.innerHTML='<path d="M12 1c.6 6.400 4.600 10.400 11 11-6.400.6-10.400 4.600-11 11-.6-6.400-4.600-10.400-11-11C7.400 11.400 11.400 7.400 12 1z" fill="currentColor"/>'; return v; };
  const ownPhoto=(C.own&&C.own[0])||'';
  const hero=h('section',{class:'ck-hero hd',id:'ck-top','aria-labelledby':'ck-h1'},
    h('div',{class:'ck-wrap ck-hd-g'},
      h('div',{class:'ck-hd-t'},
        h('p',{class:'ck-hd-k'},'Psychic readings in downtown '+cityShort),
        h('h1',{id:'ck-h1'},'Answers for your',h('br'),'next step.',h('br'),h('em',null,'Ask Rose.')),
        h('span',{class:'ck-hd-s','aria-hidden':'true'},star()),
        h('p',{class:'ck-hd-p'},'Palm, tarot, crystal wand and medium readings with Rose, plus energy healing and chakra balancing, at '+addrTxt+'.'),
        h('div',{class:'ck-hd-b'},h('a',{class:'ck-btn pri',href:'#ck-read',onclick:go('ck-read')},'Book a reading'),h('a',{class:'ck-hd-l',href:'#ck-read',onclick:go('ck-read')},'Explore readings and prices',h('span',{'aria-hidden':'true'},' →')))),
      h('div',{class:'ck-hd-v'},h('div',{class:'ck-aurab','aria-hidden':'true'}),
        ownPhoto?h('img',{class:'ck-hd-img',src:ownPhoto,alt:'Psychic Chakra Center in '+cityShort}):h('div',{class:'ck-hd-mk','aria-hidden':'true'},mark()),
        h('div',{class:'ck-hd-cap'},star(),h('p',null,'Open every day,',h('br'),(C.hours[0]||'9am - 9pm').replace(' - ',' to ')+'.')))));
  /* ---------- about / discover ---------- */
  const secAbout=h('section',{class:'ck-sec ck-ind',id:'ck-about','aria-labelledby':'ck-h-ab'},h('div',{class:'ck-wrap ck-center'},
    h('h2',{id:'ck-h-ab',class:'rv'},'Discover the guidance'),
    h('p',{class:'ck-sub2 rv'},'and clarity you seek for a brighter tomorrow'),h('i',{class:'ck-bar','aria-hidden':'true'}),
    h('p',{class:'ck-para rv'},'Rose is dedicated to helping clients find peace, happiness and well-being through personalized readings and energy healing. '+name+' is a well-regarded place in '+cityShort+' for accurate psychic readings and energy healing, at '+addrTxt+'.'),
    h('div',{class:'ck-cta c'},h('a',{class:'ck-btn pri',href:'#ck-read',onclick:go('ck-read')},'See readings and prices'),C.tel?h('a',{class:'ck-btn gh',href:C.tel},'Call '+C.phoneTxt):null)));
  /* ---------- services: line icon, name, description, price, book ---------- */
  const pick=id=>openBook(id);
  const ckCheck=()=>{ const v=document.createElementNS('http://www.w3.org/2000/svg','svg'); v.setAttribute('viewBox','0 0 24 24'); v.setAttribute('aria-hidden','true'); v.innerHTML='<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/>'; return v; };
  const secRead=h('section',{class:'ck-sec ck-svsec',id:'ck-read','aria-labelledby':'ck-h-read'},h('div',{class:'ck-wrap'},
    h('div',{class:'ck-center'},h('h2',{id:'ck-h-read',class:'rv'},'Readings and prices'),h('p',{class:'ck-sub2 rv'},'Choose a reading, pick a day and time, then send Rose a quick text to confirm.')),
    h('div',{class:'ck-pcs rv'},svc.map(s=>{ const chk=t=>h('li',null,ckCheck(),t);
      return h('article',{class:'ck-pc'+(s.id==='palm'?' hi':''),id:'ck-s-'+s.id},
        h('h3',null,s.n,s.id==='palm'?h('em',{class:'ck-pcbadge'},'Good first reading'):null),
        svIco(s.id),
        h('div',{class:'ck-pcp'},s.p?h('b',null,money(s.p)):h('b',{class:'ask'},'Call'),h('span',null,s.p?'per reading':'for pricing')),
        h('p',{class:'ck-pcd'},s.d),
        h('ul',null,chk('Good for: '+s.g.replace(/\.$/,'')),chk('Pick your own day and time online'),chk('Rose confirms by text'),chk('Open daily, '+(C.hours[0]||'9am - 9pm'))),
        h('button',{type:'button',class:'ck-btn pri',onclick:e=>openBook(s.id,e.currentTarget)},'Book a time')); }))));
  const secTesti=h('section',{class:'ck-sec ck-testi','aria-label':'Client testimonial'},h('div',{class:'ck-wrap ck-center'},
    h('figure',{class:'ck-tq rv'},h('blockquote',null,'A client of Rose for years says the readings have improved her life.'),h('figcaption',null,'Nancy Welsch, longtime client'),h('small',null,'Paraphrased from the testimonial on the current website.'))));
  /* ---------- quiz ---------- */
  const Q=[
    {q:'What brings you in?',o:[['I have a question about love, work or a decision',{tarot:3,crystal:1}],['I want to connect with someone I have lost',{medium:4}],['I want to understand myself and my path',{palm:3,crystal:1}],['I feel drained and want to reset',{energy:4}],['I want intuitive guidance on something personal',{crystal:3,tarot:1}]]},
    {q:'How do you like to receive guidance?',o:[['Through cards and symbols',{tarot:3}],['By looking at my hands',{palm:4}],['Through intuitive messages, with crystals',{crystal:3}],['Through messages from spirit',{medium:3}],['Through calming energy work',{energy:3}]]},
    {q:'How do you want to feel afterward?',o:[['Clear about my next step',{tarot:2,crystal:2}],['Comforted, with a sense of closure',{medium:3}],['Better understanding who I am',{palm:3}],['Calm and balanced',{energy:3,crystal:1}],['Supported and hopeful',{crystal:2,tarot:1,medium:1}]]},
    {q:'Is this your first time?',o:[['Yes, I am new to readings',{palm:2,tarot:2}],['I have had a reading before',{crystal:1,medium:1,tarot:1}],['I am a regular',{medium:1,energy:1,crystal:1}]]}];
  let qi=0; const sc={}; const picks=[]; const qbox=h('div',{class:'ck-qbox','aria-live':'polite'});
  const drawQ=()=>{ qbox.replaceChildren();
    if(qi>=Q.length){ svc.forEach(s=>sc[s.id]=0); picks.forEach(o=>Object.keys(o).forEach(k=>sc[k]+=o[k])); const best=svc.slice().sort((a,b)=>sc[b.id]-sc[a.id])[0]; const col=CK_CH[[0,5,4,3,6][svc.indexOf(best)]].c;
      qbox.append(h('div',{class:'ck-res',style:'--sc:'+col},h('p',{class:'ck-kick',style:'color:'+col},'A good place to start'),h('h3',null,best.n),h('p',null,best.d),h('p',{class:'ck-good'},h('b',null,'Good for: '),best.g),
        h('div',{class:'ck-cta'},h('button',{type:'button',class:'ck-btn pri',onclick:()=>pick(best.id)},'Book '+(best.p?money(best.p)+' ':'')+'reading'),h('button',{type:'button',class:'ck-btn gh',onclick:()=>{ qi=0; picks.length=0; drawQ(); }},'Start over')),
        h('small',null,'This is a friendly suggestion, not a prediction. Rose can help you choose when you call.'))); return; }
    const q=Q[qi]; qbox.append(h('div',{class:'ck-qprog','aria-hidden':'true'},Q.map((_,i)=>h('i',{class:i<=qi?'on':''}))),h('p',{class:'ck-kick'},'Question '+(qi+1)+' of '+Q.length),h('h3',null,q.q),
      h('div',{class:'ck-opts'},q.o.map(o=>h('button',{type:'button',onclick:()=>{ picks[qi]=o[1]; qi++; drawQ(); const f=qbox.querySelector('button'); if(f&&qi<Q.length) f.focus({preventScroll:true}); }},o[0]))),
      qi>0?h('button',{type:'button',class:'ck-back',onclick:()=>{ qi--; picks.length=qi; drawQ(); }},'← Back'):''); };
  drawQ();
  const secQuiz=h('section',{class:'ck-sec',id:'ck-quiz','aria-labelledby':'ck-h-quiz'},h('div',{class:'ck-wrap ck-split'},
    h('div',{class:'ck-stick'},h('p',{class:'ck-kick'},'Find your reading'),h('h2',{id:'ck-h-quiz',class:'rv'},'Not sure which one? ',h('em',null,'Answer four questions.')),h('p',{class:'ck-sub rv'},'It takes about a minute, and nothing you pick is saved or sent anywhere.')),
    h('div',{class:'ck-glass ck-quiz rv'},qbox)));
  /* ---------- chakra guide: color spectrum bar ---------- */
  let cur=5; const spec=h('div',{class:'ck-spec',role:'tablist','aria-label':'The seven chakras'}), panel=h('div',{class:'ck-cpanel',role:'tabpanel','aria-live':'polite'});
  const paint=()=>{ const c=CK_CH[cur]; panel.style.setProperty('--cc',c.c); panel.replaceChildren(h('div',{class:'ck-cdisc','aria-hidden':'true'}),h('div',null,h('p',{class:'ck-kick',style:'color:'+c.c},'Chakra '+(cur+1)+' of 7'),h('h3',null,c.n+' chakra: ',h('em',null,c.t)),h('p',null,c.d))); [...spec.children].forEach((b,i)=>{ b.setAttribute('aria-selected',String(i===cur)); b.tabIndex=i===cur?0:-1; }); };
  CK_CH.forEach((c,i)=>spec.append(h('button',{type:'button',role:'tab','aria-selected':'false',style:'--cc:'+c.c,onclick:()=>{ cur=i; paint(); },onkeydown:e=>{ if(e.key==='ArrowRight'||e.key==='ArrowLeft'){ cur=(cur+(e.key==='ArrowRight'?1:6))%7; paint(); spec.children[cur].focus(); } }},h('span',null,c.n))));
  paint();
  const secCh=h('section',{class:'ck-sec alt',id:'ck-chakra','aria-labelledby':'ck-h-ch'},h('div',{class:'ck-wrap'},
    h('div',{class:'ck-center'},h('p',{class:'ck-kick'},'Chakra guide'),h('h2',{id:'ck-h-ch',class:'rv'},'The seven chakras, ',h('em',null,'in plain words.')),h('p',{class:'ck-sub rv'},'In spiritual tradition, chakras are the body’s energy centers. Tap a color to see what it is linked to. This is spiritual guidance and not medical advice.')),
    spec,panel));
  /* ---------- booking: pick a reading, then a calendar (same flow as riverbendwebco.com/book) ---------- */
  const chiNow=()=>{ const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()); const g=t=>+((p.find(x=>x.type===t)||{}).value); return {y:g('year'),m:g('month')-1,d:g('day'),min:(g('hour')%24)*60+g('minute')}; };
  const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const hrOf=(y,m,d)=>hoursFor(new Date(y,m,d));
  const clk=min=>bwFmt(min).replace(' am','am').replace(' pm','pm');
  const openBook=(id,from)=>{
    const prevFocus=from||document.activeElement, n0=chiNow(), t0=new Date(n0.y,n0.m,n0.d), last=new Date(n0.y,n0.m,n0.d+60);
    let view=new Date(n0.y,n0.m,1), pk=null, slot=null, rd=svc.some(s=>s.id===id)?id:svc[0].id;
    const sameD=(a,b)=>a&&b&&a.getTime()===b.getTime();
    const slotsFor=d=>{ const r=hrOf(d.getFullYear(),d.getMonth(),d.getDate()); if(!r) return []; const out=[], isToday=sameD(d,t0);
      for(let m=r[0];m<=r[1]-30;m+=30) out.push({m,off:(isToday&&m<n0.min+60)||hit(d,m,30)}); return out; };
    const sel=h('select',{id:'ck-bk-rd','aria-label':'Reading',onchange:e=>{ rd=e.target.value; sum(); }},svc.map(s=>h('option',{value:s.id},s.n+(s.p?' ('+money(s.p)+')':' (call for pricing)'))));
    sel.value=rd;
    const mon=h('b',{class:'ck-mon'}), grid=h('div',{class:'ck-cal-g',role:'grid','aria-label':'Choose a date'}), times=h('div',{class:'ck-times'}), summ=h('div',{class:'ck-sum empty'},'Pick a date and time above.');
    const prev=h('button',{type:'button',class:'ck-nb','aria-label':'Previous month',onclick:()=>{ view=new Date(view.getFullYear(),view.getMonth()-1,1); drawCal(); }},'‹');
    const next=h('button',{type:'button',class:'ck-nb','aria-label':'Next month',onclick:()=>{ view=new Date(view.getFullYear(),view.getMonth()+1,1); drawCal(); }},'›');
    function drawCal(){ mon.textContent=MON[view.getMonth()]+' '+view.getFullYear(); prev.disabled=view<=new Date(n0.y,n0.m,1); next.disabled=new Date(view.getFullYear(),view.getMonth()+1,1)>last; grid.replaceChildren();
      ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(w=>grid.append(h('div',{class:'ck-dow'},w)));
      for(let i=0;i<view.getDay();i++) grid.append(h('div',{class:'ck-dd blank'}));
      const n=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
      for(let i=1;i<=n;i++){ const d=new Date(view.getFullYear(),view.getMonth(),i); const ok=d>=t0&&d<=last&&slotsFor(d).some(s=>!s.off);
        grid.append(h('button',{type:'button',class:'ck-dd'+(sameD(d,t0)?' today':'')+(sameD(d,pk)?' on':''),disabled:ok?null:'','aria-label':DAYS[(d.getDay()+6)%7]+', '+MON[d.getMonth()]+' '+i,'aria-pressed':sameD(d,pk)?'true':'false',onclick:()=>{ pk=d; if(slot&&!sameD(slot.d,d)) slot=null; drawCal(); drawTimes(); sum(); if(matchMedia('(max-width:900px)').matches) times.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); }},String(i))); } }
    function drawTimes(){ times.replaceChildren(); if(!pk){ times.append(h('p',{class:'ck-te'},'Choose a date first.')); return; }
      const all=slotsFor(pk); if(!all.length||all.every(s=>s.off)){ times.append(h('p',{class:'ck-te'},'No times left that day. Please pick another date.')); return; }
      [['Morning',0,720],['Afternoon',720,1020],['Evening',1020,1440]].forEach(g=>{ const l=all.filter(s=>s.m>=g[1]&&s.m<g[2]); if(!l.length||l.every(s=>s.off)) return;
        times.append(h('div',{class:'ck-tg'},h('h4',null,g[0]),h('div',{class:'ck-tgrid'},l.map(s=>h('button',{type:'button',class:'ck-slot'+(slot&&slot.m===s.m?' on':''),disabled:s.off?'':null,'aria-pressed':slot&&slot.m===s.m?'true':'false',onclick:()=>{ slot={d:pk,m:s.m}; drawTimes(); sum(); }},clk(s.m)))))); }); }
    const fmt=()=>DAYS[(slot.d.getDay()+6)%7]+', '+MON[slot.d.getMonth()]+' '+slot.d.getDate()+' at '+clk(slot.m);
    function sum(){ const sv=svc.find(s=>s.id===rd); if(!slot){ summ.className='ck-sum empty'; summ.textContent=pk?'Now pick a time.':'Pick a date and time above.'; return; } summ.className='ck-sum'; summ.textContent=sv.n+', '+fmt()+' (Central Time)'; }
    const nm=h('input',{id:'ck-bk-nm',type:'text',autocomplete:'name',maxlength:'80',placeholder:'Your name'}), ph=h('input',{id:'ck-bk-ph',type:'tel',autocomplete:'tel',inputmode:'tel',maxlength:'20',placeholder:'Your phone number'}), nt=h('textarea',{id:'ck-bk-nt',rows:'2',maxlength:'240',placeholder:'Anything you want Rose to know (optional)'});
    const err=h('p',{class:'ck-err',role:'alert'}); const card=h('section',{class:'ck-bkcard'});
    const finish=e=>{ e.preventDefault(); err.textContent=''; const name_=nm.value.trim(), p10=ph.value.replace(/\D/g,'').slice(-10);
      if(!slot){ err.textContent='Pick a date and a time first.'; return; }
      if(!name_){ err.textContent='Please add your name.'; nm.focus(); return; }
      if(p10.length!==10){ err.textContent='Please enter a 10 digit phone number so Rose can text you back.'; ph.focus(); return; }
      const sv=svc.find(s=>s.id===rd), msg='Hi, this is '+name_+'. I would like to book a '+sv.n+' on '+fmt()+'. You can reach me at ('+p10.slice(0,3)+') '+p10.slice(3,6)+'-'+p10.slice(6)+'.'+(nt.value.trim()?' Note: '+nt.value.trim():''), href=smsHref(msg);
      { const S0=loadS(); S0.appts.push({id:uid(),date:dk(slot.d),m:slot.m,len:30,name:name_,phone:p10,reading:rd,note:nt.value.trim(),status:'pending'}); saveS(); }
      card.replaceChildren(h('div',{class:'ck-done'},h('div',{class:'ck-ck','aria-hidden':'true'},'✓'),h('h2',null,'Your time is picked, '+name_.split(' ')[0]+'.'),h('p',{class:'ck-when'},sv.n+' · '+fmt()),
        h('p',{class:'ck-dmsg'},'One last step: send Rose this text so she can confirm your time. Nothing is booked until she replies.'),h('blockquote',null,msg),
        h('div',{class:'ck-cta'},href?h('a',{class:'ck-btn pri',href},'Open Messages and send'):null,h('button',{type:'button',class:'ck-btn gh',onclick:ev=>{ const b=ev.currentTarget; const ok=()=>{ b.textContent='Copied'; setTimeout(()=>{ b.textContent='Copy text'; },1800); }; try{ navigator.clipboard.writeText(msg).then(ok,()=>{}); }catch(_){ } }},'Copy text'),C.tel?h('a',{class:'ck-btn gh',href:C.tel},'Call instead'):null),
        h('small',null,'In this preview the request is also saved on this device as pending, so you can see it on the owner page.'))); card.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'}); };
    const step=(n,t,...k)=>h('div',{class:'ck-bstep'},h('h3',null,h('span',null,String(n)),t),...k);
    card.append(h('form',{novalidate:'',onsubmit:finish},
      step(1,'Pick a date',h('div',{class:'ck-cal'},h('div',{class:'ck-cal-h'},mon,h('div',null,prev,next)),grid)),
      step(2,'Pick a time',h('p',{class:'ck-note'},'Times are in Central Time (Dubuque).'),times),
      step(3,'Your details',h('div',{class:'ck-bf'},h('label',{for:'ck-bk-nm'},'Name'),nm),h('div',{class:'ck-bf'},h('label',{for:'ck-bk-ph'},'Phone'),ph),h('div',{class:'ck-bf'},h('label',{for:'ck-bk-nt'},'Note'),nt),summ,err,h('button',{type:'submit',class:'ck-btn pri ck-sub-btn'},'Book my time'),h('p',{class:'ck-fine'},'Booking is free. You will finish by sending Rose a text.'))));
    const close=()=>{ ov.remove(); document.removeEventListener('keydown',key); document.documentElement.style.overflow=''; if(prevFocus&&prevFocus.focus&&prevFocus.isConnected) prevFocus.focus({preventScroll:true}); };
    const key=e=>{ if(e.key==='Escape') close(); };
    const ov=h('div',{class:'ck ck-bk',role:'dialog','aria-modal':'true','aria-label':'Book a time'},
      h('div',{class:'ck-bk-top'},h('div',{class:'ck-bk-in'},h('span',{class:'ck-bk-nm'},'Psychic Chakra Center'),h('button',{type:'button',class:'ck-bk-back',onclick:close},'← Back to readings'))),
      h('div',{class:'ck-bk-in ck-bk-g'},
        h('div',{class:'ck-bk-l'},h('h1',null,'Book a time'),h('p',null,'Pick any open day and time. Then you will send Rose a quick text so she can confirm it.'),
          h('div',{class:'ck-bf'},h('label',{for:'ck-bk-rd'},'Your reading'),sel),
          h('ul',{class:'ck-next'},h('li',null,h('b',null,'Pick a time.'),' Open daily, '+(C.hours[0]||'9am - 9pm')+'.'),h('li',null,h('b',null,'Send the text.'),' It is written for you, and you tap Send.'),h('li',null,h('b',null,'Rose confirms.'),' She replies to lock in your appointment.'))),
        card));
    document.body.append(ov); document.documentElement.style.overflow='hidden'; document.addEventListener('keydown',key); drawCal(); drawTimes(); ov.querySelector('.ck-bk-back').focus({preventScroll:true}); };
  /* ---------- owner view (preview: saved on this device only) ---------- */
  const pad2=n=>String(n).padStart(2,'0'), dk=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()), pdk=k=>{ const a=k.split('-'); return new Date(+a[0],+a[1]-1,+a[2]); };
  const SKEY='ck-owner-preview-v1'; let S=null;
  const seedS=()=>{ const n=chiNow(), D=k=>dk(new Date(n.y,n.m,n.d+k)); return {v:1,
    hours:DAYS.map((_,i)=>{ const r=bwRange(C.hours[i]); return r?{o:r[0],c:r[1]}:null; }),
    appts:[{id:'a1',date:D(1),m:600,len:30,name:'Maria S.',phone:'5635550101',reading:'tarot',note:'First time',status:'booked'},{id:'a2',date:D(1),m:840,len:30,name:'James K.',phone:'5635550102',reading:'palm',note:'',status:'booked'},{id:'a3',date:D(2),m:660,len:60,name:'Linda T.',phone:'5635550103',reading:'medium',note:'',status:'booked'},{id:'a4',date:D(3),m:1050,len:30,name:'Chris R.',phone:'5635550104',reading:'crystal',note:'Asked about a job change',status:'pending'}],
    blocks:[{id:'b1',date:D(5),from:0,to:1440,label:'Day off'}]}; };
  const loadS=()=>{ if(S) return S; try{ S=JSON.parse(localStorage.getItem(SKEY)||'null'); }catch(_){ S=null; } if(!S||!Array.isArray(S.appts)) S=seedS(); return S; };
  const saveS=()=>{ try{ localStorage.setItem(SKEY,JSON.stringify(S)); }catch(_){ } };
  const uid=()=>'x'+Math.random().toString(36).slice(2,9);
  const hoursFor=d=>{ const o=loadS().hours[(d.getDay()+6)%7]; return o&&o.c>o.o?[o.o,o.c]:null; };
  const hit=(d,m,len,skip)=>{ const s=loadS(), k=dk(d); return s.appts.some(a=>a.id!==skip&&a.date===k&&m<a.m+a.len&&a.m<m+len)||s.blocks.some(b=>b.date===k&&m<b.to&&b.from<m+len); };
  const rdName=id=>{ const s=svc.find(x=>x.id===id); return s?s.n:'Other'; };
  const smsTo=(num,body)=>'sms:+1'+String(num).replace(/\D/g,'').slice(-10)+(/iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body);
  const LONG=d=>DAYS[(d.getDay()+6)%7]+', '+MON[d.getMonth()]+' '+d.getDate();
  const timeOpts=(sel,min,max)=>{ const a=[]; for(let m=min;m<=max;m+=30) a.push(h('option',{value:String(m),selected:m===sel?'':null},clk(m>=1440?0:m))); return a; };
  const openOwner=from=>{
    const prevFocus=from||document.activeElement; const n0=chiNow(), t0=new Date(n0.y,n0.m,n0.d);
    let authed=false, view='sched', day=new Date(t0), ed=null, delArm=false; const msgErr={t:''};
    const ov=h('div',{class:'ck ck-bk ck-ow',role:'dialog','aria-modal':'true','aria-label':'Owner view'}); const key=e=>{ if(e.key==='Escape') close(); };
    const close=()=>{ ov.remove(); document.removeEventListener('keydown',key); document.documentElement.style.overflow=''; if(prevFocus&&prevFocus.focus&&prevFocus.isConnected) prevFocus.focus({preventScroll:true}); };
    const top=right=>h('div',{class:'ck-bk-top'},h('div',{class:'ck-bk-in'},h('span',{class:'ck-bk-nm'},'Owner view'),h('div',{class:'ck-ow-r'},right,h('button',{type:'button',class:'ck-bk-back',onclick:close},'Close'))));
    function drawLogin(){ const u=h('input',{id:'ck-ow-u',type:'text',autocomplete:'username',placeholder:'Email or username'}), p=h('input',{id:'ck-ow-p',type:'password',autocomplete:'current-password',placeholder:'Password'});
      ov.replaceChildren(top(null),h('div',{class:'ck-bk-in ck-ow-login'},h('form',{class:'ck-bkcard',onsubmit:e=>{ e.preventDefault(); authed=true; draw(); }},
        h('h1',null,'Owner sign in'),h('p',{class:'ck-note'},'For the business owner only. Customers book on the website and never need an account.'),
        h('div',{class:'ck-bf'},h('label',{for:'ck-ow-u'},'Email or username'),u),h('div',{class:'ck-bf'},h('label',{for:'ck-ow-p'},'Password'),p),
        h('button',{type:'submit',class:'ck-btn pri ck-sub-btn'},'Sign in'),
        h('p',{class:'ck-fine'},'Preview only: nothing is checked here, so any entry opens the sample schedule. On the live site, only the owner’s approved email can sign in.')))); u.focus({preventScroll:true}); }
    const field=(l,el,id)=>h('div',{class:'ck-bf'},h('label',{for:id},l),el);
    function panel(){ if(!ed) return null; const s=loadS(); let a=ed.id?s.appts.find(x=>x.id===ed.id):null; if(ed.id&&!a){ ed=null; return null; }
      const isNew=!a; const d0=a?pdk(a.date):ed.date, m0=a?a.m:ed.m;
      const nm=h('input',{id:'ck-ow-nm',type:'text',maxlength:'80',value:a?a.name:'',placeholder:'Caller name'}), ph=h('input',{id:'ck-ow-ph',type:'tel',inputmode:'tel',maxlength:'20',value:a?a.phone:'',placeholder:'Phone number'}),
        rs=h('select',{id:'ck-ow-rd'},svc.map(x=>h('option',{value:x.id,selected:a&&a.reading===x.id?'':null},x.n)),h('option',{value:'other',selected:a&&a.reading==='other'?'':null},'Other')),
        ln=h('select',{id:'ck-ow-ln'},[30,60,90,120].map(v=>h('option',{value:String(v),selected:(a?a.len:30)===v?'':null},v+' minutes'))),
        dt=h('input',{id:'ck-ow-dt',type:'date',value:dk(d0)}), tm=h('select',{id:'ck-ow-tm'},timeOpts(m0,0,1410)), nt=h('textarea',{id:'ck-ow-nt',rows:'2',maxlength:'240',placeholder:'Notes (optional)'},a?a.note:'');
      const err=h('p',{class:'ck-err',role:'alert'});
      const save=e=>{ e.preventDefault(); err.textContent=''; const name_=nm.value.trim(), p10=ph.value.replace(/\D/g,'').slice(-10); if(!name_){ err.textContent='Please add a name.'; nm.focus(); return; } if(ph.value.trim()&&p10.length!==10){ err.textContent='Phone numbers need 10 digits, or leave it blank.'; ph.focus(); return; }
        const d=pdk(dt.value||dk(d0)), m=+tm.value, len=+ln.value; if(!dt.value){ err.textContent='Pick a date.'; return; } if(hit(d,m,len,a&&a.id)){ err.textContent='That overlaps another appointment or a blocked time.'; return; }
        const rec={id:a?a.id:uid(),date:dk(d),m,len,name:name_,phone:p10,reading:rs.value,note:nt.value.trim(),status:a?a.status:'booked'}; if(a) s.appts[s.appts.indexOf(a)]=rec; else s.appts.push(rec); saveS(); day=d; ed=null; delArm=false; draw(); };
      const arm=h('button',{type:'button',class:'ck-ow-del',onclick:e=>{ if(!delArm){ delArm=true; e.currentTarget.textContent='Tap again to cancel this appointment'; return; } s.appts=s.appts.filter(x=>x.id!==a.id); saveS(); ed=null; delArm=false; draw(); }},'Cancel appointment');
      const blk=h('button',{type:'button',class:'ck-btn gh sm',onclick:()=>{ if(hit(d0,m0,30)){ err.textContent='That time is already taken.'; return; } s.blocks.push({id:uid(),date:dk(d0),from:m0,to:m0+30,label:'Blocked'}); saveS(); ed=null; draw(); }},'Block this time instead');
      return h('form',{class:'ck-ow-panel',onsubmit:save,novalidate:''},h('h3',null,isNew?'Add an appointment':'Edit appointment'),
        h('div',{class:'ck-ow-g2'},field('Name',nm,'ck-ow-nm'),field('Phone',ph,'ck-ow-ph')),field('Reading',rs,'ck-ow-rd'),
        h('div',{class:'ck-ow-g3'},field('Date',dt,'ck-ow-dt'),field('Time',tm,'ck-ow-tm'),field('Length',ln,'ck-ow-ln')),field('Notes',nt,'ck-ow-nt'),err,
        h('div',{class:'ck-cta'},h('button',{type:'submit',class:'ck-btn pri sm'},'Save'),h('button',{type:'button',class:'ck-btn gh sm',onclick:()=>{ ed=null; delArm=false; draw(); }},'Close'),isNew?blk:null),a?arm:null); }
    function schedView(){ const s=loadS(), ws=new Date(day.getFullYear(),day.getMonth(),day.getDate()-((day.getDay()+6)%7)), k=dk(day), hrs=hoursFor(day);
      const strip=h('div',{class:'ck-ow-week'},Array.from({length:7},(_,i)=>{ const d=new Date(ws.getFullYear(),ws.getMonth(),ws.getDate()+i), c=s.appts.filter(a=>a.date===dk(d)).length; return h('button',{type:'button',class:'ck-ow-wd'+(dk(d)===k?' on':'')+(dk(d)===dk(t0)?' today':''),'aria-pressed':dk(d)===k?'true':'false',onclick:()=>{ day=d; ed=null; draw(); }},h('span',null,DAYS[i].slice(0,3)),h('b',null,String(d.getDate())),h('i',null,c?c+(c===1?' appt':' appts'):'')); }));
      const nav=h('div',{class:'ck-ow-nav'},h('button',{type:'button',class:'ck-nb','aria-label':'Previous week',onclick:()=>{ day=new Date(day.getFullYear(),day.getMonth(),day.getDate()-7); ed=null; draw(); }},'‹'),h('button',{type:'button',class:'ck-btn gh sm',onclick:()=>{ day=new Date(t0); ed=null; draw(); }},'Today'),
        h('input',{type:'date','aria-label':'Jump to a date',value:k,onchange:e=>{ if(e.target.value){ day=pdk(e.target.value); ed=null; draw(); } }}),h('button',{type:'button',class:'ck-nb','aria-label':'Next week',onclick:()=>{ day=new Date(day.getFullYear(),day.getMonth(),day.getDate()+7); ed=null; draw(); }},'›'));
      const rows=[]; const dayBlocks=s.blocks.filter(b=>b.date===k), allDay=dayBlocks.find(b=>b.from<=0&&b.to>=1440);
      if(allDay) rows.push(h('div',{class:'ck-ow-off'},h('b',null,allDay.label||'Day off'),h('span',null,'No online bookings this day.'),h('button',{type:'button',class:'ck-btn gh sm',onclick:()=>{ s.blocks=s.blocks.filter(b=>b!==allDay&&b.id!==allDay.id); saveS(); draw(); }},'Open this day')));
      else if(!hrs) rows.push(h('div',{class:'ck-ow-off'},h('b',null,'Closed'),h('span',null,'This day is not offered. Change it under Hours and days off.')));
      const inR=a=>hrs&&a.m>=hrs[0]&&a.m<hrs[1];
      if(!allDay&&hrs){ for(let m=hrs[0];m<hrs[1];m+=30){ const a=s.appts.find(x=>x.date===k&&x.m===m), cov=s.appts.find(x=>x.date===k&&x.m<m&&m<x.m+x.len), b=dayBlocks.find(x=>m<x.to&&x.from<=m);
        if(a) rows.push(h('button',{type:'button',class:'ck-ow-row appt'+(a.status==='pending'?' pend':''),style:'--n:'+Math.max(1,a.len/30),onclick:()=>{ ed={id:a.id}; delArm=false; draw(); }},h('span',{class:'t'},clk(m)),h('span',{class:'c'},h('b',null,a.name),a.status==='pending'?h('em',null,'Pending'):null,h('small',null,rdName(a.reading)+' · '+a.len+' min'+(a.phone?' · ('+a.phone.slice(0,3)+') '+a.phone.slice(3,6)+'-'+a.phone.slice(6):'')+(a.note?' · '+a.note:'')))));
        else if(cov) continue;
        else if(b) rows.push(h('div',{class:'ck-ow-row blk'},h('span',{class:'t'},clk(m)),h('span',{class:'c'},h('b',null,b.label||'Blocked')),h('button',{type:'button',class:'ck-ow-x','aria-label':'Unblock '+clk(m),onclick:()=>{ s.blocks=s.blocks.filter(x=>x.id!==b.id); saveS(); draw(); }},'Unblock')));
        else rows.push(h('button',{type:'button',class:'ck-ow-row open',onclick:()=>{ ed={date:day,m}; draw(); }},h('span',{class:'t'},clk(m)),h('span',{class:'c'},h('small',null,'Open. Tap to add an appointment')))); } }
      const out=s.appts.filter(a=>a.date===k&&!inR(a)); if(out.length) rows.push(h('p',{class:'ck-note'},'Outside the hours you offer:'),out.map(a=>h('button',{type:'button',class:'ck-ow-row appt',onclick:()=>{ ed={id:a.id}; draw(); }},h('span',{class:'t'},clk(a.m)),h('span',{class:'c'},h('b',null,a.name),h('small',null,rdName(a.reading))))));
      return h('div',null,nav,strip,h('div',{class:'ck-ow-dayh'},h('h2',null,LONG(day)),h('button',{type:'button',class:'ck-btn pri sm',onclick:()=>{ const f=hrs?hrs[0]:540; let m=f; while(hrs&&m<hrs[1]&&hit(day,m,30)) m+=30; ed={date:day,m:hrs&&m<hrs[1]?m:f}; draw(); }},'Add appointment')),panel(),h('div',{class:'ck-ow-rows'},rows)); }
    function reqView(){ const s=loadS(), list=s.appts.filter(a=>a.status==='pending').sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.m-b.m);
      return h('div',null,h('h2',null,'Requests to confirm'),h('p',{class:'ck-note'},'Online requests wait here and hold their time until you confirm or decline.'),
        list.length?list.map(a=>{ const d=pdk(a.date), msg='Hi '+a.name.split(' ')[0]+', this is Rose at Psychic Chakra Center. You are confirmed for a '+rdName(a.reading)+' on '+LONG(d)+' at '+clk(a.m)+'. See you then!';
          return h('div',{class:'ck-ow-req'},h('div',null,h('b',null,a.name),h('p',null,rdName(a.reading)+' · '+LONG(d)+' at '+clk(a.m)),a.phone?h('p',null,'('+a.phone.slice(0,3)+') '+a.phone.slice(3,6)+'-'+a.phone.slice(6)):null,a.note?h('p',{class:'ck-note'},a.note):null),
            h('div',{class:'ck-cta'},h('button',{type:'button',class:'ck-btn pri sm',onclick:()=>{ a.status='booked'; saveS(); draw(); }},'Confirm'),a.phone?h('a',{class:'ck-btn gh sm',href:smsTo(a.phone,msg)},'Text them'):null,h('button',{type:'button',class:'ck-btn gh sm',onclick:()=>{ s.appts=s.appts.filter(x=>x.id!==a.id); saveS(); draw(); }},'Decline'))); }):h('p',{class:'ck-te'},'No requests waiting.')); }
    function setView(){ const s=loadS(); const bd=h('input',{type:'date',id:'ck-ow-bd','aria-label':'Date to block'}), bl=h('input',{type:'text',id:'ck-ow-bl',maxlength:'40',placeholder:'Reason (optional)'}), bf=h('select',{id:'ck-ow-bf'},timeOpts(540,0,1410)), bt=h('select',{id:'ck-ow-bt'},timeOpts(1260,30,1440)), tw=h('div',{class:'ck-ow-g2',hidden:''}), ba=h('input',{type:'checkbox',id:'ck-ow-ba',checked:'',onchange:e=>{ tw.hidden=e.target.checked; }}), be=h('p',{class:'ck-err',role:'alert'});
      const bk=s.blocks.slice().sort((a,b)=>a.date<b.date?-1:1);
      return h('div',null,h('h2',null,'Hours and days off'),h('p',{class:'ck-note'},'These are the times offered on the website booking calendar. The hours shown on the page itself are changed through Riverbend.'),
        h('div',{class:'ck-ow-hrs'},DAYS.map((dn,i)=>{ const o=s.hours[i]; const on=h('input',{type:'checkbox','aria-label':dn+' open',checked:o?'':null,onchange:e=>{ s.hours[i]=e.target.checked?{o:540,c:1260}:null; saveS(); draw(); }});
          return h('div',{class:'ck-ow-hr'},h('label',{class:'ck-ow-dn'},on,dn),o?[h('select',{'aria-label':dn+' opens',onchange:e=>{ o.o=+e.target.value; if(o.c<=o.o) o.c=Math.min(1440,o.o+30); saveS(); draw(); }},timeOpts(o.o,0,1380)),h('span',null,'to'),h('select',{'aria-label':dn+' closes',onchange:e=>{ o.c=+e.target.value; saveS(); }},timeOpts(o.c,o.o+30,1440))]:h('span',{class:'ck-note'},'Closed')); })),
        h('h3',null,'Block a day or a time'),h('div',{class:'ck-ow-g2'},field('Date',bd,'ck-ow-bd'),field('Reason',bl,'ck-ow-bl')),
        h('label',{class:'ck-ow-all'},ba,'All day'),
        (tw.append(field('From',bf,'ck-ow-bf'),field('To',bt,'ck-ow-bt')),tw),be,
        h('button',{type:'button',class:'ck-btn pri sm',onclick:()=>{ be.textContent=''; if(!bd.value){ be.textContent='Pick a date.'; return; } const all=ba.checked, f=all?0:+bf.value, t=all?1440:+bt.value; if(t<=f){ be.textContent='The end time must be after the start.'; return; } s.blocks.push({id:uid(),date:bd.value,from:f,to:t,label:bl.value.trim()||(all?'Day off':'Blocked')}); saveS(); draw(); }},'Block it'),
        bk.length?h('div',{class:'ck-ow-bks'},bk.map(b=>h('div',{class:'ck-ow-bk'},h('span',null,LONG(pdk(b.date))+' · '+(b.from<=0&&b.to>=1440?'all day':clk(b.from)+' to '+clk(b.to%1440===0?1440:b.to))+(b.label?' · '+b.label:'')),h('button',{type:'button',class:'ck-ow-x',onclick:()=>{ s.blocks=s.blocks.filter(x=>x.id!==b.id); saveS(); draw(); }},'Remove')))):null,
        h('button',{type:'button',class:'ck-ow-del',onclick:e=>{ if(e.currentTarget.dataset.a!=='1'){ e.currentTarget.dataset.a='1'; e.currentTarget.textContent='Tap again to reset the sample data'; return; } S=seedS(); saveS(); draw(); }},'Reset sample data')); }
    function draw(){ if(!authed){ drawLogin(); return; } const s=loadS(), np=s.appts.filter(a=>a.status==='pending').length;
      const tab=(k,l)=>h('button',{type:'button',role:'tab','aria-selected':view===k?'true':'false',class:'ck-ow-tab',onclick:()=>{ view=k; ed=null; draw(); }},l);
      ov.replaceChildren(top(h('button',{type:'button',class:'ck-bk-back',onclick:()=>{ authed=false; draw(); }},'Sign out')),
        h('div',{class:'ck-bk-in ck-ow-in'},h('p',{class:'ck-ow-pv'},'Preview with sample appointments. Changes are saved on this device only, and the website booking calendar uses them.'),
          h('div',{class:'ck-ow-tabs',role:'tablist'},tab('sched','Schedule'),tab('req','Requests'+(np?' ('+np+')':'')),tab('set','Hours and days off')),
          view==='sched'?schedView():view==='req'?reqView():setView())); ov.scrollTop=0; }
    document.body.append(ov); document.documentElement.style.overflow='hidden'; document.addEventListener('keydown',key); draw(); };
  /* ---------- faq: card grid ---------- */
  const secFaq=h('section',{class:'ck-sec',id:'ck-faq','aria-labelledby':'ck-h-faq'},h('div',{class:'ck-wrap'},
    h('div',{class:'ck-center'},h('p',{class:'ck-kick'},'Questions'),h('h2',{id:'ck-h-faq',class:'rv'},'Good to know ',h('em',null,'before you visit.'))),
    h('div',{class:'ck-faq'},faq.map(q=>h('details',{class:'ck-q ck-glass'},h('summary',null,q[0]),h('p',null,q[1]))))));
  /* ---------- contact band + footer ---------- */
  const today=todayIx();
  const phoneBadge=()=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 200 200'); s.setAttribute('class','ck-starsvg'); s.setAttribute('aria-hidden','true');
    const pts=[]; for(let i=0;i<16;i++){ const r=i%2?74:98, a=Math.PI*i/8-Math.PI/2; pts.push((100+r*Math.cos(a)).toFixed(1)+','+(100+r*Math.sin(a)).toFixed(1)); } s.innerHTML='<polygon points="'+pts.join(' ')+'" fill="#7A45B8"/>'; return s; };
  const secVisit=h('section',{class:'ck-sec ck-contact',id:'ck-visit','aria-labelledby':'ck-h-visit'},h('div',{class:'ck-wrap'},
    h('div',{class:'ck-center'},h('h2',{id:'ck-h-visit',class:'rv'},'Call us for booking and appointments'),h('p',{class:'ck-sub2 rv'},'Open every day, '+(C.hours[0]||'9am - 9pm'))),
    h('div',{class:'ck-ctgrid rv'},
      h('address',{class:'ck-ctl1'},h('b',null,'Visit us at'),h('span',null,C.addr),h('span',null,C.city+' 52001'),C.maps?h('a',{href:C.maps,target:'_blank',rel:'noopener'},'Get directions'):null),
      h('div',{class:'ck-badge'},phoneBadge(),h('div',{class:'ck-badget'},h('small',null,'Call or text Rose'),C.tel?h('a',{href:C.tel},C.phoneTxt):h('span',null,C.phoneTxt))),
      h('div',{class:'ck-ctl1'},h('b',null,'Hours'),h('span',null,'Every day'),h('span',null,C.hours[today]||C.hours[0]||'9am - 9pm'),C.email?h('a',{href:'mailto:'+C.email},C.email):null)),
    h('div',{class:'ck-cta c'},h('a',{class:'ck-btn pri',href:'#ck-read',onclick:go('ck-read')},'Book a reading'))));
  const foot=h('footer',{class:'ck-foot'},h('div',{class:'ck-wrap ck-foot-g'},
    h('nav',{class:'ck-fl','aria-label':'Footer'},links.map(l=>h('a',{href:'#'+l[0],onclick:go(l[0])},l[1])),h('a',{href:'#ck-faq',onclick:go('ck-faq')},'Questions')),
    h('div',{class:'ck-fc'},mark(),h('b',null,name),h('div',{class:'ck-soc'},[C.ig?h('a',{href:C.ig,target:'_blank',rel:'noopener'},'Instagram'):null,x.tiktok?h('a',{href:x.tiktok,target:'_blank',rel:'noopener'},'TikTok'):null])),
    h('div',{class:'ck-fr'},h('span',null,addrTxt),h('span',null,C.phoneTxt),C.email?h('a',{href:'mailto:'+C.email},C.email):null)),
    h('div',{class:'ck-wrap'},h('small',null,'Psychic readings and energy healing are for spiritual guidance and personal reflection, not medical, legal or financial advice.')));
  return h('div',{class:'ck'},nav,h('main',null,hero,secAbout,secRead,secTesti,secQuiz,secCh,secFaq,secVisit),foot);
}
/* ===== Kalmes Restaurant & Catering: small-town family restaurant, Luxembourg heritage ===== */
const KL_IC={breakfast:'<path d="M4 9h12v5a5 5 0 01-5 5H9a5 5 0 01-5-5V9z"/><path d="M16 10h2a2 2 0 010 4h-2"/><path d="M8 3v3M12 3v3"/>',lunch:'<path d="M4 11a8 8 0 0116 0z"/><path d="M3 15h18"/><path d="M5 15c0 3 2 4 4 4h6c2 0 4-1 4-4"/>',dinner:'<path d="M6 3v7a2 2 0 002 2v9M10 3v7a2 2 0 01-2 2M16 3c-2 2-3 5-3 8h3v10"/>',specials:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',catering:'<path d="M5 17a7 7 0 0114 0"/><path d="M3 20h18M4 17h16"/><path d="M12 10V8M10.5 8h3"/>',kids:'<circle cx="12" cy="12" r="9"/><path d="M8 14c1 2 2.5 3 4 3s3-1 4-3M9 9.5v.5M15 9.5v.5"/>',dessert:'<path d="M7 11l5 10 5-10z"/><path d="M7 11a5 5 0 1110 0"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
const KL_SPEC=[["Tuesday", "Broasted chicken, 4 pieces, with mashed potatoes and gravy: $15.99"], ["Wednesday", "Ribeye, 8 oz.: $23.99"], ["Thursday", "Ham steak, or hamburger steak and onions: $19.99"], ["Friday", "Prime rib, small $28.99 or large $30.99. Catfish $18.99. Cod $18.99."], ["Saturday", "Prime rib, small or large. BBQ ribs: $24.99"], ["Sunday", "The buffet, from 4:30pm to close: $16.99"]];
const KL_MENU={"breakfast": [["Breakfast", [["Breakfast #1", "", "One egg and toast"], ["Breakfast #2", "", "Two eggs and toast"], ["Breakfast #3", "", "One egg and toast, plus your choice of bacon, ham or homemade sausage"], ["Breakfast #4", "", "Two eggs and toast, plus your choice of bacon, ham or homemade sausage"], ["Breakfast #5", "", "Pancakes, plus your choice of bacon, ham or homemade sausage"], ["Breakfast #6", "", "French toast, plus your choice of bacon, ham or homemade sausage"], ["Breakfast #7", "", "Two eggs, pancakes and hash browns, plus your choice of bacon, ham or homemade sausage. Toast is optional."], ["Breakfast #8", "", "Cheese omelet and toast"], ["Breakfast #9", "", "Ham and cheese omelet, served with toast"], ["Breakfast #10", "", "Steak and eggs, with toast"], ["Breakfast #11", "", "Denver omelet with peppers, onions, cheese and ham, plus toast"], ["Breakfast #12", "", "Two eggs, hash browns and toast, plus your choice of bacon, ham or homemade sausage"]], "Breakfast prices are not yet available."], ["Beverages", [["Coffee, regular or decaf", "", ""]], ""]], "meals": [["Appetizers", [["Breaded Mushrooms", "7.99", ""], ["Buffalo Wings, boneless", "9.99", ""], ["Buffalo Wings, bone-in", "11.99", ""], ["Cheese Curds, small", "6.99", ""], ["Cheese Curds, large", "7.99", ""], ["Chicken Livers", "8.99", ""], ["Cauliflower", "7.99", ""], ["Jalapeno Poppers", "7.99", ""], ["Mini Tacos", "7.99", ""], ["Mozzarella Sticks", "7.99", ""], ["Munchies Combo", "11.99", "Cauliflower, breaded mushrooms, cheese curds, jalapeno poppers and onion rings"], ["Onion Rings, small", "6.99", ""], ["Onion Rings, large", "7.99", ""], ["Soft Pretzel", "3.99", ""]], "Add ranch, Franks hot sauce, sweet chili or salsa for .50 each."], ["Classic Luxembourg", [["Pork Sausage Sandwich", "6.99", "Add mushroom and swiss for 1.00"], ["Wiener Schnitzel Veal", "21.99", "Hand-cut and rolled in cracker-meal breading"], ["Homemade Noodles", "4.49", ""], ["Lux Ground Steak", "21.99", "Served with mushroom sauce"]], "Dinners come with the salad bar and a choice of potato."], ["Steaks", [["Filet Mignon, 8 oz.", "31.99", ""], ["Hamburger Steak, 12 oz.", "20.99", ""], ["Iowa Bison Steak, 12 oz.", "27.99", ""], ["Prime Rib or Steak Sandwich", "21.99", ""], ["Ribeye, 10 oz.", "28.99", ""], ["Ribeye, 14 oz.", "30.99", ""], ["Top Sirloin, 10 oz.", "25.99", ""]], "Served with the salad bar and a choice of potato. Add sauteed onions .79 or mushrooms .99."], ["Pork and Poultry", [["BBQ Ribs", "25.99", ""], ["Chicken Cordon Bleu", "20.99", ""], ["Chicken Livers", "18.99", ""], ["Chicken Monterrey", "19.99", ""], ["Chicken Planks", "19.99", ""], ["Ham Steak", "20.99", ""], ["Helen’s Chicken, quarter", "14.99", "All white meat adds .59"], ["Helen’s Chicken, half", "16.99", "All white meat adds .89"], ["Additional chicken breast", "3.49", ""], ["Pork Chops", "20.99", ""]], "Served with the salad bar and a choice of potato."], ["Plate Mates", [["Chicken & Ribeye", "31.99", ""], ["Chicken & Shrimp", "25.99", ""], ["Ribs & Chicken", "", ""], ["Ribs & Ribeye", "32.99", ""], ["Ribs & Shrimp", "31.99", ""], ["Steak & Shrimp", "32.99", ""]], "Two favorites on one plate. Served with the salad bar and a choice of potato."], ["Seaworthy", [["Bite Size Shrimp", "17.99", ""], ["Boiled or Grilled Shrimp", "20.99", ""], ["Breaded Shrimp", "20.99", ""], ["Catfish", "19.99", ""], ["Cod", "19.99", ""], ["Scallops", "26.99", ""], ["Seafood Platter", "29.99", ""]], "Served with the salad bar and a choice of potato."], ["Sandwiches", [["Bacon Cheeseburger", "7.99", ""], ["Bison Burger, 1/4 lb", "6.99", ""], ["Bison Burger, 1/2 lb", "9.99", ""], ["BLT", "6.99", ""], ["Chicken Breast", "5.99", "Add swiss and bacon for 1.49"], ["Chicken Club", "7.99", ""], ["Egg Sandwich", "3.99", ""], ["Fish Sandwich", "6.99", ""], ["Grilled Cheese", "3.99", ""], ["Ham Sandwich", "4.99", ""], ["Hamburger", "5.99", ""], ["Hot Dog", "2.99", ""], ["Jalapeno Burger", "7.99", ""], ["Mushroom & Swiss Burger", "7.99", ""], ["Olive Burger", "7.99", ""], ["Patty Melt", "7.99", ""], ["Pizza Burger", "5.99", ""], ["Pork Sausage Patty", "6.99", "Add mushroom and swiss for 1.00"], ["Pork Tenderloin", "7.99", ""], ["Prime Rib Sandwich", "12.99", "Add mushroom and swiss for 1.00"], ["Reuben", "8.99", ""], ["Ribeye Steak Sandwich", "12.99", ""], ["Soft Shell Taco", "4.99", ""], ["Windy Whopper, 1/4 lb", "7.99", ""], ["Windy Whopper, 1/2 lb", "8.99", ""]], "Make it a basket with coleslaw and fries for 3.99. Add the salad bar for 6.99. Lettuce or tomato .50 each. Cheese: American, swiss or pepper jack."], ["Pizza", [["Single Topping, 9 in.", "11.99", "Choice of Italian sausage, ham, pepperoni, hamburger or cheese"], ["Single Topping, 12 in.", "15.99", ""], ["Specialty, 9 in.", "13.99", "Ham & Sauerkraut (a Luxembourg tradition), Taco (taco meat, lettuce, tomato and cheese topped with nacho chips) or House Special (sausage, pepperoni, green peppers, onions, mushrooms and green olives)"], ["Specialty, 12 in.", "18.99", ""]], ""], ["Soup and Salad", [["Chef’s Salad", "10.99", ""], ["Chicken Salad", "10.99", ""], ["Salad Bar", "12.99", ""], ["Side Salad", "3.99", ""], ["Soup of the Day, cup", "2.99", ""], ["Soup of the Day, bowl", "3.99", ""], ["Taco Salad", "10.99", ""]], "Dressings: bleu cheese, 1000 Island, ranch and western."], ["Sides", [["American Fries", "3.59", ""], ["Baked Potato", "3.99", ""], ["Broasted Potatoes", "3.99", ""], ["Cheese Fries", "4.49", ""], ["Criss-Cross Fries", "3.99", ""], ["French Fries, small", "3.49", ""], ["French Fries, large", "4.49", ""], ["Homemade Fries", "3.59", ""], ["Hash Browns", "3.59", "Add cheese for .50"], ["Homemade Noodles", "4.49", ""], ["Tater Tots", "3.99", ""]], ""]], "kids": [["Kids menu", [["Ribeye or Prime Rib", "22.99", "Includes the salad bar"], ["Salad Bar only", "7.99", ""], ["Chicken Strips (2)", "5.99", ""], ["Fish (1 piece)", "6.99", ""], ["Fish Sandwich", "6.99", ""], ["Grilled Cheese", "5.99", ""], ["Ham Sandwich", "5.99", ""], ["Hamburger", "5.99", ""], ["Hot Dog", "4.99", ""], ["Pizza Burger", "6.99", ""]], "Chicken strips, fish, sandwiches and burgers come with fries, mac-n-cheese or applesauce, and a treat. Add the salad bar to any kids meal for 3.99."]], "togo": [["Chicken to go", [["1 Breast", "3.49", ""], ["4 pieces", "7.99", ""], ["8 pieces", "13.99", ""], ["12 pieces", "20.99", ""], ["16 pieces", "27.99", ""], ["20 pieces", "34.99", ""], ["The Real Deal", "47.99", "20 pieces, a bucket of fries, a side of onion rings and a quart of salad"], ["Bucket of Fries", "", ""], ["Bucket of Onion Rings", "", ""]], "Helen’s broasted chicken, ready to take home. Call ahead at (563) 773-2480."]], "dessert": [["Treats and dessert", [["Ice Cream Cone, small", "2.50", ""], ["Ice Cream Cone, large", "3.50", ""], ["Sundae, small", "2.50", ""], ["Sundae, large", "3.50", ""], ["Malts", "4.00", ""], ["Chocolate Bundt Cake", "5.99", ""], ["Ice Cream Drinks", "", "Choose a pink squirrel or a grasshopper"]], ""]]};
const KL_PH=[['The kitchen crew at Kalmes'],['Grilling burgers, brats and chicken outdoors'],['The salad bar'],['The salad bar with soups'],['Fish and fries with tartar sauce and lemon'],['Prime rib with homemade noodles'],['Shrimp with drawn butter and a baked potato'],['A cheeseburger with homemade noodles'],['A beef sandwich with au jus, fries and coleslaw'],['A bacon cheeseburger with fries and coleslaw']];
const KL_FB='https://www.facebook.com/p/Kalmes-Restaurant-Bar-Catering-100063557351892/';
const KL_CAT=[['Pick Two Meats','Chicken, chicken breast with white Jardine sauce, roast beef, roast pork, turkey or ham. With hot vegetable, potatoes, gravy, coleslaw, buttered dinner roll, coffee and milk.'],['Swiss Steak and Ham','With hot vegetable, potatoes, gravy, coleslaw, buttered dinner roll, coffee and milk.'],['Sandwiches, Choose Two','Turkey and dressing, ham, hot beef, roast pork, brats, hamburger, chicken breast or hot dogs. With relishes, chips, potato salad, baked beans and coffee.'],['12 oz. Prime Rib or Ribeye','With baked potato (butter and sour cream), hot vegetable, coleslaw and buttered dinner roll.'],['Stuffed Pork Chop','With hot vegetable, potatoes, coleslaw, buttered dinner roll, coffee and milk.']];
const KL_STORY=[['Early 1850s','Peter Kalmes starts a bar in St. Donatus, a Luxembourg village, first across the street.'],['1933','Theodore and Stella Kalmes buy the property and build a small bar and gas station.'],['1942','A grocery store and living quarters are added.'],['1956','Windy and Helen Kalmes buy the business.'],['1982','A dining room opens.'],['1988','The restaurant is remodeled.'],['1995','The Luxembourg Dining Room is added and the original dining room is expanded. Both rooms display vintage photos of Luxembourg and local families of Luxembourg origin.']];
function klSeo(C,faq,cityShort){
  const name=C.name||'Kalmes Restaurant & Catering';
  const title=name+' | St. Donatus, Iowa | Family Restaurant, Catering and Banquet Room';
  const desc=name+' serves breakfast, lunch and dinner with daily specials, steaks, broasted chicken and fish at 100 Main Street in St. Donatus, Iowa. Catering for groups of any size and a banquet room for up to 80. Family owned for more than 160 years. Call '+C.phoneTxt+'.';
  document.title=title;
  const meta=(a,k,v)=>{ let m=document.head.querySelector('meta['+a+'="'+k+'"]'); if(!m){ m=document.createElement('meta'); m.setAttribute(a,k); document.head.append(m); } m.setAttribute('content',v); };
  meta('name','description',desc); meta('property','og:title',title); meta('property','og:description',desc); meta('property','og:type','restaurant'); meta('property','og:site_name',name); meta('property','og:locale','en_US');
  meta('name','twitter:card','summary'); meta('name','twitter:title',title); meta('name','twitter:description',desc); meta('name','geo.region','US-IA'); meta('name','geo.placename','St. Donatus');
  const url=location.origin+location.pathname+location.search.replace(/&?v=[^&]*/,'').replace(/^\?&/,'?');
  let can=document.head.querySelector('link[rel=canonical]'); if(!can){ can=document.createElement('link'); can.rel='canonical'; document.head.append(can); } can.href=url; meta('property','og:url',url);
  const hrs=[]; C.hours.forEach((t,i)=>{ const r=bwRange(t); if(r) hrs.push({'@type':'OpeningHoursSpecification',dayOfWeek:DAYS[i],opens:String(Math.floor(r[0]/60)).padStart(2,'0')+':'+String(r[0]%60).padStart(2,'0'),closes:String(Math.floor(r[1]/60)).padStart(2,'0')+':'+String(r[1]%60).padStart(2,'0')}); });
  const sections=[].concat(KL_MENU.breakfast.slice(0,1),KL_MENU.meals,KL_MENU.kids,KL_MENU.togo,KL_MENU.dessert).map(g=>[g[0],g[1]]);
  const biz={'@type':['Restaurant','CateringService'],'@id':url+'#business',name,description:desc,url,telephone:C.tel?C.tel.replace('tel:',''):undefined,
    address:{'@type':'PostalAddress',streetAddress:C.addr,addressLocality:'St. Donatus',addressRegion:'IA',postalCode:String(C.x.zip||'52071'),addressCountry:'US'},
    servesCuisine:['American','Luxembourgish','Steakhouse'],sameAs:[KL_FB],acceptsReservations:'True',areaServed:[{'@type':'City',name:'St. Donatus, Iowa'},{'@type':'AdministrativeArea',name:'Jackson County, Iowa'}],
    openingHoursSpecification:hrs.length?hrs:undefined,
    hasMenu:{'@type':'Menu',name:'Menu',hasMenuSection:sections.map(s=>({'@type':'MenuSection',name:s[0],hasMenuItem:s[1].map(n=>{ const o={'@type':'MenuItem',name:n[0]}; if(n[2]) o.description=n[2]; if(n[1]) o.offers={'@type':'Offer',price:n[1],priceCurrency:'USD'}; return o; })}))},
    makesOffer:[{'@type':'Offer',itemOffered:{'@type':'Service',name:'Catering',description:'Catering for groups of 1 to 200 or more, in five menus.'}},{'@type':'Offer',itemOffered:{'@type':'Service',name:'Banquet room',description:'An upstairs banquet room for up to 80 guests with buffet-style service.'}}]};
  const ld={'@context':'https://schema.org','@graph':[biz,{'@type':'FAQPage',mainEntity:faq.map(q=>({'@type':'Question',name:q[0],acceptedAnswer:{'@type':'Answer',text:q[1]}}))},{'@type':'WebSite',name,url}]};
  let s=document.getElementById('kl-ld'); if(!s){ s=document.createElement('script'); s.type='application/ld+json'; s.id='kl-ld'; document.head.append(s); } s.textContent=JSON.stringify(ld);
}
function kalmes(C){
  const name=C.name||'Kalmes Restaurant & Catering', x=C.x, RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cityShort='St. Donatus', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const HEARTH=((x&&x.hearth)||new URLSearchParams(location.search).get('hearth')||'').replace(/\/$/,'');
  if(HEARTH&&!document.getElementById('hearth-embed')){ const s=document.createElement('script'); s.id='hearth-embed'; s.src=HEARTH+'/sdk/embed.js'; s.defer=true; document.head.appendChild(s); }
  const svg=(k,n,cls)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg','svg'); e.setAttribute('viewBox','0 0 24 24'); e.setAttribute('width',n||18); e.setAttribute('height',n||18); e.setAttribute('fill','none'); e.setAttribute('stroke','currentColor'); e.setAttribute('stroke-width','1.8'); e.setAttribute('stroke-linecap','round'); e.setAttribute('stroke-linejoin','round'); e.setAttribute('aria-hidden','true'); if(cls) e.setAttribute('class',cls); e.innerHTML=KL_IC[k]; return e; };
  const go=id=>{ const t=document.getElementById(id); if(t) window.scrollTo({top:t.getBoundingClientRect().top+scrollY-84,behavior:RM?'auto':'smooth'}); };
  const nav_=id=>e=>{ e.preventDefault(); go(id); };
  const st=bwStatus(C), ti=todayIx();
  const faq=[
    ['Where is Kalmes Restaurant & Catering?',name+' is at '+addrTxt+' 52071, in the village of St. Donatus in Jackson County, Iowa.'],
    ['What are your hours?','We are open Tuesday through Thursday 10am to 8:30pm, Friday 10am to 9pm, Saturday 7:30am to 9pm and Sunday 7:30am to 7:30pm. We are closed Mondays and the first Sunday of the month.'],
    ['What are your daily specials?','Tuesday is broasted chicken, Wednesday is an 8 oz. ribeye, Thursday is ham steak or hamburger steak and onions, Friday is prime rib, catfish or cod, Saturday is prime rib or BBQ ribs, and Sunday is a buffet from 4:30pm to close. Specials come with the salad bar.'],
    ['Do you offer catering?','Yes. Our catering department serves groups of 1 to 50, 50 to 100, 100 to 200 and more than 200 people, with five menus including pick two meats, swiss steak and ham, sandwiches, prime rib or ribeye and stuffed pork chops. Call '+C.phoneTxt+' to plan your event.'],
    ['Do you have a banquet room?','Yes. Our upstairs banquet room is comfortable for up to 80 guests, with buffet-style service and ramp access. Groups under 30 can order from a limited menu. Call '+C.phoneTxt+' to request it.'],
    ['Do you serve breakfast?','Yes. We serve breakfast, lunch and dinner. Sunday and Saturday service starts at 7:30am.'],
    ['Is there a kids menu?','Yes. The kids menu has chicken strips, fish, a fish sandwich, grilled cheese, a ham sandwich, a hamburger, a hot dog, a pizza burger, ribeye or prime rib and a kids salad bar.'],
    ['Can I make a reservation?','Yes. Call '+C.phoneTxt+' to reserve a table.'],
    ['Do you sell chicken to go?','Yes. Helen’s broasted chicken is sold by the piece or in 4, 8, 12, 16 and 20 piece orders to take home.'],
    ['Do you have gift certificates?','Yes. Ask about gift certificates when you call or stop in.']];
  klSeo(C,faq,cityShort);
  const call=(cls,label)=>C.tel?h('a',{class:'kl-btn '+cls,href:C.tel},svg('phone',17),label||('Call '+C.phoneTxt)):null;
  const links=[['kl-today','Specials'],['kl-menu','Menu'],['kl-cat','Catering'],['kl-banq','Banquets'],['kl-story','Our story'],['kl-visit','Visit']];
  const top=h('div',{class:'kl-top'},h('div',{class:'kl-wrap kl-top-in'},
    h('span',{class:'kl-st'},st?[h('i',{class:'kl-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub]:'Closed today'),
    C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  const nav=h('header',{class:'kl-nav'},h('div',{class:'kl-wrap kl-nav-in'},
    h('a',{class:'kl-brand',href:'#kl-top',onclick:nav_('kl-top'),'aria-label':name+' home'},h('b',null,'Kalmes'),h('i',null,'Restaurant & Catering')),
    h('nav',{class:'kl-links','aria-label':'Main'},links.map(l=>h('a',{href:'#'+l[0],onclick:nav_(l[0])},l[1]))),
    call('pri sm','Call')));
  /* hero */
  const spToday=ti>=1?KL_SPEC[ti-1]:null;
  const hero=h('section',{class:'kl-hero',id:'kl-top','aria-labelledby':'kl-h1'},h('div',{class:'kl-wrap kl-hero-g'},
    h('div',{class:'kl-hero-t'},
      h('p',{class:'kl-kick'},'Family owned and operated since 1850'),
      h('h1',{id:'kl-h1'},'Home cooking in ',h('em',null,'Little Luxembourg.')),
      h('p',{class:'kl-lead'},'Classic comfort food, Luxembourg traditions and Midwest hospitality. Breakfast, lunch and dinner, daily specials, a salad bar and the best seat in the village. Family owned and run by the Kalmes family for five generations, with catering and a banquet room for your next gathering.'),
      h('div',{class:'kl-cta'},call('wht'),h('a',{class:'kl-btn out',href:'#kl-menu',onclick:nav_('kl-menu')},'See the menu'))),
    h('div',{class:'kl-today',id:'kl-today'},
      h('p',{class:'kl-kick'},'Today at Kalmes'),
      h('h2',null,DAYS[ti]),
      spToday?h('p',{class:'kl-sp'},spToday[1]):h('p',{class:'kl-sp'},'We are closed Mondays. Back Tuesday at 10am.'),
      h('p',{class:'kl-tm'},(C.hours[ti]&&!/closed/i.test(C.hours[ti]))?'Open '+C.hours[ti]:'Closed today'),
      spToday?h('p',{class:'kl-fine'},'Specials come with the salad bar.'):null)));
  /* week board */
  const board=h('section',{class:'kl-sec dark',id:'kl-week','aria-labelledby':'kl-h-week'},h('div',{class:'kl-wrap kl-two'},
    h('div',null,h('h2',{id:'kl-h-week'},'Daily specials'),h('p',{class:'kl-sub'},'Every special comes with the salad bar. We are closed Mondays, and the first Sunday of every month.'),
      h('a',{class:'kl-link',href:'#kl-menu',onclick:nav_('kl-menu')},'See the full menu')),
    h('ul',{class:'kl-board'},KL_SPEC.map((s,i)=>h('li',{class:i+1===ti?'now':''},h('b',null,s[0]),h('span',null,s[1]),i+1===ti?h('em',null,'Today'):null)),h('li',{class:'off'},h('b',null,'Monday'),h('span',null,'Closed')))));
  /* seven buttons */
  let tab='meals';
  const icons=[['breakfast','Breakfast',()=>{ setTab('breakfast'); go('kl-menu'); }],['lunch','Lunch',()=>{ setTab('meals'); go('kl-menu'); }],['dinner','Dinner',()=>{ setTab('meals'); go('kl-menu'); }],['specials','Specials',()=>go('kl-week')],['catering','Catering',()=>go('kl-cat')],['kids','Kids',()=>{ setTab('kids'); go('kl-menu'); }],['dessert','Treats',()=>{ setTab('dessert'); go('kl-menu'); }]];
  const quick=h('section',{class:'kl-quick','aria-label':'Quick links'},h('div',{class:'kl-wrap'},h('div',{class:'kl-qgrid'},icons.map(i=>h('button',{type:'button',class:'kl-q',onclick:i[2]},svg(i[0],26),h('span',null,i[1]))))));
  /* menu */
  const tabs=h('div',{class:'kl-tabs',role:'tablist','aria-label':'Menu sections'}); const mbody=h('div',{class:'kl-mbody',role:'tabpanel','aria-live':'polite'});
  const TB=[['breakfast','Breakfast'],['meals','Lunch and Dinner'],['kids','Kids'],['togo','Chicken to go'],['dessert','Treats and Dessert']];
  function setTab(k){ tab=k; [...tabs.children].forEach((b,i)=>{ b.setAttribute('aria-selected',String(TB[i][0]===k)); b.tabIndex=TB[i][0]===k?0:-1; }); mbody.replaceChildren(...KL_MENU[k].map((g,i)=>h('details',{class:'kl-grp',open:(k!=='meals'||i<2)?'':null},h('summary',null,h('span',null,g[0]),h('small',null,g[1].length+(g[1].length===1?' item':' items'))),g[2]?h('p',{class:'kl-gnote'},g[2]):null,h('ul',{class:'kl-items'},g[1].map(n=>h('li',null,h('span',{class:'kl-in'},h('b',null,n[0]),n[1]?h('em',null,'$'+n[1]):null),n[2]?h('small',null,n[2]):null)))))); }
  TB.forEach(t=>tabs.append(h('button',{type:'button',role:'tab','aria-selected':'false',onclick:()=>setTab(t[0])},t[1]))); setTab('meals');
  /* photo slideshow */
  let shI=0, shT=null, shPaused=false;
  const shSlides=KL_PH.map((p,i)=>h('figure',{class:'kl-sl'+(i===0?' on':''),'aria-hidden':i===0?'false':'true'},h('img',{class:'kl-sl-bg',src:'/demo/img/kalmes/k'+(i+1)+'.jpg',alt:'',loading:'lazy',decoding:'async'}),h('img',{class:'kl-sl-fg',src:'/demo/img/kalmes/k'+(i+1)+'.jpg',alt:p[0],loading:i<2?'eager':'lazy',decoding:'async'}),h('figcaption',null,p[0])));
  const shDots=KL_PH.map((p,i)=>h('button',{type:'button',class:'kl-dt'+(i===0?' on':''),'aria-label':'Show photo '+(i+1)+' of '+KL_PH.length,onclick:()=>shGo(i,true)}));
  function shGo(n,user){ shI=(n+KL_PH.length)%KL_PH.length; shSlides.forEach((e,i)=>{ e.classList.toggle('on',i===shI); e.setAttribute('aria-hidden',i===shI?'false':'true'); }); shDots.forEach((e,i)=>e.classList.toggle('on',i===shI)); if(user) shRestart(); }
  function shRestart(){ clearInterval(shT); if(RM) return; shT=setInterval(()=>{ if(!show.isConnected){ clearInterval(shT); return; } if(!shPaused) shGo(shI+1); },5000); }
  const show=h('section',{class:'kl-show','aria-roledescription':'carousel','aria-label':'Photos from Kalmes',onmouseenter:()=>{shPaused=true;},onmouseleave:()=>{shPaused=false;},ontouchstart:()=>{shPaused=true;},ontouchend:()=>{setTimeout(()=>{shPaused=false;},4000);}},
    h('div',{class:'kl-stage'},shSlides,
      h('button',{type:'button',class:'kl-ar prev','aria-label':'Previous photo',onclick:()=>shGo(shI-1,true)},'‹'),
      h('button',{type:'button',class:'kl-ar next','aria-label':'Next photo',onclick:()=>shGo(shI+1,true)},'›')),
    h('div',{class:'kl-dots'},shDots));
  shRestart();
  const menu=h('section',{class:'kl-sec',id:'kl-menu','aria-labelledby':'kl-h-menu'},h('div',{class:'kl-wrap'},
    h('h2',{id:'kl-h-menu',class:'rv'},'The menu'),
    h('p',{class:'kl-sub rv'},'Steaks, Helen’s broasted chicken, fish, burgers, pizza and Luxembourg classics like wiener schnitzel. Dinners come with the salad bar and a choice of potato.'),
    h('p',{class:'kl-pnote rv'},'Prices are from the restaurant’s Facebook menu and may change. Please confirm with the restaurant.'),
    tabs,mbody));
  /* forms */
  const mkForm=(kind,thanks,fields)=>{ const f=h('form',{class:'kl-form','data-hearth-form':kind,'data-hearth-thanks':thanks,novalidate:'',onsubmit:e=>{ if(HEARTH) return; e.preventDefault(); out.hidden=false; out.textContent='This form connects to the restaurant’s inbox when the site goes live. For now, please call '+C.phoneTxt+'.'; }});
    const out=h('p',{class:'kl-out',hidden:'',role:'status'});
    fields.forEach(fl=>{ const id='kl-'+kind+'-'+fl[0]; f.append(h('div',{class:'kl-f'},h('label',{for:id},fl[1]),fl[2]==='textarea'?h('textarea',{id,name:fl[0],rows:'3'}):h('input',{id,name:fl[0],type:fl[2]||'text',autocomplete:fl[3]||'off'}))); });
    f.append(h('label',{class:'kl-opt'},h('input',{type:'checkbox',name:'optin'}),h('span',null,'Text and email me offers and news (optional)')),h('button',{type:'submit',class:'kl-btn pri'},'Send request'),out); return f; };
  /* catering */
  const cat=h('section',{class:'kl-sec dark',id:'kl-cat','aria-labelledby':'kl-h-cat'},h('div',{class:'kl-wrap'},
    h('h2',{id:'kl-h-cat',class:'rv'},'Catering for every size of crowd'),
    h('p',{class:'kl-sub rv'},'The Kalmes catering department, led by the fifth generation, serves weddings, reunions, funerals, graduations and business events. Every menu is offered for groups of 1 to 50, 50 to 100, 100 to 200 and 200 or more.'),
    h('div',{class:'kl-catg'},KL_CAT.map((c,i)=>h('article',{class:'kl-card rv'},h('span',{class:'kl-n'},String(i+1)),h('h3',null,c[0]),h('p',null,c[1])))),
    h('div',{class:'kl-two kl-catx'},
      h('div',null,h('h3',null,'Good to know'),h('ul',{class:'kl-plain'},
        h('li',null,'Plates, silverware, cups and small cake plates come with every dinner'),h('li',null,'Real china is an extra $2.00 per person'),h('li',null,'Two salads or two vegetables instead of one: $0.50 more per plate'),h('li',null,'Family-style tables: $1.00 per person, up to 32 people'),h('li',null,'Wine glasses for the head table are not supplied'),h('li',null,'A gratuity is added to all catering bills'),h('li',null,'Prices may change when meat prices rise'))),
      h('div',{class:'kl-box'},h('h3',null,'Plan your event'),h('p',{class:'kl-sub'},'Tell us the date and how many guests, and we will call you back. Or call '+C.phoneTxt+'.'),
        mkForm('catering','Thanks, we will call you back soon.',[['name','Your name','text','name'],['phone','Phone','tel','tel'],['email','Email','email','email'],['date','Event date','date'],['guests','Number of guests','number'],['message','Tell us about your event','textarea']])))));
  /* banquets */
  const banq=h('section',{class:'kl-sec',id:'kl-banq','aria-labelledby':'kl-h-banq'},h('div',{class:'kl-wrap kl-two'},
    h('div',null,h('h2',{id:'kl-h-banq',class:'rv'},'Our banquet room'),
      h('p',{class:'kl-sub rv'},'An upstairs room that is comfortable for up to 80 guests, with buffet-style service. Groups under 30 can order from a limited menu.'),
      h('ul',{class:'kl-plain'},h('li',null,'Business events: retirements, corporate gatherings and fundraisers'),h('li',null,'Personal parties: weddings, showers, graduations and birthdays'),h('li',null,'School functions: team rallies, banquets and teacher appreciation'),h('li',null,'Accessible by a ramp and a back entrance'))),
    h('div',{class:'kl-box lite'},h('h3',null,'Request the banquet room'),h('p',{class:'kl-sub'},'Send us your date and group size, or call '+C.phoneTxt+' to reserve.'),
      mkForm('reservation','Thanks, we will call you back to confirm.',[['name','Your name','text','name'],['phone','Phone','tel','tel'],['date','Date','date'],['guests','Number of guests','number'],['message','What is the occasion?','textarea']]))));
  /* story */
  const story=h('section',{class:'kl-sec dark',id:'kl-story','aria-labelledby':'kl-h-story'},h('div',{class:'kl-wrap kl-two'},
    h('div',null,h('h2',{id:'kl-h-story',class:'rv'},'Five generations in St. Donatus'),
      h('p',{class:'kl-sub rv'},'The Kalmes family has served this Luxembourg village for more than 160 years. The fourth generation, Jim, Brian and Jodi Kalmes, runs the restaurant today, and Jimmy Jr., the fifth generation, leads the catering department. Both dining rooms are lined with vintage photos of Luxembourg and local families of Luxembourg origin.'),
      h('a',{class:'kl-btn out',href:'https://kalmesfoods.com/',target:'_blank',rel:'noopener'},'Shop Kalmes Famous Meat Tenderizer Seasoning')),
    h('ol',{class:'kl-time'},KL_STORY.map(s=>h('li',{class:'rv'},h('b',null,s[0]),h('span',null,s[1]))))));
  /* visit */
  const visit=h('section',{class:'kl-sec',id:'kl-visit','aria-labelledby':'kl-h-visit'},h('div',{class:'kl-wrap kl-two'},
    h('div',null,h('h2',{id:'kl-h-visit',class:'rv'},'Come on in'),
      h('address',{class:'kl-addr'},h('b',null,name),h('span',null,C.addr),h('span',null,'St. Donatus, IA 52071')),
      C.tel?h('a',{class:'kl-bigtel',href:C.tel},C.phoneTxt):null,
      h('div',{class:'kl-cta'},call('pri'),C.maps?h('a',{class:'kl-btn out dk',href:C.maps,target:'_blank',rel:'noopener'},svg('pin',17),'Get directions'):null,h('a',{class:'kl-btn out dk',href:KL_FB,target:'_blank',rel:'noopener'},'Facebook'))),
    h('div',null,h('h3',null,'Hours'),h('table',{class:'kl-hrs'},h('tbody',null,DAYS.map((d,i)=>h('tr',{class:i===ti?'now':''},h('th',{scope:'row'},d),h('td',null,C.hours[i]||'Closed'))))),h('p',{class:'kl-fine dk'},'Closed Mondays and the first Sunday of the month.'),h('h3',{style:'margin-top:26px'},'Gift certificates'),h('p',{class:'kl-fine dk'},'Gift certificates are available. Ask when you call or stop in.'))));
  const foot=h('footer',{class:'kl-foot'},h('div',{class:'kl-flag','aria-hidden':'true'}),h('div',{class:'kl-wrap'},h('b',null,name),h('span',null,addrTxt+' 52071 · '+C.phoneTxt),h('a',{class:'kl-fb',href:KL_FB,target:'_blank',rel:'noopener'},'Find us on Facebook'),h('small',null,'Family owned in St. Donatus, Iowa. Menu prices may change, so please confirm with the restaurant.')));
  return h('div',{class:'kl'},top,nav,h('div',{class:'kl-flag','aria-hidden':'true'}),h('main',null,hero,board,quick,show,menu,cat,banq,story,visit),foot);
}
function pancho(C){
  const x=C.x||{}, name=C.name||'La Casa De Pancho', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const go=id=>()=>scrollTo(id);
  const wrap=(...k)=>h('div',{class:'pc-wrap'},k);
  const okP=u=>/^\/demo\/img\/pancho\/[a-z0-9._-]+$/i.test(u||'')?u:'';
  const P=(x.photos&&typeof x.photos==='object')?x.photos:{};
  const orderUrl=/^https:\/\/[a-z0-9.-]*softecorders\.com(\/[^\s"'<>]*)?$/i.test(x.order||'')?x.order:'';
  const callBtn=(cls,label)=>C.tel?h('a',{class:'pc-btn '+cls,href:C.tel},label||('Call '+C.phoneTxt)):null;
  const openNow=C.today&&!/closed/i.test(C.today);
  /* menu is stored as flat strings: x.gn lists "Group|note", x.g01.. hold "name|price|desc" */
  const gn=(Array.isArray(x.gn)?x.gn:[]).filter(t=>typeof t==='string').map(t=>t.split('|'));
  const groupsAll=gn.map((g,i)=>{ const k='g'+String(i+1).padStart(2,'0'); const its=(Array.isArray(x[k])?x[k]:[]).filter(t=>typeof t==='string').map(t=>{ const a=t.split('|'); return {n:a[0],p:a[1],d:a[2]||''}; }); return {name:g[0],note:g[1]||'',items:its}; });
  const byName={}; groupsAll.forEach(g=>{ byName[g.name]=g; });
  const TABS=[['Lunch and combos',['Lunch Menu','Small Combos','Large Combos']],['Appetizers',['Appetizers']],['Burritos and enchiladas',['Burritos','Enchiladas']],['Favorites and carnes',['Favorites','Carnes']],['Fajitas and pollo',['Fajitas','Pollo']],['Seafood',['Seafood']],['Eggs, burgers and salads',['Egg Dishes','Burgers','Soup and Salads']],['Kids, sides and drinks',['Kids','Sides','Beverages']]].map(([t,ns])=>[t,ns.map(n=>byName[n]).filter(Boolean)]).filter(t=>t[1].length);
  const money=v=>{ const n=parseFloat(v); return isFinite(n)?'$'+n.toFixed(2):''; };

  const nav=h('header',{class:'pc-nav'},wrap(h('div',{class:'pc-nav-in'},
    h('a',{class:'pc-brand',href:'#',onclick:e=>{ e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'}); }},h('b',null,'La Casa'),h('span',null,'De Pancho')),
    h('nav',{class:'pc-links','aria-label':'Sections'},[TABS.length?['pc-menu','Menu']:null,['pc-drinks','Drinks'],['pc-places','Two towns'],['pc-visit','Visit']].filter(Boolean).map(([id,t])=>h('button',{type:'button',onclick:go(id)},t))),
    orderUrl?h('a',{class:'pc-btn pc-btn-y pc-btn-sm',href:orderUrl,target:'_blank',rel:'noopener'},'Order pickup'):callBtn('pc-btn-y pc-btn-sm','Call'))));

  const heads=String(x.headline||'Mexican food,|margaritas and a|good long lunch.').split('|');
  const lunch=byName['Lunch Menu'];
  const hero=h('section',{class:'pc-hero'},h('div',{class:'pc-flags','aria-hidden':'true'}),wrap(h('div',{class:'pc-hero-in'},
    h('div',{class:'pc-hero-t'},
      h('p',{class:'pc-eye'},'Downtown '+((C.city||'Bellevue, IA').split(',')[0])+'  /  Mexican restaurant and bar'),
      h('h1',null,heads.map((l,i)=>[i?h('br'):null,i===heads.length-1?h('em',null,l):l])),
      h('p',{class:'pc-lead'},C.tag||'Chips and salsa for the table, a very popular cheese dip, sizzling fajitas, seafood, burritos and a full bar.'),
      h('div',{class:'pc-cta'},orderUrl?h('a',{class:'pc-btn pc-btn-y',href:orderUrl,target:'_blank',rel:'noopener'},'Order pickup'):null,TABS.length?h('button',{type:'button',class:'pc-btn pc-btn-w',onclick:go('pc-menu')},'See the menu'):null)),
    h('aside',{class:'pc-card'},
      h('p',{class:'pc-card-k'},openNow?'Open today':'Closed today'),
      C.today?h('b',{class:'pc-card-h'},C.today.replace(/\s*-\s*/,' to ')):null,
      h('div',{class:'pc-tile','aria-hidden':'true'}),
      lunch?h('p',{class:'pc-card-l'},'Daily lunch plates from ',h('b',null,money(Math.min.apply(null,lunch.items.map(i=>parseFloat(i.p)).filter(isFinite))))):null,
      addrTxt?h('p',{class:'pc-card-a'},addrTxt):null,
      C.tel?h('a',{class:'pc-card-p',href:C.tel},C.phoneTxt):null))));

  const strip=h('div',{class:'pc-strip'},wrap(h('ul',null,[['Chips and salsa','Brought to every table'],['Cheese dip','A guest favorite'],['Full bar','Margaritas and daily drink specials'],['Dine in or pickup','Order ahead online']].map(([a,b])=>h('li',null,h('b',null,a),h('span',null,b))))));

  /* menu with tabs */
  let cur=0; const body=h('div',{class:'pc-mbody'}), tabsEl=h('div',{class:'pc-tabs',role:'tablist'});
  const paint=()=>{
    tabsEl.replaceChildren(...TABS.map(([t],i)=>h('button',{type:'button',role:'tab','aria-selected':i===cur?'true':'false',class:i===cur?'on':'',onclick:()=>{ cur=i; paint(); }},t)));
    body.replaceChildren(...TABS[cur][1].map((g,gi)=>pcGroup(g,gi===0&&g.items.length<=14,money)));
  };
  paint();
  const DRK=['Drink Specials', 'Margaritas', 'Cocktails', 'Coffee Drinks', 'Imported Beer', 'Domestic Beer', 'Draft Beer', 'Wine', 'Desserts'].map(n=>byName[n]).filter(Boolean);
  const drinks=DRK.length?h('section',{class:'pc-sec pc-drinks',id:'pc-drinks'},wrap(
    h('div',{class:'pc-head'},h('p',null,'Bebidas'),h('h2',null,'Drinks and bar'),h('span',null,'Margaritas, cocktails, coffee drinks, beer and wine. Prices may change.')),
    pcArt(['margarita','beer','cocktail','wine','coffee','bottle','lime','margarita'],'pc-drk-row'),
    h('div',{class:'pc-mbody'},DRK.map((g,gi)=>pcGroup(g,gi<2&&g.items.length<=14,money))),
    pcArt(['lime','bottle','coffee','wine','cocktail','beer','margarita','lime'],'pc-drk-row pc-drk-b'))):null;
  const menu=TABS.length?h('section',{class:'pc-sec',id:'pc-menu'},wrap(
    h('div',{class:'pc-head pc-menu-head'},h('p',null,'La carta'),h('h2',null,'The menu'),h('span',null,'Ask about the daily lunch and drink specials. Prices may change.'),pcArt(['taco','chili','margarita'],'pc-menu-art')),
    tabsEl,body,pcFiesta(),
    orderUrl?h('p',{class:'pc-ord'},'Want it to go? ',h('a',{href:orderUrl,target:'_blank',rel:'noopener'},'Order pickup online'),'.'):null)):null;

  const places=h('section',{class:'pc-sec pc-sec-p',id:'pc-places'},wrap(
    h('div',{class:'pc-head'},h('p',null,'Dos pueblos'),h('h2',null,'One menu, two river towns')),
    h('div',{class:'pc-two'},
      h('div',{class:'pc-loc pc-loc-a'},h('h3',null,'Bellevue'),h('p',null,'118 N Riverview St, Bellevue, IA 52031'),h('a',{href:'tel:+15638724000'},'(563) 872-4000')),
      h('div',{class:'pc-loc pc-loc-b'},h('h3',null,'Maquoketa'),h('p',null,'100 N Main St, Maquoketa, IA 52060'),h('a',{href:'tel:+15637480018'},'(563) 748-0018')))));

  const hrs=C.hasHours?h('div',{class:'pc-hours'},DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,(C.hours[i]||'Closed').replace(/\s*-\s*/,' to ')))) ):null;
  const visit=h('section',{class:'pc-sec pc-visit',id:'pc-visit'},wrap(h('div',{class:'pc-visit-in'},
    h('div',null,h('div',{class:'pc-head'},h('p',null,'Ven a vernos'),h('h2',null,'Come hungry')),
      h('p',{class:'pc-addr'},addrTxt),
      h('div',{class:'pc-cta'},callBtn('pc-btn-r'),orderUrl?h('a',{class:'pc-btn pc-btn-k',href:orderUrl,target:'_blank',rel:'noopener'},'Order pickup'):null,C.maps?h('a',{class:'pc-btn pc-btn-k',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null,C.fb?h('a',{class:'pc-btn pc-btn-k',href:C.fb,target:'_blank',rel:'noopener'},'Facebook'):null)),
    h('div',{class:'pc-vr'},h('h3',null,'Hours'),hrs))));
  const foot=h('footer',{class:'pc-foot'},h('div',{class:'pc-tile pc-tile-f','aria-hidden':'true'}),wrap(h('span',null,name+'  /  '+addrTxt),C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  return h('div',{class:'pc'},nav,hero,strip,pcGallery(),menu,drinks,places,visit,pcReviews(),foot);
}

function monks(C){
  const x=C.x||{}, name=C.name||"Monk's Kaffee Pub", addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const go=id=>()=>scrollTo(id);
  const okP=u=>/^\/demo\/img\/monks\/[a-z0-9._-]+$/i.test(u||'')?u:'';
  const P=(x.photos&&typeof x.photos==='object')?x.photos:{};
  const ph=(k,alt,cls)=>okP(P[k])?h('img',{src:P[k],alt:alt||'',class:cls||null}):null;
  const wrap=(...k)=>h('div',{class:'mn-wrap'},k);
  const callBtn=(cls,label)=>C.tel?h('a',{class:'mn-btn '+cls,href:C.tel},label||('Call '+C.phoneTxt)):null;
  const openNow=C.today&&!/closed/i.test(C.today);
  const m2=n=>n==null?'':Number(n).toFixed(2);
  /* the Studio keeps x at most 2 levels deep, so the menu is stored as flat "a|b|c" strings */
  const sp=v=>(Array.isArray(v)?v:[]).filter(t=>typeof t==='string').map(t=>t.split('|').map(a=>a.trim()));
  const num=a=>{ const n=parseFloat(a); return isFinite(n)?n:null; };
  const tbl=v=>sp(v).map(r=>[r[0],num(r[1]),num(r[2]),num(r[3])]);
  const bcv=v=>sp(v).map(r=>({n:r[0],note:r[1],by:r[2],abv:r[3],p:r[4]}));
  const B={espresso:(x.espresso&&typeof x.espresso==='object')?x.espresso:{},drinks:tbl(x.drinks),side:tbl(x.side),extras:sp(x.extras),beer:(x.beerBottle||x.beerDraft)?{bottle:bcv(x.beerBottle),draft:bcv(x.beerDraft)}:null,beer2:(x.beerBottle2||x.beerDraft2)?{bottle:bcv(x.beerBottle2),draft:bcv(x.beerDraft2)}:null};
  const head=(eye,t,sub)=>h('div',{class:'mn-head'},h('p',null,eye),h('h2',null,t),sub?h('span',null,sub):null);

  const nav=h('header',{class:'mn-nav'},wrap(h('div',{class:'mn-nav-in'},
    h('a',{class:'mn-brand',href:'#',onclick:e=>{ e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'}); }},h('b',null,'MONK’S'),h('span',null,'Kaffee Pub')),
    h('nav',{class:'mn-links','aria-label':'Sections'},[['mn-menu','Menu'],['mn-beer','Beer'],['mn-rooms','Inside'],['mn-visit','Visit']].map(([id,t])=>h('button',{type:'button',onclick:go(id)},t))),
    callBtn('mn-btn-g mn-btn-sm','Call'))));

  const heads=String(x.headline||'Coffee by day.|A pub by night.').split('|');
  const hero=h('section',{class:'mn-hero'},wrap(h('div',{class:'mn-hero-in'},
    h('div',{class:'mn-hero-t'},
      h('p',{class:'mn-eye'},'Cable Car Square  /  '+(C.city||'Dubuque, IA')),
      h('h1',null,heads[0],heads[1]?h('br'):null,heads[1]?h('em',null,heads[1]):null),
      h('p',{class:'mn-lead'},C.tag||'A coffee house on Bluff Street with a long wood bar, brick walls and a chalkboard menu.'),
      h('div',{class:'mn-cta'},h('button',{type:'button',class:'mn-btn mn-btn-g',onclick:go('mn-menu')},'See the menu'),C.maps?h('a',{class:'mn-btn mn-btn-o',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null),
      h('p',{class:'mn-open'},C.today?(openNow?'Open today '+C.today.replace(/\s*-\s*/,' to '):'Closed today'):'')),
    h('figure',{class:'mn-frame'},ph('building','Monk’s Kaffee Pub, a red brick building on Bluff Street with a wooden porch and stairs'),h('figcaption',null,addrTxt)))));

  const shifts=h('section',{class:'mn-shifts'},wrap(h('div',{class:'mn-shifts-in'},
    h('div',{class:'mn-day'},h('p',null,'By day'),h('h3',null,'Chalkboard coffee'),h('span',null,'Opens at 7 AM (10 AM on Sundays). House coffee, lattes, Mexican hot cocoa and a double shot for $2.50. Everything can be iced or hot, almost.')),
    h('div',{class:'mn-night'},h('p',null,'After dark'),h('h3',null,'Beer, Irish coffee and espresso martinis'),h('span',null,'Open until 11 PM, and until midnight on Monday, Thursday, Friday and Saturday. Bottles, draft and a rotating monthly tap.')))));

  /* coffee chalkboard */
  const row=(n,a,b,c)=>h('li',null,h('b',null,n),h('i',null,a==null?'—':m2(a)),h('i',null,b==null?'—':m2(b)),h('i',null,c==null?'—':m2(c)));
  const legend=()=>h('li',{class:'mn-lg'},h('b'),h('i',null,'12 oz'),h('i',null,'16 oz'),h('i',null,'20 oz'));
  const esp=B.espresso&&typeof B.espresso==='object'?Object.entries(B.espresso):[];
  const drinks=Array.isArray(B.drinks)?B.drinks:[], side=Array.isArray(B.side)?B.side:[], extras=Array.isArray(B.extras)?B.extras:[];
  const menu=drinks.length?h('section',{class:'mn-sec',id:'mn-menu'},wrap(
    head('The coffee board','Everything can be iced or hot (almost)','As written on the board behind the counter. Prices may change, so ask at the counter.'),
    h('div',{class:'mn-board'},
      h('div',{class:'mn-bt'},h('span',null,'Monk’s Kaffee Pub')),
      esp.length?h('div',{class:'mn-esp'},h('b',null,'Espresso'),esp.map(([k,v])=>h('span',null,h('em',null,k),h('i',null,m2(v))))):null,
      h('div',{class:'mn-cols'},
        h('ul',{class:'mn-tbl'},legend(),drinks.map(r=>row(r[0],r[1],r[2],r[3]))),
        h('div',{class:'mn-side'},
          h('ul',{class:'mn-tbl'},legend(),side.map(r=>row(r[0],r[1],r[2],r[3]))),
          h('ul',{class:'mn-extras'},extras.map(([a,b])=>h('li',null,h('span',null,a),h('i',null,b)))))))
  )):null;

  /* beer chalkboard */
  const beer=B.beer&&typeof B.beer==='object'?B.beer:null;
  const bcard=b=>h('li',null,h('div',null,h('b',null,b.n),b.note?h('small',null,b.note):null,h('em',null,[b.by,b.abv].filter(Boolean).join('  /  '))),h('i',null,b.p));
  const bBoard=(bd,l,r)=>h('div',{class:'mn-board mn-board-b'},
      h('div',{class:'mn-bt mn-bt3'},h('span',null,l),h('b',null,'Monk\u2019s'),h('span',null,r)),
      h('div',{class:'mn-cols mn-cols-b'},h('ul',{class:'mn-beers'},(bd.bottle||[]).map(bcard)),h('ul',{class:'mn-beers'},(bd.draft||[]).map(bcard))));
  const beerSec=beer?h('section',{class:'mn-sec mn-sec-b',id:'mn-beer'},wrap(
    head('The beer boards',B.beer2?'Two days, two boards':'Bottle and draft','The taps and cans rotate all the time, so these are snapshots of the wall. Ask what is pouring today.'),
    bBoard(beer,'Bottle','Draft'),
    B.beer2?h('p',{class:'mn-cap'},'Another day on the wall'):null,
    B.beer2?bBoard(B.beer2,'Bottles & Cans','Draught'):null,
    Array.isArray(x.bar)&&x.bar.length?h('p',{class:'mn-bar'},h('b',null,'Also behind the bar: '),x.bar.join('. ')+'. Ask for prices.'):null)):null;

  /* guest highlights: paraphrased themes from public review sites, no names or quotes */
  const rv=sp(x.rev);
  const revSec=rv.length?h('section',{class:'mn-sec mn-sec-v',id:'mn-reviews'},wrap(
    head('What guests say','The room gets talked about'),
    h('ul',{class:'mn-rev'},rv.map(r=>h('li',null,h('b',null,r[0]),h('span',null,r[1])))),
    h('p',{class:'mn-fine'},'Themes paraphrased from guest reviews on public sites. ',h('a',{href:'https://www.restaurantji.com/ia/dubuque/monks-/',target:'_blank',rel:'noopener'},'Read the reviews'),'.'))):null;

  /* rooms */
  const rooms=h('section',{class:'mn-sec mn-sec-r',id:'mn-rooms'},wrap(
    head('Inside','A room with a lot of history in it'),
    h('div',{class:'mn-rooms'},
      h('figure',{class:'mn-r mn-r-bar'},ph('bar','The long wood bar with chrome diner stools, a brick wall and a chalkboard'),h('figcaption',null,h('b',null,'The bar'),'A long wood bar with chrome diner stools, a brick wall and a chalkboard.')),
      h('figure',{class:'mn-r mn-r-mir'},ph('mirror','Gold leaf Monk’s lettering on the back bar mirror above rows of bottles'),h('figcaption',null,h('b',null,'Back bar'),'Gold leaf lettering on the mirror, over a full row of bottles.')),
      h('figure',{class:'mn-r mn-r-lng'},ph('lounge','A lounge with a red leather sofa, an armchair, a bookshelf and framed art on plank floors'),h('figcaption',null,h('b',null,'The lounge'),'Plank floors, a bookshelf, a red leather sofa and framed art. Bring a book.')))));

  /* visit */
  const hrs=C.hasHours?h('div',{class:'mn-hours'},DAYS.map((day,i)=>h('div',{class:i===todayIx()?'today':null},h('span',null,day),h('span',null,(C.hours[i]||'Closed').replace(/\s*-\s*/,' to ')))) ):null;
  const visit=h('section',{class:'mn-sec mn-visit',id:'mn-visit'},wrap(h('div',{class:'mn-visit-in'},
    h('div',{class:'mn-vl'},head('Visit','Find the sign on Bluff Street'),ph('sign','The carved wood MONKS sign with a hand lettered Kaffee Pub plank, lit at night','mn-sign'),
      h('p',{class:'mn-addr'},addrTxt),
      h('div',{class:'mn-cta'},callBtn('mn-btn-g'),C.maps?h('a',{class:'mn-btn mn-btn-o',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null,C.fb?h('a',{class:'mn-btn mn-btn-o',href:C.fb,target:'_blank',rel:'noopener'},'Facebook'):null)),
    h('div',{class:'mn-vr'},h('h3',null,'Hours'),hrs))));
  const foot=h('footer',{class:'mn-foot'},wrap(h('span',null,name+'  /  '+addrTxt),C.tel?h('a',{href:C.tel},C.phoneTxt):null));
  return h('div',{class:'mn'},nav,hero,shifts,menu,beerSec,rooms,revSec,visit,foot);
}

function coffeetree(C){
  const x=C.x||{}, name=C.name||'The Coffee Tree', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const go=id=>()=>scrollTo(id);
  const wrap=(...k)=>h('div',{class:'ct-wrap'},k);
  const okP=u=>/^\/demo\/img\/coffeetree\/[a-z0-9._-]+$/i.test(u||'')?u:'';
  const seal=okP(x.seal)||'/demo/img/coffeetree/seal.png';
  const callBtn=(cls,label)=>C.tel?h('a',{class:'ct-btn '+cls,href:C.tel},label||('Call '+C.phoneTxt)):null;
  const openNow=C.today&&!/closed/i.test(C.today);
  const G=groups(C.items,'Menu');
  const notes=(x.groupNotes&&typeof x.groupNotes==='object')?x.groupNotes:{};
  const band=(n,t,cls)=>h('div',{class:'ct-band'+(cls?' '+cls:'')},h('span',null,n),h('h2',null,t));
  const sizeCells=d=>{ const m=String(d||'').split('|').map(s=>s.trim()).map(s=>/^(\d+)\s*oz\s+\$([\d.]+)$/i.exec(s)); return m.length&&m.every(Boolean)?m.map(r=>[r[1]+' oz',Number(r[2])]):null; };

  /* nav */
  const hasDrinks=[].concat(...G.names.map(g=>G.map[g])).some(i=>sizeCells(i.desc));
  const links=[G.names.length?['ct-menu','Menu']:null,hasDrinks?['ct-drink','Build a drink']:null,['ct-about','About'],['ct-visit','Visit']].filter(Boolean);
  const nav=h('header',{class:'ct-nav'},wrap(h('div',{class:'ct-nav-in'},
    h('a',{class:'ct-brand',href:'#',onclick:e=>{ e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'}); }},h('img',{src:seal,alt:'',width:'44',height:'44'}),h('span',null,name)),
    h('nav',{class:'ct-links','aria-label':'Sections'},links.map(([id,t])=>h('button',{type:'button',onclick:go(id)},t))),
    callBtn('ct-btn-y ct-btn-sm','Call'))));

  /* hero */
  const heads=String(x.headline||'Coffee, breakfast|and a good seat.').split('|');
  const card=h('aside',{class:'ct-card'},
    h('img',{class:'ct-seal',src:seal,alt:name+', family owned'}),
    h('div',{class:'ct-card-b'},
      h('p',{class:'ct-open'},openNow?'Open today':'Closed today'),
      C.today?h('b',{class:'ct-hrs'},C.today.replace(/\s*-\s*/,' to ')):null,
      addrTxt?h('p',{class:'ct-ad'},addrTxt):null,
      C.tel?h('a',{class:'ct-ph',href:C.tel},C.phoneTxt):null));
  const hero=h('section',{class:'ct-hero'},wrap(h('div',{class:'ct-hero-in'},
    h('div',{class:'ct-hero-t'},
      h('p',{class:'ct-eye'},'Family owned  /  '+(C.city||'Lancaster, WI')),
      h('h1',null,heads[0],heads[1]?h('br'):null,heads[1]?h('em',null,heads[1]):null),
      h('p',{class:'ct-lead'},C.tag||'A cozy, family-owned coffee shop with espresso drinks, all-day breakfast, paninis and fresh baked goods.'),
      h('div',{class:'ct-cta'},(G.names.length?h('button',{type:'button',class:'ct-btn ct-btn-y',onclick:go('ct-menu')},'See the menu'):null),hasDrinks?h('button',{type:'button',class:'ct-btn ct-btn-w',onclick:go('ct-drink')},'Build a drink'):null)),
    card)));
  const strip=h('div',{class:'ct-strip'},wrap(h('ul',null,[['Breakfast all day','Burritos and sammies from open to close'],['Family owned','Downtown '+((C.city||'Lancaster').split(',')[0])],['Vegan options','On the food menu']].map(([a,b])=>h('li',null,h('b',null,a),h('span',null,b))))));

  /* menu: compact boxed cards with a colored header, like their printed menu */
  const PAL=[[/^espresso/i,'#6B3F26','#fff'],[/non\s*espresso/i,'#1E6F6A','#fff'],[/special/i,'#C8502A','#fff'],[/breakfast/i,'#F2B632','#111'],[/panini/i,'#2E5A3A','#fff'],[/build/i,'#6E3B6B','#fff']];
  const FALL=['#6B3F26','#1E6F6A','#C8502A','#2E5A3A','#6E3B6B','#F2B632'];
  const pal=(g,i)=>{ const p=PAL.find(r=>r[0].test(g)); return p?[p[1],p[2]]:[FALL[i%FALL.length],FALL[i%FALL.length]==='#F2B632'?'#111':'#fff']; };
  const legend=()=>h('li',{class:'ct-lg'},h('span'),h('i',null,'12 oz'),h('i',null,'16 oz'),h('i',null,'20 oz'));
  const m2=n=>Number(n).toFixed(2);
  const box=(g,gi)=>{
    const its=G.map[g]; const head=its.find(i=>/^build your own/i.test(i.name)&&i.price); const rest=head?its.filter(i=>i!==head):its;
    const [bg,fg]=pal(g,gi); let prev=false; const rows=[];
    rest.forEach(i=>{
      const sz=sizeCells(i.desc);
      if(sz){ if(!prev) rows.push(legend()); rows.push(h('li',{class:'ct-it ct-sz'},h('b',{class:'ct-nm'},i.name),sz.map(([a,p])=>h('span',{class:'ct-p3'},m2(p))))); prev=true; return; }
      prev=false;
      if(!i.price){ rows.push(h('li',{class:'ct-it ct-opt'},h('b',null,i.name),h('span',null,i.desc))); return; }
      rows.push(h('li',{class:'ct-it'},h('div',{class:'ct-row'},h('b',{class:'ct-nm'},i.name),h('span',{class:'ct-pr'},i.price)),i.desc?h('p',{class:'ct-ds'},i.desc):null));
    });
    const sub=notes[g]||(head&&head.desc);
    return h('section',{class:'ct-box'},h('h3',{style:'background:'+bg+';color:'+fg},h('span',null,g),head?h('em',null,head.price):null),sub?h('p',{class:'ct-note',style:'color:'+(bg==='#F2B632'?'#7A5200':bg)},sub):null,h('ul',null,rows));
  };
  const menu=G.names.length?h('section',{class:'ct-sec ct-menu',id:'ct-menu'},wrap(
    band('01','The menu'),
    h('div',{class:'ct-boxes'},G.names.map(box)),
    h('p',{class:'ct-fine'},x.menuNote||'Menu shown is from printed copies. Specials change, and prices and items may have changed, so call to confirm.'))):null;

  /* build a drink: a clear glass that fills with what you pick */
  let drink=null;
  const dr=[]; G.names.forEach(g=>G.map[g].forEach(i=>{ const sz=sizeCells(i.desc); if(sz) dr.push({n:i.name,sz}); else if(/^espresso$/i.test(i.name)&&i.price) dr.push({n:i.name,sz:null,one:Number(String(i.price).replace(/[^\d.]/g,'')),note:i.desc}); }));
  if(dr.length){
    const REC=[[/cold brew/i,{ice:1,L:[['#2E1A0E',.8]]}],[/iced coffee/i,{ice:1,L:[['#4A2B17',.8]]}],[/drip/i,{L:[['#2A170C',.86],['#6B4423',.03]]}],[/americano/i,{L:[['#33190C',.84],['#A8743C',.04]]}],[/^espresso$/i,{small:1,L:[['#2A150A',.24],['#B07A3E',.04]]}],[/cappuccino/i,{foam:1,art:'heart',L:[['#3A1F10',.2],['#E6D3BC',.3],['#F7F2EB',.32]]}],[/macchiato/i,{foam:1,art:'dot',L:[['#3A1F10',.62],['#F4EDE3',.1]]}],[/mayan|mocha/i,{foam:1,art:'cocoa',L:[['#2E150B',.2],['#8A5A3A',.5],['#F4EDE3',.1]]}],[/br[uû]l/i,{foam:1,art:'caramel',L:[['#3A1F10',.2],['#E7BE72',.52],['#F5E2B5',.1]]}],[/latte/i,{foam:1,art:'heart',L:[['#3A1F10',.18],['#E2CBAE',.58],['#F7F2EB',.08]]}]];
    const recOf=n=>(REC.find(r=>r[0].test(n))||[0,{L:[['#2A170C',.8]]}])[1];
    const isMilk=n=>/cappuccino|latte|macchiato|mocha|mayan|br[uû]l/i.test(n);
    const SC=[[.9,.8],[.95,.9],[1,1]];
    const st={d:0,s:1,milk:0};
    const cup=()=>{
      const D=dr[st.d], rc=recOf(D.n), sc=rc.small?[.64,.58]:SC[Math.min(st.s,2)];
      const T=44,B=238,CX=110, tot=rc.L.reduce((a,l)=>a+l[1],0), ys=B-tot*194, hw=y=>70-16*(y-T)/194;
      const rev=[...rc.L].reverse(); let acc=0, stops='';
      rev.forEach((l,i)=>{ const hgt=l[1]/tot, a=acc, b=acc+hgt, last=i===rev.length-1; stops+='<stop offset="'+(i?Math.min(1,a+.05):0).toFixed(3)+'" stop-color="'+l[0]+'"/><stop offset="'+(last?1:Math.max(0,b-.05)).toFixed(3)+'" stop-color="'+l[0]+'"/>'; acc=b; });
      const top=rev[0][0], rx=hw(ys)-1.5, ry=8*hw(ys)/70;
      let surf='';
      if(rc.foam){
        const heart='M0 9C-20-4-16-22 0-11C16-22 20-4 0 9Z';
        surf='<ellipse cx="'+CX+'" cy="'+ys+'" rx="'+rx+'" ry="'+ry+'" fill="#B88652"/><ellipse cx="'+CX+'" cy="'+(ys+.4)+'" rx="'+(rx-7)+'" ry="'+(ry-1.8)+'" fill="'+top+'"/>';
        if(rc.art==='heart') surf+='<g transform="translate('+CX+' '+(ys+.5)+') scale(.95 '+(ry/22).toFixed(3)+')"><path d="'+heart+'" fill="#C99A66"/></g>';
        if(rc.art==='dot') surf+='<ellipse cx="'+CX+'" cy="'+ys+'" rx="'+(rx*.32).toFixed(1)+'" ry="'+(ry*.32).toFixed(1)+'" fill="#FBF7F1"/>';
        if(rc.art==='cocoa'||rc.art==='caramel'){ const dc=rc.art==='cocoa'?'#4A2A18':'#A8661B'; for(let k=0;k<26;k++){ const an=k*2.4, rr=(.15+((k*37)%10)/14)*(rx-12); surf+='<circle cx="'+(CX+Math.cos(an)*rr).toFixed(1)+'" cy="'+(ys+Math.sin(an)*rr*ry/rx).toFixed(1)+'" r="'+(0.9+(k%3)*.5)+'" fill="'+dc+'" fill-opacity=".55"/>'; } }
        let bub=''; for(let k=0;k<16;k++){ const bx=CX+(((k*53)%100)-50)*.88, by=ys+8+((k*29)%100)/100*(rc.L[rc.L.length-1][1]*194-12); bub+='<circle cx="'+bx.toFixed(1)+'" cy="'+by.toFixed(1)+'" r="'+(1.2+(k%4)*.55)+'" fill="#fff" fill-opacity=".45" stroke="#000" stroke-opacity=".07"/>'; }
        surf=bub+surf;
      } else if(rc.ice){
        surf='<ellipse cx="'+CX+'" cy="'+ys+'" rx="'+rx+'" ry="'+ry+'" fill="#5A3820"/><ellipse cx="'+(CX-14)+'" cy="'+(ys-1)+'" rx="'+(rx*.45).toFixed(1)+'" ry="'+(ry*.4).toFixed(1)+'" fill="#fff" fill-opacity=".1"/>';
      } else {
        surf='<ellipse cx="'+CX+'" cy="'+ys+'" rx="'+rx+'" ry="'+ry+'" fill="url(#ctr)"/><ellipse cx="'+(CX-18)+'" cy="'+(ys-1)+'" rx="'+(rx*.35).toFixed(1)+'" ry="'+(ry*.3).toFixed(1)+'" fill="#fff" fill-opacity=".12"/>';
      }
      let ice='', straw='', cond='';
      if(rc.ice){
        [[78,ys-14,-12],[118,ys-18,10],[96,ys+10,6],[132,ys+16,-8],[72,ys+40,12],[112,ys+52,-6]].forEach(([cx,cy,r])=>{ ice+='<g transform="rotate('+r+' '+cx+' '+(cy+17)+')"><rect x="'+(cx-18)+'" y="'+cy+'" width="36" height="34" rx="7" fill="#EAF6FA" fill-opacity=".30" stroke="#fff" stroke-opacity=".75" stroke-width="1.6"/><path d="M'+(cx-11)+' '+(cy+9)+'L'+(cx-11)+' '+(cy+24)+'" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><rect x="'+(cx-8)+'" y="'+(cy+8)+'" width="16" height="14" rx="3" fill="#fff" fill-opacity=".14"/></g>'; });
        straw='<path d="M138 '+(ys+70)+'L162 -6" stroke="#1E6F6A" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M138 '+(ys+70)+'L162 -6" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="7 9" stroke-linecap="round" fill="none"/>';
        for(let k=0;k<12;k++){ const cy=ys+14+((k*43)%100)/100*(B-ys-40), cx=CX+(((k*61)%100)-50)*(hw(cy)-6)/55; cond+='<ellipse cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" rx="'+(1.4+(k%3)*.5)+'" ry="'+(2+(k%3)*.7)+'" fill="#fff" fill-opacity=".55"/>'; }
      }
      const steam=rc.ice?'':'<g fill="none" stroke="#8A9490" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" filter="url(#ctb)"><path d="M92 36c-9-10 9-18 0-30"/><path d="M112 36c-9-10 9-18 0-30"/><path d="M132 36c-9-10 9-18 0-30"/></g>';
      const P='M40 44L180 44L164 232Q163 238 156 238L64 238Q57 238 56 232Z';
      const saucer=rc.ice?'<ellipse cx="'+CX+'" cy="244" rx="64" ry="8" fill="#111" fill-opacity=".16"/>':'<ellipse cx="'+CX+'" cy="247" rx="100" ry="15" fill="#000" fill-opacity=".10"/><ellipse cx="'+CX+'" cy="243" rx="98" ry="14" fill="url(#cts)"/><ellipse cx="'+CX+'" cy="241" rx="76" ry="9" fill="none" stroke="#C9C9C9" stroke-width="1.4"/><ellipse cx="'+CX+'" cy="241" rx="62" ry="6.5" fill="#000" fill-opacity=".18"/>';
      return '<svg viewBox="0 0 220 270" role="img" aria-label="A glass cup showing your drink" xmlns="http://www.w3.org/2000/svg"><defs>'
        +'<clipPath id="ctc"><path d="'+P+'"/></clipPath>'
        +'<linearGradient id="ctl" gradientUnits="userSpaceOnUse" x1="0" y1="'+ys+'" x2="0" y2="'+B+'">'+stops+'</linearGradient>'
        +'<linearGradient id="ctx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>'
        +'<linearGradient id="ctg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".18" stop-color="#fff" stop-opacity=".04"/><stop offset=".8" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>'
        +'<radialGradient id="ctr"><stop offset="0" stop-color="#1E0E06"/><stop offset=".62" stop-color="#3A1F10"/><stop offset="1" stop-color="#A87238"/></radialGradient>'
        +'<linearGradient id="cts" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#DCDCDC"/></linearGradient>'
        +'<filter id="ctb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>'
        +'<g transform="translate('+CX+' 244) scale('+sc[0]+' '+sc[1]+') translate(-'+CX+' -244)">'+saucer
        +'<path d="'+P+'" fill="#fff" fill-opacity=".18"/>'
        +'<g clip-path="url(#ctc)"><rect x="30" y="'+ys+'" width="160" height="'+(B-ys+2)+'" fill="url(#ctl)"/><rect x="30" y="'+ys+'" width="160" height="'+(B-ys+2)+'" fill="url(#ctx)"/>'+surf+ice+cond
        +'<rect x="30" y="226" width="160" height="14" fill="#fff" fill-opacity=".16"/><ellipse cx="'+CX+'" cy="224" rx="58" ry="6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><rect x="30" y="44" width="160" height="196" fill="url(#ctg)"/></g>'
        +straw
        +'<path d="M52 56L60 206" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M168 60L162 150" stroke="#fff" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round" fill="none"/>'
        +'<path d="'+P+'" fill="none" stroke="#3C3C3C" stroke-opacity=".7" stroke-width="1.8" stroke-linejoin="round"/>'
        +'<ellipse cx="'+CX+'" cy="44" rx="70" ry="8" fill="#fff" fill-opacity=".14" stroke="#3C3C3C" stroke-opacity=".75" stroke-width="2"/>'
        +steam+'</g></svg>';
    };
    const cupBox=h('div',{class:'ct-cup'}), out=h('div',{class:'ct-rcpt'}), say=h('p',{class:'ct-say'});
    const dBox=h('div',{class:'ct-chips'}), sBox=h('div',{class:'ct-chips'}), mBox=h('div',{class:'ct-chips'}), mNote=h('p',{class:'ct-tn'}), sRow=h('div',{class:'ct-step'}), mRow=h('div',{class:'ct-step'});
    const chip=(label,on,fn)=>h('button',{type:'button',class:'ct-chip'+(on?' on':''),'aria-pressed':on?'true':'false',onclick:fn},label);
    const draw=()=>{
      const D=dr[st.d], milk=isMilk(D.n);
      if(!D.sz) st.s=0; if(D.sz&&st.s>=D.sz.length) st.s=D.sz.length-1;
      dBox.replaceChildren(...dr.map((d,i)=>chip(d.n,st.d===i,()=>{ st.d=i; draw(); })));
      sRow.style.display=D.sz?'':'none';
      if(D.sz) sBox.replaceChildren(...D.sz.map(([a,p],i)=>chip(a+'  $'+m2(p),st.s===i,()=>{ st.s=i; draw(); })));
      mRow.style.display=milk?'':'none';
      mBox.replaceChildren(...['Regular milk','Plant milk'].map((t,i)=>chip(t,st.milk===i,()=>{ st.milk=i; draw(); })));
      mNote.textContent='Plant milk is available for coffee drinks. Ask about any extra charge when you order.';
      cupBox.innerHTML=cup();
      const size=D.sz?D.sz[st.s][0]:(D.note||''), price=D.sz?D.sz[st.s][1]:D.one;
      const row=(a,c,cls)=>h('div',{class:'ct-rl'+(cls?' '+cls:'')},h('span',null,a),h('b',null,c));
      out.replaceChildren(...[row((D.sz?size+' ':'')+D.n+(D.sz?'':(size?', '+size.toLowerCase():'')),'$'+m2(price)),milk?row(st.milk?'Plant milk':'Regular milk','ask'):null,row('Total','$'+m2(price),'t')].filter(Boolean));
      say.textContent='“One '+(D.sz?size+' ':'')+D.n.toLowerCase().replace(/^espresso$/,'double espresso')+(milk&&st.milk?' with plant milk':'')+', please.”';
    };
    draw();
    const step=(el,n,t,...k)=>{ el.append(h('b',null,n),h('div',null,h('h3',null,t),k)); return el; };
    step(sRow,'2','Pick a size',sBox); step(mRow,'3','Pick a milk',mBox,mNote);
    drink=h('section',{class:'ct-sec ct-drink',id:'ct-drink'},wrap(
      band('02','Build your drink','ct-band-w'),
      h('div',{class:'ct-form'},
        h('div',{class:'ct-steps'},h('div',{class:'ct-step'},h('b',null,'1'),h('div',null,h('h3',null,'Pick a drink'),dBox)),sRow,mRow),
        h('aside',{class:'ct-ticket'},cupBox,h('h3',null,'Your drink'),out,say,callBtn('ct-btn-k','Call to order '+(C.phoneTxt||'')),h('p',{class:'ct-fine2'},'Sizes and prices come from the menu above and do not include tax.')))));
  }

  /* about */
  const A=Array.isArray(x.about3)&&x.about3.length?x.about3:[['Family owned','A local, family-run coffee shop in downtown Lancaster.'],['Antique teacups and plants','A cozy, eclectic room, a good spot for breakfast, a meeting, studying or just relaxing.'],['Vegan-friendly','A vegan burrito and an Impossible burger panini on the food menu.']];
  const about=h('section',{class:'ct-sec ct-aboutsec',id:'ct-about'},wrap(
    band(drink?'03':'02',x.aboutTitle||'Come in and stay a while','ct-band-w'),
    h('div',{class:'ct-ab'},
      h('p',{class:'ct-big'},C.about||'The Coffee Tree is a cozy, family-owned coffee shop in downtown Lancaster, Wisconsin, serving espresso drinks, breakfast all day, paninis and fresh baked goods.'),
      h('ul',{class:'ct-pts'},A.map(([t,p])=>h('li',null,h('h3',null,t),h('p',null,p)))))));
  const n0=drink?3:2;
  const revs=C.reviews.slice(0,3);
  const rv=revs.length?h('section',{class:'ct-sec ct-rvsec'},wrap(band('0'+(n0+1),'What guests say'),h('div',{class:'ct-rvs'},revs.map(r=>h('figure',{class:'ct-rv'},h('blockquote',null,short(r.text,220)),h('figcaption',null,r.name))),h('p',{class:'ct-fine'},'Reviews from Google.')))):null;

  /* visit */
  const hrs=C.hasHours?h('div',{class:'ct-hrsbox'},h('h3',null,'Hours'),h('div',{class:'ct-hl'},DAYS.map((d,i)=>{ const v=C.hours[i]; const cl=!v||/closed/i.test(v); return h('div',{class:'ct-sr'+(i===todayIx()?' today':'')},h('span',null,d),h('b',null,cl?'Closed':v)); })),h('p',{class:'ct-fine2'},'Hours as listed online. Call to confirm.')):null;
  const info=h('div',{class:'ct-info'},
    C.tel?h('a',{class:'ct-phone',href:C.tel},C.phoneTxt):null,
    addrTxt?h('p',{class:'ct-addr'},addrTxt):null,
    h('div',{class:'ct-cta'},callBtn('ct-btn-k'),C.maps?h('a',{class:'ct-btn ct-btn-o',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null),
    C.fb?h('p',{class:'ct-fb'},h('a',{href:C.fb,target:'_blank',rel:'noopener'},'Find us on Facebook')):null);
  const visit=h('section',{class:'ct-sec ct-visit',id:'ct-visit'},wrap(band('0'+(n0+(rv?2:1)),'Visit'),h('div',{class:'ct-2c'+(hrs?'':' solo')},info,hrs)));
  /* review highlights (written in our words, no names or ratings), only when the studio has no real reviews */
  const RJ='https://www.restaurantji.com/wi/lancaster/the-coffee-tree-llc-/';
  const said=rv?null:h('section',{class:'ct-sec ct-said',id:'ct-said'},wrap(band('0'+(n0+2),'What guests say'),
    h('ul',{class:'ct-sg'},[['Friendly, quick service','Guests describe the staff as friendly and helpful, and the service as efficient.','#1E6F6A','#fff'],['A cozy, eclectic room','Antique teacups and plants make it a favorite spot to sit for breakfast, a meeting or some studying.','#C8502A','#fff'],['Fresh food and baked goods','Breakfast burritos and baked goods made daily come up again and again.','#F2B632','#111'],['Plenty for vegans','Guests call out the vegan burrito and the Impossible burger panini.','#2E5A3A','#fff']].map(([t,p,bg,fg])=>h('li',{style:'background:'+bg+';color:'+fg},h('h3',null,t),h('p',null,p)))),
    h('p',{class:'ct-fine'},'A summary of what guests mention in public reviews and listings. ',h('a',{href:RJ,target:'_blank',rel:'noopener'},'Read the reviews on RestaurantJi'))));
  const foot=h('footer',{class:'ct-foot'},wrap(h('img',{src:seal,alt:'',width:'56',height:'56'}),h('div',null,h('b',null,name),h('span',null,[addrTxt,C.phoneTxt].filter(Boolean).join('  /  '))),h('em',null,'© '+new Date().getFullYear()+' '+name)));
  return h('div',{class:'demo ct on'},nav,hero,strip,menu,drink,about,rv,visit,said,foot);
}

/* ===================== EXPERT LAWNS (bubble look, season scene) ===================== */
function elawn(C){
  const x=C.x||{}, name=C.name||'Expert Lawns', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const digits=(C.phone||'').replace(/\D/g,'').slice(-10);
  const smsHref=body=>digits.length===10?'sms:+1'+digits+(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body):'';
  const heads=String(x.headline||'Every season,|handled.').split('|');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go=id=>()=>scrollTo(id);
  const callBtn=(cls,label)=>C.tel?h('a',{class:'el-btn '+cls,href:C.tel},ico('phone',18,''),label||('Call '+C.phoneTxt)):null;
  const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const seasonOf=m=>m===11||m<2?'win':m<5?'spr':m<8?'sum':'fal';
  const SN={win:'Winter',spr:'Spring',sum:'Summer',fal:'Fall'};
  const SAY={win:'Snow and ice management. Parking lots and sidewalks stay clear and safe so business keeps moving.',spr:'The lawn wakes up. Fertilizing, weed control and the first mows of the year.',sum:'Mowing, weed control and tree work keep the property looking sharp.',fal:'Fertilizing and pruning get lawns and trees ready, with snow season close behind.'};
  const SV=[
    {id:'fert',t:'Fertilizing',d:'Feeding the lawn so it grows thick and green.',m:[3,4,8,9],s:'Spring and fall',p:'M7 8h10l1 12H6L7 8zM9 8V5h6v3M9 13h6'},
    {id:'weed',t:'Weed control',d:'Treatments that keep weeds from taking over the turf.',m:[3,4,5,6,7,8,9],s:'Spring to fall',p:'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19L14 10'},
    {id:'mow',t:'Mowing',d:'Regular mowing to keep the property clean and sharp.',m:[3,4,5,6,7,8,9],s:'Spring to fall',p:'M4 20l2-8 2 8M10 20l2-15 2 15M16 20l2-8 2 8'},
    {id:'prune',t:'Tree pruning',d:'Trimming for trees that are healthy, safe and good looking.',m:[1,2,9,10],s:'Late fall to early spring',p:'M6 4l12 16M18 4L6 20M4 12h4M16 12h4'},
    {id:'tree',t:'Tree care and removal',d:'Advice on caring for your trees, and removal when one has to go.',m:[0,1,2,3,4,5,6,7,8,9,10,11],s:'When needed',p:'M12 3l6 8h-3l4 6H5l4-6H6l6-8zM12 17v4'},
    {id:'snow',t:'Snow removal',d:'Parking lots and sidewalks cleared with the company’s own equipment.',m:[10,11,0,1,2],s:'Winter',p:'M12 2v20M3 7l18 10M21 7L3 17'},
    {id:'ice',t:'Ice management',d:'Keeping lots and walkways safe when the temperature drops.',m:[10,11,0,1,2],s:'Winter',p:'M12 3l4 4-4 4-4-4 4-4zM12 13l4 4-4 4-4-4 4-4z'}];
  const svgI=(p,sz)=>{ const d=document.createElement('div'); d.innerHTML='<svg viewBox="0 0 24 24" width="'+(sz||28)+'" height="'+(sz||28)+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>'; return d.firstChild; };
  const raw=(html)=>{ const d=document.createElement('div'); d.innerHTML=html; return d.firstChild; };
  const mark=cls=>raw('<svg class="'+(cls||'')+'" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#B8E85B"/><path d="M10 29C10 17 17 11 30 10c0 12-6 19-20 19z" fill="#0F4A2B"/><path d="M11 28L23 17" stroke="#B8E85B" stroke-width="2.4" stroke-linecap="round"/></svg>');
  const wave=(fill,flip)=>raw('<svg class="el-wave'+(flip?' flip':'')+'" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C180 0 360 0 540 28S900 76 1080 52 1320 8 1440 24V80H0z" fill="'+fill+'"/></svg>');
  const wrap=(...k)=>h('div',{class:'el-wrap'},k);
  const head=(eyebrow,title,sub)=>h('div',{class:'el-head rv'},h('span',{class:'el-eye'},eyebrow),h('h2',null,title),sub?h('p',null,sub):null);

  /* nav */
  const nav=h('header',{class:'el-nav'},h('div',{class:'el-navin'},
    h('a',{class:'el-brand',href:'#',onclick:e=>{ e.preventDefault(); window.scrollTo({top:0,behavior:reduce?'auto':'smooth'}); }},mark('el-logo'),h('b',null,name)),
    h('nav',{class:'el-links'},[['Seasons','el-stage'],['Get a bid','el-quote'],['Services','el-svc'],['Contact','el-visit']].map(([t,id])=>h('button',{type:'button',onclick:go(id)},t))),
    callBtn('hot sm','Call now')));

  /* scene: rounded illustrated window */
  const cloud=(cls,x0,y0,s)=>'<g transform="translate('+x0+' '+y0+') scale('+s+')"><g class="cloud '+cls+'"><ellipse cx="40" cy="30" rx="44" ry="16"/><circle cx="26" cy="20" r="16"/><circle cx="52" cy="14" r="20"/></g></g>';
  const tree=(tx,ty,s,cls)=>'<g transform="translate('+tx+' '+ty+') scale('+s+')"><g class="tree '+cls+'"><rect class="trunk" x="-7" y="-6" width="14" height="52" rx="7"/><circle class="can" cx="0" cy="-34" r="36"/><circle class="can" cx="-26" cy="-12" r="25"/><circle class="can" cx="26" cy="-12" r="25"/></g></g>';
  const wheel=(cx,cy,r)=>'<g transform="translate('+cx+' '+cy+')"><circle r="'+r+'" fill="#1b2c23"/><g class="spin"><circle r="'+(r*.55)+'" fill="#d9e5dc"/><path d="M0 -'+(r*.55)+'V'+(r*.55)+'M-'+(r*.55)+' 0H'+(r*.55)+'" stroke="#1b2c23" stroke-width="3" stroke-linecap="round"/></g></g>';
  const SCENE='<svg class="el-scene" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
   +'<defs><linearGradient id="elsky" x1="0" y1="0" x2="0" y2="1"><stop class="g1" offset="0"/><stop class="g2" offset="1"/></linearGradient></defs>'
   +'<rect width="600" height="600" fill="url(#elsky)"/>'
   +'<g class="sun"><g class="rays"><circle r="64" class="halo"/><path d="M0-64V-86M0 64V86M-64 0H-86M64 0H86M-45-45L-61-61M45 45L61 61M45-45L61-61M-45 45L-61 61" stroke-linecap="round" stroke-width="6"/></g><circle r="40" class="disc"/></g>'
   +cloud('c1',40,90,1)+cloud('c2',330,60,.8)+cloud('c3',180,170,.6)
   +'<path class="hill1" d="M0 392C90 330 210 322 310 362S510 376 600 330V600H0z"/>'
   +'<path class="hill2" d="M0 448C120 404 250 414 370 442S540 430 600 414V600H0z"/>'
   +tree(92,438,1,'t1')+tree(512,428,.82,'t2')+tree(402,446,.52,'t3')
   +'<path class="turf" d="M0 486C140 458 300 474 450 482S560 474 600 466V600H0z"/>'
   +'<g class="stripes"><path d="M0 512C150 490 320 504 600 492V516C330 530 170 518 0 538z"/><path d="M0 560C160 540 330 552 600 542V572C340 584 170 572 0 596z"/></g>'
   +'<path class="snow" d="M0 486C140 458 300 474 450 482S560 474 600 466V600H0z"/>'
   +'<g class="snowdrift"><ellipse cx="70" cy="560" rx="70" ry="22"/><ellipse cx="540" cy="552" rx="80" ry="24"/></g>'
   +'<g class="mower"><g class="bob">'
   +wheel(22,-28,28)+'<rect x="6" y="-70" width="92" height="34" rx="16" fill="#B8E85B" stroke="#0F4A2B" stroke-width="3"/><rect x="0" y="-98" width="30" height="34" rx="12" fill="#1E7A46"/><circle cx="16" cy="-112" r="13" fill="#F2C9A0"/><path d="M3-114a13 13 0 0126 0z" fill="#0F4A2B"/><rect x="64" y="-62" width="46" height="24" rx="11" fill="#1E7A46"/><rect x="92" y="-26" width="58" height="20" rx="10" fill="#0F4A2B"/><circle cx="128" cy="-12" r="11" fill="#1b2c23"/><path d="M34-70L52-96" stroke="#0F4A2B" stroke-width="5" stroke-linecap="round"/>'
   +'<g class="clip"><circle cx="160" cy="-18" r="4"/><circle cx="170" cy="-30" r="3"/><circle cx="154" cy="-34" r="3.5"/></g></g></g>'
   +'<g class="plow"><g class="bob">'
   +'<rect x="0" y="-66" width="76" height="34" rx="10" fill="#1E7A46"/><path d="M76-32V-74Q76-90 92-90H116Q128-90 134-76L148-50V-32z" fill="#B8E85B" stroke="#0F4A2B" stroke-width="3"/><path d="M92-80H114Q120-80 124-72L132-56H92z" fill="#BEE6F7"/><rect x="124" y="-58" width="38" height="26" rx="10" fill="#B8E85B" stroke="#0F4A2B" stroke-width="3"/>'
   +'<path d="M168-70Q200-56 192-4L162-4Z" fill="#FFC933" stroke="#0F4A2B" stroke-width="3" stroke-linejoin="round"/><path d="M158-40L170-40" stroke="#0F4A2B" stroke-width="5" stroke-linecap="round"/><circle class="beacon" cx="100" cy="-98" r="7" fill="#FF7A1A"/><circle cx="160" cy="-44" r="4" fill="#fff"/>'
   +wheel(36,-24,24)+wheel(134,-24,24)
   +'<g class="spray"><circle cx="196" cy="-30" r="5"/><circle cx="206" cy="-44" r="4"/><circle cx="200" cy="-18" r="3.5"/></g></g></g>'
   +'</svg>';
  const sceneBox=h('div',{class:'el-blob'}); sceneBox.innerHTML=SCENE;
  const fx=h('div',{class:'el-fx','aria-hidden':'true'}); for(let i=0;i<30;i++){ fx.append(h('i',{style:'left:'+(Math.random()*100).toFixed(1)+'%;--s:'+(6+Math.random()*9).toFixed(1)+'px;--t:'+(6+Math.random()*7).toFixed(1)+'s;--dl:-'+(Math.random()*12).toFixed(1)+'s;--dx:'+((Math.random()*60)-30).toFixed(0)+'px'})); }
  sceneBox.append(fx);
  const sun=sceneBox.querySelector('.sun');
  const bub=(cls,p,txt)=>h('span',{class:'el-fb '+cls,'aria-hidden':'true'},svgI(p,22),h('em',null,txt));
  const frame=h('div',{class:'el-frame'},sceneBox,bub('b1',SV[2].p,'Lawns'),bub('b2',SV[4].p,'Trees'),bub('b3',SV[5].p,'Snow'));
  const hero=h('div',{class:'el-hero'},wrap(h('div',{class:'el-hgrid'},
    h('div',{class:'el-hl'},
      h('span',{class:'el-eye'},'Lawn care, trees and snow removal'),
      h('h1',null,heads[0],heads[1]?[h('br'),h('span',null,heads[1])]:null),
      h('p',null,'Owner-operated in Dubuque. Fertilizing, weed control and mowing when it is green. Snow and ice management when it is not.'),
      h('div',{class:'el-cta'},callBtn('hot'),h('button',{type:'button',class:'el-btn soft',onclick:go('el-quote')},'Get a bid'))),
    frame)));

  /* weather: National Weather Service forecast for Dubuque */
  const WI={sun:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',cloud:'M7 18a4 4 0 010-8 5 5 0 019.6 1.2A3.5 3.5 0 0117 18z',part:'M7 18a4 4 0 010-8 5 5 0 019.6 1.2A3.5 3.5 0 0117 18zM6 7L5 5M3 10H1',snow:'M12 2v20M3 7l18 10M21 7L3 17',rain:'M7 15a4 4 0 010-7 5 5 0 019.6 1A3.5 3.5 0 0117 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3',storm:'M7 15a4 4 0 010-7 5 5 0 019.6 1A3.5 3.5 0 0117 15zM12 14l-3 4h4l-2 4'};
  const wxCond=t=>{ t=(t||'').toLowerCase(); if(/snow|flurr|blizzard|wintry|sleet|freezing|ice pellet/.test(t)) return 'snow'; if(/thunder/.test(t)) return 'storm'; if(/rain|shower|drizzle/.test(t)) return 'rain'; if(/partly|mostly sunny|mostly clear/.test(t)) return 'part'; if(/cloud|overcast|fog/.test(t)) return 'cloud'; return 'sun'; };
  const wxTitle=h('h3',{class:'el-wxt'},'Be ready for the next storm'), wxSub=h('p',{class:'el-wxs'},'Call now and be prepared. '+name+' handles snow and ice management for parking lots and sidewalks.'), wxDays=h('div',{class:'el-wxd'}), wxSrc=h('p',{class:'el-fine el-wxf'},'');
  const wxBar=h('div',{class:'el-wxwrap'},wrap(h('div',{class:'el-wx'},h('div',{class:'el-wxl'},h('span',{class:'el-eye'},'Dubuque weather this week'),wxTitle,wxSub,h('div',{class:'el-cta'},callBtn('hot','Call now'),h('button',{type:'button',class:'el-btn soft',onclick:go('el-quote')},'Get a bid'))),h('div',{class:'el-wxr'},wxDays,wxSrc))));
  function wxLoad(){ if(typeof fetch!=='function') return;
    fetch('https://api.weather.gov/points/42.5006,-90.6646').then(r=>r.ok?r.json():Promise.reject()).then(j=>fetch(j.properties.forecast)).then(r=>r.ok?r.json():Promise.reject()).then(j=>{
      const per=(j.properties&&j.properties.periods)||[]; const days=[], idx={};
      per.forEach(p=>{ const k=String(p.startTime).slice(0,10); let d=idx[k]; if(!d){ if(days.length>=7) return; d=idx[k]={k,hi:null,lo:null,text:'',cond:''}; days.push(d); }
        if(p.isDaytime){ d.hi=p.temperature; d.text=p.shortForecast; d.cond=wxCond(p.shortForecast); } else { d.lo=p.temperature; if(!d.text){ d.text=p.shortForecast; d.cond=wxCond(p.shortForecast); } } });
      if(!days.length) return;
      const today=new Date().toISOString().slice(0,10), dn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      const lab=(d,i)=>i===0?'Today':dn[new Date(d.k+'T12:00:00').getDay()];
      wxDays.replaceChildren(...days.map((d,i)=>h('div',{class:'el-wd'+(d.cond==='snow'?' sn':''),title:d.text},h('b',null,lab(d,i)),svgI(WI[d.cond]||WI.sun,26),h('span',null,(d.hi!=null?d.hi+'°':'--')+(d.lo!=null?' / '+d.lo+'°':'')))));
      const sd=days.findIndex(d=>d.cond==='snow'), cold=days.some(d=>d.lo!=null&&d.lo<=32), warm=new Date().getMonth()>=3&&new Date().getMonth()<=9;
      if(sd>=0){ const w=sd===0?'today':sd===1?'tomorrow':'on '+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(days[sd].k+'T12:00:00').getDay()]; wxTitle.textContent='Snow or ice in the forecast '+w; wxSub.textContent='Call now and be prepared. '+name+' clears parking lots and sidewalks so your property stays open and safe.'; }
      else if(cold&&!warm){ wxTitle.textContent='Freezing nights this week'; wxSub.textContent='Ice can form on lots and walkways. Call now and be prepared with '+name+'.'; }
      else if(warm){ wxTitle.textContent='A good week for your lawn'; wxSub.textContent='Call now to get your lawn and trees on the schedule with '+name+'.'; }
      else { wxTitle.textContent='No snow in the forecast this week'; wxSub.textContent='Call now to line up service before the next storm.'; }
      wxSrc.textContent='Forecast for Dubuque, Iowa from the National Weather Service. It updates automatically.';
    }).catch(()=>{}); }
  wxLoad();

  /* month slider */
  let cur=new Date().getMonth(), timer=0, playing=false;
  const stage=h('section',{class:'el-stage s-win',id:'el-stage'});
  const range=h('input',{type:'range',min:'0',max:'11',step:'1',value:String(cur),class:'el-range','aria-label':'Month of the year'});
  const ticks=h('div',{class:'el-ticks'},MN.map((m,i)=>h('button',{type:'button','aria-label':m,onclick:()=>{ set(i); stop(); }},m.slice(0,3))));
  const monthTitle=h('h3',{class:'el-mt'}), monthSay=h('p',{class:'el-ms'}), chips=h('div',{class:'el-chips'});
  const playBtn=h('button',{type:'button',class:'el-btn soft sm el-play',onclick:()=>{ playing?stop():start(); }},'Play the year');
  function stop(){ playing=false; clearInterval(timer); playBtn.textContent='Play the year'; }
  function start(){ playing=true; playBtn.textContent='Pause'; clearInterval(timer); timer=setInterval(()=>set((cur+1)%12),1200); }
  const cards=[];
  function set(m){ cur=m; range.value=String(m); const s=seasonOf(m);
    stage.className='el-stage s-'+s; ticks.childNodes.forEach((b,i)=>b.classList.toggle('on',i===m));
    const f=m/11; sun.style.transform='translate('+(120+f*360).toFixed(0)+'px,'+(150-Math.sin(f*Math.PI)*46).toFixed(0)+'px)';
    range.style.setProperty('--pos',(f*100).toFixed(1)+'%');
    monthTitle.textContent='In '+MN[m]+': '+SN[s]; monthSay.textContent=SAY[s];
    const act=SV.filter(v=>v.m.indexOf(m)>=0); chips.replaceChildren(...act.map(v=>h('span',{class:'el-chip'},svgI(v.p,16),v.t)));
    cards.forEach((c,i)=>c.classList.toggle('hot',SV[i].m.indexOf(m)>=0&&SV[i].id!=='tree')); }
  range.addEventListener('input',()=>{ stop(); set(+range.value); });
  const panel=h('div',{class:'el-panel'},wrap(h('div',{class:'el-pin'},
    h('div',{class:'el-pl'},h('span',{class:'el-eye'},'Drag through the year'),monthTitle,monthSay,chips,h('p',{class:'el-fine'},'Typical Iowa timing. The crew sets the real schedule with you.')),
    h('div',{class:'el-pr'},range,ticks,playBtn))));
  stage.append(wxBar,hero,panel);

  /* services: floating bubbles */
  const blobs=h('div',{class:'el-blobs'},SV.map((v,i)=>{ const c=h('div',{class:'el-bl rv b'+(i%4),style:'--d:'+((i%4)*.08)+'s'},h('span',{class:'el-ib'},svgI(v.p,30)),h('h3',null,v.t),h('p',null,v.d),h('span',{class:'el-tag'},v.s)); cards.push(c); return c; }));
  const svc=h('section',{class:'el-sec el-svcsec',id:'el-svc'},wrap(head('Services','Everything the property needs, all year.','The bubbles light up for the month you pick above.'),blobs));

  /* how it works */
  const HW=[['Tell us about the property','Use the form below or just call. Say what you manage and what you need.'],['Get a bid','Expert Lawns comes back with a bid for the property.'],['Relax all year','Lawn care when it is green, snow and ice management when it is not.']];
  const how=h('section',{class:'el-sec el-how',id:'el-how'},wrap(head('How it works','Three easy steps.'),
    h('div',{class:'el-steps'},HW.map(([t,p],i)=>h('div',{class:'el-step rv',style:'--d:'+(i*.12)+'s'},h('span',{class:'el-sn'},String(i+1)),h('b',null,t),h('p',null,p))))));

  /* quote: chat style bid request */
  const PR=['A business','An HOA or community','A home'], SZ=['Small','Medium','Large','Not sure'], TM=['Season contract','One-time job'], picked=new Set(); let prop='', size='', term='';
  const single=(arr,get,setv)=>{ const row=h('div',{class:'el-opts'},arr.map(p=>h('button',{type:'button',class:'el-opt',onclick:()=>{ setv(get()===p?'':p); row.childNodes.forEach(b=>b.classList.toggle('on',b.textContent===get())); upd(); }},p))); return row; };
  const prRow=single(PR,()=>prop,v=>{prop=v;}), szRow=single(SZ,()=>size,v=>{size=v;}), tmRow=single(TM,()=>term,v=>{term=v;});
  const svRow=h('div',{class:'el-opts'},SV.map(v=>h('button',{type:'button',class:'el-opt',onclick:e=>{ const b=e.currentTarget; picked.has(v.t)?picked.delete(v.t):picked.add(v.t); b.classList.toggle('on'); upd(); }},v.t)));
  const note=h('input',{type:'text',class:'el-in',placeholder:'Address or anything else we should know (optional)',maxlength:'120','aria-label':'Address or notes',oninput:()=>upd()});
  const msgEl=h('p',{class:'el-msg'});
  const smsBtn=h('a',{class:'el-btn hot big',href:smsHref('x')||'#'},'Text my request');
  const msg=()=>{ const l=[...picked]; const what=l.length?l.join(', ').replace(/, ([^,]*)$/,l.length>1?' and $1':', $1'):'lawn care and snow removal'; const bits=[term?term.toLowerCase():'',size&&size!=='Not sure'?size.toLowerCase()+' property':''].filter(Boolean); const n=(note.value||'').trim();
    return 'Hi '+name+', I manage '+(prop?prop.toLowerCase():'a property')+' in Dubuque and would like a bid for '+what+(bits.length?' ('+bits.join(', ')+')':'')+'.'+(n?' '+n+'.':'')+' Thank you!'; };
  function upd(){ msgEl.textContent=msg(); smsBtn.href=smsHref(msg())||'#'; }
  const quote=h('section',{class:'el-quotesec',id:'el-quote'},wave('#0F4A2B'),h('div',{class:'el-qin'},wrap(head('Request a bid','Tell us what you manage.','Pick what fits and send it as a text. Nothing is sent until you tap the button.'),
    h('div',{class:'el-q rv'},
      h('div',{class:'el-chat'},h('p',{class:'el-say'},'What kind of property do you look after?'),prRow,h('p',{class:'el-say'},'What do you need?'),svRow,h('p',{class:'el-say'},'Season contract or a one-time job?'),tmRow,h('p',{class:'el-say'},'About how big is the property?'),szRow,h('p',{class:'el-say'},'Anything else?'),note),
      h('div',{class:'el-phonewrap'},h('div',{class:'el-phone'},h('div',{class:'el-ph-h'},mark('el-logo sm'),h('b',null,name)),h('div',{class:'el-ph-b'},msgEl)),smsBtn,callBtn('soft','Or call '+(C.phoneTxt||'')))))));
  upd();

  /* about */
  const AB=[['Owner-operated','A local company run by its owner.'],['Turf specialists','Experienced lawn specialists handle the fertilizing and weed control.'],['Its own snow equipment','Snow removal is done with the company’s own fleet.'],['Built for commercial','Businesses and HOAs are the focus, with residential properties served too.']];
  const about=h('section',{class:'el-sec el-about',id:'el-about'},wrap(head('Why '+name,'One local company, spring through snow.'),
    h('div',{class:'el-abg'},AB.map(([t,p],i)=>h('div',{class:'el-ab rv b'+i,style:'--d:'+(i*.08)+'s'},h('b',null,t),h('p',null,p)))),
    h('p',{class:'el-fine dk'},'Details come from public business listings. Hours, service area and pricing are to be confirmed with '+name+'.')));

  /* contact */
  const visit=h('section',{class:'el-sec el-visitsec',id:'el-visit'},wrap(head('Contact','Let’s keep your property in shape.'),
    h('div',{class:'el-2c'},h('div',{class:'el-box rv'},h('span',{class:'el-lbl'},name),addrTxt?h('p',{class:'el-addr'},ico('pin',18,''),addrTxt):null,C.tel?h('p',{class:'el-addr'},ico('phone',18,''),h('a',{href:C.tel},C.phoneTxt)):null,
      h('p',{class:'el-area'},'Based in Dubuque, Iowa.'),h('div',{class:'el-cta'},callBtn('hot'),C.maps?h('a',{class:'el-btn soft',href:C.maps,target:'_blank',rel:'noopener'},'Directions'):null)),
      C.hasHours?h('div',{class:'el-box el-hrs rv'},h('span',{class:'el-lbl'},'Hours'),hoursRows(C),h('p',{class:'el-fine'},'Hours are as listed online. Call to confirm.')):null)));
  const foot=h('footer',{class:'el-foot'},wrap(mark('el-logo sm'),h('b',null,name),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('em',null,'© '+new Date().getFullYear()+' '+name)));
  set(cur);
  return h('div',{class:'demo el on'},nav,stage,wave('#F3FBF1',false),quote,svc,how,about,visit,foot);
}

function bloomTattoo(C){
  const x=C.x, name=C.name||'Bloom Tattoo', addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const book=/^https:\/\/[^\s"'<>]+$/.test(x.bookUrl||'')?x.bookUrl:'';
  const digits=C.phone.replace(/\D/g,'').slice(-10);
  const smsHref=body=>digits.length===10?'sms:+1'+digits+(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body):'';
  const st=bwStatus(C), heads=String(x.headline||'Custom ink,|made together.').split('|');
  const bookBtn=(cls,label)=>book?h('a',{class:'bl-btn '+cls,href:book,target:'_blank',rel:'noopener'},label||'Book on Vagaro',ico('arrow',16,'')):null;
  const callBtn=(cls,label)=>C.tel?h('a',{class:'bl-btn '+cls,href:C.tel},ico('phone',16,''),label||('Call '+C.phoneTxt)):null;
  const go=id=>()=>scrollTo(id);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hd=(n,t,p)=>h('div',{class:'bl-head rv'},h('span',{class:'bl-num'},n),h('h2',null,t),p?h('p',null,p):null);
  const sec=(id,cls,...kids)=>h('section',{class:'bl-sec '+(cls||''),id},h('div',{class:'bl-wrap'},kids));
  const ART=[['rose','Rose','Illustrative color'],['flower','Bloom','Ornamental'],['rosebud','Rosebud','Illustrative color'],['moth','Butterfly','Neo-traditional'],['dagger','Dagger','Neo-traditional'],['snake','Snake','Neo-traditional'],['orn','Sun ornament','Ornamental']];
  const artM=k=>k==='flower'?BLA.flower(7,76,30):BLA[k]();

  /* ---- top, nav ---- */
  const top=h('div',{class:'bl-top'},h('div',{class:'bl-wrap bl-top-in'},st?h('span',{class:'bl-st'},h('i',{class:'bl-dot'+(st.open?' on':'')}),h('b',null,st.text),' '+st.sub):null,h('span',{class:'bl-age'},'18+ only')));
  const nav=h('header',{class:'bl-nav'},h('div',{class:'bl-wrap bl-nav-in'},
    h('a',{class:'bl-brand',href:'#',onclick:e=>{ e.preventDefault(); scrollTo('b-top'); }},blSvg(BLA.flower(6,44,22),'bl-mk'),h('b',null,'BLOOM'),h('i',null,'TATTOO')),
    h('nav',{class:'bl-links'},[['b-gal','Gallery'],['b-try','Try it on'],['b-care','Healing'],['b-faq','FAQ'],['b-visit','Visit']].map(([id,l])=>h('button',{type:'button',onclick:go(id)},l))),
    h('div',{class:'bl-nav-r'},callBtn('ghost sm','Call'),bookBtn('hot sm','Book'))));

  /* ---- cover: flash wall ---- */
  const wall=[['rose',4,8,150,-12,'w'],['dagger',66,2,120,9,'o'],['moth',78,40,150,-8,'w'],['snake',40,52,110,14,'o'],['flower',2,54,130,10,'o'],['orn',86,76,100,-14,'w']];
  const coll=h('div',{class:'bl-coll','aria-hidden':'true'},wall.map(([k,l,t,w,r,c],i)=>h('div',{class:'bl-fl '+c,style:'left:'+l+'%;top:'+t+'%;width:'+w+'px;transform:rotate('+r+'deg);animation-delay:'+(i*.35)+'s'},blSvg(artM(k)))));
  const rvSlot=h('div',{class:'bl-rvslot'});
  const hero=h('section',{class:'bl-hero',id:'b-top'},coll,h('div',{class:'bl-wrap bl-hero-in'},
    h('span',{class:'bl-kick'},[C.cat||'Tattoo studio',(C.city||'Dubuque, IA')].join(' / ')),
    h('h1',null,h('span',null,heads[0]),heads[1]?h('span',{class:'ol'},heads[1]):null),
    h('p',{class:'bl-lead'},C.tag||'Josh Clicquennoi works with you on the design, from first idea to finished piece.'),
    h('div',{class:'bl-cta'},bookBtn('hot'),callBtn('ghost')),rvSlot));
  const MQ=['Black and grey realism','Neo-traditional','Illustrative color','Ornamental','Custom designs','Dubuque, Iowa'];
  const mqItems=()=>MQ.map(t=>h('span',null,t));
  const marquee=h('div',{class:'bl-mq','aria-hidden':'true'},h('div',{class:'bl-mq-in'},mqItems(),mqItems(),mqItems(),mqItems()));

  /* ---- gallery slideshow (auto-advancing) ---- */
  const real=(Array.isArray(x.gallery)?x.gallery:[]).filter(u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)).slice(0,12);
  const SAMPLE=[
    ['rose','Illustrative color','Rose on a forearm',{skin:2,ang:-16,cx:.64,cy:.5,R0:158,R1:122,bulge:[-380,26,230],dia:2.9,size:3.3,rot:0,ink:'#16120f',vein:1,hair:1}],
    ['moth','Neo-traditional','Butterfly on a calf',{skin:1,ang:98,cx:.36,cy:.5,R0:150,R1:96,bulge:[-170,44,240],dia:4.2,size:3.6,rot:-8,ink:'#14110f',hair:1,sy:-.4}],
    ['dagger','Neo-traditional','Dagger on a forearm',{skin:3,ang:14,cx:.64,cy:.5,R0:150,R1:116,bulge:[-380,24,230],dia:3,size:4.6,rot:0,ink:'#0f0d0c',vein:1,hair:1}],
    ['sphere','Black and grey realism','Soft shading on an upper arm',{skin:1,ang:-72,cx:.36,cy:.5,R0:150,R1:166,bulge:[40,30,200],dia:3.6,size:3.8,rot:0,ink:'#1b1b1b',hair:1}],
    ['orn','Ornamental','Sun ornament on a forearm',{skin:0,ang:-6,cx:.64,cy:.5,R0:152,R1:120,bulge:[-380,22,230],dia:2.8,size:2.9,rot:0,ink:'#1c1613',vein:1}],
    ['snake','Illustrative color','Snake on a thigh',{skin:4,ang:78,cx:.36,cy:.5,R0:230,R1:190,bulge:[-100,26,260],dia:6,size:5.6,rot:12,ink:'#0c0b0b',hair:1}]];
  const slides=real.length?real.map((u,i)=>({img:u,cap:'Work by Josh Clicquennoi',sub:'Photo '+(i+1)})):SAMPLE.map(([k,sty,t,sc])=>({art:k,cap:t,sub:sty,sc}));
  const stage=h('div',{class:'bl-stage',tabindex:'0','aria-roledescription':'carousel','aria-label':'Tattoo gallery'});
  const slEls=slides.map((s,i)=>{ const el=h('figure',{class:'bl-slide'+(i===0?' on':''),'aria-hidden':i===0?'false':'true',style:s.bg?'background:'+s.bg:null},
      s.img?h('img',{src:s.img,alt:'Tattoo by Josh Clicquennoi, photo '+(i+1),loading:i?'lazy':'eager'}):(s.cv=h('canvas',{class:'bl-slcv',width:'960',height:'540',role:'img','aria-label':s.cap+', sample art'})),
      h('figcaption',null,h('b',null,s.cap),h('span',null,s.sub))); stage.append(el); return el; });
  setTimeout(()=>{ paintSlide(0); paintSlide(1); },0);
  const bar=h('i',{class:'bl-bar'}), count=h('span',{class:'bl-count'},'01 / '+String(slides.length).padStart(2,'0'));
  let cur=0, paused=false, tick=null, inView=true; const ms=4600;
  const dots=slides.map((s,i)=>h('button',{type:'button',class:'bl-dot2'+(i===0?' on':''),'aria-label':'Show slide '+(i+1),onclick:()=>{ show(i); restart(); }}));
  const rendered={}; const SKIN2=['#F3D9C6','#E2B089','#B98760','#8B5D3F','#5A3A29']; const paintSlide=i=>{ i=(i+slides.length)%slides.length; const s=slides[i]; if(!s.cv||rendered[i]) return; rendered[i]=1; setTimeout(()=>blLimb(s.cv,Object.assign({},s.sc,{art:s.art,skin:SKIN2[s.sc.skin],len:700})),i?60:0); };
  function show(i){ cur=(i+slides.length)%slides.length; paintSlide(cur); paintSlide(cur+1); slEls.forEach((e,k)=>{ e.classList.toggle('on',k===cur); e.setAttribute('aria-hidden',k===cur?'false':'true'); }); dots.forEach((d,k)=>d.classList.toggle('on',k===cur)); count.textContent=String(cur+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0'); }
  function restart(){ bar.style.animation='none'; void bar.offsetWidth; bar.style.animation=''; clearTimeout(tick); if(!paused&&!reduce&&inView) tick=setTimeout(next,ms); }
  function next(){ if(!stage.isConnected) return; show(cur+1); restart(); }
  const pause=v=>{ paused=v; stage.parentNode&&stage.parentNode.classList.toggle('paused',v||reduce); if(v) clearTimeout(tick); else restart(); };
  stage.addEventListener('mouseenter',()=>pause(true)); stage.addEventListener('mouseleave',()=>pause(false)); stage.addEventListener('focusin',()=>pause(true)); stage.addEventListener('focusout',()=>pause(false));
  stage.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){ show(cur+1); restart(); } if(e.key==='ArrowLeft'){ show(cur-1); restart(); } });
  let sx=null; stage.addEventListener('touchstart',e=>{ sx=e.touches[0].clientX; },{passive:true}); stage.addEventListener('touchend',e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>40){ show(cur+(dx<0?1:-1)); restart(); } sx=null; },{passive:true});
  setTimeout(()=>{ if('IntersectionObserver' in window){ new IntersectionObserver(es=>es.forEach(e=>{ inView=e.isIntersecting; if(inView) restart(); else clearTimeout(tick); })).observe(stage); } restart(); },200);
  const galBox=h('div',{class:'bl-gal rv'+(reduce?' paused':'')},stage,h('div',{class:'bl-gbar'},h('button',{type:'button',class:'bl-nb','aria-label':'Previous slide',onclick:()=>{ show(cur-1); restart(); }},ico('arrow',18,'')),h('div',{class:'bl-dots'},dots),count,h('button',{type:'button',class:'bl-nb nxt','aria-label':'Next slide',onclick:()=>{ show(cur+1); restart(); }},ico('arrow',18,''))),h('span',{class:'bl-track'},bar));
  const gal=sec('b-gal','bl-dk',hd('01','The work, rolling.','Moves on its own. Hover or tap to hold a slide.'),galBox,
    real.length?null:h('p',{class:'bl-note'},'Sample flash art for the preview, not Bloom Tattoo’s tattoos. Josh’s real photos replace these once the shop sends them.'));

  /* ---- styles: four panels ---- */
  const STY=[
    {k:'Black and grey realism',a:'sphere',d:'Smooth shading and fine detail in black and grey ink. Josh’s main emphasis, done large.'},
    {k:'Neo-traditional',a:'dagger',d:'Bold outlines and rich color with more depth and detail than old-school flash.'},
    {k:'Illustrative color',a:'rose',d:'Line and color that read like an illustration, with room for custom ideas.'},
    {k:'Ornamental',a:'orn',d:'Patterns, symmetry and decorative detail that follow the body.'}];
  const styles=sec('b-styles','bl-lt',hd('02','Four ways Josh works.','Simple sample drawings, not finished tattoos.'),
    h('div',{class:'bl-sty'},STY.map((s,i)=>h('div',{class:'bl-sc rv'},h('span',{class:'bl-n'},'0'+(i+1)),h('div',{class:'bl-sa'},blSvg(BLA[s.a](),'bl-draw2')),h('h3',null,s.k),h('p',null,s.d)))));

  /* ---- artist ---- */
  const stats=Array.isArray(x.stats)&&x.stats.length?x.stats:[['11+','years tattooing'],['5.0','on Google, about 120 reviews'],['18+','studio, no children'],['1:1','design work with you']];
  const artist=sec('b-artist','bl-hot',h('div',{class:'bl-2c'},
    h('div',{class:'rv'},h('span',{class:'bl-num'},'03'),h('h2',null,'Josh Clicquennoi'),
      h('p',null,'Josh has been tattooing for over eleven years, most of them in Dubuque. He believes in a collaborative approach: he works with you on the creative side so the tattoo ends up as good as it can be.'),
      h('p',null,'His main emphasis is large-scale black and grey realism, along with neo-traditional, illustrative color and ornamental work.'),bookBtn('blk')),
    h('div',{class:'bl-stats rv'},stats.slice(0,4).map(([n,l])=>h('div',null,h('b',null,n),h('span',null,l))))));

  /* ---- reviews: auto-advancing "Josh makes it work" ---- */
  const RV=Array.isArray(x.reviews)&&x.reviews.length?x.reviews:[['Bring a rough idea.','Clients say Josh takes a loose idea and builds it into something detailed and personal.'],['Make it bigger.','Several clients had him rework an older tattoo into a half sleeve, and loved the result.'],['Easy from start to finish.','Reviewers describe everything from the first consult to the finished piece as smooth and professional.'],['Gentle and patient.','Clients talk about how attentive and calm he is while he works.'],['Still looks great.','One client says a tattoo Josh did still gets compliments four years later.'],['Back for more.','Repeat clients say their next pieces will all be done with Josh.']];
  const star=()=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','bl-star'); s.innerHTML='<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.8L5.8 21l1.6-7L2 9.2l7.1-.6z"/>'; return s; };
  const rvSlides=RV.map(([hd2,tx],i)=>h('div',{class:'bl-rv'+(i===0?' on':''),'aria-hidden':i===0?'false':'true'},h('span',{class:'bl-qm','aria-hidden':'true'},'\u201C'),h('h3',null,hd2),h('p',null,tx),h('div',{class:'bl-by'},h('span',{class:'bl-stars','aria-label':'5 out of 5 stars'},[0,1,2,3,4].map(star)),h('em',null,'From Josh\u2019s Google reviews'))));
  const rvBar=h('i',{class:'bl-bar'}), rvDots=RV.map((_,i)=>h('button',{type:'button',class:'bl-dot2'+(i===0?' on':''),'aria-label':'Show review '+(i+1),onclick:()=>{ rvShow(i); rvRestart(); }}));
  let rc=0, rvPaused=false, rvT=null, rvIn=true;
  function rvShow(i){ rc=(i+RV.length)%RV.length; rvSlides.forEach((e,k)=>{ e.classList.toggle('on',k===rc); e.setAttribute('aria-hidden',k===rc?'false':'true'); }); rvDots.forEach((d,k)=>d.classList.toggle('on',k===rc)); }
  function rvRestart(){ rvBar.style.animation='none'; void rvBar.offsetWidth; rvBar.style.animation=''; clearTimeout(rvT); if(!rvPaused&&!reduce&&rvIn) rvT=setTimeout(()=>{ if(!rvBox.isConnected) return; rvShow(rc+1); rvRestart(); },5200); }
  const rvBox=h('div',{class:'bl-rvbox'+(reduce?' paused':''),tabindex:'0','aria-roledescription':'carousel','aria-label':'What clients say'},h('div',{class:'bl-rvstage'},rvSlides),h('div',{class:'bl-gbar'},h('button',{type:'button',class:'bl-nb','aria-label':'Previous review',onclick:()=>{ rvShow(rc-1); rvRestart(); }},ico('arrow',18,'')),h('div',{class:'bl-dots'},rvDots),h('button',{type:'button',class:'bl-nb nxt','aria-label':'Next review',onclick:()=>{ rvShow(rc+1); rvRestart(); }},ico('arrow',18,''))),h('span',{class:'bl-track'},rvBar));
  const rvPause=v=>{ rvPaused=v; rvBox.classList.toggle('paused',v||reduce); if(v) clearTimeout(rvT); else rvRestart(); };
  rvBox.addEventListener('mouseenter',()=>rvPause(true)); rvBox.addEventListener('mouseleave',()=>rvPause(false)); rvBox.addEventListener('focusin',()=>rvPause(true)); rvBox.addEventListener('focusout',()=>rvPause(false));
  let rsx=null; rvBox.addEventListener('touchstart',e=>{ rsx=e.touches[0].clientX; },{passive:true}); rvBox.addEventListener('touchend',e=>{ if(rsx==null) return; const dx=e.changedTouches[0].clientX-rsx; if(Math.abs(dx)>40){ rvShow(rc+(dx<0?1:-1)); rvRestart(); } rsx=null; },{passive:true});
  setTimeout(()=>{ if('IntersectionObserver' in window){ new IntersectionObserver(es=>es.forEach(e=>{ rvIn=e.isIntersecting; if(rvIn) rvRestart(); else clearTimeout(rvT); })).observe(rvBox); } rvRestart(); },250);
  rvSlot.append(h('div',{class:'bl-rvtop'},h('b',null,'5.0'),h('span',{class:'bl-stars'},[0,1,2,3,4].map(star)),h('strong',null,'Josh makes it work.'),h('em',null,'About 120 Google reviews')),rvBox,h('p',{class:'bl-note'},'Summarized from public Google reviews.'));

  /* ---- TRY IT ON: body visualizer ---- */
  const SKIN=['#F3D9C6','#E2B089','#B98760','#8B5D3F','#5A3A29'], INK=[['Black','#0b0b0c'],['Red','#C0182C'],['Teal','#0B7F86'],['Purple','#6B2D91']];
  const LV=['','Usually milder','Moderate','Often intense'];
  const UPI=6.06;
  const ZF=[['Neck',100,76,1.6,0,2],['Chest',100,120,5.5,0,3],['Shoulder',146,102,3.6,-20,1,1],['Upper arm',151,128,4.6,8,1,1],['Ribs',126,152,4.4,90,3,1],['Forearm',148,202,5.2,6,1,1],['Hand',148,262,2.2,0,3,1],['Thigh',123,264,8,0,1,1],['Calf',120,352,6,0,1,1],['Ankle and foot',115,410,2.6,0,3,1]];
  const ZB=[['Neck',100,76,1.6,0,2],['Upper back',100,122,7,0,1],['Shoulder blade',124,118,4,-15,1,1],['Spine',100,168,8,0,3],['Lower back',100,206,5,0,2],['Back of upper arm',151,128,4.6,8,1,1],['Back of forearm',148,202,5.2,6,2,1],['Back of thigh',123,264,8,0,2,1],['Calf',120,352,6,0,1,1],['Ankle and foot',115,410,2.6,0,3,1]];
  const expand=Z=>{ const o=[]; Z.forEach(([n,px,py,s,r,l,m])=>{ o.push({n,x:px,y:py,s,r,l}); if(m) o.push({n,x:200-px,y:py,s,r:-r,l}); }); return o; };
  const ZS={front:expand(ZF),back:expand(ZB)};
  const T={view:'front',art:'rose',ink:0,skin:1,size:ZS.front[5].s,rot:ZS.front[5].r,x:ZS.front[5].x,y:ZS.front[5].y};
  const NS='http://www.w3.org/2000/svg';
  const closeCv=h('canvas',{class:'bl-close',width:'520',height:'380',role:'img','aria-label':'Close-up of the design wrapped around the skin'});
  const DIA=n=>/Neck/.test(n)?4:/Forearm/.test(n)?2.9:/Upper arm/.test(n)?3.6:/Hand/.test(n)?3.2:/Thigh/.test(n)?6:/Calf/.test(n)?4.2:/Ankle/.test(n)?3.2:/Shoulder$/.test(n)?5.4:12;
  let ccRaf=0; const paintClose=()=>{ cancelAnimationFrame(ccRaf); ccRaf=requestAnimationFrame(()=>{ const n=nearest(); const nm=n.d<=40?n.z.n:'Spine'; const dia0=DIA(nm), flat=dia0>=12; const dia=flat?Math.max(9,T.size*1.9):dia0; blLimb(closeCv,{art:T.art,ink:INK[T.ink][1],skin:SKIN[T.skin],ang:90,cx:.5,cy:.5,R0:flat?420:128,R1:flat?420:128,len:600,dia,size:T.size,rot:T.rot,flat,hair:/Forearm|Calf|Thigh|Upper arm/.test(nm),vein:/Forearm/.test(nm)}); }); };
  const svg=document.createElementNS(NS,'svg'); svg.setAttribute('viewBox','0 0 200 440'); svg.setAttribute('class','bl-body'); svg.setAttribute('role','img'); svg.setAttribute('aria-label','Body. Drag the design to place it.');
  const bodySvg=h('div',{class:'bl-fig'},svg);
  const bodyG=document.createElementNS(NS,'g');
  const tatG=document.createElementNS(NS,'g');
  svg.append(bodyG,tatG);
  const paintBody=()=>{ bodyG.innerHTML=blFigure(T.view,SKIN[T.skin]); };
  const readName=h('b',null,''), readMeta=h('span',null,''), meter=h('span',{class:'bl-meter'},h('i'),h('i'),h('i'));
  const nearest=()=>{ let b=null,d=1e9; ZS[T.view].forEach(z=>{ const q=Math.hypot(z.x-T.x,z.y-T.y); if(q<d){ d=q; b=z; } }); return {z:b,d}; };
  const side=()=>(T.x<100)===(T.view==='front')?'right':'left';
  const placeText=()=>{ const n=nearest(); if(n.d>40) return 'Between spots'; const zn=n.z.n, lat=/^(Neck|Chest|Spine|Upper back|Lower back)$/.test(zn)?'':(side()+' '); return (lat+zn).replace(/^./,c=>c.toUpperCase()); };
  const artName=()=>(ART.find(a=>a[0]===T.art)||ART[0])[1];
  const sizeTxt=()=>{ const v=T.size; return (Math.round(v*2)/2).toString()+' in'; };
  const drawTat=()=>{ const sc=T.size*UPI/160, k=T.art, ink=INK[T.ink][1]; tatG.setAttribute('class','bl-tat'); tatG.style.setProperty('--ink',ink);
    tatG.innerHTML='<g transform="translate('+T.x.toFixed(1)+' '+T.y.toFixed(1)+') rotate('+T.rot+') scale('+sc.toFixed(4)+') translate(-100 -100)"><rect x="0" y="0" width="200" height="200" fill="transparent" style="cursor:grab"/>'+artM(k)+'</g>'; };
  const paintRead=()=>{ const n=nearest(); readName.textContent=artName()+' on '+placeText().toLowerCase(); readMeta.textContent='About '+sizeTxt()+' tall'+(n.d<=40?'. '+LV[n.z.l]+' area for most people':''); meter.className='bl-meter l'+(n.d<=40?n.z.l:0); msgPre.textContent=msg(); };
  const msg=()=>{ const n=nearest(), where=n.d<=40?placeText().toLowerCase():'(not sure yet)'; return 'Hi Josh, I’d like to book a tattoo at Bloom Tattoo.\nIdea: '+artName().toLowerCase()+' design, about '+sizeTxt()+', '+INK[T.ink][0].toLowerCase()+' ink\nPlacement: '+where+'\nI am 18 or older.'; };
  const msgPre=h('pre',{class:'bl-msg'}), mActs=h('div',{class:'bl-cta'});
  function pt(ev){ const p=svg.createSVGPoint(); p.x=ev.clientX; p.y=ev.clientY; const m=svg.getScreenCTM(); return m?p.matrixTransform(m.inverse()):{x:T.x,y:T.y}; }
  let drag=null;
  tatG.addEventListener('pointerdown',e=>{ const q=pt(e); drag={dx:T.x-q.x,dy:T.y-q.y}; try{ tatG.setPointerCapture(e.pointerId); }catch(_){} tatG.classList.add('drag'); e.preventDefault(); });
  tatG.addEventListener('pointermove',e=>{ if(!drag) return; const q=pt(e); T.x=Math.max(8,Math.min(192,q.x+drag.dx)); T.y=Math.max(14,Math.min(430,q.y+drag.dy)); drawTat(); paintRead(); paintClose(); });
  const endDrag=()=>{ drag=null; tatG.classList.remove('drag'); }; tatG.addEventListener('pointerup',endDrag); tatG.addEventListener('pointercancel',endDrag);
  function full(){ paintBody(); paintSpots(); drawTat(); paintRead(); paintActs(); paintHeal(); paintClose(); }
  function paintActs(){ const m=msg(), sms=smsHref(m); mActs.replaceChildren(...[sms?h('a',{class:'bl-btn hot',href:sms},'Text this idea'):null,h('button',{type:'button',class:'bl-btn ghost',onclick:e=>{ const b=e.currentTarget; (navigator.clipboard?navigator.clipboard.writeText(msg()):Promise.reject()).then(()=>{ b.textContent='Copied'; setTimeout(()=>b.textContent='Copy',1600); }).catch(()=>{ const r=document.createRange(); r.selectNodeContents(msgPre); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }); }},'Copy'),bookBtn('ghost','Book on Vagaro')].filter(Boolean)); }
  const syncCtl=()=>{ sizeIn.value=T.size; rotIn.value=T.rot; sizeOut.textContent=sizeTxt(); };
  const sizeOut=h('b',null,''), rotOut=h('b',null,'');
  const sizeIn=h('input',{type:'range',min:'1',max:'16',step:'0.5',value:String(T.size),'aria-label':'Size in inches',oninput:e=>{ T.size=+e.target.value; sizeOut.textContent=sizeTxt(); drawTat(); paintRead(); paintActs(); paintClose(); }});
  const rotIn=h('input',{type:'range',min:'-180',max:'180',step:'5',value:String(T.rot),'aria-label':'Rotation',oninput:e=>{ T.rot=+e.target.value; drawTat(); paintClose(); }});
  const designs=h('div',{class:'bl-des'},ART.map(([k,n])=>h('button',{type:'button',class:k===T.art?'on':'','aria-label':n,title:n,onclick:e=>{ T.art=k; designs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===e.currentTarget)); drawTat(); paintRead(); paintActs(); paintClose(); }},blSvg(artM(k)))));
  const inkRow=h('div',{class:'bl-sw'},INK.map(([n,c],i)=>h('button',{type:'button',class:i===T.ink?'on':'','aria-label':n+' ink',style:'--c:'+c,onclick:e=>{ T.ink=i; inkRow.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i)); drawTat(); paintRead(); paintActs(); paintClose(); }})));
  const skinRow=h('div',{class:'bl-sw'},SKIN.map((c,i)=>h('button',{type:'button',class:i===T.skin?'on':'','aria-label':'Skin tone '+(i+1),style:'--c:'+c,onclick:e=>{ T.skin=i; skinRow.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i)); paintBody(); paintHeal(); paintClose(); }})));
  const viewRow=h('div',{class:'bl-seg'},['front','back'].map(v=>h('button',{type:'button',class:v===T.view?'on':'',onclick:e=>{ T.view=v; const z=ZS[v][v==='front'?5:3]; T.x=z.x; T.y=z.y; T.rot=z.r; T.size=z.s; viewRow.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===e.currentTarget)); syncCtl(); full(); }},v==='front'?'Front':'Back')));
  const ctl=(l,...k)=>h('div',{class:'bl-ctl'},h('span',{class:'bl-lbl'},l),k);
  const spotRow=h('div',{class:'bl-chips2'}); let lastSpot='', flip=false;
  const paintSpots=()=>{ spotRow.replaceChildren(...[...new Set(ZS[T.view].map(z=>z.n))].map(nm=>h('button',{type:'button',onclick:()=>{ const c=ZS[T.view].filter(z=>z.n===nm); if(nm===lastSpot&&c.length>1) flip=!flip; else flip=false; lastSpot=nm; const z=c[flip?1:0]; T.x=z.x; T.y=z.y; T.rot=z.r; T.size=z.s; syncCtl(); full(); }},nm))); };
  const tryIt=sec('b-try','bl-dk',hd('04','Try it on.','Pick a design, then drag it onto the body or tap a dot. Resize it, turn it and see roughly how big it will sit. Sample art only.'),
    h('div',{class:'bl-lab rv'},
      h('div',{class:'bl-stage2'},bodySvg,h('p',{class:'bl-hint'},'Drag the design to place it. Use Jump to a spot for quick moves.'),h('div',{class:'bl-cl'},h('span',{class:'bl-lbl'},'Close-up on skin'),closeCv)),
      h('div',{class:'bl-panel'},
        ctl('Design',designs),
        h('div',{class:'bl-two'},ctl('Size',sizeIn,h('span',{class:'bl-ro'},sizeOut,' tall')),ctl('Turn',rotIn)),
        h('div',{class:'bl-two'},ctl('Ink',inkRow),ctl('Skin tone',skinRow)),
        ctl('View',viewRow),ctl('Jump to a spot',spotRow),
        h('div',{class:'bl-read'},readName,readMeta,meter),
        h('span',{class:'bl-lbl'},'Send it to Josh'),msgPre,mActs,
        h('p',{class:'bl-note'},'Sizes are approximate, based on an average adult. How a spot feels is a general guide, and everyone is different.'))));

  /* ---- healing slider ---- */
  const HS=[[0,2,'Fresh','Covered the way your artist tells you. The skin is red and tender, like a sunburn.','Wash gently with mild, fragrance-free soap and pat dry.'],[3,6,'Settling in','Redness fades. It may start to feel tight.','Wash a couple of times a day and use a thin layer of unscented moisturizer. Do not scrub.'],[7,14,'Flaking','Light flaking and itching. The art can look cloudy under the peel.','Do not pick or scratch. Keep moisturizing lightly.'],[15,28,'Settled','The surface looks smooth and the lines sharpen up. Deeper healing keeps going.','Skip soaking in pools, baths and hot tubs until fully healed. Keep it out of direct sun.']];
  const healBox=h('div',{class:'bl-skin'},h('div',{class:'bl-skin-art'}),h('div',{class:'bl-red'}),h('div',{class:'bl-flk'}));
  const healArt=blSvg(BLA.rosebud(),'bl-hart'); healBox.querySelector('.bl-skin-art').append(healArt);
  const dayOut=h('b',null,'Day 0'), stOut=h('h3',null,''), whatOut=h('p',null,''), tipOut=h('p',{class:'bl-tip'},'');
  const flk=healBox.querySelector('.bl-flk'); flk.innerHTML=Array.from({length:26},(_,i)=>'<i style="left:'+((i*37)%92+3)+'%;top:'+((i*53)%86+6)+'%;width:'+(4+(i*7)%9)+'px;height:'+(3+(i*5)%6)+'px;transform:rotate('+(i*41%90)+'deg)"></i>').join('');
  function paintHeal(){ const d=+dayIn.value, s=HS.find(a=>d>=a[0]&&d<=a[1])||HS[3]; dayOut.textContent='Day '+d; stOut.textContent=s[2]; whatOut.textContent=s[3]; tipOut.textContent=s[4];
    healBox.style.background=SKIN[T.skin]; healBox.style.setProperty('--ink',INK[T.ink][1]);
    const red=Math.max(0,1-d/7)*.55, flake=d<4?0:d<=14?Math.min(1,(d-3)/4)*(d>10?Math.max(0,(15-d)/5):1):0, cloud=d<3?1:d<=14?1-.5*Math.min(1,(d-2)/5)*(d>10?Math.max(0,(15-d)/5):1):1;
    healBox.querySelector('.bl-red').style.opacity=red; flk.style.opacity=flake; healBox.querySelector('.bl-skin-art').style.opacity=cloud.toFixed(2); healBox.querySelector('.bl-skin-art').style.filter=d>=3&&d<=14?'blur('+(1.2*(d>10?Math.max(0,(15-d)/5):1)).toFixed(1)+'px)':'none'; }
  const dayIn=h('input',{type:'range',min:'0',max:'28',step:'1',value:'0','aria-label':'Days since your appointment',oninput:paintHeal});
  const care=sec('b-care','bl-lt',hd('05','Watch it heal.','Slide through the first four weeks. General guidance for most tattoos. Always follow the instructions Josh gives you, since they come first.'),
    h('div',{class:'bl-heal rv'},healBox,h('div',{class:'bl-hr'},h('div',{class:'bl-day'},dayOut),dayIn,h('div',{class:'bl-ticks'},h('span',null,'Day 0'),h('span',null,'Week 1'),h('span',null,'Week 2'),h('span',null,'Week 4')),stOut,whatOut,tipOut)));

  /* ---- before you go ---- */
  const pdate=h('input',{type:'datetime-local',id:'bl-dt','aria-label':'Appointment date and time'}), pout=h('div',{class:'bl-out'},'Pick your appointment time to see your deadline.');
  pdate.addEventListener('input',()=>{ const v=pdate.value; if(!v){ pout.textContent='Pick your appointment time to see your deadline.'; return; } const d=new Date(v); if(isNaN(d)) return; const dl=new Date(d.getTime()-72*3600*1000), f=o=>o.toLocaleString('en-US',{weekday:'long',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}); const left=dl.getTime()-Date.now(), tot=d.getTime()-Date.now(); const pct=tot>0?Math.max(0,Math.min(100,(left/tot)*100)):0;
    pout.replaceChildren(h('span',{class:'bl-lbl'},'Last chance to keep your deposit'),h('b',null,f(dl)),h('span',{class:'bl-tbar'},h('i',{style:'width:'+(100-pct)+'%'}),h('em',{style:'left:'+(100-pct)+'%'})),h('small',null,left<0?'That time has passed. Changes now would forfeit the deposit, so call the shop.':'Rescheduling or canceling after this time forfeits the deposit (72 hours before your appointment).')); });
  const PREP=['Moisturize your skin before and after','Arrive well rested','Eat a meal beforehand','Wear comfortable clothing that gives access to the spot'];
  const prog=h('b',{class:'bl-prog'},'0 of '+PREP.length+' ready'), pbar=h('i',{class:'bl-pfill'});
  const checks=PREP.map(t=>h('label',{class:'bl-chk'},h('input',{type:'checkbox',onchange:()=>{ const n=checks.filter(c=>c.querySelector('input').checked).length; prog.textContent=n+' of '+PREP.length+' ready'+(n===PREP.length?'. You’re set.':''); pbar.style.width=(n/PREP.length*100)+'%'; }}),h('span',null,t)));
  const prep=sec('b-prep','bl-dk',hd('06','Before you go.'),
    h('div',{class:'bl-2c bl-tools'},
      h('div',{class:'bl-card rv'},h('h3',null,'Deposit deadline'),h('p',{class:'bl-sm'},'Changes need 3 days’ notice to keep your deposit.'),h('label',{class:'bl-lbl',for:'bl-dt'},'Appointment date and time'),pdate,pout),
      h('div',{class:'bl-card rv'},h('h3',null,'Prep checklist'),h('p',{class:'bl-sm'},'From the shop’s own tips.'),checks,h('span',{class:'bl-ptrack'},pbar),prog)));

  /* ---- faq ---- */
  const FAQ=[['Can I reschedule my appointment?','Changes need 3 days’ notice to keep your deposit. If you cancel or reschedule within 72 hours of your appointment, the deposit is forfeited.'],['What payment options are there?','Cash is accepted, along with debit and credit cards from Visa, MasterCard, Discover and American Express.'],['Can I bring someone for support?','Yes. You’re welcome to bring a guest or two, and there is seating for them.'],['Is Bloom Tattoo LGBTQIA+ friendly?','Yes. The studio is an inclusive, nonjudgmental space.'],['Are children allowed in the studio?','No. Clients must be 18 to get tattooed, and everyone who enters the studio must be an adult.'],['How can I prepare for my appointment?','Moisturize before and after, arrive well rested, eat a meal beforehand and wear comfortable clothing that gives access to the area.']];
  const faq=sec('b-faq','bl-lt',hd('07','Good to know.'),h('div',{class:'bl-faq rv'},FAQ.map(([q,a])=>h('details',null,h('summary',null,q),h('p',null,a)))));

  /* ---- visit ---- */
  const visit=sec('b-visit','bl-hot',hd('08','Come meet Josh.'),
    h('div',{class:'bl-2c'},
      h('div',{class:'bl-card inv rv'},h('span',{class:'bl-lbl'},'Bloom Tattoo'),addrTxt?h('p',{class:'bl-addr'},ico('pin',18,''),addrTxt):null,C.tel?h('p',{class:'bl-addr'},ico('phone',18,''),h('a',{href:C.tel},C.phoneTxt)):null,
        h('div',{class:'bl-cta'},bookBtn('hot'),C.maps?h('a',{class:'bl-btn ghost',href:C.maps,target:'_blank',rel:'noopener'},'Get directions'):null),h('p',{class:'bl-note'},'18 and over only. Bring a photo ID.')),
      h('div',{class:'bl-card inv bl-hrs rv'},h('span',{class:'bl-lbl'},'Studio hours'),hoursRows(C),h('p',{class:'bl-note'},'Hours are as listed online. Work is by appointment, so call to confirm.'))));
  const foot=h('footer',{class:'bl-foot'},h('div',{class:'bl-wrap bl-foot-in'},h('b',null,'BLOOM TATTOO'),addrTxt?h('span',null,addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,h('em',null,'© '+new Date().getFullYear()+' '+name)));
  const pg=h('div',{class:'demo bl on'},top,nav,hero,marquee,gal,styles,artist,tryIt,care,prep,faq,visit,foot);
  full(); syncCtl(); paintHeal();
  return pg;
}

function zephyr(C){
  const x=C.x, name=C.name, ok=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:'';
  const Z=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=1600&q=72';
  const heroPic=ok(x.heroPhoto)||Z('1662624919582-007c57fdc3dd');
  const aboutPic=ok(x.aboutPhoto)||Z('1724660583307-e7b0c5c5fcd9');
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const ZD=i=>'https://images.unsplash.com/photo-'+i+'?auto=format&fit=crop&w=1000&q=72';
  const zDef=/^zephyr\b/i.test(name)?[{n:'Home Windows',d:'New and replacement windows for every room.',img:ZD('1514994792087-578fe80d0ff9')},{n:'Entry Doors',d:'Front and side doors that look sharp and seal tight.',img:ZD('1762012591496-e9f42d84fa1e')},{n:'Patio & Glass Doors',d:'Let the light in and step outside.',img:ZD('1702724758750-9ff8d50f02e5')},{n:'Commercial Windows & Doors',d:'Glass and doors for storefronts and offices.',img:ZD('1520362143485-8f69eee01289')},{n:'Replacement Glass & Mirrors',d:'Broken panes and custom mirrors cut to size.',img:ZD('1613244288805-020d7d11c655')}]:null;
  if(zDef&&!x.since) x.since='1951';
  const svc=(Array.isArray(x.services)&&x.services.length?x.services:zDef?zDef:C.items.slice(0,6).map(i=>({n:i.name,d:i.desc||'',img:i.photo}))).filter(s=>s&&s.n).slice(0,6);
  const lines=Array.isArray(x.heroLines)&&x.heroLines.length===3?x.heroLines:['Windows','Doors','& Glass'];
  const since=/^(18|19|20)\d\d$/.test(String(x.since||''))?String(x.since):'';
  const jumpA=(id,t)=>h('a',{href:'#'+id,onclick:e=>{e.preventDefault();scrollTo(id);}},t);
  const cta=C.tel?h('a',{class:'zp-btn',href:C.tel},'Get a Quote',h('span',{class:'zp-btn-i'},zpIco('arrow'))):h('a',{class:'zp-btn',href:'#zp-visit',onclick:e=>{e.preventDefault();scrollTo('zp-visit');}},'Contact Us',h('span',{class:'zp-btn-i'},zpIco('arrow')));
  const isZ=/^zephyr\b/i.test(name); const logoSrc=ok(x.logoUrl)||(isZ?'https://riverbendwebco.com/demo/img/zephyr-logo.png':'')||C.logo; const brand=h('a',{class:'zp-brand',href:'#',onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}},logoSrc?h('img',{src:logoSrc,alt:name}):h('span',{class:'zp-mark','aria-hidden':'true'},h('i'),h('i')),logoSrc?null:h('span',null,name));
  const links=()=>[svc.length?jumpA('zp-products','Products'):null,jumpA('zp-solutions','Services'),jumpA('zp-about','About'),jumpA('zp-visit','Hours & Location')];
  const callBtn=C.tel?h('a',{class:'zp-call',href:C.tel},zpIco('phone'),h('span',null,C.phoneTxt)):null;
  const nav=h('header',{class:'zp-nav'},h('div',{class:'zp-w zp-nav-in'},brand,h('nav',{class:'zp-links'},links()),callBtn),
    h('nav',{class:'zp-mnav','aria-label':'Sections'},links()));
  const card=h('div',{class:'zp-card rv'},h('small',null,since?'Dubuque, since '+since:(C.city||'Local')),h('b',null,'Your local window & door shop'),
    C.tel?h('a',{href:C.tel},'Call for a free quote',zpIco('arrow')):null);
  const hero=h('section',{class:'zp-hero'},
    bg(h('div',{class:'zp-hero-bg'}),heroPic,'linear-gradient(90deg,rgba(10,8,60,.78) 0%,rgba(10,8,60,.35) 55%,rgba(10,8,60,.55) 100%)'),
    h('div',{class:'zp-w zp-hero-in'},
      h('p',{class:'zp-hero-p'},C.tag||('Residential and commercial windows and doors for homes and businesses around '+(C.city?C.city.split(',')[0]:'town')+'.')),
      h('h1',{class:'zp-h1'},h('span',null,lines[0]),h('span',{class:'cu'},lines[1]),h('span',{class:'thin'},lines[2])),
      h('div',{class:'zp-quick'},C.tel?h('a',{href:C.tel},zpIco('phone'),'Call us'):null,C.maps?h('a',{href:C.maps,target:'_blank',rel:'noopener'},zpIco('pin'),'Directions'):null,svc.length?h('a',{href:'#zp-products',onclick:e=>{e.preventDefault();scrollTo('zp-products');}},zpIco('win'),'Products'):null),
      card));
  const label=t=>h('div',{class:'zp-label'},h('span',{class:'zp-line','aria-hidden':'true'}),t);
  const about=h('section',{class:'zp-sec',id:'zp-about'},h('div',{class:'zp-w zp-about'},
    h('div',{class:'zp-about-pic rv'},bg(h('div',{class:'zp-about-img'}),aboutPic),since?h('div',{class:'zp-badge'},h('span',null,'Serving '+(C.city?C.city.split(',')[0]:'our town')+' since'),h('b',null,since)):null),
    h('div',{class:'zp-about-t rv'},label('About Us'),h('h2',{class:'zp-h2'},x.aboutTitle||'Windows and doors, built and installed right.'),
      h('p',null,C.about||(name+' helps homeowners and businesses choose, order and install the right windows and doors, with replacement glass and mirrors cut to fit.')),
      svc.length?h('ul',{class:'zp-ticks'},svc.slice(0,4).map(s=>h('li',null,zpIco(zpIcoFor(s.n)),s.n))):null,
      h('div',{class:'zp-row'},cta.cloneNode(true),C.tel?h('a',{class:'zp-tel',href:C.tel},zpIco('phone'),C.phoneTxt):null))));
  const today=C.today;
  const sol=h('section',{class:'zp-sec zp-soft',id:'zp-solutions'},h('div',{class:'zp-w'},
    h('div',{class:'zp-head rv'},label('What We Do'),h('h2',{class:'zp-h2'},'Window & door solutions for home and business')),
    h('div',{class:'zp-bento'},
      bg(h('div',{class:'zp-b zp-b-pic rv'}),ok((svc[0]||{}).img)||heroPic,'linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(10,8,60,.75) 100%)'),
      h('div',{class:'zp-b zp-b-txt rv'},zpIco('home'),h('b',null,'For your home'),h('p',null,'New and replacement windows and doors, sized for your house and installed by a local crew.')),
      h('div',{class:'zp-b zp-b-cu rv'},zpIco('shop'),h('b',null,'For your business'),h('p',null,'Commercial windows, doors and glass for storefronts and offices.')),
      h('div',{class:'zp-b zp-b-txt rv'},zpIco('glass'),h('b',null,'Glass & mirrors'),h('p',null,'Broken pane or a new bathroom mirror? Bring the size and we will cut it to fit.')),
      h('div',{class:'zp-b zp-b-dark rv'},h('small',null,'Visit the showroom'),h('b',null,addrTxt||C.city||name),today?h('p',null,zpIco('clock'),'Open today '+today):null,
        C.maps?h('a',{class:'zp-btn sm',href:C.maps,target:'_blank',rel:'noopener'},'Directions',h('span',{class:'zp-btn-i'},zpIco('arrow'))):null))));
  const prod=svc.length?h('section',{class:'zp-sec',id:'zp-products'},h('div',{class:'zp-w zp-prod'},
    h('div',{class:'zp-prod-l rv'},label('Products'),h('h2',{class:'zp-h2'},'What we install'),h('p',null,'Stop in to see samples, or call and tell us what you need. We will help you pick the right fit.'),cta.cloneNode(true)),
    h('div',{class:'zp-prod-g'},svc.map((s,i)=>h('div',{class:'zp-p rv'},bg(h('div',{class:'zp-p-img'}),ok(s.img)||aboutPic),
      h('div',{class:'zp-p-bar'},h('div',null,h('small',null,String(i+1).padStart(2,'0')),h('b',null,s.n),s.d?h('p',null,s.d):null),h('span',{class:'zp-p-go'},zpIco('arrow')))))))):null;
  const revs=C.reviews.length?h('section',{class:'zp-sec zp-soft'},h('div',{class:'zp-w'},h('div',{class:'zp-head rv'},label('Reviews'),h('h2',{class:'zp-h2'},'What customers say')),
    h('div',{class:'zp-revs'},C.reviews.slice(0,3).map(r=>h('figure',{class:'zp-rev rv'},h('div',{class:'zp-stars','aria-label':'5 stars'},'★★★★★'),h('blockquote',null,short(r.text,240)),h('figcaption',null,r.name)))))):null;
  const mapQ=encodeURIComponent([name,addrTxt].filter(Boolean).join(', '));
  const visit=h('section',{class:'zp-visit',id:'zp-visit'},h('div',{class:'zp-w zp-visit-in'},
    h('div',{class:'zp-visit-t rv'},label('Contact'),h('h2',{class:'zp-h2'},'Come see us'),
      addrTxt?h('a',{class:'zp-li',href:C.maps||'#',target:'_blank',rel:'noopener'},zpIco('pin'),h('span',null,addrTxt)):null,
      C.tel?h('a',{class:'zp-li',href:C.tel},zpIco('phone'),h('span',null,C.phoneTxt)):null,
      C.hasHours?h('div',{class:'zp-hours'},hoursRows(C)):null),
    addrTxt?h('div',{class:'zp-map rv'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'})):null));
  const foot=h('footer',{class:'zp-foot'},h('div',{class:'zp-w zp-foot-in'},h('div',{class:'zp-foot-logo'},logoSrc?h('img',{src:logoSrc,alt:name}):h('b',null,name)),h('p',null,'Residential & commercial windows and doors'+(C.city?' in '+C.city:'')+'.'),h('small',null,'© '+new Date().getFullYear()+' '+name)));
  return h('div',{class:'zp'},nav,hero,about,sol,prod,revs,visit,foot);
}
function zpNav(){ const n=document.querySelector('.zp-nav'); if(!n) return; const f=()=>n.classList.toggle('solid',scrollY>10); addEventListener('scroll',f,{passive:true}); f(); }

/* ===================== HOMY (home cleaning, bright white cards + royal blue) ===================== */
const HC_U=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=1400&q=72';
function hcI(n){ const P={
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  pin:'<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'};
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true'); s.innerHTML=P[n]||''; return s; }
const CM_REVIEWS=[
  ['Cleaning Momma goes out of her way to make your space sparkle! Very fair pricing, dependable, and communicative. Truly appreciate the move-out clean she provided for us. Will definitely use her company again.','Catherine Griffin'],
  ['Elizabeth never disappoints! We’ve been booking with her for nearly 2 years now and we can’t imagine using anyone else. She’s been incredibly flexible with scheduling, is very thorough with her work, and is very reasonably priced. I highly recommend Elizabeth!','Amanda Elizabeth'],
  ['Great communication, excellent work, and affordable! So glad that I’ve found her! Highly recommend!','Sarah Olive Ira'],
  ['Elizabeth did an amazing job. Everything was cleaned well and we came home to a very clean house. I have a large house and she spent all day cleaning it. I would highly recommend her to anyone. She is also very reasonable in her pricing. I am very pleased with her work.','Katelyn Vaughan'],
  ['Great cleaning person, friendly, hard working and great job.','Gretchen McCracken Nealon'],
  ['Very professional. I highly recommend.','Nelly Farge'],
  ['I have pleasure to count with the services of Cleaning Momma for more than 6 months and she’s consistently do a great job in my house. In addition, she has great rates and a range of options that allows me to select only the services that I need. I recommend her services 100%','Yomara Delgado'],
  ['I used Cleaning Momma on Sat for the first time, Liz is amazing! When I got home later I was so impressed with the way my home looked. It was a Christmas morning feeling for me. Liz is so nice and very professional. I highly recommend Cleaning Momma and will be using her in the future!','Staci Anderson'],
  ['She does a thorough job and had a satisfaction promise. I hired her to come clean while I was in labor. My home looked fantastic when we got home and I was able to just relax. She forgot to clean the inside of my fridge and when I pointed it out, she apologized a million times and was over first thing in the morning to clean it. While she was back over she redid what dishes we used and even re cleaned my stove top and counters.','Heather Stone']];
function homy(C){
  const x=C.x||{}, name=C.name, ok=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:'';
  if(/cleaning\s+mom+a/i.test(name)&&!/frederick/i.test(C.city+' '+C.addr)){ C.city='Frederick, MD'; C.addr=''; C.maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', Frederick, MD'); }
  if(/cleaning\s+mom+a/i.test(name)){ if(/dubuque|iowa\b|\bIA\b/i.test(C.tag)) C.tag=''; if(/dubuque|iowa\b|\bIA\b/i.test(C.about)) C.about=''; }
  const town=C.city?C.city.split(',')[0]:'your area';
  const isCM=/cleaning\s+mom+a/i.test(name);
  if(isCM) C.reviews=CM_REVIEWS.map(([text,n])=>({text,name:n}));
  if(isCM){ C.hours=['8am - 6pm','8am - 6pm','9am - 5pm','8am - 12pm','8am - 6pm','8am - 5pm','8am - 5pm']; C.hasHours=true; C.today=C.hours[todayIx()]; C.daysOpen=7; }
  const heroPic=ok(x.heroPhoto)||HC_U('1758273705627-937374bfa978');
  const aboutPic=ok(x.aboutPhoto)||HC_U('1758273238415-01ec03d9ef27');
  const defs=[{n:'Home Cleaning',d:'Regular or one-time cleaning that keeps your home fresh and tidy, on your schedule.',img:HC_U('1646980241033-cd7abda2ee88')},
    {n:'Deep Cleaning',d:'A top-to-bottom clean for the spots that get missed: baseboards, furniture, floors and more.',img:HC_U('1686178827149-6d55c72d81df')},
    {n:'Move-In & Move-Out',d:'Start fresh in a new place or leave the old one spotless.',img:HC_U('1647381518264-97ff1835026f')}];
  const extra=[HC_U('1740657254989-42fe9c3b8cce'),HC_U('1563453392212-326f5e854473'),HC_U('1581578731548-c64695cc6952')];
  const svc=(Array.isArray(x.services)&&x.services.length?x.services:C.items.length?C.items.slice(0,6).map(i=>({n:i.name,d:i.desc||'',img:i.photo})):defs).filter(v=>v&&v.n).slice(0,6)
    .map((v,i)=>Object.assign({},v,{img:ok(v.img)||(defs[i]||{}).img||extra[i%extra.length]}));
  const go=id=>e=>{ e.preventDefault(); menu.hidden=true; scrollTo(id); };
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const links=()=>[A('hc-top','Home'),A('hc-about','About'),A('hc-services','Services'),A('hc-how','How It Works'),C.reviews.length?A('hc-reviews','Reviews'):null,A('hc-contact','Hours')];
  const book=(cls,t)=>C.tel?h('a',{class:'hc-btn '+(cls||''),href:C.tel},t||'Book Now'):h('a',{class:'hc-btn '+(cls||''),href:'#hc-contact',onclick:go('hc-contact')},t||'Book Now');
  const logo=ok(x.logoUrl)||C.logo;
  const menu=h('nav',{class:'hc-menu',hidden:true},links(),book('','Call to Book'));
  const nav=h('header',{class:'hc-nav'},h('div',{class:'hc-w'},h('div',{class:'hc-bar'},
    h('a',{class:'hc-brand',href:'#',onclick:go('hc-top')},logo?h('img',{src:logo,alt:name}):null,h('span',null,name)),
    h('nav',{class:'hc-links'},links()),
    C.tel?h('a',{class:'hc-btn sm hc-hide-s',href:C.tel},'Contact Us'):null,
    h('button',{type:'button',class:'hc-burger','aria-label':'Menu',onclick:()=>{menu.hidden=!menu.hidden;}},hcI('menu'))),menu));
  const chip=(t,ic)=>h('span',{class:'hc-chip'},hcI(ic||'spark'),t);
  const rv=C.reviews;
  const heroRev=()=>{ let k=0; const p=h('p',{class:'in'}), sm=h('small',{class:'in'});
    const put=()=>{ const r=rv[k%rv.length]; [p,sm].forEach(e=>{e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');}); p.textContent='“'+short(r.text,115)+'”'; sm.textContent=r.name; };
    put(); const t=setInterval(()=>{ if(!p.isConnected){clearInterval(t);return;} k++; put(); },3000);
    return h('div',{class:'hc-hero-rev'},isCM?h('span',{class:'hc-fb light'},h('span',{class:'hc-fb-i'},'f'),'100% recommend · 15 reviews'):h('div',{class:'hc-stars'},[0,1,2,3,4].map(()=>hcI('star'))),p,sm); };
  const hero=h('section',{class:'hc-hero-s',id:'hc-top'},h('div',{class:'hc-w'},
    bg(h('div',{class:'hc-hero'}),heroPic,'linear-gradient(90deg,rgba(8,14,30,.72) 0%,rgba(8,14,30,.35) 55%,rgba(8,14,30,.1) 100%)'),
    h('div',{class:'hc-hero-in'},
      h('div',{class:'hc-hero-t'},
        h('h1',null,x.headline||'Home cleaning you can count on'),
        h('p',null,C.tag||('Enjoy a spotless home with friendly, trusted cleaners in '+town+'. Flexible, careful and on time.')),
        h('div',{class:'hc-hero-cta'},book('','Book Now'),h('a',{class:'hc-link light',href:'#hc-services',onclick:go('hc-services')},'See Our Services'))),
      rv.length?heroRev():
        (C.today?h('div',{class:'hc-hero-rev'},h('b',{class:'hc-open'},hcI('clock'),'Open today'),h('p',null,C.today),h('small',null,town)):null))));
  const about=h('section',{class:'hc-sec',id:'hc-about'},h('div',{class:'hc-w hc-about'},
    h('div',{class:'hc-card hc-about-t rv'},chip('About Us','home'),
      h('h2',null,x.aboutTitle||'Bringing freshness, comfort and care to every home'),
      h('p',{class:'hc-mut'},C.about?short(C.about,420):(name+' goes beyond a quick surface clean. We take care of your home the way we would our own, so you can come back to a space that feels fresh.')),
      h('ul',{class:'hc-ticks'},svc.slice(0,4).map(v=>h('li',null,hcI('check'),v.n))),
      book('sm','Get in Touch')),
    bg(h('div',{class:'hc-about-pic rv'}),aboutPic)));
  const stats=[[dayRange(C.hours)||'Every week',C.daysOpen?'Open '+(C.daysOpen===7?'seven days a week':C.daysOpen+' days a week'):'Open all week','Weekdays and weekends, so you can book a time that works for you.'],
    [town,'Local to '+town,'A '+town+' cleaning team that knows the area and treats your home with care.'],
    [C.today?C.today.replace(/\s*-\s*/,' to '):'Call us',C.today?'Open today':'Book a cleaning',C.tel?'Call '+C.phoneTxt+' to set up your cleaning.':'Reach out to set up your cleaning.']];
  const statRow=h('section',{class:'hc-sec tight'},h('div',{class:'hc-w hc-stats'},stats.map(([a,b,c])=>h('div',{class:'hc-card hc-stat rv'},h('b',null,a),h('div',null,h('strong',null,b),h('p',{class:'hc-mut'},c))))));
  const services=h('section',{class:'hc-sec',id:'hc-services'},h('div',{class:'hc-w'},
    h('div',{class:'hc-card hc-head rv'},chip('Service'),h('h2',null,'Home and office cleaning you can trust'),h('p',{class:'hc-mut'},'From cozy apartments to busy offices, we clean every space with the same attention to detail.')),
    h('div',{class:'hc-svcs n'+Math.min(svc.length,3)},svc.map(v=>bg(h('article',{class:'hc-svc rv'},h('div',{class:'hc-svc-t'},h('h3',null,v.n),v.d?h('p',null,v.d):null,book('sm','Book Now'))),v.img,'linear-gradient(180deg,rgba(8,14,30,0) 35%,rgba(8,14,30,.82) 100%)')))));
  const steps=[['Reach out','Call or message us and tell us about your home and the kind of clean you need.'],['Confirm & prepare','We set a day and time that works for you and bring all the supplies.'],['We clean','Our team gets to work and makes your space shine, top to bottom.'],['Relax & enjoy','Sit back and enjoy the comfort of a freshly cleaned home.']];
  const how=h('section',{class:'hc-sec',id:'hc-how'},h('div',{class:'hc-w'},h('div',{class:'hc-blue rv'},
    h('div',{class:'hc-blue-h'},h('span',{class:'hc-chip on'},hcI('spark'),'How It Works'),h('h2',null,'Simple steps to a cleaner home'),h('p',null,'Quick, easy and reliable, from booking to enjoying your spotless home.')),
    h('div',{class:'hc-steps'},steps.map(([t,d],i)=>h('div',{class:'hc-step'},h('span',null,String(i+1).padStart(2,'0')),h('div',null,h('b',null,t),h('p',null,d))))))));
  let reviews=null;
  if(rv.length){
    let ri=0; const N=rv.length;
    const q=h('blockquote',{class:'in'}), who=h('b',{class:'in'}), av=h('span',{class:'hc-av lg'});
    const bar=h('i',{class:'hc-rbar'});
    const dots=rv.map((_,i)=>h('button',{type:'button','aria-label':'Review '+(i+1),onclick:()=>{show(i);restart();}}));
    const show=i=>{ ri=(i+N)%N; const r=rv[ri]; [q,who].forEach(e=>{e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');}); q.textContent='“'+r.text+'”'; who.textContent=r.name; av.textContent=r.name.trim()[0]; dots.forEach((d,j)=>d.classList.toggle('on',j===ri)); bar.style.animation='none'; void bar.offsetWidth; bar.style.animation=''; };
    let t=null; const restart=()=>{ clearInterval(t); t=setInterval(()=>{ if(!q.isConnected){clearInterval(t);return;} show(ri+1); },3000); };
    const arrowBtn=(d,lab)=>h('button',{type:'button',class:'hc-rarr'+(d<0?' back':''),'aria-label':lab,onclick:()=>{show(ri+d);restart();}},hcI('arrow'));
    reviews=h('section',{class:'hc-sec',id:'hc-reviews'},h('div',{class:'hc-w hc-rgrid'},
      h('div',{class:'hc-card hc-rhead rv'},chip('Reviews','star'),h('h2',null,'What our customers say'),
        h('p',{class:'hc-mut'},isCM?'100% of reviewers recommend Cleaning Momma on Facebook (15 reviews).':'Real words from people who trust '+name+' with their homes.'),
        h('div',{class:'hc-rctl'},arrowBtn(-1,'Previous review'),arrowBtn(1,'Next review'))),
      h('figure',{class:'hc-card hc-rshow rv','aria-live':'polite'},
        isCM?h('span',{class:'hc-fb'},h('span',{class:'hc-fb-i'},'f'),'Recommends Cleaning Momma'):h('div',{class:'hc-stars'},[0,1,2,3,4].map(()=>hcI('star'))),
        q,h('figcaption',null,av,h('div',null,who,h('small',null,isCM?'Facebook review':'Customer review'))),
        h('div',{class:'hc-rfoot'},h('div',{class:'hc-rdots'},dots),h('span',{class:'hc-rtrack'},bar)))));
    show(0); restart();
  }
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const mapQ=encodeURIComponent([name,addrTxt].filter(Boolean).join(', '));
  const contact=h('section',{class:'hc-sec',id:'hc-contact'},h('div',{class:'hc-w hc-contact'},
    h('div',{class:'hc-card hc-ct rv'},chip('Hours & Contact','clock'),h('h2',null,'Ready for a cleaner home?'),
      C.tel?h('a',{class:'hc-li',href:C.tel},hcI('phone'),C.phoneTxt):null,
      addrTxt?h('a',{class:'hc-li',href:C.maps,target:'_blank',rel:'noopener'},hcI('pin'),addrTxt):null,
      C.hasHours?h('div',{class:'hc-hours'},hoursRows(C)):null,
      book('','Book Your Cleaning')),
    addrTxt?h('div',{class:'hc-card hc-map rv'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'})):bg(h('div',{class:'hc-card hc-map rv'}),extra[0])));
  const foot=h('footer',{class:'hc-foot'},h('div',{class:'hc-w hc-foot-in'},h('b',null,name),h('nav',null,links()),h('small',null,'© '+new Date().getFullYear()+' '+name+(city?' · '+city:''))));
  return h('div',{class:'hc'},nav,hero,about,statRow,services,how,reviews,contact,foot);
}

/* ===================== SHADE TREE (tree service, green + lime, light) ===================== */
const ST_U=(id,w)=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+(w||1200)+'&q=72';
function stI(n){ const P={
  arrow:'<path d="M7 17 17 7M8 7h9v9"/>',phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  pin:'<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  tree:'<path d="M12 22v-6"/><path d="M12 16c-4.4 0-7-2.3-7-5.5 0-2 1.2-3.5 2.8-4.2C8.4 4 10 2.5 12 2.5s3.6 1.5 4.2 3.8c1.6.7 2.8 2.2 2.8 4.2 0 3.2-2.6 5.5-7 5.5z"/>',leaf:'<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19 13 11"/>',check:'<path d="m5 12 4 4 10-10"/>',star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true'); s.innerHTML=P[n]||''; return s; }
function stRoll(pg){ const t=pg.querySelector('.st-roll-t'); if(!t) return; [...t.children].forEach(c=>t.appendChild(c.cloneNode(true))); }
function stSharp(){ const d=document.createElement('div'); d.setAttribute('aria-hidden','true'); d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML='<svg width="0" height="0"><filter id="st-sharp" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 -0.6 0 -0.6 3.4 -0.6 0 -0.6 0"/></filter></svg>'; return d; }
function shadeTree(C){
  const x=C.x||{}, name=C.name, ok=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:'';
  const isST=/^shade\s?tree\b/i.test(name);
  if(isST){ C.addr='5710 Bartonsville Rd'; C.city='Frederick, MD 21704'; C.phone='3017481110'; C.tel='tel:+13017481110'; C.phoneTxt='(301) 748-1110'; C.email='charlie@shadetreelawnscaping.com';
    C.hours=['7:30am - 7:30pm','7:30am - 7:30pm','7:30am - 7:30pm','7:30am - 7:30pm','7:30am - 7:30pm','7:30am - 7:30pm','Closed']; C.hasHours=true; C.today=C.hours[todayIx()]; C.daysOpen=6;
    C.maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Shade Tree Services, 5710 Bartonsville Rd, Frederick, MD 21704'); }
  const town=C.city?C.city.split(',')[0]:'your area';
  const WP=f=>'https://shadetreelawnscaping.com/wp-content/uploads/2021/03/'+f+'?w=1200';
  const P={hero:ST_U('1765064519883-651c506ec70d',1400),saw:ST_U('1781642945922-b9452456d658'),prune:ST_U('1754321902809-5c21cbc67228'),ladder:ST_U('1754321871548-61bdbc6f1506'),cut:ST_U('1684332666088-f35b252b5aca'),climb:ST_U('1626828476637-5bd713ef9f22'),helmet:ST_U('1588878309774-4b3f42a19a8f'),trim:ST_U('1754321889123-0485c7fea5f1'),sit:ST_U('1669065054992-3151b15aab08'),branch:ST_U('1765064520296-1e56ebb82e17'),arb:ST_U('1754322449185-31f56117ed87')};
  const heroPic=isST?'https://riverbendwebco.com/demo/img/st-trailer.jpg':(ok(x.heroPhoto)||C.own[0]||P.hero);
  const defs=[{n:'Tree Removal',d:'Safe removal of dead, damaged or unwanted trees, near houses, fences and power lines.',img:P.saw},
    {n:'Trimming & Pruning',d:'Shape your trees, clear your roof and keep branches healthy and strong.',img:P.prune},
    {n:'Stump Grinding',d:'Grind old stumps down so you can mow, plant or build right over the spot.',img:P.cut},
    {n:'Storm Cleanup',d:'Downed limbs and leaning trees taken care of after the storm passes.',img:P.trim}];
  const STS=isST?[
    {n:'Tree Removal',t:'Tree & Land',d:'Tree removal is hazardous work best left to the experts. Our crew is trained, experienced, and ready to get to work.',img:WP('bucket-1.jpg')},
    {n:'Stump Removal',t:'Tree & Land',d:'There is no need to wait years for those unsightly tree stumps to decompose, give us a call today.',img:WP('pict0130-1.jpg')},
    {n:'Lot Clearing',t:'Tree & Land',d:'Residential and commercial lot clearing doesn’t need to cost a fortune. We offer the best prices in our service area.',img:WP('lot-clearing-1.jpg')},
    {n:'Lawn Care',t:'Lawn & Landscape',d:'Mowing, trimming, mulching, aeration, seeding: we do it all. No job is too big or small.',img:WP('estimate_1140x430.jpg')},
    {n:'Landscaping',t:'Lawn & Landscape',d:'We offer a variety of landscaping and hardscaping services. Not sure where to start? We can help!',img:WP('pict0021-1.jpg')},
    {n:'Power Washing',t:'Property',d:'Got green? Our power washing services remove mold, mildew, algae, and moss growing on your sidewalk, deck, brick, or siding.',img:WP('power-washing-edited.jpg')},
    {n:'Snow Removal',t:'Commercial',d:'Keep your business on schedule with Shade Tree’s commercial snow removal services.',img:ST_U('1623265296891-8d9cd8856839')},
    {n:'Grounds Management',t:'Commercial',d:'Let our crew handle the mowing, trimming, and seeding to keep your business looking sharp.',img:WP('dscn0413_jpg-1.jpg')},
    {n:'Firewood',t:'Firewood',d:'Our seasoned firewood is available for purchase in small amounts or by the cord (4’H x 8’W x 4’D or 128 cubic ft.).',img:WP('firewood.jpg')}]:null;
  const svc=(STS?STS:Array.isArray(x.services)&&x.services.length?x.services:C.items.length?C.items.slice(0,9).map(i=>({n:i.name,d:i.desc||'',img:i.photo})):defs).filter(v=>v&&v.n)
    .map((v,i)=>Object.assign({},v,{t:v.t||'Service',img:ok(v.img)||(defs[i]||{}).img||[P.ladder,P.climb,P.branch,P.arb][i%4]}));
  const go=id=>e=>{ if(e) e.preventDefault(); menu.hidden=true; scrollTo(id); };
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const links=()=>[A('st-top','Home'),A('st-services','Services'),A('st-about','About'),isST?A('st-area','Service Area'):null,C.reviews.length?A('st-reviews','Reviews'):null,A('st-contact','Contact')];
  const btn=(t,href,cls,ic)=>h('a',{class:'st-btn '+(cls||''),href:href||(C.tel||'#st-contact'),onclick:href&&href[0]==='#'?go(href.slice(1)):(href||C.tel?null:go('st-contact'))},h('span',null,t),h('i',null,stI(ic||'arrow')));
  const logo=isST?'https://shadetreelawnscaping.com/wp-content/uploads/2021/03/cropped-icons8-tms-tree-100.png':(ok(x.logoUrl)||C.logo);
  const brand=()=>h('a',{class:'st-brand',href:'#',onclick:go('st-top')},logo?h('span',{class:'st-mark img'},h('img',{src:logo,alt:'',onerror:function(){this.replaceWith(stI('tree'));}})):h('span',{class:'st-mark'},stI('tree')),h('span',null,name));
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  /* estimate form, filled from service sheets */
  const sel=h('select',{name:'s'},h('option',{value:''},'Choose a service'),svc.map(v=>h('option',null,v.n)));
  const ask=n=>{ sheet.hidden=true; document.body.style.overflow=''; if(n) sel.value=n; scrollTo('st-contact'); setTimeout(()=>{ const i=form.querySelector('input'); if(i) i.focus({preventScroll:true}); },600); };
  const sheet=h('div',{class:'st-sheet',hidden:true,role:'dialog','aria-modal':'true'});
  const closeSheet=()=>{ sheet.hidden=true; document.body.style.overflow=''; };
  sheet.addEventListener('click',e=>{ if(e.target===sheet) closeSheet(); });
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&!sheet.hidden) closeSheet(); });
  const openSvc=v=>{ sheet.replaceChildren(h('div',{class:'st-sheet-card'},
      h('button',{type:'button',class:'st-x','aria-label':'Close',onclick:closeSheet},'×'),
      bg(h('div',{class:'st-sheet-img'}),v.img),
      h('div',{class:'st-sheet-b'},h('span',{class:'st-tag'},v.t),h('h3',null,v.n),h('p',null,v.d),
        isST&&v.t==='Commercial'?h('p',{class:'st-note'},'For businesses and commercial properties.'):null,
        h('div',{class:'st-row'},h('button',{type:'button',class:'st-btn',onclick:()=>ask(v.n)},h('span',null,'Request an Estimate'),h('i',null,stI('arrow'))),
          C.tel?h('a',{class:'st-ghost',href:C.tel},'Call '+C.phoneTxt):null)))); sheet.hidden=false; document.body.style.overflow='hidden'; };
  const strip=h('div',{class:'st-w st-hinfo'},h('div',{class:'st-hinfo-in'},
    addrTxt?h('a',{href:C.maps||'#',target:'_blank',rel:'noopener'},stI('pin'),addrTxt):null,C.email?h('a',{class:'st-hide-s',href:'mailto:'+C.email},stI('mail'),C.email):null,
    C.today?h('span',{class:'st-strip-r'},stI('clock'),/closed/i.test(C.today)?'Closed today':'Open today '+C.today.replace(' - ',' to ')):null));
  const menu=h('nav',{class:'st-menu',hidden:true},links(),C.tel?h('a',{class:'st-btn',href:C.tel},h('span',null,'Call '+C.phoneTxt),h('i',null,stI('phone'))):null);
  const nav=h('header',{class:'st-nav'},h('div',{class:'st-bar'},h('div',{class:'st-w st-bar-in'},brand(),h('nav',{class:'st-links'},links()),
    C.tel?h('a',{class:'st-call',href:C.tel},h('span',{class:'st-call-i'},stI('phone')),h('span',null,h('small',null,'Call Now'),h('b',null,C.phoneTxt))):null,
    h('button',{type:'button',class:'st-burger','aria-label':'Menu',onclick:()=>{menu.hidden=!menu.hidden;}},stI('menu'))),menu));
  const kick=t=>h('p',{class:'st-kick'},h('i'),t,h('i'));
  const trust=isST?['Serving since 1991','Licensed and bonded','Residential & commercial']:[];
  const heroBg=ST_U('1690777056106-bf26e55b67ce',2200);
  const hero=bg(h('section',{class:'st-hero',id:'st-top'}),heroBg,'linear-gradient(100deg,rgba(4,38,18,.95) 0%,rgba(4,38,18,.86) 42%,rgba(4,38,18,.55) 100%)');
  hero.append(strip,h('div',{class:'st-w st-hero-in'},
    h('div',{class:'st-hero-t'},h('p',{class:'st-kick light'},stI('leaf'),isST?'Grounds management, tree removal & landscaping':'Tree care for '+town+' homes and businesses'),
      h('h1',null,x.headline?x.headline:['Smart Tree Care, ',h('span',null,'Stunning Results')]),
      h('p',{class:'st-lead'},C.tag||(isST?'Serving Frederick, Washington and Carroll County homes and businesses since 1991, from tree and stump removal to lawn care, landscaping and snow removal.':name+' keeps your trees healthy, safe and looking their best, from careful trimming to complete removals and cleanup.')),
      h('div',{class:'st-row'},btn('Get an Estimate','#st-contact'),C.tel?h('a',{class:'st-ghost lg light',href:C.tel},stI('phone'),C.phoneTxt):null),
      trust.length?h('ul',{class:'st-trust'},trust.map(t=>h('li',null,h('span',null,stI('check')),t))):null),
    h('div',{class:'st-hero-pic'},stSharp(),bg(h('div',{class:'st-hero-img'+(heroPic===P.hero||isST?'':' sharp')+(isST?' trailer':'')}),heroPic),
      h('div',{class:'st-badge'},h('span',{class:'st-mark'},stI('tree')),h('div',null,h('b',null,isST?'Since 1991':'Local crew'),h('small',null,isST?'Licensed and bonded':'Serving '+town))))),
    h('div',{class:'st-w'},h('div',{class:'st-finder'},h('small',null,'What do you need help with?'),h('div',{class:'st-chips'},svc.map(v=>h('button',{type:'button',onclick:()=>openSvc(v)},v.n))))));
  const roll=h('section',{class:'st-roll-s'},h('div',{class:'st-w'},h('p',{class:'st-roll-h'},isST?'Serving Frederick, Washington and Carroll County, MD':'Tree services in '+town+' and nearby')),
    h('div',{class:'st-roll'},h('div',{class:'st-roll-t'},svc.concat(svc.length<6?svc:[]).map(v=>h('span',null,stI('leaf'),v.n)))));
  /* services with filter tabs */
  const cats=['All'].concat([...new Set(svc.map(v=>v.t))]);
  const cards=svc.map(v=>{ const c=h('article',{class:'st-card',tabindex:'0',role:'button','aria-label':v.n,onclick:()=>openSvc(v),onkeydown:e=>{ if(e.key==='Enter') openSvc(v); }},bg(h('div',{class:'st-card-img'}),v.img),
      h('div',{class:'st-card-b'},h('span',{class:'st-tag'},v.t),h('h3',null,v.n),v.d?h('p',null,short(v.d,160)):null,
        h('div',{class:'st-row'},h('span',{class:'st-ghost'},'Learn More'),h('span',{class:'st-sq'},stI('arrow'))))); c.dataset.t=v.t; return c; });
  const tabs=cats.length>2?h('div',{class:'st-tabs',role:'tablist'},cats.map((t,i)=>h('button',{type:'button',class:i?null:'on',onclick:e=>{ tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===e.currentTarget)); cards.forEach(c=>{ c.hidden=!(t==='All'||c.dataset.t===t); }); }},t))):null;
  const services=h('section',{class:'st-sec st-soft',id:'st-services'},h('div',{class:'st-w'},
    h('div',{class:'st-head'},kick('Our Services'),h('h2',null,isST?'Tree, lawn and property care, all in one crew':'Complete tree care, from the roots up'),h('p',{class:'st-mut'},'Tap any service to learn more or request an estimate.')),
    tabs,h('div',{class:'st-cards'+(svc.length>4?' c3':'')},cards),
    isST?h('p',{class:'st-more'},'And more! ',h('a',{href:'#st-contact',onclick:go('st-contact')},'Ask us about your project')):null));
  const tiles=isST?[WP('bucket-1.jpg'),WP('img_1818.jpg'),WP('lot-clearing-1.jpg'),WP('pict0021-1.jpg'),WP('pict0130-1.jpg'),WP('estimate_1140x430.jpg')]:[P.climb,P.prune,P.helmet,P.sit,P.branch,P.arb];
  const about=h('section',{class:'st-sec st-about',id:'st-about'},
    h('div',{class:'st-about-tiles','aria-hidden':'true'},tiles.map((u,i)=>bg(h('div',{class:'st-tile t'+i}),u))),
    h('div',{class:'st-w st-about-in rv'},kick('About Our Company'),
      isST?h('h2',{class:'st-big'},'Since 1991, Shade Tree Services has been ',h('span',null,'taking care of trees, lawns and grounds for homes and businesses across Frederick, Washington and Carroll County.')):
        h('h2',{class:'st-big'},'At '+name+', we believe every yard deserves ',h('span',null,'trees that are healthy, safe and beautiful. We bring careful, professional tree care to every job.')),
      isST?h('p',{class:'st-about-p'},'Licensed and bonded, with one crew for tree removal, lot clearing, lawn care, landscaping, power washing, commercial snow removal and grounds management.'):(C.about?h('p',{class:'st-about-p'},short(C.about,360)):null),
      btn('Talk to Our Crew','#st-contact','sm')));
  const facts=isST?[['1991','Serving since'],['Licensed','and bonded'],['3 counties','Frederick, Washington & Carroll']]:[C.hasHours&&C.daysOpen?[dayRange(C.hours),'Open '+(C.daysOpen===7?'seven days a week':C.daysOpen+' days a week')]:[svc.length+' services','From one local crew'],[town,'Local and nearby'],[C.tel?C.phoneTxt:'Call us','Call for an estimate']];
  const band=bg(h('section',{class:'st-band'}),isST?WP('bucket-1.jpg'):P.hero,'linear-gradient(90deg,rgba(6,58,28,.94),rgba(6,58,28,.86))');
  band.append(h('div',{class:'st-w st-band-in'},h('h2',null,isST?'Property care':'Tree care',h('br'),'you can count on'),h('div',{class:'st-facts'},facts.map(([a,b])=>h('div',null,h('b',null,a),h('span',null,b))))));
  const area=isST?h('section',{class:'st-sec',id:'st-area'},h('div',{class:'st-w st-area'},
    h('div',{class:'st-area-t'},kick('Service Area'),h('h2',null,'Proudly serving Frederick and nearby counties'),h('p',{class:'st-mut'},'Residential and commercial customers in Frederick County, Washington County, Carroll County and the surrounding area.'),
      h('div',{class:'st-counties'},[['Frederick County','Home base on Bartonsville Rd'],['Washington County','Residential & commercial'],['Carroll County','Residential & commercial']].map(([a,b])=>h('div',null,h('span',{class:'st-li-i'},stI('pin')),h('div',null,h('b',null,a),h('small',null,b))))),
      h('p',{class:'st-mut sm'},'Not sure if we come to you? Call ',h('a',{href:C.tel},C.phoneTxt),' and ask.')),
    h('div',{class:'st-area-map'},h('iframe',{src:'https://www.google.com/maps?q='+encodeURIComponent('5710 Bartonsville Rd, Frederick, MD 21704')+'&z=9&output=embed',title:'Shade Tree Services service area',referrerpolicy:'no-referrer-when-downgrade'})))):null;
  const note=h('p',{class:'st-form-note',hidden:true});
  const form=h('form',{class:'st-form',onsubmit:e=>{ e.preventDefault(); const f=new FormData(e.target); const body=['Name: '+f.get('n'),'Phone: '+f.get('p'),'Email: '+f.get('e'),'Service: '+(f.get('s')||'Not sure'),'',f.get('m')].join('\n');
      if(C.email){ location.href='mailto:'+C.email+'?subject='+encodeURIComponent('Estimate request from '+(f.get('n')||'the website'))+'&body='+encodeURIComponent(body); }
      note.hidden=false; note.textContent=C.email?'Thanks! Your email app will open with your request filled in. Prefer to talk? Call '+C.phoneTxt+'.':(C.tel?'Thanks! This is a demo, so for now call '+C.phoneTxt+'.':'Thanks! This is a demo form.'); }},
    h('h3',null,'Request an Estimate'),
    h('div',{class:'st-f2'},h('label',null,'Your name',h('input',{name:'n',required:true,placeholder:'Full name',autocomplete:'name'})),h('label',null,'Phone',h('input',{name:'p',type:'tel',placeholder:'(301) 555-5555',autocomplete:'tel'}))),
    h('div',{class:'st-f2'},h('label',null,'Email',h('input',{name:'e',type:'email',placeholder:'you@email.com',autocomplete:'email'})),h('label',null,'Service',sel)),
    h('label',null,'Tell us about your project',h('textarea',{name:'m',rows:4,placeholder:'What you need done, where, and anything we should know'})),
    h('div',{class:'st-row'},h('button',{type:'submit',class:'st-submit'},'Send Request'),h('span',{class:'st-sq light'},stI('arrow'))),note);
  const contact=h('section',{class:'st-sec st-soft',id:'st-contact'},h('div',{class:'st-w st-contact'},
    h('div',{class:'st-contact-t'},kick('Get in Touch'),h('h2',null,isST?'Ready to get your project started?':'Talk to tree pros who care about your yard'),
      h('p',{class:'st-mut'},'Tell us what you need and we will help you plan the right work for your property and your budget.'),
      addrTxt?h('a',{class:'st-li',href:C.maps,target:'_blank',rel:'noopener'},h('span',{class:'st-li-i'},stI('pin')),h('span',null,h('small',null,'Location'),addrTxt)):null,
      C.tel?h('a',{class:'st-li',href:C.tel},h('span',{class:'st-li-i'},stI('phone')),h('span',null,h('small',null,'Phone'),C.phoneTxt)):null,
      C.email?h('a',{class:'st-li',href:'mailto:'+C.email},h('span',{class:'st-li-i'},stI('mail')),h('span',null,h('small',null,'Email'),C.email)):null,
      C.hasHours?h('div',{class:'st-hours'},hoursRows(C).map(r=>{ r.lastChild.textContent=r.lastChild.textContent.replace(' - ',' to '); return r; })):null),
    form));
  const rv=C.reviews;
  const reviews=rv.length?h('section',{class:'st-sec',id:'st-reviews'},h('div',{class:'st-w'},h('div',{class:'st-head'},kick('Reviews'),h('h2',null,'What our customers say')),
    h('div',{class:'st-revs'},rv.slice(0,3).map(r=>h('figure',{class:'st-rev'},h('div',{class:'st-stars'},[0,1,2,3,4].slice(0,r.stars||5).map(()=>stI('star'))),h('blockquote',null,short(r.text,260)),h('figcaption',null,r.name)))))):null;
  const mos=isST?[WP('bucket-1.jpg'),WP('pict0130-1.jpg'),WP('img_1818.jpg'),WP('lot-clearing-1.jpg'),WP('power-washing-edited.jpg'),WP('pict0021-1.jpg'),WP('dscn0413_jpg-1.jpg'),WP('firewood.jpg')]:[P.climb,P.prune,P.helmet,P.sit,P.branch,P.arb,P.saw,P.ladder];
  const cta=h('section',{class:'st-sec st-cta'},h('div',{class:'st-w'},
    h('div',{class:'st-mosaic','aria-hidden':'true'},mos.map((u,i)=>bg(h('div',{class:'st-m m'+i}),u))),
    h('div',{class:'st-cta-t rv'},h('h2',null,isST?'Let’s make your property the best on the block':'Let’s make your trees the best on the block'),h('p',{class:'st-mut'},'Call '+name+' and we will take it from here.'),
      h('div',{class:'st-row c'},btn('Get an Estimate','#st-contact'),C.tel?h('a',{class:'st-ghost lg',href:C.tel},stI('phone'),C.phoneTxt):null))));
  const foot=h('footer',{class:'st-foot'},h('div',{class:'st-w st-foot-in'},
    h('div',{class:'st-foot-b'},brand(),h('p',null,isST?'Grounds management, tree removal and landscaping services in Frederick, Washington and Carroll County, MD. Licensed and bonded. Serving since 1991.':name+' is your local partner for tree care'+(C.city?' in '+C.city:'')+'.')),
    h('div',null,h('b',null,'Quick Links'),links()),
    h('div',null,h('b',null,'Our Services'),svc.slice(0,9).map(v=>h('a',{href:'#st-services',onclick:e=>{e.preventDefault();openSvc(v);}},v.n))),
    h('div',null,h('b',null,'Contact'),addrTxt?h('a',{href:C.maps,target:'_blank',rel:'noopener'},addrTxt):null,C.tel?h('a',{href:C.tel},C.phoneTxt):null,C.email?h('a',{href:'mailto:'+C.email},C.email):null,isST?h('span',null,'Mon to Sat, 7:30am to 7:30pm'):null)),
    h('div',{class:'st-w st-foot-c'},'© '+new Date().getFullYear()+' '+name+'. All rights reserved.'));
  return h('div',{class:'st'},nav,hero,roll,services,about,band,area,contact,reviews,cta,foot,sheet);
}
/* ===================== SPIRITED (dark, gold, high-end cocktail lounge) ===================== */
/* Page-wide smoke: a WebGL shader of domain-warped noise (the same technique used for film-style smoke), drifting up and moving with the scroll */
function spSmoke(canvas){
  const gl=canvas.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false}); if(!gl){ canvas.remove(); return; }
  const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs=`precision mediump float;uniform vec2 R;uniform float T;uniform float S;uniform float K;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
  void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=vec2(uv.x*R.x/R.y,uv.y)*2.2;p.y-=S*.0009;
    vec2 q=vec2(fb(p+vec2(0.,T*.035)),fb(p+vec2(5.2,1.3)-T*.025));
    vec2 r=vec2(fb(p+3.2*q+vec2(1.7,9.2)+T*.02),fb(p+3.2*q+vec2(8.3,2.8)-vec2(0.,T*.06)));
    float f=fb(p+3.6*r);
    float d=smoothstep(.42,1.,f)*(.55+.45*smoothstep(.0,.9,length(q)));
    float edge=.55+.45*(1.-uv.y)+.35*pow(abs(uv.x-.5)*2.,2.);
    vec2 cc=(uv-vec2(.5,.42))*vec2(1.3,1.);float clear=1.-.7*exp(-dot(cc,cc)*9.);float a=clamp(d*K*edge*clear,0.,.32);
    vec3 c=mix(vec3(.80,.80,.84),vec3(1.,.97,.93),f);
    gl_FragColor=vec4(c*a,a);}`;
  const sh=(t,src)=>{ const o=gl.createShader(t); gl.shaderSource(o,src); gl.compileShader(o); return o; };
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){ canvas.remove(); return; }
  gl.useProgram(pr); const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uR=gl.getUniformLocation(pr,'R'), uT=gl.getUniformLocation(pr,'T'), uS=gl.getUniformLocation(pr,'S'), uK=gl.getUniformLocation(pr,'K');
  const Q=.5; const size=()=>{ canvas.width=Math.round(innerWidth*Q); canvas.height=Math.round(innerHeight*Q); gl.viewport(0,0,canvas.width,canvas.height); };
  size(); addEventListener('resize',size);
  const t0=performance.now(); let k=0;
  const frame=t=>{ if(!document.hidden){ const y=scrollY, hero=innerHeight; const want=y<hero?.3*(1-y/hero):0; k+=(want-k)*.06;
      if(k<.005){ gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); requestAnimationFrame(frame); return; } gl.uniform2f(uR,canvas.width,canvas.height); gl.uniform1f(uT,(t-t0)/1000); gl.uniform1f(uS,y*Q); gl.uniform1f(uK,k); gl.drawArrays(gl.TRIANGLES,0,3); }
    requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
function spirited(C){
  const name=C.name||'Spirited', logo='https://riverbendwebco.com/demo/img/spirited-logo.png';
  const SQ='https://images.squarespace-cdn.com/content/v1/60257bd276d0063ec3a7ae51/';
  const P={bar:'495f1370-6f8f-43be-b655-a8ae9212bce8/20260115_171715.jpg',lounge:'ef93a310-c6c0-408a-bf2e-5979b6591ccf/IMG_7514.jpg',purple:'6373e125-9d08-459d-9443-a52ba851ad88/IMG_7665.jpg',mirror:'2b2b92c6-613a-4a4a-8f43-e0e3b82ae7d9/20260217_220738.jpg',tarot:'de671884-38a4-4a62-b915-f4b75ac79664/IMG_7668.jpg',mint:'01da055a-00a8-455b-85a4-b3e7f5230278/IMG_7666.jpg',candles:'529fb986-abce-48c8-b784-a82267295213/20260221_185157.jpg',pink:'fcedf314-57c7-44e9-a473-fe7d345b6f83/IMG_7667.jpg',tiki:'f97d7422-70da-4ce2-81ff-cf0724a5b929/20260210_182320.jpg',pour:'5887d2f2-fb7f-46f8-bbbc-a0e9cb16ebee/IMG_7648.jpg',velvet:'ff902b2b-2fe9-485e-a406-d0b0394e6643/IMG_7686.jpg'};
  const ph=(k,w)=>SQ+P[k]+'?format='+(w||1500)+'w';
  const sb=/south bend/i.test(C.city||'');
  const addr=(C.addr||'')+(sb&&/105 E Jefferson/i.test(C.addr||'')?', Suite 100':''), city=sb?'South Bend, IN 46601':(C.city||'');
  const town=sb?'South Bend':city.split(',')[0];
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', '+[C.addr,city].filter(Boolean).join(', '));
  const dash=v=>String(v||'').replace(/\s*-\s*/,' – ');
  const J=(id,label,cls)=>jump(id,label,cls);
  const pic=(k,cls,w)=>{ const d=h('div',{class:'sp-pic '+(cls||'')},h('div',{class:'sp-pic-i'})); d.firstChild.style.backgroundImage=cssUrl(ph(k,w)); return d; };
  /* ----- menu data ----- */
  const secs=[]; let cur=null;
  C.items.forEach(i=>{ const n=String(i.name||'').trim(); if(!n) return;
    if(n===n.toUpperCase()&&/[A-Z]/.test(n)&&!/\|/.test(n)&&n.length<16){ cur={t:n.charAt(0)+n.slice(1).toLowerCase(),items:[]}; secs.push(cur); return; }
    if(!cur){ cur={t:'Cocktails',items:[]}; secs.push(cur); } cur.items.push(i); });
  const pick=keys=>secs.filter(x=>keys.includes(x.t));
  const TABS=[['Cocktails','Sip on',['Cocktails']],['Spirit-Free','Zero-proof',['Zero-proof']],['Wine & Bubbles','Raise a glass',['Sparkling','Pink','White','Red','Bottle']],['Beer & Seltzer','Keep it easy',['Craft']]]
    .map(([t,lead,keys])=>[t,lead,pick(keys)]).filter(([,,g])=>g.some(x=>x.items.length));
  const label={Sparkling:'Sparkling',Pink:'Rosé',White:'White',Red:'Red',Bottle:'By the bottle',Craft:'Cans & draft'};
  const nm=i=>String(i.name).split('|').map(x=>x.trim()).filter(Boolean);
  const row=i=>h('div',{class:'sp-it'},h('b',null,nm(i).map((p,k)=>[k?h('em',null,'·'):null,p])),h('span',{class:'sp-dots','aria-hidden':'true'}),h('span',{class:'sp-pr'},i.price||''));
  const SN=(Array.isArray(C.x.snacks)?C.x.snacks:[]).filter(x=>x&&x.n).slice(0,20);
  const srow=x=>h('div',{class:'sp-it sp-sn'},h('div',{class:'sp-sn-top'},h('b',null,String(x.n)),h('span',{class:'sp-dots','aria-hidden':'true'}),h('span',{class:'sp-pr'},String(x.p||'').replace(/\s*\|\s*/g,' / '))),x.d?h('p',null,String(x.d).split('|').map(t=>t.trim()).join(' \u00b7 ')):null);
  if(SN.length) TABS.splice(1,0,['Snacks','Something to share',[{t:'Snacks',items:SN,snack:true}]]);
  const known=DAYS.map((d,i)=>[d,C.hours[i],i]).filter(([,v])=>v);
  const groupH=[]; known.forEach(([d,v,i])=>{ const last=groupH[groupH.length-1]; if(last&&last.v===v){ last.to=d; last.ix.push(i); } else groupH.push({from:d,to:'',v,ix:[i]}); });

  /* ===== header ===== */
  const LINKS=[['sp-story','Story'],['sp-menu','Menu'],['sp-gal','Gallery'],['sp-events','Events'],['sp-visit','Visit']];
  const head=h('header',{class:'sp-head'},h('div',{class:'sp-head-in'},
    h('a',{class:'sp-head-logo',href:'#',onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}},h('img',{src:logo,alt:name})),
    h('nav',{class:'sp-head-nav'},LINKS.map(([id,t])=>J(id,t))),
    h('div',{class:'sp-head-r'},C.tel?h('a',{class:'sp-head-tel',href:C.tel},C.phoneTxt):null,J('sp-reserve','Reserve','sp-btn gold sm'))),
    h('nav',{class:'sp-head-m'},[['sp-menu','Menu'],['sp-gal','Gallery'],['sp-visit','Visit']].map(([id,t])=>J(id,t))));
  addEventListener('scroll',()=>head.classList.toggle('solid',scrollY>30),{passive:true});

  /* ===== 1. hero: the bar lights come on ===== */
  const L=cls=>{ const d=h('div',{class:'sp-l '+cls}); d.style.backgroundImage=cssUrl(ph('bar',2500)); return d; };
  const stage=h('div',{class:'sp-stage','data-par':'.18'},L('base'),L('glass'),L('blue'),L('all'));
  const hero=h('section',{class:'sp-hero'},h('div',{class:'sp-load'}),stage,h('div',{class:'sp-hero-shade'}),
    h('div',{class:'sp-hero-c'},h('img',{class:'sp-hero-logo',src:logo,alt:name}),
      h('h1',null,'An evening, poured slowly.'),
      h('p',{class:'sp-hero-sub'},'A candlelit cocktail lounge in downtown '+town+'.'),
      h('div',{class:'sp-hero-btns'},J('sp-menu','View Menu','sp-btn gold'),J('sp-reserve','Reserve a Table','sp-btn line'))),
    h('div',{class:'sp-cue','aria-hidden':'true'},h('span',null,'Scroll'),h('i')));
  const pre=new Image(); pre.onload=()=>hero.classList.add('lit'); pre.src=ph('bar',2500); setTimeout(()=>hero.classList.add('lit'),3000);

  /* ===== 2. story ===== */
  const story=h('section',{class:'sp-story',id:'sp-story'},h('div',{class:'sp-w sp-story-g'},
    h('div',{class:'sp-story-t'},h('span',{class:'sp-kick sp-rv'},'The Experience'),
      h('h2',{class:'sp-rv'},'Low light. Velvet seats. ',h('em',null,'A drink made only for you.')),
      h('p',{class:'sp-rv'},'Spirited is a cocktail lounge on Jefferson Boulevard, dressed in gold mirrors, stained glass and deep green velvet. Every drink is built by hand, from smoked bourbon to bright, spirit-free sours, with small plates made for sharing.'),
      h('p',{class:'sp-rv'},'Come early for a quiet first round, or stay late into the weekend. Either way, the night takes its time.')),
    h('div',{class:'sp-story-p'},pic('lounge','tall sp-mask','1500'),h('div',{class:'sp-story-p2','data-par':'-.12'},pic('mirror','sp-mask','1000')))));

  /* ===== 3. signature pours (horizontal on desktop) ===== */
  const SIG=[['purple','01','The Art of the Garnish','Dried citrus, fresh herbs and flowers, set by hand.'],['tarot','02','Read the Cards','Every glass arrives with a little mystery.'],['tiki','03','Tropical, Elevated','Rum, pineapple and island fruit, shaken bright.'],['mint','04','Silk & Foam','Velvet-textured sours, finished with fresh mint.'],['pink','05','Long & Sparkling','Tall, bright and built to linger.']];
  const track=h('div',{class:'sp-track'},h('div',{class:'sp-sig-intro'},h('span',{class:'sp-kick'},'Signature Pours'),h('h2',null,'Crafted with ',h('em',null,'intention.')),h('p',null,'Small details, done properly. A few of the drinks that make an evening here.')),
    SIG.map(([k,n,t,d])=>h('article',{class:'sp-card'},pic(k,'',1200),h('div',{class:'sp-card-t'},h('small',null,'No. '+n),h('h3',null,t),h('p',null,d)))));
  const sig=h('section',{class:'sp-sig',id:'sp-sig'},h('div',{class:'sp-sig-pin'},track));
  const smokeDrink=C.items.find(i=>/smoke/i.test(i.name||''));

  /* ===== 4. atmosphere gallery ===== */
  const GAL=['velvet','candles','pour','mirror','tarot','pink','lounge','purple','tiki','mint'];
  const pics=GAL.map(k=>ph(k,1600));
  const gtile=(k,cls,par)=>{ const b=h('button',{type:'button',class:'sp-gt '+cls,'aria-label':'Open photo','data-par':par||null},h('div',{class:'sp-pic-i'})); b.firstChild.style.backgroundImage=cssUrl(ph(k,1200)); b.addEventListener('click',()=>gallery(pics,name,GAL.indexOf(k))); return b; };
  const gal=h('section',{class:'sp-gal',id:'sp-gal'},h('div',{class:'sp-w'},
    h('div',{class:'sp-head2 sp-rv'},h('span',{class:'sp-kick'},'Atmosphere'),h('h2',null,'Step inside.')),
    h('div',{class:'sp-stack'},gtile('velvet','a sp-mask'),gtile('candles','b sp-mask','-.1'),gtile('pour','c sp-mask','.08'),gtile('mirror','d sp-mask'),gtile('tarot','e sp-mask','-.08')),
    h('div',{class:'sp-gal-more sp-rv'},h('button',{type:'button',class:'sp-ul',onclick:()=>gallery(pics,name,0)},'View all '+pics.length+' photos'))));

  /* ===== 5. menu preview, with the full menu one tap away ===== */
  const prev=(t,keys,n)=>{ const its=pick(keys).flatMap(x=>x.items).slice(0,n); return its.length?h('div',{class:'sp-mp sp-rv'},h('h3',null,t),h('div',null,its.map(row))):null; };
  const tabs=h('div',{class:'sp-tabs',role:'tablist'}), panel=h('div',{class:'sp-panel',role:'tabpanel'});
  const show=k=>{ [...tabs.children].forEach((t,j)=>{ t.classList.toggle('on',j===k); t.setAttribute('aria-selected',j===k?'true':'false'); });
    const [t,lead,g]=TABS[k]; panel.classList.remove('in');
    panel.replaceChildren(h('div',{class:'sp-panel-h'},h('i',null,lead),h('h3',null,t)),
      ...g.filter(x=>x.items.length).map(x=>h('div',{class:'sp-grp'},g.length>1?h('small',{class:'sp-kick'},label[x.t]||x.t):null,h('div',{class:'sp-items'},x.items.map(x.snack?srow:row)))));
    requestAnimationFrame(()=>panel.classList.add('in')); };
  TABS.forEach(([t],k)=>{ const b=h('button',{type:'button',role:'tab',class:'sp-tab'},t); b.addEventListener('click',()=>show(k)); tabs.append(b); });
  if(TABS.length) show(0);
  const full=h('div',{class:'sp-full'},h('div',{class:'sp-full-in'},tabs,panel));
  const openBtn=h('button',{type:'button',class:'sp-btn line'},'Explore the full menu');
  openBtn.addEventListener('click',()=>{ const on=full.classList.toggle('open'); openBtn.textContent=on?'Close the full menu':'Explore the full menu'; if(on) setTimeout(()=>full.scrollIntoView({behavior:'smooth',block:'start'}),60); });
  const menu=h('section',{class:'sp-menu',id:'sp-menu'},h('div',{class:'sp-w'},
    h('div',{class:'sp-head2 center sp-rv'},h('span',{class:'sp-kick'},'The Menu'),h('h2',null,SN.length?'Cocktails, bubbles ':'Spirits, bubbles ',h('em',null,SN.length?'& small bites.':'& spirit-free.')),
      smokeDrink?h('p',null,'Start with the house favorite: ',h('b',null,nm(smokeDrink).join(' · ')),' ',h('span',{class:'sp-pr'},smokeDrink.price||'')):null),
    h('div',{class:'sp-mps'+(SN.length?' four':'')},prev('Cocktails',['Cocktails'],5),SN.length?h('div',{class:'sp-mp sp-rv'},h('h3',null,'Snacks'),h('div',null,SN.slice(0,4).map(srow))):null,prev('Spirit-Free',['Zero-proof'],3),prev('Wine & Bubbles',['Sparkling','Pink','White','Red'],5)),
    h('div',{class:'sp-center sp-rv'},openBtn),full));

  /* ===== 6. reservation ===== */
  const times=[]; for(let m=16*60;m<=22*60+30;m+=30){ const hh=Math.floor(m/60), mm=m%60; times.push(((hh+11)%12+1)+':'+(mm?'30':'00')+' PM'); }
  const today=new Date(); const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const fl=(l,el,wide)=>h('label',{class:'sp-fl'+(wide?' wide':'')},h('span',null,l),el);
  const ok=h('div',{class:'sp-ok'},h('i',{class:'sp-script'},'Thank you'),h('h3',null,'Your request is in.'),h('p',null,'We will confirm your table by text or call. (This is a preview: on your live site, requests go straight to your inbox.)'));
  const form=h('form',{class:'sp-form'},
    fl('Date',h('input',{type:'date',required:true,value:iso(today),min:iso(today)})),
    fl('Time',h('select',{required:true},times.map(t=>h('option',t==='7:00 PM'?{selected:true}:null,t)))),
    fl('Guests',h('select',null,['1','2','3','4','5','6','7','8'].map(n=>h('option',n==='2'?{selected:true}:null,n+(n==='1'?' guest':' guests'))),h('option',null,'9+ (we will call you)'))),
    fl('Occasion',h('select',null,['None','Date night','Birthday','Anniversary','Celebration','Business'].map(o=>h('option',null,o)))),
    fl('Name',h('input',{required:true,placeholder:'Full name',autocomplete:'name'})),
    fl('Phone',h('input',{required:true,type:'tel',placeholder:'(574) 555-0100',autocomplete:'tel'})),
    fl('Notes',h('input',{placeholder:'Anything we should know?'}),true),
    h('button',{type:'submit',class:'sp-btn gold wide'},'Request My Table'));
  form.addEventListener('submit',e=>{ e.preventDefault(); form.closest('.sp-res-card').classList.add('done'); });
  const reserve=h('section',{class:'sp-res',id:'sp-reserve'},h('div',{class:'sp-w sp-res-g'},
    h('div',{class:'sp-res-t'},h('span',{class:'sp-kick sp-rv'},'Reservations'),h('h2',{class:'sp-rv'},'Save your ',h('em',null,'seat.')),
      h('p',{class:'sp-rv'},'Tell us when you are coming and we will have your table ready. For parties of nine or more, give us a call.'),
      C.tel?h('a',{class:'sp-ul sp-rv',href:C.tel},'Or call '+C.phoneTxt):null),
    h('div',{class:'sp-res-card sp-rv'},form,ok)));

  /* ===== 7. private events & catering ===== */
  const evbg=h('div',{class:'sp-ev-bg','data-par':'.14'}); evbg.style.backgroundImage=cssUrl(ph('candles',2000));
  const events=h('section',{class:'sp-ev',id:'sp-events'},evbg,h('div',{class:'sp-ev-shade'}),h('div',{class:'sp-w sp-ev-in'},
    h('span',{class:'sp-kick sp-rv'},'Private Events & Catering'),h('h2',{class:'sp-rv'},'Make the night ',h('em',null,'yours.')),
    h('p',{class:'sp-rv'},'Birthdays, rehearsal dinners, company evenings. Talk with us about hosting your gathering at Spirited, or bring our bar to your event with catering. Gift cards are available for the cocktail lover in your life.'),
    h('div',{class:'sp-ev-btns sp-rv'},C.email?h('a',{class:'sp-btn gold',href:'mailto:'+C.email+'?subject='+encodeURIComponent('Private event inquiry')},'Plan an Event'):null,C.email?h('a',{class:'sp-btn line',href:'mailto:'+C.email+'?subject='+encodeURIComponent('Gift cards')},'Gift Cards'):null)));

  /* ===== 8. visit ===== */
  const visit=h('section',{class:'sp-visit',id:'sp-visit'},h('div',{class:'sp-w sp-visit-g'},
    h('div',{class:'sp-visit-t'},h('span',{class:'sp-kick sp-rv'},'Visit'),h('h2',{class:'sp-rv'},addr,h('br'),h('em',null,city)),
      groupH.length?h('div',{class:'sp-hrs sp-rv'},groupH.map(g=>h('div',{class:g.ix.includes(todayIx())?'on':null},h('span',null,g.from+(g.to?' – '+g.to:'')),h('span',null,dash(g.v))))):null,
      h('div',{class:'sp-contact sp-rv'},C.tel?h('a',{href:C.tel},C.phoneTxt):null,C.email?h('a',{href:'mailto:'+C.email},C.email):null),
      h('div',{class:'sp-ev-btns sp-rv'},h('a',{class:'sp-btn gold',href:maps,target:'_blank',rel:'noopener'},'Get Directions'),J('sp-reserve','Reserve','sp-btn line'))),
    h('div',{class:'sp-map sp-rv'},h('iframe',{src:'https://www.google.com/maps?q='+encodeURIComponent(name+', '+[C.addr,city].join(', '))+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'}))));

  /* ===== 9. footer ===== */
  const foot=h('footer',{class:'sp-foot'},h('div',{class:'sp-w'},
    h('img',{src:logo,alt:name,class:'sp-foot-logo'}),
    h('nav',{class:'sp-foot-nav'},LINKS.map(([id,t])=>J(id,t)),J('sp-reserve','Reserve')),
    h('div',{class:'sp-foot-soc'},C.ig?h('a',{href:C.ig,target:'_blank',rel:'noopener'},'Instagram'):null,C.fb?h('a',{href:C.fb,target:'_blank',rel:'noopener'},'Facebook'):null),
    h('p',{class:'sp-copy'},addr+', '+city+' · © '+new Date().getFullYear()+' '+name+' · Please drink responsibly.')));

  const smoke=h('canvas',{class:'sp-smoke','aria-hidden':'true'});
  const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm) setTimeout(()=>spSmoke(smoke),50); else smoke.remove();
  const page=h('div',{class:'sp'},head,hero,story,sig,gal,menu,reserve,events,visit,foot,smoke);

  /* ----- motion: reveals, parallax, the pinned horizontal pours ----- */
  setTimeout(()=>{
    const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('on'); io.unobserve(e.target); } }),{threshold:.12,rootMargin:'0px 0px -6% 0px'}):null;
    page.querySelectorAll('.sp-rv,.sp-mask,.sp-card').forEach(el=>io?io.observe(el):el.classList.add('on'));
    const par=[...page.querySelectorAll('[data-par]')]; let tick=false;
    const wide=()=>innerWidth>900;
    const run=()=>{ tick=false; const vh=innerHeight;
      if(!calm) par.forEach(el=>{ const r=el.parentElement.getBoundingClientRect(); const c=(r.top+r.height/2-vh/2); el.style.translate='0 '+(c*parseFloat(el.dataset.par)).toFixed(1)+'px'; });
      if(wide()){ const r=sig.getBoundingClientRect(), max=track.scrollWidth-innerWidth; sig.style.height=(vh+Math.max(0,max))+'px';
        const t=Math.min(1,Math.max(0,-r.top/Math.max(1,max))); track.style.transform='translate3d('+(-t*max).toFixed(1)+'px,0,0)'; }
      else { sig.style.height=''; track.style.transform=''; } };
    const ask=()=>{ if(!tick){ tick=true; requestAnimationFrame(run); } };
    addEventListener('scroll',ask,{passive:true}); addEventListener('resize',ask); run();
  },30);
  return page;
}

/* ===================== A & B AUTOMOTIVE (red / charcoal / green, auto service + sales) ===================== */
const AB_U=(id,w)=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+(w||1200)+'&q=72';
function abI(n){ const P={
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',check:'<path d="m5 12 4 4 10-10"/>',phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  pin:'<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L4 12l8-8z" transform="scale(.9) translate(1 1)"/>',
  car:'<path d="M5 17h14M3 17v-4l2-5h14l2 5v4"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M5 12h14"/>',
  tire:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v5.5M12 15.5V21M3 12h5.5M15.5 12H21"/>',
  shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',chat:'<path d="M4 5h16v11H8l-4 4z"/>',
  gauge:'<path d="M4 18a9 9 0 1 1 16 0"/><path d="m12 13 4-4"/>',hand:'<path d="M7 11V5a2 2 0 0 1 4 0v5M11 10V4a2 2 0 0 1 4 0v6M15 10V6a2 2 0 0 1 4 0v8a7 7 0 0 1-14 0v-3a2 2 0 0 1 4 0"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',quote:'<path d="M5 18c2-1 3-3 3-6H5V6h6v6c0 4-2 6-6 6zM14 18c2-1 3-3 3-6h-3V6h6v6c0 4-2 6-6 6z"/>'};
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true'); s.innerHTML=P[n]||''; return s; }
const AB_SVC={"CV & drivetrain repair": "1769218403508-90c67335aab5", "Suspension": "1760836395763-25ea44ae8145", "Tires": "1764015805414-df7de89d405b", "Batteries": "1765211003026-f7666ea3a948", "Engine diagnostics": "1625047509248-ec889cbff17f", "Electrical": "1632733711679-529326f6db12", "A/C": "1773962375418-9f13f00553e7", "Tune-ups": "1782885044133-27c4df887d96", "Brakes": "1747330038945-fb39f6e4b73c", "Exhaust": "1764869427739-cc4bbc7f62fa", "Inspections": "1792010025571-58898f12dc49", "Oil & filter change": "1771340742493-52fbd5476ccb"};
function abAuto(C){
  const x=C.x||{}, name=C.name, ok=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:'';
  if(/^a\s*(&|and|n)\s*b\s+auto/i.test(C.name)){
    C.addr='10512 Key W Dr'; C.city='Dubuque, IA 52003'; C.phone='5635833575'; C.tel='tel:+15635833575'; C.phoneTxt='(563) 583-3575';
    C.hours=['8am - 5pm','8am - 5pm','8am - 5pm','8am - 5pm','8am - 5pm','By appointment','By appointment']; C.hasHours=true; C.today=C.hours[todayIx()]; C.daysOpen=5;
    C.maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('A & B Automotive Center & Sales, 10512 Key W Dr, Dubuque, IA 52003');
    C.reviewsSource='Google';
    C.reviews=[
      {name:'Travis Busch',stars:5,text:'Adam and TJ are awesome. I have taken countless vehicles to them and they are fair and honest.'},
      {name:'Ben Schueller',stars:5,text:'Diagnosed my truck same day I took it in then did not even charge me also gave me a ride home highly recommend'},
      {name:'Matty',stars:5,text:'TJ and Adam at A&B Auto are the real deal. Great prices, great service, and always a straightforward diagnosis with quality work.'},
      {name:'Ken Mills',stars:5,text:'Adam and TJ have always done a get job and I have never gotten sticker shock when getting a bill. They do awesome work at a reasonable price. I\u2019ve had these gentlemen in the last five years work on over 9 of my cars.'},
      {name:'Rick Baumhover',stars:5,text:'Adam and TJ do AWESOME FAST WORK And are very pleasant and very affordable, will definitely have ALL my business from now on; can\u2019t go wrong with these guys. Totally 5 stars out of 5.'},
      {name:'Tam Alan',stars:5,text:'The guys at A&B are friendly and professional. There seems to be nothing that is beyond their car knowledge. They have been my first call for some years now and, my adult children also continue to take their vehicles to A&B. We all feel that the job is done right the first time, and priced competitively.'},
      {name:'Allen Langguth',stars:5,text:'We were on a family road trip to Dubuque when our check oil pressure light came on. A nice gentlemen stopped and told us to go to A & B Auto and ask for Adam. Adam was very nice and very helpful. He checked us over and gave us pointers and got us on the road. Thank you to the gentlemen who stopped and thank you to Adam!'}];
  }
  const town=C.city?C.city.split(',')[0]:'';
  const P={heroBg:AB_U('1517524206127-48bbd363f3d7',2200),repair:AB_U('1771340012378-3c86cb649193'),tire:AB_U('1645445522156-9ac06bc7a767'),sales:AB_U('1794208709613-1750c1a0483e'),
    shop:AB_U('1517524206127-48bbd363f3d7',1000),grease:AB_U('1619642751034-765dfdf7c58e'),lot:AB_U('1794208635374-9574f0527c12'),engine:AB_U('1486262715619-67b85e0b08d3',2000),oil:AB_U('1771340742493-52fbd5476ccb')};
  const go=id=>e=>{ if(e) e.preventDefault(); menu.hidden=true; scrollTo(id); };
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const items=C.items.slice(0,8);
  const links=()=>[/^a\s*(&|and|n)\s*b\s+auto/i.test(name)?A('ab-what','What We Do'):null,A('ab-service','Service'),A('ab-sales','Vehicle Sales'),A('ab-about','About'),/^a\s*(&|and|n)\s*b\s+auto/i.test(name)?A('ab-creds','Areas Served'):null,A('ab-how','How It Works'),C.reviews.length?A('ab-reviews','Reviews'):null,/^a\s*(&|and|n)\s*b\s+auto/i.test(name)?A('ab-faq','FAQ'):null,A('ab-contact','Contact')];
  const isAB=/^a\s*(&|and|n)\s*b\s+auto/i.test(name);
  const logo=isAB?'https://riverbendwebco.com/demo/img/ab-logo.png':(ok(x.logoUrl)||C.logo);
  const brand=h('a',{class:'ab-brand'+(logo?' has-logo':''),href:'#',onclick:e=>{e.preventDefault();scrollTo('ab-top');}},logo?h('img',{src:logo,alt:name}):isAB?h('span',{class:'ab-logo'},h('b',null,'A'),h('i',null,'&'),h('b',null,'B')):h('span',{class:'ab-logo'},h('b',null,(name.match(/\b[A-Za-z]/g)||['A']).slice(0,2).join('').toUpperCase())),
    h('span',{class:'ab-brand-t'},h('b',null,isAB?'Automotive Center':name.replace(/\s+(auto(motive)?\s+)?(center|centre)$/i,'')||name),h('small',null,isAB?'Service & Sales':'Auto Service & Sales')));
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const menu=h('nav',{class:'ab-menu',hidden:true},links(),C.tel?h('a',{class:'ab-btn',href:C.tel},abI('phone'),C.phoneTxt):null);
  const nav=h('header',{class:'ab-nav'},h('div',{class:'ab-w ab-nav-top'},brand,
      addrTxt?h('a',{class:'ab-nav-info ab-hide-s',href:C.maps,target:'_blank',rel:'noopener'},abI('pin'),h('span',null,addrTxt,h('small',null,C.today?(/closed/i.test(C.today)?'Closed today':/appointment/i.test(C.today)?'Today: by appointment':'Open today '+C.today):'Auto service and vehicle sales'))):null,
      C.tel?h('a',{class:'ab-nav-tel',href:C.tel},h('small',null,'Call the shop'),h('b',null,C.phoneTxt)):null,
      h('button',{type:'button',class:'ab-burger','aria-label':'Menu',onclick:()=>{menu.hidden=!menu.hidden;}},abI('menu'))),
    h('div',{class:'ab-w ab-nav-links'},links()),menu);
  const cards=isAB?[
    {id:'ab-what',t:'Auto Repair & Maintenance',d:'Oil changes, brakes, alignments, electrical diagnostics and engine repairs for foreign and domestic vehicles.',img:P.repair},
    {id:'ab-what',t:'Tires & Towing',d:'Tire sales, installation, balancing and repair, plus towing when your vehicle leaves you stranded.',img:AB_U('1730514785075-b065c757b653')},
    {id:'ab-sales',t:'Used Car Sales',d:'Quality pre-owned cars, trucks and SUVs to fit a variety of needs and budgets.',img:P.sales}]:[
    {id:'ab-service',t:'Auto Repair',d:'Diagnostics and repairs for cars, trucks and SUVs, done right by people who care about your vehicle.',img:P.repair},
    {id:'ab-service',t:'Tires & Brakes',d:'Keep your vehicle stopping and rolling safely, season after season.',img:P.tire},
    {id:'ab-sales',t:'Vehicle Sales',d:'Pre-owned cars, trucks and SUVs. Ask what is on the lot.',img:P.sales}];
  const bullets=isAB?['ASE Certified','Foreign and domestic repairs','Tires and towing','Quality pre-owned vehicles']:['Repairs for cars, trucks and SUVs','Pre-owned vehicles for sale','Maintenance and tires','Local, family-friendly shop'];
  const hero=bg(h('section',{class:'ab-hero'+(isAB?' shop':''),id:'ab-top'}),isAB?'https://riverbendwebco.com/demo/img/ab-shop2.jpg':(ok(x.heroPhoto)||P.heroBg),'linear-gradient(90deg,rgba(14,14,16,.9) 0%,rgba(14,14,16,.66) 50%,rgba(14,14,16,.3) 100%)');
  const hrev=(()=>{ const rv=C.reviews; if(!rv.length) return null; let k=0; const q=h('p',{class:'in'}), nm=h('b',{class:'in'});
    const put=()=>{ const r=rv[k%rv.length]; [q,nm].forEach(e=>{e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');}); q.textContent='\u201C'+short(r.text,140)+'\u201D'; nm.textContent=r.name; };
    put(); const t=setInterval(()=>{ if(!q.isConnected){clearInterval(t);return;} k++; put(); },3000);
    return h('figure',{class:'ab-hrev','aria-live':'polite'},h('div',{class:'ab-hrev-h'},h('span',{class:'ab-stars'},[0,1,2,3,4].map(()=>abI('star'))),h('small',null,C.reviewsSource?C.reviewsSource+' reviews':'Reviews')),q,h('figcaption',null,nm)); })();
  hero.append(h('div',{class:'ab-w ab-hero-in'},
    hrev,
    h('p',{class:'ab-kick'},town?'Auto service & sales in '+town:'Auto service & vehicle sales'),
    h('h1',null,x.headline||'Automotive Center',h('span',null,'& Sales')),
    h('p',{class:'ab-lead'},C.tag||('From routine maintenance to major repairs, and quality pre-owned vehicles when it is time for something new. '+name+' keeps you on the road.')),
    h('ul',{class:'ab-bul'},bullets.map(b=>h('li',null,h('span',null,abI('check')),b))),
    h('div',{class:'ab-row'},C.tel?h('a',{class:'ab-btn',href:C.tel},abI('phone'),'Schedule Service'):h('a',{class:'ab-btn',href:'#ab-contact',onclick:go('ab-contact')},'Schedule Service'),h('a',{class:'ab-btn ghost',href:'#ab-sales',onclick:go('ab-sales')},'Shop Vehicles',abI('arrow')))),
    h('div',{class:'ab-w ab-cards'},cards.map(c=>bg(h('a',{class:'ab-card',href:'#'+c.id,onclick:go(c.id)},h('div',{class:'ab-card-t'},h('h3',null,c.t),h('p',null,c.d),h('span',null,'Learn more ',abI('arrow')))),c.img,'linear-gradient(180deg,rgba(10,10,12,0) 30%,rgba(10,10,12,.9) 100%)'))));
  const about=h('section',{class:'ab-sec ab-light',id:'ab-about'},h('div',{class:'ab-w ab-about rv'},
    h('h2',{class:'ab-h2'},name),
    h('div',{class:'ab-about-p'},(C.about?String(C.about).split(/\n+/).filter(Boolean):[name+' is a full-service automotive center and vehicle sales lot'+(town?' in '+town:'')+'. We take care of the vehicle you drive and help you find your next one.','Stop in for maintenance, a repair or a test drive, or give us a call with any questions.']).map(t=>h('p',null,t)))));
  const WHAT=isAB?[
    ['Used Car Sales & Inventory','tag',P.sales,'Looking for a dependable used vehicle? At A & B Automotive Center & Sales, we offer a regularly updated inventory of quality pre-owned cars, trucks, and SUVs to fit a variety of needs and budgets. Every vehicle is carefully selected and backed by the knowledge of an experienced automotive team, giving you added confidence in your purchase. Whether you’re searching for a first vehicle, a reliable commuter, or an upgrade for your family, we’re here to help you find the right fit.','#ab-sales','See vehicle sales'],
    ['Auto Repair & Maintenance','wrench',P.repair,'Keep your vehicle performing at its best with our comprehensive automotive repair and maintenance services. Our skilled technicians work on both foreign and domestic vehicles, providing everything from oil changes, brake repairs, alignments, and front-end work to electrical diagnostics and engine repairs. We focus on quality workmanship, honest recommendations, and dependable service to help extend the life of your vehicle and keep you safely on the road.','#ab-service','See all services'],
    ['Specialty Vehicle & RV Services','gauge',AB_U('1636761358757-0a616eb9e17e'),'In addition to traditional automotive repair, we specialize in servicing motorcycles, campers, RVs, and small engines. From routine maintenance and seasonal winterizing to more advanced repairs, our team has the expertise and equipment to keep your recreational and specialty vehicles operating reliably year-round. No matter what you drive or ride, we deliver the same attention to detail and professional care.',null,null],
    ['Tires & Towing','tire',AB_U('1730514785075-b065c757b653'),'Whether you need new tires, tire repairs, or emergency roadside assistance, A & B Automotive Center & Sales has you covered. We offer tire sales, installation, balancing, and repair services to help maximize safety and performance. If your vehicle leaves you stranded, our reliable towing service is available to get you and your vehicle where you need to be quickly and safely.',null,null],
    ['Flexible Scheduling','clock','https://riverbendwebco.com/demo/img/ab-shop2.jpg','We know it can be difficult to fit vehicle service into a busy schedule, which is why we offer flexible appointment options, including Saturdays and Sundays by appointment. Our goal is to make maintaining and repairing your vehicle as convenient as possible, providing service when it works best for you.',null,null]]:[];
  const what=WHAT.length?h('section',{class:'ab-sec',id:'ab-what'},h('div',{class:'ab-w'},
    h('div',{class:'ab-head rv'},h('h2',{class:'ab-h2'},'What we do'),h('p',{class:'ab-mut'},'Used car sales, full auto repair, specialty vehicles, tires and towing, all from one local shop.')),
    h('div',{class:'ab-what'},WHAT.map(([t,ic,img,d,href,lab],i)=>h('article',{class:'ab-wr rv'+(i%2?' flip':'')},bg(h('div',{class:'ab-wr-img'}),img),
      h('div',{class:'ab-wr-t'},h('span',{class:'ab-wr-i'},abI(ic)),h('h3',null,t),h('p',null,d),
        h('div',{class:'ab-row'},href?h('a',{class:'ab-link',href:href,onclick:go(href.slice(1))},lab,abI('arrow')):null,C.tel?h('a',{class:'ab-link',href:C.tel},'Call '+C.phoneTxt,abI('phone')):null))))))):null;
  const feats=[['wrench','Repairs and maintenance','1615906655593-ad0386982a0f'],['tire','Tires and brakes','1760317890314-e964ffd7e6a6'],['car','Cars, trucks and SUVs','1792010025571-58898f12dc49'],['tag','Pre-owned vehicle sales','1794208709613-1750c1a0483e'],[isAB?'clock':'chat',isAB?'Saturday and Sunday appointments':'Call or stop in with questions','1792793176006-a7b35e29c7e1'],['hand','Friendly, local service',isAB?'SHOP':'1517524206127-48bbd363f3d7']];
  const why=h('section',{class:'ab-sec'},h('div',{class:'ab-w ab-why'},
    h('div',{class:'ab-why-t rv'},h('h2',{class:'ab-h2'},'Why drivers choose ',h('br'),name),h('p',{class:'ab-mut'},'One stop for keeping your vehicle running and finding your next one, with people who treat you like a neighbor.'),
      h('div',{class:'ab-feats'},feats.map(([i,t,ph])=>bg(h('div',{class:'ab-feat'},h('span',null,abI(i)),h('b',null,t)),ph==='SHOP'?'https://riverbendwebco.com/demo/img/ab-shop2.jpg':AB_U(ph,600),'linear-gradient(180deg,rgba(10,10,12,.05) 20%,rgba(10,10,12,.85) 100%)')))),
    h('div',{class:'ab-why-pic rv'},bg(h('div',{class:'ab-circle'}),isAB?'https://riverbendwebco.com/demo/img/ab-shop2.jpg':(ok(x.aboutPhoto)||C.own[0]||P.shop)))));
  const AREAS=['Dubuque, IA','Epworth, IA','Asbury, IA','Maquoketa, IA','Bellevue, IA','East Dubuque, IL','Galena, IL','Platteville, WI'];
  const creds=isAB?h('section',{class:'ab-sec',id:'ab-creds'},h('div',{class:'ab-w'},
    h('div',{class:'ab-head rv'},h('h2',{class:'ab-h2'},'Certified, trusted and local'),h('p',{class:'ab-mut'},'ASE Certified service, the parts and products you need, and a shop that serves the whole tri-state area.')),
    h('div',{class:'ab-creds'},
      h('div',{class:'ab-cred rv'},h('span',null,abI('shield')),h('small',null,'Certifications'),h('b',null,'ASE Certified'),h('p',null,'Repairs handled by ASE Certified service.')),
      h('div',{class:'ab-cred rv'},h('span',null,abI('hand')),h('small',null,'Associations'),h('b',null,'NFIB & BBB'),h('p',null,'Member of the National Federation of Independent Business (NFIB) and the BBB.')),
      h('div',{class:'ab-cred rv'},h('span',null,abI('tire')),h('small',null,'Products'),h('b',null,'Parts & accessories'),h('ul',{class:'ab-tags'},['Tires','Wheels','Wiper blades','Suspension','Truck accessories'].map(t=>h('li',null,t)))),
      h('div',{class:'ab-cred rv'},h('span',null,abI('pin')),h('small',null,'Areas served'),h('b',null,'Iowa, Illinois & Wisconsin'),h('ul',{class:'ab-tags'},AREAS.map(t=>h('li',null,t))))))):null;
  const svcList=isAB?['CV & drivetrain repair','Suspension','Tires','Batteries','Engine diagnostics','Electrical','A/C','Tune-ups','Brakes','Exhaust','Inspections','Oil & filter change']:items.length?items.map(i=>i.name):['Diagnostics & check engine','Brakes','Tires & alignment','Oil changes & maintenance','Suspension & steering','Heating & A/C','Batteries & electrical','Engine & transmission'];
  const service=h('section',{class:'ab-sec ab-light',id:'ab-service'},h('div',{class:'ab-w'},
    h('div',{class:'ab-head rv'},h('h2',{class:'ab-h2'},'Service & Repair'),h('p',{class:'ab-mut'},'Bring it in for anything from a check engine light to new tires. Call ahead and we will get you on the schedule.')),
    h('div',{class:'ab-svc'+(svcList.length===10?' n10':'')+(svcList.length===12?' n12':'')},svcList.map((t,i)=>{ const ph=AB_SVC[t]||(items[i]&&items[i].photo)||''; return h('a',{class:'ab-svc-i rv',href:C.tel||'#ab-contact',onclick:C.tel?null:go('ab-contact')},ph?bg(h('div',{class:'ab-svc-img'}),/^https/.test(ph)?ph:AB_U(ph,700)):null,h('div',{class:'ab-svc-b'},h('span',null,String(i+1).padStart(2,'0')),h('b',null,t),abI('arrow'))); })),isAB?h('div',{class:'ab-also rv'},h('b',null,'We also handle'),h('ul',{class:'ab-tags'},['Alignments','Front-end work','Transmission work','Tire repair & balancing','Towing','Motorcycles','Campers & RVs','Small engines','Seasonal winterizing','Foreign & domestic vehicles'].map(t=>h('li',null,t)))):null));
  const ctaBand=(id,img,title,sub)=>h('section',{class:'ab-sec tight',id:id||null},h('div',{class:'ab-w'},h('div',{class:'ab-cta rv'},bg(h('div',{class:'ab-cta-img'}),img),
    h('div',{class:'ab-cta-t'},h('h2',null,title),h('p',null,sub),C.tel?h('a',{class:'ab-cta-tel',href:C.tel},C.phoneTxt):h('a',{class:'ab-btn',href:'#ab-contact',onclick:go('ab-contact')},'Contact us')))));
  const cta1=ctaBand(null,P.grease,'Schedule your service','Save time. Call the shop and we will set up a time that works for you.');
  const steps=[['Call or stop in','Tell us what is going on with your vehicle.'],['Inspection','We look it over and find the real problem.'],['Estimate','We go over the work and the cost with you.'],['Repair','Our techs fix it with quality parts.'],['Quality check','We test it to make sure it is right.'],['Back on the road','Pick up your vehicle and get going.']];
  const how=bg(h('section',{class:'ab-sec ab-dark',id:'ab-how'}),P.engine,'linear-gradient(rgba(10,10,12,.9),rgba(10,10,12,.94))');
  how.append(h('div',{class:'ab-w'},h('h2',{class:'ab-h2 c'},'How we work'),h('ol',{class:'ab-tl'},steps.map(([t,d],i)=>h('li',{class:'rv '+(i%2?'r':'l')},h('span',null,String(i+1).padStart(2,'0')),h('div',null,h('b',null,t),h('p',null,d)))))));
  const sales=h('section',{class:'ab-sec',id:'ab-sales'},h('div',{class:'ab-w ab-sales'},
    h('div',{class:'ab-sales-t rv'},h('h2',{class:'ab-h2'},'Vehicle Sales'),h('p',{class:'ab-mut'},isAB?'Looking for a dependable used vehicle? We offer a regularly updated inventory of quality pre-owned cars, trucks, and SUVs to fit a variety of needs and budgets. Every vehicle is carefully selected and backed by the knowledge of an experienced automotive team.':'Looking for your next car, truck or SUV? Ask about the vehicles on our lot right now. Stop in to look around or call to ask what is available.'),
      h('ul',{class:'ab-checks'},(isAB?['Cars, trucks and SUVs','Carefully selected by an experienced team','A first car, a commuter or a family upgrade']:['Pre-owned cars, trucks and SUVs','Ask what is on the lot today','Test drives welcome']).map(t=>h('li',null,h('span',null,abI('check')),t))),
      h('div',{class:'ab-row'},C.tel?h('a',{class:'ab-btn',href:C.tel},abI('phone'),'Ask About Inventory'):null,C.fb?h('a',{class:'ab-btn ghost dk',href:C.fb,target:'_blank',rel:'noopener'},'See vehicles on Facebook'):null)),
    bg(h('div',{class:'ab-sales-pic rv'}),P.lot)));
  const cta2=ctaBand(null,P.sales,'Find your next vehicle','Call to ask what is on the lot, or come by for a test drive.');
  const rv=C.reviews; let reviews=null;
  if(rv.length){ let ri=0; const per=()=>innerWidth<760?1:3;
    const track=h('div',{class:'ab-revs'});
    const draw=()=>{ const n=per(); put(track,...Array.from({length:Math.min(n,rv.length)},(_,k)=>rv[(ri+k)%rv.length]).map(r=>h('figure',{class:'ab-rev'},h('div',{class:'ab-rev-h'},h('span',{class:'ab-stars','aria-label':(r.stars||5)+' stars'},[0,1,2,3,4].slice(0,r.stars||5).map(()=>abI('star'))),abI('quote')),h('blockquote',null,short(r.text,260)),h('figcaption',null,h('span',{class:'ab-av'},r.name.trim()[0]),h('span',null,r.name,h('small',null,C.reviewsSource?C.reviewsSource+' review':'Customer review')))))); };
    draw(); let rt=setInterval(()=>{ if(!track.isConnected) return; ri=(ri+1)%rv.length; draw(); },5000); const restart=()=>{ clearInterval(rt); rt=setInterval(()=>{ if(!track.isConnected) return; ri=(ri+1)%rv.length; draw(); },5000); };
    reviews=h('section',{class:'ab-sec ab-light',id:'ab-reviews'},h('div',{class:'ab-w'},h('h2',{class:'ab-h2'},'Customer reviews'),h('p',{class:'ab-mut'},C.reviewsSource==='Google'?'5-star reviews from drivers on Google.':'What drivers say about '+name+'.'),
      h('div',{class:'ab-rev-wrap'},h('button',{type:'button',class:'ab-arr','aria-label':'Previous',onclick:()=>{ri=(ri-1+rv.length)%rv.length;draw();restart();}},abI('arrow')),track,h('button',{type:'button',class:'ab-arr n','aria-label':'Next',onclick:()=>{ri=(ri+1)%rv.length;draw();restart();}},abI('arrow'))))); }
  const FAQ=isAB?[
    ['What automotive services do you offer?','At A & B Automotive Center Inc., we provide a full range of auto repair and maintenance services, including engine diagnostics, brake repair, oil changes, tire services, transmission work, and more. Our goal is to keep your vehicle running safely and efficiently, no matter the issue.'],
    ['Do you sell pre-owned vehicles?','Yes, we have a selection of high-quality pre-owned vehicles for sale. All our vehicles are inspected thoroughly to ensure they meet safety and performance standards.'],
    ['Can I bring my car in without an appointment?','While we welcome walk-ins, scheduling an appointment ensures faster service and reduces your wait time.'],
    ['What payment methods do you accept?','We accept various payment methods including cash, major credit cards, debit cards and personal checks.'],
    ['Will you work with my insurance company?','Absolutely! We have experience working with all major insurance companies and can assist you with the claims process to ensure a smooth experience.'],
    ['Do you work on all makes and models?','Yes, our experienced technicians are trained to work on a wide variety of makes and models, both domestic and foreign. No matter what you drive, we can provide reliable service tailored to your vehicle’s needs.'],
    ['How can I view your current vehicle inventory?','To see what vehicles are currently available, give us a call at (563) 583-3575 or stop by the lot at 10512 Key W Dr. We\u2019re happy to go over the details, photos and pricing on any vehicle in stock.'],
    ['Do you inspect the vehicles you sell?','Yes. As a full-service automotive repair shop, we carefully evaluate our vehicles and use our automotive expertise to help provide dependable transportation options for our customers.'],
    ['Can I schedule service appointments on weekends?','Yes. We offer Saturday and Sunday appointments to help accommodate busy schedules. Weekend appointments are available by appointment.']]:(Array.isArray(x.faq)?x.faq.filter(q=>Array.isArray(q)&&q.length===2).slice(0,8):[]);
  const faqSec=FAQ.length?h('section',{class:'ab-sec ab-light',id:'ab-faq'},h('div',{class:'ab-w ab-faq'},
    h('div',{class:'ab-faq-h rv'},h('h2',{class:'ab-h2'},'Frequently asked questions'),h('p',{class:'ab-mut'},'Quick answers about service, payment and vehicle sales. Still have a question? Give us a call.'),
      C.tel?h('a',{class:'ab-btn',href:C.tel},abI('phone'),C.phoneTxt):null),
    h('div',{class:'ab-faq-l'},FAQ.map(([q,a],i)=>h('details',{class:'ab-q',open:i===0?true:null},h('summary',null,h('span',null,q),h('i',null,abI('arrow'))),h('p',null,a)))))):null;
  const mapQ=encodeURIComponent([name,addrTxt].filter(Boolean).join(', '));
  const contact=h('section',{class:'ab-sec',id:'ab-contact'},h('div',{class:'ab-w ab-contact'},
    h('div',{class:'rv'},h('h2',{class:'ab-h2'},'Come see us'),h('p',{class:'ab-mut'},'Stop in for service or a test drive.'),
      h('div',{class:'ab-ci'},
        addrTxt?h('a',{href:C.maps,target:'_blank',rel:'noopener'},abI('pin'),h('span',null,h('small',null,'Address'),addrTxt)):null,
        C.tel?h('a',{href:C.tel},abI('phone'),h('span',null,h('small',null,'Phone'),C.phoneTxt)):null,
        C.email?h('a',{href:'mailto:'+C.email},abI('mail'),h('span',null,h('small',null,'Email'),C.email)):null,
        C.hasHours?h('div',null,abI('clock'),h('span',null,h('small',null,'Hours'),h('div',{class:'ab-hours'},hoursRows(C)))):null)),
    x.sample?null:h('div',{class:'ab-map rv'},(addrTxt||C.city)?h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'}):null)));
  const foot=h('footer',{class:'ab-foot'},h('div',{class:'ab-w ab-foot-in'},
    h('div',null,brand.cloneNode(true),h('small',null,'© '+new Date().getFullYear()+' '+name)),
    h('div',null,h('b',null,'Contact'),C.tel?h('a',{href:C.tel},C.phoneTxt):null,addrTxt?h('span',null,addrTxt):null,C.email?h('a',{href:'mailto:'+C.email},C.email):null),
    h('div',null,h('b',null,'Company'),links())),isAB?h('div',{class:'ab-w ab-foot-x'},h('span',null,'ASE Certified'),h('span',null,'NFIB member'),h('span',null,'BBB'),h('span',null,'Serving '+AREAS.join(' \u00b7 '))):null);
  return h('div',{class:'ab'},nav,hero,about,what,why,creds,cta1,service,how,sales,cta2,reviews,faqSec,contact,foot);
}

/* ===================== MUTUAL WHEEL (truck parts & service, red/blue on charcoal) ===================== */
const MW_U=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=1200&q=72';
const MW_DATA={
  addr:'30 Jones St', city:'Dubuque, IA', phone:'5635560800', tollfree:'(800) 798-0080', manager:'Mark Bale',
  hours:['8am - 5pm','8am - 5pm','8am - 5pm','8am - 5pm','8am - 5pm','8am - 12pm','Closed'],
  hero:MW_U('1592805144716-feeccccef5ac'),
  services:[
    {i:'pickup',n:'Light Truck Accessories',d:'Hood shields, running boards, tonneau covers, light bars, hitches and much more for your pickup.',img:MW_U('1772817337500-e6fca46864a8'),
      intro:'See Mutual Wheel Co. for all your light truck accessories!',
      list:['Hood shields','Running boards','Spoilers','Tonneau covers','Light bars','Bed rails','Lens covers','Custom floor covers','Tool boxes','Truck racks','Visors','Mud flaps','Tailgate protectors','Grill guards','Polyurethane suspension bushings','Grill covers','Hitches','And much, much more']},
    {i:'parts',n:'Truck Parts & Accessories',d:'Retail and wholesale parts, accessories and tools for light, medium and heavy-duty trucks.',img:MW_U('1767341372150-b9521fec39a3'),
      intro:'A full-service parts department for all of your truck parts, accessories and tool needs.',
      list:['Retail and wholesale parts sales','Light, medium and heavy-duty trucks','Truck and trailer parts','Tools and shop supplies','Large inventory on hand','Knowledgeable counter staff']},
    {i:'brake',n:'Brakes & Brake Relining',d:'Air and hydraulic brakes, plus relining, drums and rotors from our machine shop.',img:MW_U('1619642751034-765dfdf7c58e'),
      intro:'Air and hydraulic brake service in our drive-in bays, and complete brake relining in our Moline machine shop. Some machine shop services are also available in Dubuque.',
      groups:[['Drive-In Service',['Air brakes','Hydraulic brakes']],
        ['Machine Shop',['Reline brake shoes (all types)','Reline brake bands (industrial)','Turn brake drums & rotors','Countersink & rivet brake lining to fit any shoe or band','Arc grind brake lining to fit drum diameter','Bond brake lining on shoes','Top Performance lined brake shoes, made in Moline']]]},
    {i:'frame',n:'Alignment, Frame & Axles',d:'Total truck and trailer alignment, frame correction, wheels and axles.',img:MW_U('1727893119356-1702fe921cf9'),
      intro:'Drive-in service at our Dubuque, Davenport, Milan and Monmouth locations.',
      groups:[['Drive-In Service',['Total truck & trailer alignment','Total frame & suspension correction & repair','Wheels & axles','Wheel balancing']],['Machine Shop',['Straighten axles']]]},
    {i:'spring',n:'Springs & Suspension',d:'Leaf and air springs, leaf spring rebuilding and U-bolt bending.',img:MW_U('1615906655593-ad0386982a0f'),
      intro:'Spring and suspension work in our drive-in bays, with rebuilding done in our machine shop.',
      groups:[['Drive-In Service',['Leaf springs','Air springs','Frame & suspension correction']],['Machine Shop',['Complete leaf spring rebuilding & repairing','U-bolt bending','Hydraulic press work']]]},
    {i:'driveline',n:'Driveline',d:'Driveline service and complete driveline remanufacturing.',img:MW_U('1727893304219-063d142ce6f3'),
      intro:'Driveline repair in our drive-in bays and complete remanufacturing in our machine shop.',
      groups:[['Drive-In Service',['Driveline service & repair']],['Machine Shop',['Complete driveline remanufacturing']]]},
    {i:'trailer',n:'Truck & Trailer Repair',d:'Complete truck and trailer service: exhaust, fifth wheels, lights, landing gear and doors.',img:MW_U('1701637657912-9e23e32155d1'),
      intro:'Complete truck & trailer service facilities. Our Dubuque location has a fully equipped chassis repair shop for trucks large and small.',
      groups:[['Drive-In Service',['Exhaust systems','Fifth wheels','Lights','Landing gear','Overhead doors']]]},
    {i:'gear',n:'Machine Shop Service',d:'Brake relining, drums and rotors, axles, driveline and spring rebuilding.',img:MW_U('1760310936486-4dd450aab2a8'),
      intro:'Available at our central warehouse in Moline, Illinois. Some services are also available at our Dubuque, Davenport, East Peoria, Monmouth and Milan locations.',
      list:['Reline brake shoes (all types)','Reline brake bands (industrial)','Turn brake drums & rotors','Countersink & rivet brake lining to fit any shoe or band','Arc grind brake lining to fit drum diameter','Bond brake lining on shoes','Hydraulic press work','Straighten axles','Complete driveline remanufacturing','Complete leaf spring rebuilding & repairing','U-bolt bending']}],
  locs:[['Dubuque, IA','30 Jones St','(563) 556-0800'],['Cedar Rapids, IA','340 Waconia Ct SW','(319) 366-1081'],['Waterloo, IA','2277 Laporte Rd','(319) 234-1231'],['Davenport, IA','',''],
    ['Moline, IL','2345 4th Ave',''],['Milan, IL','3215 1st Ave E','(309) 757-1234'],['East Peoria, IL','606 N Main St','(309) 694-6211'],['Monmouth, IL','1350 S Main St','(309) 734-8581'],
    ['Bloomington, IL','15 Quest Dr','(309) 827-3080'],['Quincy, IL','1910 N 43rd St','(217) 228-3360'],['Rockford, IL','','']]
};
const MW_ICO={
  spring:'<path d="M12 2v3M12 19v3M7 5h10l-10 3.5h10l-10 3.5h10l-10 3.5h10"/>',
  driveline:'<path d="M3 12h18"/><rect x="2" y="9" width="4" height="6" rx="1"/><rect x="18" y="9" width="4" height="6" rx="1"/><path d="M9 9.5l2 5M13 9.5l2 5"/>',
  trailer:'<path d="M2 5h14v10H2zM16 15h5"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="11" cy="17.5" r="1.8"/><path d="M18 15v4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  pickup:'<path d="M2 15V11l2-4h7v4h9l2 2v2z"/><path d="M6 7v4"/><circle cx="6.5" cy="16.5" r="1.8"/><circle cx="17.5" cy="16.5" r="1.8"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  parts:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  brake:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5a8.5 8.5 0 0 1 8 5.5"/><path d="M5.2 17.4l2.3-1.6M16.5 16l2.3 1.6"/>',
  air:'<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
  frame:'<path d="M3 7h18M3 17h18M6 7v10M18 7v10M10 7l-4 10M14 7l4 10"/>',
  tools:'<path d="M3 21l7-7M14 4l6 6-3 3-6-6zM8 3l2 2-5 5-2-2z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  truck:'<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', boxes:'<path d="M3 10h8v10H3zM13 10h8v10h-8zM8 3h8v7H8z"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14c2 .7 3 2.8 3 6"/>', home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v11h14V10"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>', chat:'<path d="M4 5h16v11H9l-5 4z"/>', search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3v6.4M12 14.6V21M3 12h6.4M14.6 12H21M5.6 5.6l4.6 4.6M13.8 13.8l4.6 4.6M18.4 5.6l-4.6 4.6M10.2 13.8l-4.6 4.6"/>'
};
function mwIco(k){ const s=h('span',{class:'mw-ico','aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(MW_ICO[k]||MW_ICO.wheel)+'</svg>'; return s; }
function mutual(C){
  const D=MW_DATA, x=C.x, name=C.name||'Mutual Wheel Company';
  const ok=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:'';
  const addr=C.addr||D.addr, city=C.city||D.city, addrTxt=addr+', '+city;
  const digits=(C.phone||D.phone).replace(/\D/g,'').slice(-10), tel='tel:+1'+digits, phoneTxt='('+digits.slice(0,3)+') '+digits.slice(3,6)+'-'+digits.slice(6);
  const hours=C.hasHours?C.hours:D.hours, today=hours[todayIx()]||'';
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', '+addrTxt);
  const svc=Array.isArray(x.services)&&x.services.length?x.services:D.services;
  const go=(id)=>e=>{e.preventDefault();scrollTo(id);};
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const logo=ok(x.logoUrl)||C.logo;
  const brand=h('a',{class:'mw-brand',href:'#',onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}},
    logo?h('img',{src:logo,alt:name}):[mwIco('wheel'),h('span',{class:'mw-wm'},h('b',null,'Mutual Wheel'),h('small',null,'The Truck Experts'))]);
  const links=()=>[A('mw-services','Services'),A('mw-why','Why Us'),A('mw-request','Request a Part'),h('a',{href:'#history',onclick:e=>openHist(e)},'History'),A('mw-visit','Locations')];
  const nav=h('header',{class:'mw-nav'},h('div',{class:'mw-w mw-nav-in'},brand,h('nav',{class:'mw-links'},links()),
    h('div',{class:'mw-nav-r'},h('a',{class:'mw-tel',href:tel},mwIco('phone'),phoneTxt),h('a',{class:'mw-btn red sm mw-dk',href:'#mw-request',onclick:go('mw-request')},'Request a Part'),h('a',{class:'mw-btn red sm mw-mb',href:tel},mwIco('phone'),'Call'))),
    h('nav',{class:'mw-mnav'},links()));
  const strip=[['clock','Since 1893','Family owned'],['shield','ASE Certified','Service technicians'],['truck','Light to Heavy-Duty','Trucks of every size'],['pin','11 Locations','Iowa & Illinois']];
  const hero=h('section',{class:'mw-hero'},bg(h('div',{class:'mw-hero-bg'}),ok(x.heroPhoto)||D.hero,'linear-gradient(90deg,rgba(12,13,16,.94) 0%,rgba(12,13,16,.78) 45%,rgba(12,13,16,.25) 100%)'),
    h('div',{class:'mw-w mw-hero-in'},
      h('div',{class:'mw-hero-t'},h('small',{class:'mw-kick'},'Servicing the Quad Cities since 1893 · Truck Parts & Service'),
        h('h1',null,'Truck Parts, Accessories', h('br'),'& Service ',h('span',null,'You Can Trust')),h('i',{class:'mw-rule'}),
        h('p',null,'Your one-stop source for light, medium and heavy-duty truck parts, accessories and service. Retail and wholesale parts plus a fully equipped chassis repair shop.'),
        h('div',{class:'mw-cta'},h('a',{class:'mw-btn red',href:tel},'Call the Parts Counter'),h('a',{class:'mw-btn blue',href:'#mw-request',onclick:go('mw-request')},'Request a Part or Repair')))),
    h('div',{class:'mw-w'},h('div',{class:'mw-strip'},strip.map(([i,a,b])=>h('div',null,mwIco(i),h('span',null,h('b',null,a),h('small',null,b)))))));
  const head=(a,b,id)=>h('div',{class:'mw-head rv'},h('h2',null,a+' ',h('span',null,b)));
  const services=h('section',{class:'mw-sec',id:'mw-services'},h('div',{class:'mw-w'},head('Our Truck','Services'),
    h('div',{class:'mw-grid'},svc.map(s=>{ const c=bg(h('button',{type:'button',class:'mw-card rv','aria-haspopup':'dialog'},mwIco(s.i||'wrench'),h('b',null,s.n),h('p',null,s.d),h('span',{class:'mw-more'},'See what we offer',mwIco('arrow'))),ok(s.img),'linear-gradient(180deg,rgba(12,13,16,.35) 0%,rgba(12,13,16,.92) 100%)'); c.addEventListener('click',()=>openSvc(s)); return c; })),
    h('div',{class:'mw-center'},h('a',{class:'mw-btn line',href:tel},'Call about any part'))));
  const why=[['boxes','Large Inventory'],['users','Knowledgeable Staff'],['shield','ASE Certified Techs'],['parts','Retail & Wholesale'],['brake','Brake Shoes Made In-House'],['home','Family Owned Since 1940']];
  const whyS=h('section',{class:'mw-sec mw-soft',id:'mw-why'},h('div',{class:'mw-w'},head('Why Truckers','Choose Us'),
    h('div',{class:'mw-why'},why.map(([i,t])=>h('div',{class:'rv'},mwIco(i),h('b',null,t))))));
  const openSvc=s=>{
    const close=()=>{ m.remove(); document.documentElement.classList.remove('os-lock'); removeEventListener('keydown',esc); };
    const esc=e=>{ if(e.key==='Escape') close(); };
    const m=h('div',{class:'mw-modal',role:'dialog','aria-modal':'true','aria-label':s.n},
      h('div',{class:'mw-modal-card'},
        bg(h('div',{class:'mw-modal-top'},mwIco(s.i||'wrench'),h('h3',null,s.n)),ok(s.img),'linear-gradient(180deg,rgba(12,13,16,.25) 0%,rgba(12,13,16,.9) 100%)'),
        h('button',{type:'button',class:'mw-modal-x','aria-label':'Close',onclick:()=>close()},mwIco('x')),
        h('div',{class:'mw-modal-b'},h('p',{class:'mw-modal-intro'},s.intro||s.d),
          (s.groups||[[null,s.list||[]]]).map(([gt,items])=>[gt?h('h4',{class:'mw-modal-g'},gt):null,h('ul',{class:'mw-modal-list'+(items.length>10?' long':'')},items.map(t=>h('li',null,mwIco('check'),t)))]),
          h('div',{class:'mw-modal-cta'},h('a',{class:'mw-btn red',href:tel},mwIco('phone'),'Call '+phoneTxt),
            h('button',{type:'button',class:'mw-btn blue',onclick:()=>{ close(); const sl=form.elements.need; sl.value=s.n; scrollTo('mw-request'); setTimeout(()=>form.elements.name.focus({preventScroll:true}),700); }},'Request This')))));
    m.addEventListener('click',e=>{ if(e.target===m) close(); });
    addEventListener('keydown',esc); document.documentElement.classList.add('os-lock'); document.body.append(m); m.querySelector('.mw-modal-x').focus();
  };
  const f=(n,ph,type)=>h('input',{name:n,placeholder:ph,type:type||'text','aria-label':ph});
  const sel=(n,ph,opts)=>h('select',{name:n,'aria-label':ph},h('option',{value:''},ph),opts.map(o=>h('option',null,o)));
  const form=h('form',{class:'mw-form',novalidate:true},f('name','Name'),f('phone','Phone','tel'),f('truck','Truck make & year'),
    sel('need','What do you need?',svc.map(x=>x.n).concat(['Something else'])),
    h('textarea',{name:'note',placeholder:'Part number or what is going on (optional)','aria-label':'Details',rows:3}),
    h('button',{type:'submit',class:'mw-btn red'},'Send My Request'),h('p',{class:'mw-form-msg',role:'status'}));
  form.addEventListener('submit',e=>{ e.preventDefault(); const v=k=>(form.elements[k].value||'').trim(); const msg=form.querySelector('.mw-form-msg');
    if(!v('name')||!v('phone')){ msg.textContent='Please add your name and phone number.'; return; }
    const body='Hi '+name+', this is '+v('name')+' ('+v('phone')+'). '+(v('need')?'I need: '+v('need')+'. ':'')+(v('truck')?'Truck: '+v('truck')+'. ':'')+v('note');
    if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){ location.href='sms:+1'+digits+(/iPhone|iPad|iPod/i.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(body); msg.textContent='Opening your text messages...'; }
    else msg.textContent='Thanks! Call us at '+phoneTxt+' and mention your request, or text it to the same number.'; });
  const req=h('section',{class:'mw-sec',id:'mw-request'},h('div',{class:'mw-w'},h('div',{class:'mw-req rv'},
    bg(h('div',{class:'mw-req-pic'}),MW_U('1701637657912-9e23e32155d1')),
    h('div',{class:'mw-req-t'},h('h2',null,'Need a Part ',h('span',null,'Today?')),h('p',null,'Tell us what you need and we will check stock and call you back.'),
      h('ul',null,['Retail and wholesale pricing','Parts for light, medium and heavy-duty trucks','Knowledgeable counter staff','Chassis repair shop on site'].map(t=>h('li',null,mwIco('check'),t)))),
    form)));
  const openHist=e=>{ if(e) e.preventDefault(); if(location.hash!=='#history') location.hash='history'; else showHist(); };
  const hist=h('section',{class:'mw-sec mw-soft',id:'mw-history'},h('div',{class:'mw-w mw-hist'},
    h('figure',{class:'mw-hist-photo rv'},h('img',{src:'https://riverbendwebco.com/demo/img/mw-1893-building.jpg',alt:'The Mutual Wheel Company building in 1893'}),h('figcaption',null,h('span',null,'Serving the transportation industry for over 130 years'))),
    h('div',{class:'mw-hist-t rv'},h('h2',null,'Built on ',h('span',null,'130+ Years')),
      h('p',null,'In 1893, eleven Quad City carriage makers joined forces to build their own wooden wheels and take on the big wheel trust. By 1900 Mutual Wheel was one of the largest wheel makers in the world. When steel wheels and the Depression arrived, the company changed with the times and became a truck parts and service business. The Engstrom family has owned it since 1940, and it has served Dubuque since 1966.'),
      h('div',{class:'mw-mini'},[['1893','Founded in Moline'],['1932','Parts & drive-in service'],['1940','Engstrom family'],['1966','Dubuque opens']].map(([y,t])=>h('div',null,h('b',null,y),h('span',null,t)))),
      h('a',{class:'mw-btn red',href:'#history',onclick:openHist},'Read Our Full History',mwIco('arrow')))));
  const HIST=[
    ['1893','Eleven Carriage Makers Join Forces','Eleven Quad City carriage manufacturers formed the Mutual Wheel Company in Moline so they could build their own wooden-spoked wheels and stand up to the American Wheel Trust. The Trust even sent a spy to the founding meeting, but he did not get in. The company opened at 729 Third Avenue with a $40,000 investment and a goal of 30,000 sets of wheels a year, with George McMaster as its first general manager.'],
    ['1900','The World\u2019s Largest Wheel Maker','The Quad Cities became known as \u201cLittle Detroit,\u201d and Mutual Wheel built the wooden wheels for many of the area\u2019s early motor vehicles. By 1900 the company had 500 to 600 employees, produced 100,000 sets of wheels a year, ran branch stock plants in the southern timber districts and claimed the title of largest vehicle wheel maker in the world.'],
    ['1932','A New Direction','Steel automobile wheels arrived in 1927, and the Great Depression followed. In 1932 the company stopped making wooden wheels and moved into distributing auto and truck parts with drive-in service. The change was led by Elmer Engstrom, who had joined the company in 1917 as a timekeeper.'],
    ['1940','The Engstrom Family Takes the Wheel','Elmer Engstrom bought the company in 1940 with George Wood. During World War II the Rock Island Arsenal was a key customer. In 1948 Elmer bought out Wood\u2019s shares, and he and his wife Helen became sole owners, making Mutual Wheel a family business.'],
    ['1950s','Growing with the Trucking Industry','A new Moline facility opened at 2345 4th Avenue in 1950 and was expanded in 1955, 1960, 1967 and 1970. After Elmer passed away in 1951, Helen, their son Donald and his wife June ran the company. Mutual Wheel became a major wholesale distributor of wheels, truck equipment and power brakes and added a full brake service garage.'],
    ['1966','New Branches, Including Dubuque','Branches opened in Monmouth (1954), Dubuque (1966), East Peoria (1973) and Milan (1977). In 1968 the company became a family corporation.'],
    ['1980','One Central Warehouse','Mutual Wheel moved to a central warehouse in Moline, expanded to 50,000 square feet, with trucks delivering to every branch twice a week. Moline is also home to the remanufacturing and machine shop operations.'],
    ['1989','The Next Generation','Donald retired, and his sons Dave, Rich and Bob took over together as the \u201cOffice of the President,\u201d with Dave leading sales, Rich purchasing and Bob administration. New branches followed in Bloomington, Rockford, Cedar Rapids and Waterloo.'],
    ['Today','11 Locations, Still Family Owned','Mutual Wheel now runs 11 locations in Iowa and Illinois, carrying parts from a wide range of truck and trailer manufacturers and serving customers for more than 130 years.']];
  const HI='https://riverbendwebco.com/demo/img/';
  const hpics={'1893':{src:HI+'mw-1893-building.jpg',cap:'The Mutual Wheel Company building, 1893'},'1932':{src:HI+'mw-eh-engstrom.jpg',cap:'E.H. (Elmer) Engstrom'},'1950s':{src:HI+'mw-don-june.jpg',cap:'Don and June Engstrom'},'1989':{src:HI+'mw-engstrom-brothers.jpg',cap:'Bob, Dave and Rich Engstrom'}};
  const hpage=h('div',{class:'mw-hpage',role:'dialog','aria-modal':'true','aria-label':'Our History',hidden:true},
    h('div',{class:'mw-hp-bar'},h('div',{class:'mw-w mw-hp-bar-in'},h('button',{type:'button',class:'mw-hp-back',onclick:()=>history.back()},mwIco('arrow'),'Back to home'),h('span',null,name))),
    h('header',{class:'mw-hp-hero'},h('div',{class:'mw-w'},h('small',{class:'mw-kick'},'Our History'),h('h1',null,'Over 130 Years ',h('span',null,'on the Road')),
      h('p',null,'From wooden carriage wheels in 1893 to truck parts and service today, here is how Mutual Wheel got here.'))),
    h('div',{class:'mw-w mw-tl'},HIST.map(([y,t,d],i)=>h('article',{class:'mw-tl-i'},h('div',{class:'mw-tl-y'},y),h('div',{class:'mw-tl-c'},h('h3',null,t),h('p',null,d),
      hpics[y]?h('figure',null,h('img',{src:hpics[y].src,alt:hpics[y].cap})):null)))),
    h('div',{class:'mw-w mw-hp-end'},h('a',{class:'mw-btn red',href:tel},mwIco('phone'),'Call '+phoneTxt),h('button',{type:'button',class:'mw-btn blue',onclick:()=>history.back()},'Back to home')));
  const showHist=()=>{ const on=location.hash==='#history'; hpage.hidden=!on; document.documentElement.classList.toggle('os-lock',on); if(on){ hpage.scrollTop=0; hpage.querySelector('.mw-hp-back').focus({preventScroll:true}); } };
  addEventListener('hashchange',showHist); setTimeout(showHist,0);
  const steps=[['phone','Call or Send a Request','Tell us the part or the problem.'],['search','We Check Stock','Our counter finds the right part.'],['truck','Pick Up or Drop Off','Grab your part or bring the truck in.'],['check','Back on the Road','Get rolling again fast.']];
  const how=h('section',{class:'mw-sec'},h('div',{class:'mw-w'},head('How It','Works'),h('div',{class:'mw-steps'},steps.map(([i,t,d],n)=>h('div',{class:'mw-step rv'},h('span',{class:'mw-step-i'},mwIco(i),h('em',null,String(n+1))),h('b',null,t),h('p',null,d))))));
  const DAYS3=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const visit=h('section',{class:'mw-visit',id:'mw-visit'},h('div',{class:'mw-w'},
    h('h3',{class:'mw-locs-h'},'All 11 Locations'),
    h('div',{class:'mw-locs'},D.locs.map(([c,a,p])=>h('div',{class:'mw-loc'+(c.startsWith('Dubuque')?' on':'')},h('b',null,c),a?h('span',null,a):null,p?h('a',{href:'tel:+1'+p.replace(/\D/g,'')},p):null))),
    h('div',{class:'mw-visit-in'},
      h('div',{class:'mw-store rv'},h('small',{class:'mw-kick'},'Your local store'),h('h2',null,'Mutual Wheel ',h('span',null,'Dubuque')),
        h('a',{class:'mw-li',href:maps,target:'_blank',rel:'noopener'},mwIco('pin'),addrTxt),h('a',{class:'mw-li',href:tel},mwIco('phone'),phoneTxt),
        h('div',{class:'mw-li'},mwIco('phone'),'Toll free '+D.tollfree),today?h('div',{class:'mw-li'},mwIco('clock'),'Open today '+today):null,
        h('div',{class:'mw-hrs'},DAYS3.map((d,i)=>h('div',{class:i===todayIx()?'on':null},h('span',null,d),h('span',null,hours[i]||'Closed')))),
        h('p',{class:'mw-mgr'},'Store Manager: '+D.manager)),
      h('div',{class:'mw-map rv'},h('iframe',{src:'https://www.google.com/maps?q='+encodeURIComponent(name+', '+addrTxt)+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'})))));
  const foot=h('footer',{class:'mw-foot'},h('div',{class:'mw-w mw-foot-in'},
    h('div',null,h('div',{class:'mw-brand on-dark'},logo?h('img',{src:logo,alt:name}):[mwIco('wheel'),h('span',{class:'mw-wm'},h('b',null,'Mutual Wheel'),h('small',null,'The Truck Experts'))]),h('p',null,'Truck parts, accessories and service since 1893.')),
    h('div',null,h('b',null,'Services'),svc.slice(0,6).map(s=>h('span',null,s.n))),
    h('div',null,h('b',null,'Dubuque Store'),h('span',null,addrTxt),h('a',{href:tel},phoneTxt),h('span',null,'Mon-Fri '+hours[0]),h('span',null,'Sat '+hours[5]))),
    h('div',{class:'mw-foot-bar'},h('div',{class:'mw-w'},'© '+new Date().getFullYear()+' '+name)));
  return h('div',{class:'mw'},nav,hero,services,whyS,req,hist,how,visit,foot,hpage);
}

/* ===================== MOUNTAINTOP (stone countertops: charcoal, stone and logo yellow) ===================== */
const MT_SITE='https://mountaintopstone.com/wp-content/uploads/2019/03/';
const MT={
  phone:'5635849499', addr:'400 Harrison St', city:'Dubuque, IA 52003',
  hours:['9am - 5pm','9am - 5pm','9am - 5pm','9am - 5pm','9am - 5pm','9am - 1pm','Closed'],
  social:{facebook:'https://www.facebook.com/mountaintopstoneworks/',instagram:'https://www.instagram.com/mountaintopstone/',youtube:'https://www.youtube.com/channel/UC5WbFxtX9yYdlWPbmOvzBqg'},
  projects:[['Saturnia-Kitchen-1.jpg','Beautiful Kitchen Counter'],['Kitchen1.jpg','Full Kitchen Project'],['Kitchen02.jpg','Multilevel Kitchen Counter'],['100_4264_14x11.jpg','Bathroom Sink, Marble Light'],['BathCopper.jpg','Bathroom Sink, Copper'],['Bath_02.jpg','Bathroom Unique Design']],
  surfaces:[
    ['Quartz','Engineered','Low maintenance and durable, with consistent color and texture. Can mimic softer stones or come in colors not found in nature.',['No sealing','Non-porous','Avoid high heat']],
    ['Granite','Natural','Very hard and durable, in a huge range of colors and patterns. Great for kitchens, baths, hearths and outdoor use.',['Very durable','Some types need sealing']],
    ['Marble','Natural','Prized for its veining. Softer than granite and stains more easily, so it needs a little more care. Beautiful anywhere in the home.',['Classic veining','Needs care']],
    ['Quartzite','Natural','Formed from sandstone. The look of marble with the durability of granite.',['Marble look','Granite strength','Needs sealing']],
    ['Sintered Stone','Fabricated','Made from natural minerals like clay and feldspar. Resists scratches, heat, UV and water, and is food safe.',['Heat & scratch resistant','50%+ recycled']],
    ['Soapstone','Natural','Durable with low absorbency, so stains soak in slowly. Darkens with age and can be refinished.',['Seal or oil','Can be refinished']],
    ['Travertine','Natural','Durable, with creamy beige and brown tones. Slabs and tiles for counters, floors and backsplashes.',['Slabs & tiles']],
    ['Limestone','Natural','A soft stone in beige and tan tones. Best in low-traffic areas.',['Needs sealing','Low traffic']],
    ['Onyx','Natural','Rare and translucent, with swirling pastel patterns. Stunning for accent walls and bars.',['Accent surface','Translucent']],
    ['Venetian Marble','Engineered','Recycled natural stone pressed and heated. A marble look at a lower cost, tougher than cultured marble.',['Marble look','Budget friendly']]],
  team:[
    ['Eric Christensen','Owner / CEO','https://mountaintopstone.com/wp-content/uploads/2019/04/ChristensenEric.png',['Eric has multiple roles. His knowledge of stone fabrication, stone equipment and installation techniques keeps him on the mechanical side of the business more often. But his knowledge of geology and stone applications allows him to help as an adviser in sales and design as well. Along with his business partner Bob, he helps run the day to day of Mountaintop Stoneworks, Inc.','Eric moved to Dubuque, Iowa from California in 1994, working in the tile and masonry industry. He started Mountaintop Stoneworks Inc. with Bob in 1998. He is the father of three daughters, and enjoys the outdoors and playing music with his band.']],
    ['Robert Breitbach','Owner / CFO','',['Bob says his role is "all of the above," but he mainly handles the administration side: payroll, accounts payable and receivable, vendors, insurance and everything else it takes to keep the business running.','Bob and his wife Cathy have been self-employed for more than forty years, starting in flooring, then adding decorating and later stone fabrication. They have six children and twelve grandchildren.']],
    ['Rick Carner II','Production Manager','https://mountaintopstone.com/wp-content/uploads/2019/04/CarnerRick.png',['Rick brings art to the saw. He is amazing at the layout process and will be happy to get you involved in choosing the best sections of the material you choose. Rick has a good eye for grain and flow in stone and makes sure each piece runs together smoothly. When seams are involved, he is a good person to have on your team.','Rick grew up locally. He enjoys working on his home and spending time with his girlfriend Jessica.']],
    ['Randy Barton','Project Manager','https://riverbendwebco.com/demo/img/mt-randy.jpg',[]],
    ['Andrew Kartman','CNC Programmer / Operator','https://mountaintopstone.com/wp-content/uploads/2019/04/KartmanAndrew.png',['Andrew programs and runs the CNC equipment that cuts your stone with precision. He first joined Mountaintop through a college internship and is continuing his studies in manufacturing process management.','Andrew grew up in Dubuque, Iowa. Outside of work he enjoys working on cars and spending time with his family and his girlfriend Skyler.']],
    ['Wally Dirks','Installer / Fabrication Specialist','https://riverbendwebco.com/demo/img/mt-wally.jpg',['Wally has been installing for some time now and is familiar with most situations that can come up. He is also very proficient in the shop as a fabricator, which makes him well rounded.','Wally grew up locally. He has three children and two grandchildren. When he isn\'t fabricating and installing, he enjoys precious time with his family.']]],
  reviews:[['Thank you all for providing such a wonderful experience from beginning to end!','Ginny and Guy'],['Everyone was timely, considerate, and knowledgeable.','Cal and Jennifer'],['The flushing of the granite with the sink was perfect!','Tony and Pat'],['Will definitely refer business your way.','Bill and Julie'],['Not one single problem at all.','Mountaintop customer'],['I have found them very easy to work with, they answer all my questions.','Mountaintop customer'],['Good representatives for your company.','Mountaintop customer'],['It is beautiful!!','Mountaintop customer']]
};
const MT_PH={Granite:'granite',Marble:'marble',Quartzite:'quartzite',Soapstone:'soapstone',Travertine:'travertine',Limestone:'limestone',Onyx:'onyx'};
const MT_I={
  phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  gem:'<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18M15 3l-3 18"/>', hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15.2V12a1.5 1.5 0 0 1 3 0v1"/>',
  heart:'<path d="M12 20s-8-4.6-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.4-8 11-8 11z"/>', pencil:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>', users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3 3 0 0 1 0 6M18 14c2 .7 3 2.8 3 6"/>',
  boxes:'<path d="M3 10h8v10H3zM13 10h8v10h-8zM8 3h8v7H8z"/>', store:'<path d="M3 21h18M4 21V9h16v12M4 9l2-5h12l2 5"/><path d="M10 21v-6h4v6"/>', check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  ruler:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>', star:'<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  fb:'<path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>', ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>', yt:'<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor"/>'
};
function mtI(k,cls){ const s=h('span',{class:'mt-i'+(cls?' '+cls:''),'aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(MT_I[k]||'')+'</svg>'; return s; }
function mountaintop(C){
  const name=C.name||'Mountaintop Stoneworks', x=C.x||{};
  const digits=(C.phone||MT.phone).replace(/\D/g,'').slice(-10), tel='tel:+1'+digits, phoneTxt=digits.slice(0,3)+'-'+digits.slice(3,6)+'-'+digits.slice(6);
  const addr=C.addr||MT.addr, city=/52003/.test(C.city||'')?C.city:MT.city, full=addr+', '+city;
  const hours=C.hasHours?C.hours:MT.hours, today=hours[todayIx()]||'Closed';
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', '+full);
  const logo='https://riverbendwebco.com/demo/img/mountaintop-logo.png';
  const P=i=>MT_SITE+MT.projects[i][0];
  const go=id=>e=>{ e.preventDefault(); scrollTo(id); };
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const links=()=>[A('mt-surfaces','Surfaces'),A('mt-projects','Projects'),A('mt-process','Process'),A('mt-reviews','Reviews'),A('mt-team','Team'),A('mt-visit','Visit')];
  const nav=h('header',{class:'mt-nav'},h('div',{class:'mt-w mt-nav-in'},
    h('a',{class:'mt-logo',href:'#',onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}},h('img',{src:logo,alt:name})),
    h('nav',{class:'mt-links'},links()),
    h('a',{class:'mt-btn y sm',href:tel},mtI('phone'),h('span',{class:'mt-btn-t'},phoneTxt),h('span',{class:'mt-btn-m'},'Call'))),
    h('nav',{class:'mt-mlinks'},links()));
  /* hero */
  const slides=[0,1,2].map(i=>h('div',{class:'mt-slide'+(i===0?' on':''),style:'background-image:url("'+P(i)+'")'}));
  const hero=h('section',{class:'mt-hero'},h('div',{class:'mt-slides','aria-hidden':'true'},slides),
    h('div',{class:'mt-w mt-hero-in'},
      h('span',{class:'mt-kick'},'Welcome to Mountaintop · Dubuque, Iowa'),
      h('h1',null,'Bring the outdoors ',h('em',null,'in.')),
      h('p',{class:'mt-lead'},'Where beautiful surfaces are crafted from nature. Granite, quartz, marble and more, designed, fabricated and installed by our own local craftsmen.'),
      h('div',{class:'mt-cta'},h('a',{class:'mt-btn y',href:maps,target:'_blank',rel:'noopener'},'Come in today',mtI('arrow')),h('a',{class:'mt-btn ghost',href:'#mt-process',onclick:go('mt-process')},'Get started'))),
    h('div',{class:'mt-w mt-strip'},[['store','Local showroom',addr],['clock','Open today',today],['gem','10 surface types','Natural & engineered'],['boxes','Large local inventory','Slabs in stock']].map(([i,a,b])=>h('div',null,mtI(i),h('span',null,h('b',null,a),h('small',null,b))))));
  let si=0; const st=setInterval(()=>{ if(!hero.isConnected){clearInterval(st);return;} slides[si].classList.remove('on'); si=(si+1)%slides.length; slides[si].classList.add('on'); },6000);
  /* values */
  const head=(k,t,p)=>h('div',{class:'mt-head rv'},h('span',{class:'mt-kick'},k),h('h2',null,t),p?h('p',null,p):null);
  const values=h('section',{class:'mt-sec mt-values'},h('div',{class:'mt-w'},
    head('The Mountaintop difference',h('span',null,'Quality. Craftsmanship. ',h('em',null,'Passion.')),'Three principles behind every project, carried out through a proven process that treats each one as your own unique vision.'),
    h('div',{class:'mt-vgrid'},[
      ['gem','Quality','Our reputation is built on doing it right, and it defines how we treat every customer project.','“Quality means doing it right when no one is looking.” — Henry Ford'],
      ['hand','Craftsmanship','A craftsman loves detail, and detail is how a project’s success is measured. Our team of craftsmen creates your vision.',''],
      ['heart','Passion','We want to make your dream a reality, and nothing beats seeing your joy when your vision comes to life.','']].map(([i,t,d,q])=>h('div',{class:'mt-v rv'},mtI(i,'big'),h('h3',null,t),h('p',null,d),q?h('blockquote',null,q):null)))));
  /* surfaces with filter */
  const sgrid=h('div',{class:'mt-sgrid'});
  const drawS=f=>{ sgrid.replaceChildren(...MT.surfaces.filter(s=>f==='All'||s[1]===f).map(([n,t,d,tags],i)=>h('article',{class:'mt-s rv rv-on'},
    h('div',{class:'mt-s-sw sw'+(MT.surfaces.findIndex(z=>z[0]===n)%10),'aria-hidden':'true',style:MT_PH[n]?'background:url("https://riverbendwebco.com/demo/img/mt-'+MT_PH[n]+'.jpg") '+(n==='Granite'?'center 18%':'center')+'/cover':null}),h('div',{class:'mt-s-b'},h('div',{class:'mt-s-top'},h('h3',null,n),h('span',{class:'mt-tag '+t.toLowerCase()},t)),h('p',null,d),h('div',{class:'mt-chips'},tags.map(c=>h('span',null,c))))))); };
  const ftabs=h('div',{class:'mt-ftabs',role:'tablist'},['All','Natural','Engineered','Fabricated'].map((f,i)=>{ const b=h('button',{type:'button',role:'tab',class:i?'':'on','aria-selected':i?'false':'true'},f); b.onclick=()=>{ ftabs.querySelectorAll('button').forEach(z=>{z.classList.toggle('on',z===b);z.setAttribute('aria-selected',z===b?'true':'false');}); drawS(f); }; return b; }));
  drawS('All');
  const surfaces=h('section',{class:'mt-sec mt-dark',id:'mt-surfaces'},h('div',{class:'mt-w'},
    head('Surface types',h('span',null,'Find your ',h('em',null,'perfect'),' surface'),'From timeless granite to low-maintenance quartz, see and touch every option in our showroom.'),
    ftabs,sgrid,h('p',{class:'mt-brands'},'Quartz brands we carry: ',h('b',null,'Technistone'),' and ',h('b',null,'Caesarstone'),'.')));
  /* why */
  const why=h('section',{class:'mt-sec'},h('div',{class:'mt-w mt-why'},
    h('div',{class:'mt-why-ph rv',style:'background-image:url("'+P(1)+'")'}),
    h('div',{class:'rv'},h('span',{class:'mt-kick'},'Why Mountaintop'),h('h2',null,'Our passion is bringing the beauty of natural surfaces into your space.'),
      h('ul',{class:'mt-why-l'},[['pencil','Expert design'],['cpu','Advanced state-of-the-art technology'],['users','Experienced, highly trained staff'],['boxes','Large local inventory'],['store','Convenient local showroom'],['ruler','Professional project process']].map(([i,t])=>h('li',null,mtI(i),t))))));
  /* projects + lightbox */
  const lb=h('div',{class:'mt-lb',hidden:true,role:'dialog','aria-modal':'true','aria-label':'Project photo'});
  const openLb=i=>{ const [f,c]=MT.projects[i]; lb.replaceChildren(h('button',{type:'button',class:'mt-lb-x','aria-label':'Close',onclick:()=>{lb.hidden=true;}},mtI('x')),h('figure',null,h('img',{src:MT_SITE+f,alt:c}),h('figcaption',null,c))); lb.hidden=false; };
  lb.addEventListener('click',e=>{ if(e.target===lb) lb.hidden=true; }); addEventListener('keydown',e=>{ if(e.key==='Escape') lb.hidden=true; });
  const projects=h('section',{class:'mt-sec mt-dark',id:'mt-projects'},h('div',{class:'mt-w'},head('Our projects',h('span',null,'See our ',h('em',null,'work')),'Kitchens, baths and one-of-a-kind designs from right here in the Dubuque area.'),
    h('div',{class:'mt-pgrid'},MT.projects.map(([f,c],i)=>h('button',{type:'button',class:'mt-p rv p'+i,onclick:()=>openLb(i)},h('img',{src:MT_SITE+f,alt:c}),h('span',null,c))))));
  /* process */
  const steps=[['store','Visit the showroom','See slabs and samples in person and pick the surface that fits your space and budget.'],['ruler','Measure & template','We measure your space precisely so every edge and seam fits just right.'],['cpu','Precision fabrication','Your stone is cut on our state-of-the-art CNC equipment by experienced craftsmen.'],['check','Professional install','Our installers set your surfaces with care and leave you a space you will love.']];
  const process=h('section',{class:'mt-sec',id:'mt-process'},h('div',{class:'mt-w'},head('The Mountaintop process',h('span',null,'Create your ',h('em',null,'stunning'),' space'),'A proven process that treats every project as your unique vision.'),
    h('ol',{class:'mt-steps'},steps.map(([i,t,d],n)=>h('li',{class:'rv'},h('span',{class:'mt-step-n'},String(n+1).padStart(2,'0')),mtI(i,'big'),h('h3',null,t),h('p',null,d)))),
    h('div',{class:'mt-center'},h('a',{class:'mt-btn y',href:tel},mtI('phone'),'Get started: '+phoneTxt))));
  /* reviews marquee */
  const rv=MT.reviews.map(([q,n])=>h('figure',{class:'mt-r'},h('div',{class:'mt-stars','aria-label':'5 stars'},[0,1,2,3,4].map(()=>mtI('star'))),h('blockquote',null,q),h('figcaption',null,n)));
  const rtrack=h('div',{class:'mt-rtrack'},rv,rv.map(n=>{ const c=n.cloneNode(true); c.setAttribute('aria-hidden','true'); return c; }));
  const reviews=h('section',{class:'mt-sec mt-dark mt-revs',id:'mt-reviews'},h('div',{class:'mt-w'},head('Testimonials',h('span',null,'What our clients are ',h('em',null,'saying')))),h('div',{class:'mt-rrow'},rtrack));
  /* team */
  const team=h('section',{class:'mt-sec',id:'mt-team'},h('div',{class:'mt-w'},head('Our team',h('span',null,'Meet the ',h('em',null,'craftsmen'))),
    h('div',{class:'mt-team'},MT.team.map(([n,r])=>h('div',{class:'mt-tm rv'},h('span',{class:'mt-av'},n.split(' ').map(w=>w[0]).slice(0,2).join('')),h('b',null,n),h('small',null,r))))));
  /* visit */
  const D3=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const visit=h('section',{class:'mt-sec mt-dark',id:'mt-visit'},h('div',{class:'mt-w mt-visit'},
    h('div',{class:'rv'},h('span',{class:'mt-kick'},'Ready to get started?'),h('h2',null,'Come see the stone ',h('em',null,'in person.')),
      h('a',{class:'mt-li',href:maps,target:'_blank',rel:'noopener'},mtI('pin'),full),h('a',{class:'mt-li',href:tel},mtI('phone'),phoneTxt),
      h('div',{class:'mt-hrs'},D3.map((d,i)=>h('div',{class:i===todayIx()?'on':null},h('span',null,d),h('b',null,hours[i]||'Closed')))),
      h('div',{class:'mt-cta'},h('a',{class:'mt-btn y',href:maps,target:'_blank',rel:'noopener'},mtI('pin'),'Get directions'),h('a',{class:'mt-btn ghost',href:tel},mtI('phone'),'Call us')),
      h('div',{class:'mt-soc'},h('a',{href:MT.social.facebook,target:'_blank',rel:'noopener','aria-label':'Facebook'},mtI('fb')),h('a',{href:MT.social.instagram,target:'_blank',rel:'noopener','aria-label':'Instagram'},mtI('ig')),h('a',{href:MT.social.youtube,target:'_blank',rel:'noopener','aria-label':'YouTube'},mtI('yt')))),
    h('div',{class:'mt-map rv'},h('iframe',{src:'https://www.google.com/maps?q='+encodeURIComponent(name+', '+full)+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'}))));
  const foot=h('footer',{class:'mt-foot'},h('div',{class:'mt-w mt-foot-in'},h('img',{src:logo,alt:name}),h('p',null,'Bring the outdoors IN. Countertops and stone surfaces at '+full+'.'),h('small',null,'© '+new Date().getFullYear()+' Mountaintop Stoneworks, Inc.')));
  return h('div',{class:'mt'},nav,h('div',{class:'mt-welcome'},'Stop by our Dubuque showroom and see every slab in person. ',h('a',{href:tel},'Call '+phoneTxt)),hero,values,surfaces,why,projects,process,reviews,team,visit,foot,lb);
}

function mountaintop2(C){
  const name=C.name||'Mountaintop Stoneworks';
  const digits=(C.phone||MT.phone).replace(/\D/g,'').slice(-10), tel='tel:+1'+digits, phoneTxt=digits.slice(0,3)+'-'+digits.slice(3,6)+'-'+digits.slice(6);
  const addr=C.addr||MT.addr, city=/52003/.test(C.city||'')?C.city:MT.city, full=addr+', '+city;
  const hours=C.hasHours?C.hours:MT.hours, today=hours[todayIx()]||'Closed';
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+', '+full);
  const logo='https://riverbendwebco.com/demo/img/mountaintop-logo.png';
  const P=i=>MT_SITE+MT.projects[i][0];
  const SP=n=>MT_PH[n]?'https://riverbendwebco.com/demo/img/mt-'+MT_PH[n]+'.jpg':'';
  const go=id=>e=>{ e.preventDefault(); scrollTo(id); };
  const A=(id,t)=>h('a',{href:'#'+id,onclick:go(id)},t);
  const links=()=>[A('m2-surfaces','Surfaces'),A('m2-work','Our Work'),A('m2-process','Process'),A('m2-team','Our Team'),A('m2-about','About'),A('m2-visit','Contact')];
  const arrow=()=>mtI('arrow');
  /* nav */
  const nav=h('header',{class:'m2-nav'},h('div',{class:'m2-w m2-nav-in'},
    h('a',{class:'m2-logo',href:'#',onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}},h('img',{src:logo,alt:name})),
    h('nav',{class:'m2-links'},links()),
    h('a',{class:'m2-btn dark sm',href:tel},mtI('phone'),h('span',{class:'m2-hide-s'},phoneTxt),h('span',{class:'m2-show-s'},'Call'))),
    h('nav',{class:'m2-mlinks'},links()));
  /* hero */
  const slides=[h('div',{class:'m2-slide on',style:'background-image:url("https://riverbendwebco.com/demo/img/mt-hero.jpg")'})];
  const HR=MT.reviews; let hi=0;
  const hq=h('blockquote',{class:'in'},HR[0][0]), hn=h('cite',null,HR[0][1]);
  const hdots=HR.map((_,i)=>h('i',{class:i?null:'on'}));
  const showHq=i=>{ hdots[hi].classList.remove('on'); hi=(i+HR.length)%HR.length; hdots[hi].classList.add('on'); hq.classList.remove('in'); hn.classList.remove('in'); void hq.offsetWidth; hq.textContent=HR[hi][0]; hn.textContent=HR[hi][1]; hq.classList.add('in'); hn.classList.add('in'); };
  const ht=setInterval(()=>{ if(!hq.isConnected){clearInterval(ht);return;} showHq(hi+1); },5000);
  const hrev=h('div',{class:'m2-hrev-wrap'},h('div',{class:'m2-w'},h('figure',{class:'m2-hrev','aria-live':'polite'},
    h('p',{class:'m2-hrev-k'},h('span',{class:'m2-hrev-q'},'\u201C'),'What our clients say'),hq,hn,h('div',{class:'m2-hrev-dots'},hdots))));
  const hero=h('section',{class:'m2-hero'},h('div',{class:'m2-hero-media'},slides),hrev,
    h('div',{class:'m2-w m2-hero-in'},
      h('p',{class:'m2-eyebrow light'},'Countertops & stone surfaces · Dubuque, Iowa'),
      h('h1',null,'Bring the',h('br'),'outdoors in.'),
      h('div',{class:'m2-hero-row'},
        h('p',null,'Where beautiful surfaces are crafted from nature. Designed, fabricated and installed by our own local craftsmen.'),
        h('div',{class:'m2-cta'},h('a',{class:'m2-btn light',href:'#m2-surfaces',onclick:go('m2-surfaces')},'Explore surfaces',arrow()),h('a',{class:'m2-btn ghost',href:maps,target:'_blank',rel:'noopener'},'Visit the showroom')))));
  const stats=h('section',{class:'m2-stats'},h('div',{class:'m2-w m2-stats-in'},[['10','Surface types'],['6','Craftsmen on our team'],['CNC','Precision fabrication'],['1','Local showroom to see it all']].map(([a,b])=>h('div',null,h('b',null,a),h('span',null,b)))));
  /* intro statement */
  const intro=h('section',{class:'m2-sec'},h('div',{class:'m2-w m2-intro rv'},
    h('p',{class:'m2-eyebrow'},'The Mountaintop difference'),
    h('h2',{class:'m2-statement'},'Quality, craftsmanship and passion, carried out through a proven process that treats every project as ',h('span',null,'your unique vision.')),
    h('div',{class:'m2-vals'},[['Quality','“Quality means doing it right when no one is looking.” Henry Ford'],['Craftsmanship','A craftsman loves detail, and detail is how a project’s success is measured.'],['Passion','We want to make your dream a reality, and love seeing your joy when it comes to life.']].map(([t,d],i)=>h('div',{class:'m2-val'},h('small',null,'0'+(i+1)),h('h3',null,t),h('p',null,d))))));
  /* surfaces: big photo tiles + detail sheet */
  const sheet=h('div',{class:'m2-sheet',hidden:true,role:'dialog','aria-modal':'true'});
  const openS=sv=>{ const [n,t,d,tags]=sv; const ph=SP(n); const i=MT.surfaces.indexOf(sv);
    sheet.replaceChildren(h('div',{class:'m2-sheet-card'},
      h('div',{class:'m2-sheet-ph sw'+i,style:ph?'background:url("'+ph+'") center/cover':null}),
      h('div',{class:'m2-sheet-b'},h('button',{type:'button',class:'m2-x','aria-label':'Close',onclick:()=>{sheet.hidden=true;}},mtI('x')),
        h('p',{class:'m2-eyebrow'},t),h('h3',null,n),h('p',null,d),h('div',{class:'m2-tags'},tags.map(x=>h('span',null,x))),
        h('a',{class:'m2-btn dark',href:tel},mtI('phone'),'Ask about '+n)))); sheet.hidden=false; };
  sheet.addEventListener('click',e=>{ if(e.target===sheet) sheet.hidden=true; }); addEventListener('keydown',e=>{ if(e.key==='Escape') sheet.hidden=true; });
  const rail=h('div',{class:'m2-rail roll'}), track=h('div',{class:'m2-track'}); rail.append(track);
  const mkTiles=f=>MT.surfaces.filter(s=>f==='All'||s[1]===f).map(sv=>{ const [n,t]=sv; const ph=SP(n); const i=MT.surfaces.indexOf(sv);
    return h('button',{type:'button',class:'m2-tile',onclick:()=>openS(sv)},h('span',{class:'m2-tile-ph sw'+i,style:ph?'background-image:url("'+ph+'")':null}),h('span',{class:'m2-tile-c'},h('small',null,t),h('b',null,n),h('em',null,'View details',arrow()))); });
  const drawS=f=>{ const a=mkTiles(f), b=mkTiles(f); b.forEach(t=>{ t.setAttribute('aria-hidden','true'); t.tabIndex=-1; }); put(track,...a,...b); track.style.animationDuration=(a.length*2.6)+'s'; };
  const chips=h('div',{class:'m2-chips',role:'tablist'},['All','Natural','Engineered','Fabricated'].map((f,i)=>{ const b=h('button',{type:'button',class:i?'':'on'},f); b.onclick=()=>{ chips.querySelectorAll('button').forEach(z=>z.classList.toggle('on',z===b)); drawS(f); }; return b; }));
  drawS('All');
  const railNav=d=>()=>rail.scrollBy({left:d*rail.clientWidth*.8,behavior:'smooth'});
  const surfaces=h('section',{class:'m2-sec m2-gray',id:'m2-surfaces'},h('div',{class:'m2-w'},
    h('div',{class:'m2-head'},h('div',null,h('p',{class:'m2-eyebrow'},'Surface types'),h('h2',null,'Find your surface.')),
      h('div',{class:'m2-head-r'},chips))),
    rail,h('div',{class:'m2-w'},h('p',{class:'m2-note'},'Quartz brands we carry: Technistone and Caesarstone. Tap any surface to learn more.')));
  /* why bento */
  const why=h('section',{class:'m2-sec',id:'m2-about'},h('div',{class:'m2-w'},
    h('div',{class:'m2-head'},h('div',null,h('p',{class:'m2-eyebrow'},'Why Mountaintop'),h('h2',null,'Our passion is bringing natural surfaces into your space.'))),
    h('div',{class:'m2-bento'},
      h('div',{class:'m2-b big',style:'background-image:url("'+P(1)+'")'},h('span',null,'Full kitchen project')),
      [['pencil','Expert design'],['cpu','Advanced state-of-the-art technology'],['users','Experienced, highly trained staff'],['boxes','Large local inventory'],['store','Convenient local showroom'],['ruler','Professional project process']].map(([i,t])=>h('div',{class:'m2-b rv'},mtI(i),h('b',null,t))))));
  /* work */
  const lb=h('div',{class:'m2-lb',hidden:true,role:'dialog','aria-modal':'true'});
  const openLb=i=>{ lb.replaceChildren(h('button',{type:'button',class:'m2-x',onclick:()=>{lb.hidden=true;},'aria-label':'Close'},mtI('x')),h('figure',null,h('img',{src:P(i),alt:MT.projects[i][1]}),h('figcaption',null,MT.projects[i][1]))); lb.hidden=false; };
  lb.addEventListener('click',e=>{ if(e.target===lb) lb.hidden=true; });
  const N=MT.projects.length; let wi=0, wt=0;
  const wSlides=MT.projects.map(([f,c],i)=>h('div',{class:'m2-ws'+(i?'':' on'),style:'background-image:url("'+MT_SITE+f+'")'}));
  const wCap=h('b',null,MT.projects[0][1]), wNum=h('span',{class:'m2-wnum'},'01'), wBar=h('i',{class:'m2-wbar'});
  const thumbs=MT.projects.map(([f,c],i)=>h('button',{type:'button',class:'m2-wt'+(i?'':' on'),'aria-label':'Show '+c,onclick:()=>showW(i,true)},h('img',{src:MT_SITE+f,alt:''})));
  const showW=(i,user)=>{ wSlides[wi].classList.remove('on'); thumbs[wi].classList.remove('on'); wi=(i+N)%N; wSlides[wi].classList.add('on'); thumbs[wi].classList.add('on');
    wCap.textContent=MT.projects[wi][1]; wNum.textContent=String(wi+1).padStart(2,'0'); wBar.classList.remove('run'); void wBar.offsetWidth; wBar.classList.add('run');
    if(user){ clearInterval(wt); wt=setInterval(tickW,5000); } };
  const tickW=()=>{ if(!wCap.isConnected){ clearInterval(wt); return; } showW(wi+1); };
  wt=setInterval(tickW,5000); requestAnimationFrame(()=>wBar.classList.add('run'));
  const work=h('section',{class:'m2-sec m2-dark',id:'m2-work'},h('div',{class:'m2-w'},
    h('div',{class:'m2-head'},h('div',null,h('p',{class:'m2-eyebrow light'},'Our work'),h('h2',null,'Kitchens and baths across the Dubuque area.')),
      h('div',{class:'m2-wctl'},h('button',{type:'button','aria-label':'Previous project',onclick:()=>showW(wi-1,true)},mtI('arrow')),h('button',{type:'button','aria-label':'Next project',onclick:()=>showW(wi+1,true)},mtI('arrow')))),
    h('div',{class:'m2-wstage'},h('button',{type:'button',class:'m2-wmain','aria-label':'Open photo',onclick:()=>openLb(wi)},wSlides),
      h('div',{class:'m2-wcap'},wNum,h('div',null,h('small',null,'Project '+'\u00b7 Mountaintop Stoneworks'),wCap),h('span',{class:'m2-wtot'},'/ '+String(N).padStart(2,'0')),wBar)),
    h('div',{class:'m2-wthumbs'},thumbs)));
  /* process */
  const steps=[['Visit the showroom','See slabs and samples in person and choose the surface that fits your space and budget.'],['Measure & template','We measure your space precisely so every edge and seam fits.'],['Precision fabrication','Your stone is cut on our CNC equipment by experienced craftsmen.'],['Professional install','Our installers set your surfaces with care and clean up after.']];
  const process=h('section',{class:'m2-sec',id:'m2-process'},h('div',{class:'m2-w'},
    h('div',{class:'m2-head'},h('div',null,h('p',{class:'m2-eyebrow'},'The Mountaintop process'),h('h2',null,'From slab to stunning in four steps.'))),
    h('ol',{class:'m2-steps'},steps.map(([t,d],i)=>h('li',{class:'rv'},h('span',null,'0'+(i+1)),h('h3',null,t),h('p',null,d))))));
  /* reviews slider */
  const R=MT.reviews; let ri=0;
  const rq=h('blockquote',null,R[0][0]), rn=h('cite',null,R[0][1]), rc=h('span',{class:'m2-rc'},'01 / '+String(R.length).padStart(2,'0'));
  const showR=d=>{ ri=(ri+d+R.length)%R.length; rq.classList.remove('in'); void rq.offsetWidth; rq.textContent=R[ri][0]; rn.textContent=R[ri][1]; rc.textContent=String(ri+1).padStart(2,'0')+' / '+String(R.length).padStart(2,'0'); rq.classList.add('in'); };
  const rt=setInterval(()=>{ if(!rq.isConnected){clearInterval(rt);return;} showR(1); },6000);
  const reviews=h('section',{class:'m2-sec m2-gray'},h('div',{class:'m2-w m2-rev'},
    h('p',{class:'m2-eyebrow'},'What our clients say'),h('div',{class:'m2-stars'},[0,1,2,3,4].map(()=>mtI('star'))),rq,rn,
    h('div',{class:'m2-rnav'},h('button',{type:'button','aria-label':'Previous review',onclick:()=>showR(-1)},mtI('arrow')),rc,h('button',{type:'button','aria-label':'Next review',onclick:()=>showR(1)},mtI('arrow')))));
  /* team */
  const bio=h('div',{class:'m2-bio',hidden:true,role:'dialog','aria-modal':'true'});
  const ini=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('');
  const face=(m,cls)=>m[2]?h('div',{class:cls},h('img',{src:m[2],alt:m[0],onerror:function(){this.replaceWith(h('span',{class:'m2-ini'},ini(m[0])));}})):h('div',{class:cls},h('span',{class:'m2-ini'},ini(m[0])));
  const openBio=m=>{ bio.replaceChildren(h('div',{class:'m2-bio-card'},
      h('button',{type:'button',class:'m2-x',onclick:()=>{bio.hidden=true;},'aria-label':'Close'},mtI('x')),
      face(m,'m2-bio-ph'),
      h('div',{class:'m2-bio-b'},h('p',{class:'m2-eyebrow'},m[1]),h('h3',null,m[0]),
        ...(m[3].length?m[3].map(t=>h('p',null,t)):[h('p',null,'Full bio coming soon.')]),
        h('a',{class:'m2-btn dark',href:tel},'Call the shop',arrow())))); bio.hidden=false; };
  bio.addEventListener('click',e=>{ if(e.target===bio) bio.hidden=true; });
  const team=h('section',{class:'m2-sec',id:'m2-team'},h('div',{class:'m2-w'},
    h('div',{class:'m2-head'},h('div',null,h('p',{class:'m2-eyebrow'},'Our team'),h('h2',null,'The craftsmen behind your counters.'))),
    h('div',{class:'m2-crew'},MT.team.map(m=>h('button',{type:'button',class:'m2-mem rv',onclick:()=>openBio(m)},
      face(m,'m2-mem-ph'),
      h('div',{class:'m2-mem-t'},h('b',null,m[0]),h('span',null,m[1])),
      h('span',{class:'m2-mem-more'},m[3].length?'Read full bio':'View profile',arrow()))))));
  /* visit */
  const D3=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const visit=h('section',{class:'m2-visit',id:'m2-visit'},
    h('div',{class:'m2-visit-t'},h('p',{class:'m2-eyebrow light'},'Ready to get started?'),h('h2',null,'Come see the stone in person.'),
      h('a',{class:'m2-li',href:maps,target:'_blank',rel:'noopener'},mtI('pin'),full),h('a',{class:'m2-li',href:tel},mtI('phone'),phoneTxt),
      h('ul',{class:'m2-hrs'},D3.map((d,i)=>h('li',{class:i===todayIx()?'on':null},h('span',null,d),h('span',null,hours[i]||'Closed')))),
      h('div',{class:'m2-cta'},h('a',{class:'m2-btn light',href:maps,target:'_blank',rel:'noopener'},'Get directions',arrow()),h('a',{class:'m2-btn ghost',href:tel},'Call us')),
      h('div',{class:'m2-soc'},h('a',{href:MT.social.facebook,target:'_blank',rel:'noopener','aria-label':'Facebook'},mtI('fb')),h('a',{href:MT.social.instagram,target:'_blank',rel:'noopener','aria-label':'Instagram'},mtI('ig')),h('a',{href:MT.social.youtube,target:'_blank',rel:'noopener','aria-label':'YouTube'},mtI('yt')))),
    h('div',{class:'m2-map'},h('iframe',{src:'https://www.google.com/maps?q='+encodeURIComponent(name+', '+full)+'&output=embed',title:'Map to '+name,referrerpolicy:'no-referrer-when-downgrade'})));
  const foot=h('footer',{class:'m2-foot'},h('div',{class:'m2-w m2-foot-in'},h('img',{src:logo,alt:name}),h('nav',null,links()),h('small',null,'© '+new Date().getFullYear()+' Mountaintop Stoneworks, Inc. · '+full)));
  return h('div',{class:'m2'},nav,hero,stats,intro,surfaces,why,work,process,team,visit,foot,sheet,lb,bio);
}

const CL_ICO={
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3l1.5 4.5-2 1.2a11 11 0 0 0 6.8 6.8l1.2-2L20 16v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  id:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>'
};
const CL_CAT={
  vape:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="14" width="16" height="30" rx="5"/><path d="M20 14V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"/><path d="M22 6V3h4v3"/><circle cx="24" cy="34" r="2.5"/><path d="M20 22h8"/></svg>',
  cigar:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 30l28-12a5 5 0 0 1 4 9.2L10 39"/><path d="M6 30a5 5 0 0 0 4 9"/><path d="M26 21.5l3 7"/><path d="M30 19.8l3 7"/><path d="M39 14c0-3 3-3 3-6M43 17c0-2 2-2 2-4"/></svg>',
  cigarette:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="27" width="36" height="7" rx="1.5"/><path d="M30 27v7"/><path d="M40 27h4v7h-4"/><path d="M36 21c0-3 3-3 3-6s-3-3-3-6M42 22c0-2 2-2 2-4"/></svg>',
  beverage:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 9h18l-1 3H16z"/><path d="M16 12c-1 2-2 4-2 7v20a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4V19c0-3-1-5-2-7"/><path d="M14 22h20M14 34h20"/><path d="M22 6h4"/></svg>',
  other:'<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16h28l-2 26H12z"/><path d="M18 16v-3a6 6 0 0 1 12 0v3"/></svg>'
};
function clCatIco(k){ const t=String(k).toLowerCase(); const key=/vape|disposable|pod|device|e-?liquid|juice|mod/.test(t)?'vape':/cigar(?!ette)/.test(t)?'cigar':/cigarette|tobacco|smoke/.test(t)?'cigarette':/beverage|drink|soda|energy|water/.test(t)?'beverage':'other'; const d=h('span',{class:'cl-carry-ico','aria-hidden':'true'}); d.innerHTML=CL_CAT[key]; return d; }
function clIco(k){ const d=h('span',{class:'cl-ico','aria-hidden':'true'}); d.innerHTML=CL_ICO[k]; return d; }
let clAgeOk=false;
function clAge(C){
  if(clAgeOk) return;
  const ex=document.querySelector('.cl-age'); if(ex){ const n=ex.querySelector('.cl-age-name'); if(n&&C.name) n.textContent=C.name; return; }
  const box=h('div',{class:'cl-age',role:'dialog','aria-modal':'true','aria-label':'Age verification'});
  const yes=h('button',{type:'button',class:'cl-btn red'},'Yes, I am 21 or older');
  const no=h('button',{type:'button',class:'cl-btn line'},'No');
  const msg=h('p',{class:'cl-age-no'});
  box.append(h('div',{class:'cl-age-card'},h('div',{class:'cl-age-top'},'Age Verification'),h('div',{class:'cl-age-b'},
    h('b',{class:'cl-age-name'},C.name),h('p',null,'Products sold at '+C.name+' are age-restricted and intended for adults of legal smoking age only.'),
    h('p',null,'By entering, you confirm you are 21 years of age or older.'),h('div',{class:'cl-age-btns'},yes,no),msg)));
  yes.addEventListener('click',()=>{ clAgeOk=true; box.remove(); document.documentElement.classList.remove('os-lock'); });
  no.addEventListener('click',()=>{ msg.textContent='Sorry, you must be 21 or older to view this site.'; });
  document.documentElement.classList.add('os-lock');
  document.body.append(box);
}

function clSmoke(){
  const W=[
    ['M862 318 C 880 250 950 230 990 170 S 1080 70 1190 40 S 1330 10 1420 -10',90,.22,0],
    ['M862 318 C 840 240 900 190 960 150 S 1010 60 980 -10',70,.18,1.2],
    ['M862 318 C 900 280 990 290 1060 250 S 1200 190 1300 200 S 1400 170 1460 140',80,.16,2.1],
    ['M862 318 C 870 270 920 250 950 210 S 1000 150 1050 120 S 1130 60 1150 0',44,.32,.6],
    ['M862 318 C 860 285 890 260 915 240 S 960 200 1000 190 S 1080 160 1120 120',26,.42,1.6],
    ['M862 318 C 880 290 930 285 975 270 S 1050 250 1100 230',18,.5,.3]
  ].map(([d,w,o,del],i)=>'<path d="'+d+'" stroke="url(#clSw)" stroke-width="'+w+'" stroke-linecap="round" fill="none" opacity="'+o+'" style="animation-delay:-'+del+'s;animation-duration:'+(9+i*1.7)+'s"/>').join('');
  const d=h('div',{class:'cl-smoke','aria-hidden':'true'});
  d.innerHTML='<svg viewBox="0 0 1400 620" preserveAspectRatio="xMidYMid slice">'+
   '<defs><linearGradient id="clSw" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".5" stop-color="#DDE2EA" stop-opacity=".55"/><stop offset="1" stop-color="#C9CFDA" stop-opacity="0"/></linearGradient>'+
   '<filter id="clSf" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves="3" seed="4"><animate attributeName="baseFrequency" dur="20s" values="0.006 0.022;0.009 0.017;0.006 0.022" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="5"/></filter>'+
   '<filter id="clSb"><feGaussianBlur stdDeviation="18"/></filter>'+
   '<linearGradient id="clPod" x1="0" x2="1"><stop offset="0" stop-color="#08090B"/><stop offset=".42" stop-color="#2E3138"/><stop offset=".52" stop-color="#6A6F7A"/><stop offset=".62" stop-color="#2A2D33"/><stop offset="1" stop-color="#0C0D10"/></linearGradient>'+
   '<linearGradient id="clTip" x1="0" x2="1"><stop offset="0" stop-color="#121317"/><stop offset=".5" stop-color="#555A64"/><stop offset="1" stop-color="#101114"/></linearGradient>'+
   '<radialGradient id="clLed"><stop offset="0" stop-color="#FF4A52"/><stop offset="1" stop-color="#B3121B" stop-opacity="0"/></radialGradient></defs>'+
   '<ellipse cx="1000" cy="200" rx="260" ry="120" fill="#C9CFDA" opacity=".07" filter="url(#clSb)"/>'+
   '<g class="cl-wisps" filter="url(#clSf)">'+W+'</g>'+
   '<g transform="translate(720 640) rotate(26)"><rect x="-40" y="-300" width="80" height="290" rx="26" fill="url(#clPod)"/><rect x="-26" y="-366" width="52" height="76" rx="16" fill="url(#clTip)"/><rect x="-12" y="-382" width="24" height="20" rx="7" fill="#0A0B0D"/><rect x="-35" y="-290" width="5" height="268" rx="2.5" fill="#fff" opacity=".1"/><circle cx="0" cy="-70" r="20" fill="url(#clLed)"><animate attributeName="opacity" dur="2.4s" values=".55;1;.55" repeatCount="indefinite"/></circle><circle cx="0" cy="-70" r="4.5" fill="#FF7A80"/></g>'+
   '</svg>';
  return d;
}
function cloudShop(C){
  const city=C.city.split(',')[0];
  const addrTxt=[C.addr,C.city].filter(Boolean).join(', ');
  const mapQ=encodeURIComponent([C.name,C.addr,C.city].filter(Boolean).join(', '));
  const G=groups(C.items,'In Store');
  const pics=C.own.concat((Array.isArray(C.x.extraPhotos)?C.x.extraPhotos:[]).filter(u=>typeof u==='string'&&/^https:\/\//.test(u)));
  const xc=Array.isArray(C.x.cats)?C.x.cats.filter(v=>typeof v==='string'&&v.trim()).slice(0,8):[];
  const cats=C.items.length?G.names:xc;
  const logo=C.logo||(typeof C.x.logoUrl==='string'&&/^https:\/\//.test(C.x.logoUrl)?C.x.logoUrl:'');
  const warn=h('div',{class:'cl-warn'},'WARNING: This product contains nicotine. Nicotine is an addictive chemical.');
  const head=h('header',{class:'cl-head'},h('div',{class:'cl-w cl-head-in'},
    h('div',{class:'cl-brand'},logo?h('img',{src:logo,alt:'',class:'cl-logo'}):null,h('span',{class:'cl-name'},C.name)),
    h('div',{class:'cl-head-ic'},C.tel?h('a',{href:C.tel,'aria-label':'Call'},clIco('phone')):null,C.maps?h('a',{href:C.maps,target:'_blank',rel:'noopener','aria-label':'Directions'},clIco('pin')):null)),
    h('nav',{class:'cl-w cl-cats'},jump('cl-shop','New In','on'),cats.slice(0,8).map(k=>jump('cl-shop',k)),jump('cl-visit','Hours'),jump('cl-visit','Location')));
  const smoke=!!C.x.heroSmoke;
  const hp=(typeof C.x.heroPhoto==='string'&&/^https:\/\//.test(C.x.heroPhoto))?C.x.heroPhoto:'';
  const hv=(typeof C.x.heroVideo==='string'&&/^https:\/\/assets\.mixkit\.co\/videos\/\d+\/\d+-720\.mp4$/.test(C.x.heroVideo))?C.x.heroVideo:'';
  const blow=!smoke&&(!!hv||(!!hp&&C.x.heroBlow!==false));
  const vidLayer=()=>{ const w=h('div',{class:'cl-blow','aria-hidden':'true'});
    const rate=+C.x.heroVideoRate||0.8, seg=+C.x.heroVideoSeg||7, xf=1.6;
    const mk=()=>{ const v=h('video',{class:'cl-vid',muted:'',playsinline:'',preload:'auto'}); v.muted=true; v.src=hv; v.playbackRate=rate; v.addEventListener('loadedmetadata',()=>{ v.playbackRate=rate; }); return v; };
    const A=mk(), B=mk(); B.classList.add('off'); w.append(A,B);
    let cur=A, nxt=B, busy=false;
    const tick=()=>{ if(!busy&&cur.currentTime>=seg-xf*rate){ busy=true; nxt.currentTime=0; nxt.playbackRate=rate; nxt.play().catch(()=>{}); nxt.classList.remove('off'); cur.classList.add('off'); const old=cur; setTimeout(()=>{ old.pause(); busy=false; },xf*1000+100); cur=nxt; nxt=old; } };
    [A,B].forEach(v=>v.addEventListener('timeupdate',()=>{ if(v===cur) tick(); }));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){ A.addEventListener('loadeddata',()=>{ A.currentTime=1.2; },{once:true}); }
    else { A.autoplay=true; A.play().catch(()=>{}); }
    return w; };
  const blowLayers=()=>{ const w=h('div',{class:'cl-blow','aria-hidden':'true'}); [0,1,2].forEach(i=>{ const l=h('div',{class:'cl-blow-l b'+i}); l.style.backgroundImage=cssUrl(hp); w.append(l); }); return w; };
  const hero=h('section',{class:'cl-w cl-hero-wrap'},bg(h('div',{class:'cl-hero'+(smoke?' smoke':'')+(blow?' blowing':'')},smoke?clSmoke():(blow?(hv?vidLayer():blowLayers()):null),h('div',{class:'cl-hero-c'},
    h('small',null,[C.cat||'Vape & Smoke Shop',city].filter(Boolean).join(' · ')),
    h('h1',null,C.tag||('Your local cloud shop in '+city)),
    h('div',{class:'cl-hero-btns'},C.maps?h('a',{class:'cl-btn white',href:C.maps,target:'_blank',rel:'noopener'},'Get Directions',clIco('arrow')):null,C.tel?h('a',{class:'cl-btn ghost',href:C.tel},'Call '+C.phoneTxt):null),
    C.today?h('p',{class:'cl-open'},clIco('clock'),'Open today '+C.today):null),logo?h('img',{src:logo,alt:C.name+' logo',class:'cl-hero-logo'}):null),(smoke||blow)?null:(hp||C.hero),(smoke||blow)?'linear-gradient(135deg,#050506 0%,#0B0C0E 100%)':'linear-gradient(90deg,rgba(10,10,12,.88) 0%,rgba(10,10,12,.55) 50%,rgba(10,10,12,.15) 100%)'));
  const perks=h('section',{class:'cl-w'},h('div',{class:'cl-perks'},[
    ['id','21+ only','Bring a valid ID'],['pin','Walk right in',addrTxt||('In '+city)],['clock','Hours today',C.today||'Call for hours'],['phone','Questions?',C.phoneTxt||'Stop in and ask']
  ].map(([i,t,d])=>{ const href=i==='pin'?C.maps:i==='phone'?C.tel:''; const a=href?{class:'cl-perk',href}:{class:'cl-perk'}; if(href&&i==='pin'){a.target='_blank';a.rel='noopener';} return h(href?'a':'div',a,h('span',{class:'cl-perk-i'},clIco(i)),h('div',null,h('b',null,t),h('span',null,d))); })));
  const tiles=pics.length>=2?h('section',{class:'cl-w cl-tiles'},[pics[1],pics[2]||pics[0]].map((u,i)=>bg(h('div',{class:'cl-tile rv'},h('div',null,h('b',null,i?'Stop in today':'Shop in store'),h('span',null,i?(C.today?'Open today '+C.today:'See our hours below'):'Friendly staff, real advice'),i?jump('cl-visit','Hours & Directions','cl-btn white sm'):jump('cl-shop','See What’s In','cl-btn white sm'))),u,'linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.75) 100%)'))):null;
  let shop=null;
  if(C.items.length){
    const row=h('div',{class:'cl-row'},C.items.slice(0,16).map(i=>h('div',{class:'cl-prod rv'},
      h('div',{class:'cl-prod-pic'},i.photo?h('img',{src:i.photo,alt:i.name}):h('span',null,(i.group||C.name).slice(0,18))),
      h('small',null,i.group||''),h('b',null,i.name),i.desc?h('p',null,short(i.desc,70)):null,i.price?h('span',{class:'cl-price'},i.price):null)));
    shop=h('section',{class:'cl-sec',id:'cl-shop'},h('div',{class:'cl-w'},h('h2',{class:'cl-h'},'Trending In Store'),row,
      h('p',{class:'cl-note'},'Stock changes often. Call ahead to check if your favorite is in.')));
  } else {
    shop=h('section',{class:'cl-sec',id:'cl-shop'},xc.length?h('div',{class:'cl-w'},h('h2',{class:'cl-h'},'What We Carry'),h('div',{class:'cl-carry'},xc.map((k,i)=>(()=>{ const cp=C.x.catPhotos&&typeof C.x.catPhotos==='object'?C.x.catPhotos[k]:''; const ok=typeof cp==='string'&&/^https:\/\//.test(cp); return h('div',{class:'cl-carry-c rv'+(ok?' pic':'')},ok?(()=>{ const el=bg(h('div',{class:'cl-carry-pic'}),cp); const ps=C.x.catPos&&C.x.catPos[k]; if(typeof ps==='string'&&/^[\d.]+% [\d.]+%( [\d.]+%)?$/.test(ps)){ const q=ps.split(' '); el.style.backgroundPosition=q[0]+' '+q[1]; if(q[2]) el.style.backgroundSize=q[2]; } return el; })():clCatIco(k),h('div',{class:'cl-carry-t'},h('b',null,k),h('small',null,'In store now'))); })()))):null,h('div',{class:'cl-w cl-empty'},h('h2',{class:'cl-h'},xc.length?'Ask What\u2019s In Stock':'Shop In Store'),
      h('p',null,'New products come in all the time. Stop in, or call and ask what is in stock today.'),C.tel?h('a',{class:'cl-btn red',href:C.tel},'Call '+C.phoneTxt):null));
  }
  const gal=pics.length>3?h('section',{class:'cl-sec cl-gal'},h('div',{class:'cl-w'},h('h2',{class:'cl-h'},'Inside the Shop'),
    h('div',{class:'cl-grid'},pics.slice(0,8).map((u,i)=>{ const b=bg(h('button',{type:'button',class:'cl-ph','aria-label':'Open photo '+(i+1)}),u); b.addEventListener('click',()=>gallery(pics,C.name,i)); return b; })))):null;
  const revs=C.reviews.length?h('section',{class:'cl-sec cl-revs'},h('div',{class:'cl-w'},h('h2',{class:'cl-h'},'What Customers Say'),
    h('div',{class:'cl-rev-grid'},C.reviews.slice(0,3).map(r=>h('figure',{class:'rv'},h('div',{class:'cl-stars'},'★★★★★'),h('blockquote',null,short(r.text,200)),h('figcaption',null,r.name)))),
    C.reviewsSource?h('p',{class:'cl-note'},C.reviewsSource):null)):null;
  const visit=h('section',{class:'cl-sec cl-visit',id:'cl-visit'},h('div',{class:'cl-w cl-visit-in'},
    h('div',null,h('h2',{class:'cl-h left'},'Visit '+C.name),addrTxt?h('p',{class:'cl-addr'},addrTxt):null,
      C.hasHours?h('div',{class:'cl-hrs'},osHours(C).map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v)))):null,
      h('div',{class:'cl-hero-btns'},C.maps?h('a',{class:'cl-btn red',href:C.maps,target:'_blank',rel:'noopener'},'Get Directions'):null,C.tel?h('a',{class:'cl-btn line',href:C.tel},'Call '+C.phoneTxt):null)),
    addrTxt?h('div',{class:'cl-map'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&output=embed',title:'Map to '+C.name,referrerpolicy:'no-referrer-when-downgrade'})):null));
  const foot=h('footer',{class:'cl-foot'},h('div',{class:'cl-w cl-foot-in'},
    h('div',null,h('span',{class:'cl-name light'},C.name),addrTxt?h('p',null,addrTxt):null,C.phoneTxt?h('p',null,h('a',{href:C.tel||null},C.phoneTxt)):null,socials(C)),
    h('div',null,h('b',null,'Shop'),cats.slice(0,6).map(k=>jump('cl-shop',k)),jump('cl-visit','Hours & Location')),
    h('div',{class:'cl-legal'},h('b',null,'21+ Only'),h('p',null,'You must be 21 or older to purchase. Valid ID required. Products may contain nicotine, an addictive chemical.'))),
    h('div',{class:'cl-w cl-copy'},'© '+new Date().getFullYear()+' '+C.name));
  return h('div',{class:'demo cl'},warn,head,hero,perks,tiles,shop,gal,revs,visit,foot);
}
/* ===================== SUNSHINE (family diner: rising sun, blue awning, big plates) ===================== */
const SN_IC={
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  egg:'<path d="M5 13c0-4 3-6 6-6 4 0 8 2 8 6s-3 6-7 6-7-2-7-6z"/><circle cx="12" cy="12.5" r="2.6" fill="currentColor" stroke="none"/>',
  cakes:'<ellipse cx="12" cy="8" rx="8" ry="2.6"/><path d="M4 8v2.6c0 1.4 3.6 2.6 8 2.6s8-1.2 8-2.6V8M4 11v2.6c0 1.4 3.6 2.6 8 2.6s8-1.2 8-2.6V11M4 14v2.6c0 1.4 3.6 2.6 8 2.6s8-1.2 8-2.6V14"/><path d="M11 6.6h2.4v1.4H11z" fill="currentColor"/>',
  cup:'<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-.8 1 .8 2-.1 3M12 3.5c-.8 1 .8 2-.1 3"/>',
  pan:'<circle cx="10" cy="13" r="6.5"/><path d="M16 10.5l6-3"/><circle cx="9" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none"/>',
  wrap:'<path d="M6 20l3-15c2-2 6-2 8 0l-3 15"/><path d="M8 13c2 1 5 1 7 0M9 9c1.6.8 4 .8 5.6 0"/>',
  gravy:'<path d="M3 13h18a9 6 0 0 1-18 0z"/><path d="M7 10c1-2 3-2 4 0M13 9c1-2 3-2 4 0"/>',
  plate:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  phone:'<path d="M5 4h3.5l1.5 4-2 1.3a10 10 0 0 0 4.7 4.7L14 12l4 1.5V17a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
};
function snIc(k,n,cls){ const s=h('span',{class:cls||'sn-ic','aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 24 24" width="'+(n||22)+'" height="'+(n||22)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(SN_IC[k]||SN_IC.plate)+'</svg>'; return s; }
/* illustrated plates for the guest favorite cards */
const SN_INK='#1B2A41';
const snPlate='<ellipse cx="130" cy="116" rx="110" ry="46" fill="#1B2A41" opacity=".12"/><ellipse cx="130" cy="108" rx="110" ry="46" fill="#fff" stroke="#1B2A41" stroke-width="3"/><ellipse cx="130" cy="108" rx="86" ry="34" fill="#EEF3F9"/>';
const snEgg=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+(s||1)+')"><path d="M-30 2 Q-34 -18 -12 -20 Q0 -30 16 -20 Q34 -16 30 2 Q26 18 4 16 Q-24 22 -30 2Z" fill="#fff" stroke="#1B2A41" stroke-width="3"/><circle cx="0" cy="-2" r="11" fill="#FFB020" stroke="#1B2A41" stroke-width="2.5"/><circle cx="-3" cy="-5" r="3" fill="#FFE7A3"/></g>';
const snSteam='<g class="sn-steam" fill="none" stroke="#9FB6D6" stroke-width="4" stroke-linecap="round"><path d="M110 40 q-8 -10 0 -20 q8 -10 0 -20"/><path d="M135 36 q-8 -10 0 -20 q8 -10 0 -20"/><path d="M160 40 q-8 -10 0 -20 q8 -10 0 -20"/></g>';
const SN_ART={
  omelet:snPlate+'<path d="M58 112 Q58 66 130 62 Q202 66 202 112 Q130 128 58 112Z" fill="#FFD54A" stroke="#1B2A41" stroke-width="3"/><g fill="#F2B632"><ellipse cx="100" cy="86" rx="10" ry="5"/><ellipse cx="150" cy="80" rx="8" ry="4"/><ellipse cx="170" cy="98" rx="9" ry="4"/></g><g fill="#A0522D" stroke="#1B2A41" stroke-width="2"><path d="M70 110 q8 10 20 6 l-4 -8z"/><path d="M98 116 q10 8 22 4 l-6 -8z"/><path d="M140 118 q12 4 22 -4 l-10 -4z"/><path d="M172 112 q10 0 16 -8 l-10 -2z"/></g><g fill="#5FA052"><circle cx="118" cy="74" r="2.5"/><circle cx="132" cy="88" r="2.5"/><circle cx="160" cy="88" r="2.5"/></g><ellipse cx="218" cy="62" rx="28" ry="12" fill="#fff" stroke="#1B2A41" stroke-width="3"/><path d="M190 62 q0 18 28 18 q28 0 28 -18" fill="#7FB3E8" stroke="#1B2A41" stroke-width="3"/><ellipse cx="218" cy="61" rx="22" ry="8" fill="#F7F7EE"/><g fill="#5FA052"><circle cx="210" cy="60" r="2"/><circle cx="222" cy="58" r="2"/><circle cx="226" cy="63" r="2"/></g>',
  hash:snPlate+'<path d="M64 112 Q70 68 130 64 Q190 68 196 112 Q130 128 64 112Z" fill="#C8743F" stroke="#1B2A41" stroke-width="3"/><g stroke="#1B2A41" stroke-width="2"><rect x="80" y="92" width="14" height="12" rx="3" fill="#8B3A1E"/><rect x="104" y="100" width="13" height="11" rx="3" fill="#E9A45E"/><rect x="160" y="96" width="14" height="12" rx="3" fill="#8B3A1E"/><rect x="176" y="86" width="12" height="11" rx="3" fill="#E9A45E"/><rect x="88" y="76" width="12" height="11" rx="3" fill="#E9A45E"/><rect x="146" y="106" width="12" height="10" rx="3" fill="#8B3A1E"/></g>'+snEgg(132,82,1.1)+'<g fill="#5FA052"><circle cx="112" cy="70" r="2.5"/><circle cx="160" cy="76" r="2.5"/></g>',
  gravy:snPlate+'<rect x="62" y="62" width="68" height="52" rx="18" fill="#E9A14B" stroke="#1B2A41" stroke-width="3"/><rect x="126" y="58" width="72" height="56" rx="18" fill="#E9A14B" stroke="#1B2A41" stroke-width="3"/><g transform="translate(130 80) scale(.7) translate(-130 -86)"><path d="M60 90 Q66 58 100 62 Q120 50 150 58 Q196 54 200 86 Q206 100 192 104 Q186 116 172 108 Q160 122 146 110 Q128 124 116 110 Q100 122 90 108 Q72 116 70 102 Q56 100 60 90Z" fill="#F4EEE2" stroke="#1B2A41" stroke-width="3"/><g fill="#A0522D"><circle cx="96" cy="80" r="4"/><circle cx="130" cy="74" r="5"/><circle cx="164" cy="82" r="4"/><circle cx="112" cy="96" r="3.5"/><circle cx="178" cy="94" r="3.5"/></g><g fill="#55606F"><circle cx="104" cy="70" r="1.6"/><circle cx="146" cy="70" r="1.6"/><circle cx="122" cy="88" r="1.6"/><circle cx="154" cy="96" r="1.6"/><circle cx="84" cy="92" r="1.6"/><circle cx="186" cy="80" r="1.6"/></g></g><g fill="#F6C46A"><rect x="76" y="70" width="18" height="6" rx="3"/><rect x="170" y="66" width="16" height="6" rx="3"/></g>',
  cakes:snPlate+'<ellipse cx="130" cy="104" rx="70" ry="18" fill="#D98E3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="130" cy="92" rx="70" ry="18" fill="#D98E3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="130" cy="80" rx="70" ry="18" fill="#D98E3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="130" cy="76" rx="66" ry="15" fill="#F6C46A"/><path d="M84 78 Q100 70 130 70 Q170 70 178 80 Q176 92 168 96 Q164 86 156 86 Q150 100 142 88 Q130 84 112 88 Q104 98 98 86 Q90 86 84 78Z" fill="#9A4A12" opacity=".85"/><rect x="118" y="60" width="22" height="14" rx="3" fill="#FFF1A8" stroke="#1B2A41" stroke-width="2.5" transform="rotate(-8 129 67)"/><g stroke="#1B2A41" stroke-width="2"><rect x="92" y="66" width="12" height="10" rx="3" fill="#F7DFA6"/><rect x="152" y="64" width="12" height="10" rx="3" fill="#F7DFA6"/><rect x="164" y="74" width="11" height="9" rx="3" fill="#F7DFA6"/></g><g fill="#D9443B"><rect x="92" y="66" width="12" height="3" rx="1.5"/><rect x="152" y="64" width="12" height="3" rx="1.5"/><rect x="164" y="74" width="11" height="3" rx="1.5"/></g>',
  two:snPlate+snEgg(88,94,.95)+snEgg(122,78,.95)+'<ellipse cx="170" cy="86" rx="28" ry="12" fill="#D98E3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="170" cy="83" rx="26" ry="10" fill="#F6C46A"/><ellipse cx="186" cy="104" rx="28" ry="12" fill="#D98E3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="186" cy="101" rx="26" ry="10" fill="#F6C46A"/><g fill="none" stroke-linecap="round"><path d="M80 120 q12 -8 24 0 t24 0 t20 0" stroke="#1B2A41" stroke-width="12"/><path d="M80 120 q12 -8 24 0 t24 0 t20 0" stroke="#C6452E" stroke-width="8"/><path d="M80 120 q12 -8 24 0 t24 0 t20 0" stroke="#F3A08C" stroke-width="2"/><path d="M86 132 q12 -8 24 0 t24 0 t20 0" stroke="#1B2A41" stroke-width="12"/><path d="M86 132 q12 -8 24 0 t24 0 t20 0" stroke="#C6452E" stroke-width="8"/><path d="M86 132 q12 -8 24 0 t24 0 t20 0" stroke="#F3A08C" stroke-width="2"/></g>',
  skillet:'<ellipse cx="124" cy="116" rx="104" ry="44" fill="#1B2A41" opacity=".12"/><rect x="206" y="94" width="50" height="14" rx="7" fill="#2B2F3A" stroke="#1B2A41" stroke-width="3" transform="rotate(-10 206 101)"/><ellipse cx="122" cy="106" rx="98" ry="44" fill="#2B2F3A" stroke="#1B2A41" stroke-width="3"/><ellipse cx="122" cy="102" rx="84" ry="35" fill="#40454F"/><g stroke="#1B2A41" stroke-width="2"><rect x="56" y="94" width="14" height="12" rx="3" fill="#F0B65A"/><rect x="74" y="80" width="14" height="12" rx="3" fill="#F0B65A"/><rect x="160" y="88" width="14" height="12" rx="3" fill="#F0B65A"/><rect x="176" y="104" width="13" height="11" rx="3" fill="#F0B65A"/><rect x="92" y="110" width="12" height="10" rx="3" fill="#F0B65A"/><rect x="66" y="108" width="10" height="9" rx="2" fill="#4CAF50"/><rect x="150" y="110" width="10" height="9" rx="2" fill="#E5533D"/><rect x="170" y="80" width="10" height="9" rx="2" fill="#4CAF50"/><rect x="84" y="98" width="9" height="8" rx="2" fill="#E5533D"/><circle cx="146" cy="78" r="6" fill="#A0522D"/><circle cx="188" cy="94" r="5" fill="#A0522D"/><circle cx="108" cy="80" r="5" fill="#A0522D"/></g><path d="M86 86 Q100 74 126 80 Q150 74 166 90 Q160 108 140 112 Q120 120 100 110 Q84 104 86 86Z" fill="#FFC93C" opacity=".9"/>'+snEgg(124,94,1)
};
function snArtKey(f){ const n=String(f.n||''); return f.a||(/gyro|omelet/i.test(n)?'omelet':/2x2/i.test(n)?'two':/hash/i.test(n)?'hash':/gravy|biscuit/i.test(n)?'gravy':/pancake|cake/i.test(n)?'cakes':/skillet/i.test(n)?'skillet':''); }
function snArt(f){ const k=snArtKey(f)||(/gyro|omelet/i.test(f.n)?'omelet':/2x2/i.test(f.n)?'two':/hash/i.test(f.n)?'hash':/gravy|biscuit/i.test(f.n)?'gravy':/pancake|cake/i.test(f.n)?'cakes':/skillet/i.test(f.n)?'skillet':'');
  if(!SN_ART[k]) return null; const d=h('div',{class:'sn-art-svg','aria-hidden':'true'}); d.innerHTML='<svg viewBox="0 -24 260 184">'+snSteam+SN_ART[k]+'</svg>'; return d; }
/* the curved corner building at 4th and Central, with the blue awning and a rising sun */
function snBuilding(name){
  const d=h('div',{class:'sn-art','aria-hidden':'true'});
  const word=String(name||'Sunshine').split(/\s+/)[0].toUpperCase().slice(0,10).replace(/[^A-Z]/g,'');
  let rays=''; for(let i=0;i<16;i++){ rays+='<rect x="417" y="-12" width="6" height="30" rx="3" transform="rotate('+(i*22.5)+' 420 74)"/>'; }
  let scal=''; for(let i=0;i<14;i++){ const x=60+i*30; scal+='<path d="M'+x+' 262 q15 16 30 0" fill="'+(i%2?'#1F5FAF':'#FFFFFF')+'" stroke="#174A8A" stroke-width="2"/>'; }
  let win=''; [[92,120],[162,120],[300,120],[370,120]].forEach(([x,y])=>{ win+='<rect x="'+x+'" y="'+y+'" width="52" height="64" rx="4" fill="#BFE0FF" stroke="#174A8A" stroke-width="3"/><path d="M'+(x+26)+' '+y+'v64M'+x+' '+(y+32)+'h52" stroke="#174A8A" stroke-width="2"/>'; });
  d.innerHTML='<svg viewBox="0 0 520 440"><defs><radialGradient id="snSky" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".55" stop-color="#FFE08A"/><stop offset="1" stop-color="#FFC24A"/></radialGradient></defs>'+
   '<rect x="0" y="0" width="520" height="440" rx="18" fill="url(#snSky)"/>'+
   '<g class="sn-rays" fill="#FFB020" opacity=".55">'+rays+'</g>'+
   '<circle class="sn-sun" cx="420" cy="74" r="52" fill="#FFB020"/><circle class="sn-sun" cx="420" cy="74" r="40" fill="#FFD45C"/><g fill="#FFFFFF" opacity=".9"><ellipse cx="110" cy="52" rx="38" ry="14"/><ellipse cx="138" cy="44" rx="24" ry="14"/><ellipse cx="230" cy="34" rx="28" ry="10"/></g>'+
   '<path d="M40 330 L40 96 Q260 52 480 96 L480 330 Z" fill="#F7F9FC" stroke="#174A8A" stroke-width="4"/>'+
   '<path d="M40 210 Q260 172 480 210" fill="none" stroke="#D8E3F2" stroke-width="3"/>'+win+
   '<rect x="122" y="70" width="276" height="44" rx="8" fill="#1F5FAF"/><text x="260" y="101" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif" font-weight="800" font-size="26" letter-spacing="5" fill="#FFFFFF">'+word+'</text>'+
   '<path d="M50 238 Q260 200 470 238 L486 262 Q260 222 34 262 Z" fill="#1F5FAF" stroke="#174A8A" stroke-width="2"/>'+scal+
   '<rect x="226" y="276" width="70" height="54" rx="4" fill="#174A8A"/><rect x="236" y="284" width="22" height="40" rx="2" fill="#BFE0FF"/><rect x="264" y="284" width="22" height="40" rx="2" fill="#BFE0FF"/>'+
   '<rect x="78" y="284" width="110" height="40" rx="4" fill="#BFE0FF" stroke="#174A8A" stroke-width="3"/><rect x="334" y="284" width="110" height="40" rx="4" fill="#BFE0FF" stroke="#174A8A" stroke-width="3"/>'+
   '<text x="133" y="310" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif" font-weight="700" font-size="13" fill="#174A8A">OPEN 6AM</text>'+
   '<rect x="0" y="330" width="520" height="110" fill="#9DB4CF"/><rect x="0" y="330" width="520" height="14" fill="#C8D6E6"/>'+
   '<path d="M0 392h520" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="26 22"/>'+
   '<g class="sn-steam" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"><path d="M455 300c-6-8 6-12 0-20"/><path d="M468 302c-6-8 6-12 0-20"/></g>'+
   '<rect x="440" y="306" width="40" height="30" rx="6" fill="#FFFFFF" stroke="#174A8A" stroke-width="3"/><path d="M480 314h6a6 6 0 0 1 0 12h-6" fill="none" stroke="#174A8A" stroke-width="3"/>'+
   '</svg>';
  return d;
}
function snParse(t){ const m=String(t||'').toLowerCase().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[-to]+\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/); if(!m) return null; const f=(H,M,ap)=>((+H%12)+(ap==='pm'?12:0))*60+(+M||0); return [f(m[1],m[2],m[3]),f(m[4],m[5],m[6])]; }
function snStatus(C){ const now=new Date(), d=todayIx(), mins=now.getHours()*60+now.getMinutes(); const r=snParse(C.hours[d]); const nice=t=>String(t||'').replace(/:00/g,'');
  if(r&&mins>=r[0]&&mins<r[1]) return {open:true,t:'Open now until '+nice(String(C.hours[d]).split(/-|to/)[1]||'').trim()};
  if(r&&mins<r[0]) return {open:false,t:'Opens today at '+nice(String(C.hours[d]).split(/-|to/)[0]).trim()};
  for(let i=1;i<=7;i++){ const k=(d+i)%7, q=snParse(C.hours[k]); if(q) return {open:false,t:'Opens '+(i===1?'tomorrow':DAYS[k])+' at '+nice(String(C.hours[k]).split(/-|to/)[0]).trim()}; }
  return null; }
function sunshine(C){
  const name=C.name||'Sunshine Family Restaurant';
  const A=k=>Array.isArray(C.x[k])?C.x[k]:[], S=v=>typeof v==='string'?v:'';
  const favs=A('favs').filter(f=>f&&S(f.n)).slice(0,6);
  const favNames=favs.map(f=>S(f.n).toLowerCase());
  const deals=A('deals').filter(f=>f&&S(f.t)).slice(0,3);
  const story=A('story').filter(f=>f&&S(f.y)&&S(f.t)).slice(0,10);
  const revs=A('rev').filter(r=>r&&S(r.t)&&S(r.n)).slice(0,6);
  const notes=A('notes').filter(n=>typeof n==='string').slice(0,8);
  const rating=C.x.rating&&typeof C.x.rating==='object'?C.x.rating:null;
  const order=okUrl(C.x.orderUrl);
  const st=snStatus(C);
  const call=(cls,label)=>C.tel?h('a',{class:'sn-btn '+cls,href:C.tel},snIc('phone',18,'sn-bi'),label||'Call '+C.phoneTxt):null;
  const orderBtn=(cls,label)=>order?h('a',{class:'sn-btn '+cls,href:order,target:'_blank',rel:'noopener'},snIc('bag',18,'sn-bi'),label||'Order for delivery'):null;
  const links=[['s-menu','Menu'],favs.length?['s-favs','Favorites']:null,A('rev').length?['s-reviews','Reviews']:null,A('story').length?['s-story','Our story']:null,['s-visit','Visit']].filter(Boolean);


  /* --- big text toggle (remembered per browser) --- */
  let big=false; try{ big=localStorage.getItem('sn-big')==='1'; }catch(e){}
  const bigBtn=h('button',{type:'button',class:'sn-big',title:'Make the text bigger or smaller','aria-pressed':big?'true':'false',onclick:()=>{ big=!big; root0.classList.toggle('big',big); bigBtn.setAttribute('aria-pressed',big?'true':'false'); bigBtn.lastChild.textContent=big?'Normal text':'Larger text'; try{ localStorage.setItem('sn-big',big?'1':'0'); }catch(e){} }},h('b',null,'Aa'),h('span',null,big?'Normal text':'Larger text'));

  /* --- what should I order? --- */
  const byArt=k=>favs.find(f=>snArtKey(f)===k);
  const PICKS={'sweet-light':['cakes'],'sweet-hungry':['cakes','two'],'sweet-starving':['two','cakes'],
    'savory-light':['gravy','omelet'],'savory-hungry':['omelet','hash','gravy'],'savory-starving':['skillet','hash'],
    'both-light':['deal0','cakes'],'both-hungry':['deal0','two'],'both-starving':['two','skillet']};
  let pT='',pH='',pN=0;
  const pRes=h('div',{class:'sn-pk-res','aria-live':'polite'});
  const pickOpts=(arr,cur,set)=>h('div',{class:'sn-pk-o'},arr.map(([v,l,ic])=>{ const b=h('button',{type:'button','aria-pressed':'false',onclick:()=>{ b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false')); set(v); pN=0; showPick(); }},snIc(ic,26),h('span',null,l)); return b; }));
  const showPick=()=>{ if(!pT||!pH){ pRes.replaceChildren(h('div',{class:'sn-pk-wait'},snIc('plate',40),h('p',null,'Pick both and we will find your plate.'))); return; }
    const list=(PICKS[pT+'-'+pH]||[]).map(k=>{ if(k==='deal0'&&deals[0]) return {n:S(deals[0].t),d:S(deals[0].d),p:S(deals[0].p),a:'two'}; const f=byArt(k); return f?{n:S(f.n),d:S(f.d),a:k}:null; }).filter(Boolean);
    if(!list.length){ pRes.replaceChildren(h('p',null,'Ask your server, they know the menu best.')); return; }
    const it=list[pN%list.length]; const art=snArt({n:it.n,a:it.a});
    pRes.replaceChildren(h('div',{class:'sn-pk-card'},art?h('div',{class:'sn-pk-art'},art):null,h('div',null,h('small',null,'You should try'),h('h3',null,it.n,it.p?h('span',{class:'sn-pk-p'},it.p):null),h('p',null,it.d),
      h('div',{class:'sn-cta'},list.length>1?h('button',{type:'button',class:'sn-btn line sm',onclick:()=>{ pN++; showPick(); }},'Something else'):null,h('button',{type:'button',class:'sn-btn sun sm',onclick:()=>scrollTo('s-menu')},'See the menu'))))); };
  showPick();
  const pickSec=favs.length?h('section',{class:'sn-sec sn-pick',id:'s-pick'},h('div',{class:'sn-wrap'},h('div',{class:'sn-pk rv'},
    h('div',{class:'sn-pk-q'},h('span',{class:'sn-kick'},'Can\u2019t decide?'),h('h2',null,'What should I order?'),h('p',{class:'sn-pk-sub'},'Two quick taps and we will point you to a plate guests love.'),
      h('b',{class:'sn-pk-l'},'1. What are you in the mood for?'),pickOpts([['sweet','Sweet','cakes'],['savory','Savory','egg'],['both','A bit of both','plate']],pT,v=>pT=v),
      h('b',{class:'sn-pk-l'},'2. How hungry are you?'),pickOpts([['light','A little','cup'],['hungry','Pretty hungry','pan'],['starving','Starving','star']],pH,v=>pH=v)),
    h('div',null,pRes)))):null;

  /* --- chalkboard --- */
  const now=new Date(), dayName=DAYS[todayIx()];
  const tPick=favs.length?favs[(now.getDate()+todayIx())%favs.length]:null;
  const chalkLines=(S(C.x.today)?S(C.x.today).split('|'):[tPick?'Today’s pick: '+S(tPick.n):'',deals[0]?S(deals[0].t)+' '+S(deals[0].p):'','Hot coffee from 6am']).map(t=>t.trim()).filter(Boolean).slice(0,5);
  const chalk=h('div',{class:'sn-chalk rv'},h('div',{class:'sn-chalk-in'},h('small',null,'Today at '+name.split(/\s+/)[0]),h('h3',null,dayName+', '+now.toLocaleDateString('en-US',{month:'long',day:'numeric'})),
    h('ul',null,chalkLines.map(t=>h('li',null,t))),h('span',{class:'sn-chalk-sun'},snIc('sun',30))));

  /* --- then and now --- */
  const nowImg=okUrl(C.x.heroImg);
  let tnBox=null;
  const TH=C.x.then&&typeof C.x.then==='object'?C.x.then:{}; const thN=S(TH.n)||S(C.x.thenName), thL=S(TH.l)||S(C.x.thenLabel), thT=S(TH.t)||S(C.x.thenText);
  if(nowImg&&thN){
    const then=snBuilding(thN); then.classList.add('sn-tn-then'); then.innerHTML=then.innerHTML.replace('OPEN 6AM',S(C.x.thenSign)||'EST. 1942').replace('<svg viewBox="0 0 520 440">','<svg viewBox="0 30 520 390" preserveAspectRatio="xMidYMid slice">');
    const wrap=h('div',{class:'sn-tn-box',style:'--p:62%'},h('img',{src:nowImg,alt:'Today'}),then,h('span',{class:'sn-tn-bar'},h('i',null,'‹ ›')),
      h('span',{class:'sn-tn-tag l'},thL||'Then'),h('span',{class:'sn-tn-tag r'},'Today'));
    const rng=h('input',{type:'range',min:'0',max:'100',value:'62','aria-label':'Slide between then and now',oninput:e=>wrap.style.setProperty('--p',e.target.value+'%')});
    wrap.append(rng);
    tnBox=wrap;
  }

  /* --- meet the family --- */
  const fam=A('fam').filter(f=>f&&S(f.n)).slice(0,3);
  const famRow=fam.length?h('div',{class:'sn-fam2'},fam.map((f,i)=>h('div',{class:'sn-fm2'},h('div',{class:'sn-fm-av c'+i},okUrl(f.img)?h('img',{src:okUrl(f.img),alt:S(f.n)}):h('span',null,S(f.ini)||S(f.n).slice(0,1))),
    h('div',null,h('small',null,S(f.r)),h('b',null,S(f.n)),h('p',null,S(f.d)))))):null;

  /* --- groups heads-up --- */
  const gIn=(lab,el)=>h('label',{class:'sn-f'},h('span',null,lab),el);
  const gName=h('input',{type:'text',autocomplete:'name',required:'required'}), gPhone=h('input',{type:'tel',autocomplete:'tel',required:'required'});
  const gSize=h('select',{required:'required'},h('option',{value:''},'Choose'),['6 to 9','10 to 14','15 to 24','25 or more'].map(v=>h('option',{value:v},v)));
  const gDay=h('input',{type:'date',required:'required'}), gTime=h('select',null,['6:00am','7:00am','8:00am','9:00am','10:00am','11:00am','12:00pm','1:00pm'].map(v=>h('option',{value:v},v)));
  const gNote=h('textarea',{rows:'3',placeholder:'Birthday, team breakfast, after church, high chairs needed...'});
  const gErr=h('p',{class:'sn-f-err','aria-live':'polite'}), gDone=h('div',{class:'sn-f-done',hidden:'hidden'});
  const gForm=h('form',{class:'sn-form',novalidate:'novalidate',onsubmit:e=>{ e.preventDefault(); const bad=[gName,gPhone,gSize,gDay].find(x=>!String(x.value).trim()); if(bad){ gErr.textContent='Please fill in your name, phone, group size and day.'; bad.focus(); return; }
      gErr.textContent=''; gDone.replaceChildren(snIc('heart',30),h('h3',null,'Thanks, '+gName.value.trim().split(/\s+/)[0]+'!'),h('p',null,'Your group of '+gSize.value+' on '+new Date(gDay.value+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+' around '+gTime.value+' is on its way to the kitchen.'),h('small',null,'Demo preview: on the live site this note goes straight to the restaurant.')); gForm.hidden=true; gDone.hidden=false; }},
    h('div',{class:'sn-f-g'},gIn('Your name',gName),gIn('Phone',gPhone),gIn('Group size',gSize),gIn('Day',gDay),gIn('About what time?',gTime)),gIn('Anything we should know?',gNote),gErr,h('button',{type:'submit',class:'sn-btn sun'},'Send the heads-up'));
  const grpBox=h('details',{class:'sn-grp2'},h('summary',null,snIc('star',20),h('span',null,h('b',null,'Coming with a group of 6 or more?'),h('small',null,'Teams, birthdays, reunions and church groups. Give us a heads-up.')),h('i',{class:'sn-grp-plus','aria-hidden':'true'},'+')),
    h('div',{class:'sn-grp-in'},gForm,gDone));

  /* --- map: the downtown location only --- */
  const locs=[{n:S(C.x.mainLabel)||'Downtown',t:name,a:[C.addr,C.city].filter(Boolean).join(', '),h:C.daysOpen===7&&C.hours.every(x=>x===C.hours[0])?'Every day, '+C.hours[0]:'',p:C.phoneTxt,tel:C.tel,extra:S(C.x.corner)}];
  const mapFrame=h('iframe',{title:'Map',referrerpolicy:'no-referrer-when-downgrade'});
  const mapInfo=h('div',{class:'sn-map-info'}), mapTabs=h('div',{class:'sn-map-tabs',role:'tablist'});
  const showLoc=i=>{ const L=locs[i]; mapTabs.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-selected',j===i?'true':'false'));
    mapFrame.src='https://www.google.com/maps?q='+encodeURIComponent(L.t+', '+L.a)+'&output=embed';
    mapInfo.replaceChildren(...[h('h3',null,L.t),h('p',null,snIc('pin',18),L.a),L.extra?h('p',{class:'sn-note'},L.extra):null,L.h?h('p',null,snIc('clock',18),L.h):null,L.p?h('p',null,snIc('phone',18),h('a',{href:L.tel},L.p)):null,
      h('a',{class:'sn-btn blue sm',href:'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(L.t+', '+L.a),target:'_blank',rel:'noopener'},snIc('pin',16,'sn-bi'),'Directions')].filter(Boolean)); };
  locs.forEach((L,i)=>mapTabs.append(h('button',{type:'button',role:'tab',onclick:()=>showLoc(i)},L.n)));
  showLoc(0);
  const mapBox=h('div',{class:'sn-map rv'},h('div',{class:'sn-map-side'},locs.length>1?h('small',{class:'sn-map-k'},'Two locations, one warm welcome'):null,locs.length>1?mapTabs:null,mapInfo),h('div',{class:'sn-map-f'},mapFrame));

  const top=h('div',{class:'sn-top'},h('div',{class:'sn-wrap sn-top-in'},
    st?h('span',{class:'sn-live '+(st.open?'on':'')},h('i'),st.t):h('span',null,''),
    h('span',{class:'sn-top-r'},C.daysOpen===7?'Open 7 days a week':'',C.addr?h('span',null,C.addr+', '+C.city):null),bigBtn));
  const nav=h('header',{class:'sn-nav'},h('div',{class:'sn-wrap sn-nav-in'},
    h('a',{class:'sn-brand',href:'#',onclick:e=>{e.preventDefault();scrollTo('s-top');}},snIc('sun',34,'sn-logo'),h('span',null,h('b',null,name.split(/\s+/)[0]),h('small',null,name.split(/\s+/).slice(1).join(' ')))),
    h('nav',{class:'sn-links'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))),
    call('sun sm','Call us')),
    h('nav',{class:'sn-mlinks','aria-label':'Sections'},links.map(([id,l])=>h('button',{type:'button',onclick:()=>scrollTo(id)},l))));

  const hero=h('section',{class:'sn-hero',id:'s-top'},h('div',{class:'sn-burst','aria-hidden':'true'}),h('div',{class:'sn-wrap sn-hero-g'},
    h('div',{class:'sn-hero-t'},
      h('span',{class:'sn-kick'},S(C.x.kicker)||(C.cat||'Family restaurant')+' · '+(C.city||'')),
      h('h1',null,...String(S(C.x.headline)||'Good morning, '+(String(C.city).split(',')[0]||'neighbor')+'.').split('|').map((t,i)=>i?[h('br'),h('em',null,t)]:t)),
      h('p',{class:'sn-lead'},C.tag||''),
      h('div',{class:'sn-cta'},h('button',{type:'button',class:'sn-btn ink',onclick:()=>scrollTo('s-pick')},snIc('plate',18,'sn-bi'),'See the menu'),call('blue'),orderBtn('white'))),
    h('div',{class:'sn-hero-v'},
      okUrl(C.x.heroImg)?h('figure',{class:'sn-photo'},h('img',{src:okUrl(C.x.heroImg),alt:name,loading:'eager'})):snBuilding(name),
      S(C.x.since)?h('span',{class:'sn-sticker'},snIc('sun',30,'sn-sk-ic'),h('b',null,S(C.x.since)),h('small',null,'Family owned')):null,
      rating?h('span',{class:'sn-rbadge'},h('span',{class:'sn-stars'},[0,1,2,3,4].map(()=>snIc('star',14,'sn-st'))),h('b',null,String(rating.v||'')+' on Google'),h('small',null,Number(rating.n||0).toLocaleString('en-US')+' reviews')):null,
      h('span',{class:'sn-hbadge'},snIc('cup',20),h('b',null,'Coffee on at 6am'),h('small',null,C.daysOpen===7?'Every day of the week':'')))));

  const marquee=favs.length?h('div',{class:'sn-marq','aria-hidden':'true'},h('div',{class:'sn-marq-in'},[0,1].map(()=>favs.map(f=>h('span',null,snIc('sun',16,'sn-mi'),S(f.n)))))):null;

  const favSec=favs.length?h('section',{class:'sn-sec sn-favsec',id:'s-favs'},h('div',{class:'sn-wrap'},
    h('div',{class:'sn-head rv'},h('span',{class:'sn-kick'},'Guest favorites'),h('h2',null,S(C.x.favTitle)||'What everybody orders'),h('p',null,S(C.x.favSub)||'The plates guests talk about most in their reviews.')),
    h('div',{class:'sn-favs'},favs.map((f,i)=>{ const pic=snArt({n:S(f.n),a:S(f.a)});
      return h('article',{class:'sn-fav rv'+(pic?' has-art':'')},
        pic?h('div',{class:'sn-fav-art c'+(i%3)},h('span',{class:'sn-fav-no'},String(i+1).padStart(2,'0')),pic):h('div',{class:'sn-fav-ic c'+(i%3)},snIc(S(f.i)||'plate',34)),
        h('div',{class:'sn-fav-b'},h('h3',null,S(f.n)),h('p',null,S(f.d)),S(f.q)?h('blockquote',null,'“'+S(f.q)+'”'):null)); })))):null;

  const specials=h('div',{class:'sn-spec'},chalk,deals.map((dl,i)=>h('div',{class:'sn-deal rv d'+i},h('small',null,S(dl.k)||'Special'),h('h3',null,S(dl.t)),h('p',null,S(dl.d)),S(dl.p)?h('b',{class:'sn-deal-p'},S(dl.p)):null)));

  /* menu with tabs */
  const G=groups(C.items,'Menu');
  const panes=h('div',{class:'sn-panes'});
  const tabs=h('div',{class:'sn-tabs',role:'tablist'});
  const showTab=k=>{ tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===k?'true':'false'));
    panes.replaceChildren(h('ul',{class:'sn-menu'},G.map[k].map(it=>{ const fav=favNames.some(n=>n&&it.name.toLowerCase().indexOf(n)>=0);
      return h('li',{class:fav?'sn-fv':null},h('div',{class:'sn-mi-t'},h('b',null,it.name),fav?h('span',{class:'sn-badge'},snIc('heart',12,'sn-bh'),'Guest favorite'):null,h('i',{class:'sn-dots'}),it.price?h('span',{class:'sn-price'},it.price):null),it.desc?h('p',null,it.desc):null); }))); };
  G.names.forEach(k=>tabs.append(h('button',{type:'button',role:'tab','data-k':k,onclick:()=>showTab(k)},k)));
  if(G.names.length) showTab(G.names[0]);
  const menuSec=h('section',{class:'sn-sec sky sn-wv',id:'s-menu'},h('div',{class:'sn-wrap'},
    h('div',{class:'sn-head rv'},h('span',{class:'sn-kick'},'The menu'),h('h2',null,S(C.x.menuTitle)||'Breakfast and lunch, every day'),h('p',null,S(C.x.menuSub)||'Home-style cooking and big portions.')),
    specials,
    h('div',{class:'sn-menu-box rv'},tabs,panes),
    h('div',{class:'sn-menu-foot'},S(C.x.menuNote)?h('p',{class:'sn-note'},S(C.x.menuNote)):null,h('div',{class:'sn-cta'},call('blue','Call ahead for takeout'),orderBtn('line')))));

  const gal=A('gallery').filter(g=>typeof g==='string').map(g=>{const [u,c]=g.split('|');return {u:okUrl((u||'').trim()),c:(c||'').trim()};}).filter(g=>g.u).slice(0,8);

  const storySec=story.length?h('section',{class:'sn-sec',id:'s-story'},h('div',{class:'sn-wrap'},
    h('div',{class:'sn-story'},
      h('div',{class:'sn-story-t rv'},h('span',{class:'sn-kick'},'Our story'),h('h2',null,S(C.x.storyTitle)||'A corner with a story'),h('p',{class:'sn-story-p'},S(C.x.storyText)||C.about),thT?h('p',{class:'sn-story-p'},thT):null,famRow),
      tnBox?h('div',{class:'sn-story-v rv'},tnBox,h('p',{class:'sn-note'},'Slide to compare. The \u201cthen\u201d side is an illustration.')):null),
    h('ol',{class:'sn-tl rv'},story.map(e=>h('li',{class:S(e.hi)?'hi':null},h('b',null,S(e.y)),h('span',null,S(e.t))))))):null;

  const mos=[]; const nI=Math.max(gal.length,revs.length);
  for(let i=0;i<nI;i++){ if(gal[i]) mos.push(h('figure',{class:'sn-mo-ph rv'},h('img',{src:gal[i].u,alt:gal[i].c||name}),gal[i].c?h('figcaption',null,gal[i].c):null));
    const r=revs[i]; if(r) mos.push(h('figure',{class:'sn-mo-rv rv c'+(i%3)},h('span',{class:'sn-stars'},[0,1,2,3,4].map(()=>snIc('star',15,'sn-st'))),h('blockquote',null,'\u201c'+S(r.t)+'\u201d'),h('figcaption',null,S(r.n),S(r.s)?h('small',null,' on '+S(r.s)):null))); }
  const revSec=mos.length?h('section',{class:'sn-sec sun sn-wv',id:'s-reviews'},h('div',{class:'sn-wrap'},
    h('div',{class:'sn-head rv'},h('span',{class:'sn-kick'},'Photos and reviews'),h('h2',null,S(C.x.revTitle)||'Neighbors love it here'),rating?h('p',null,String(rating.v)+' stars from '+Number(rating.n).toLocaleString('en-US')+' '+(S(rating.src)||'reviews')+'. Big plates, hot coffee and a room full of neighbors.'):null),
    h('div',{class:'sn-mosaic'},mos))):null;


  const hoursList=h('ul',{class:'sn-hours'},DAYS.map((d,i)=>h('li',{class:i===todayIx()?'today':null},h('span',null,d),h('b',null,C.hours[i]||'Closed'))));
  const visit=h('section',{class:'sn-sec sky sn-wv',id:'s-visit'},h('div',{class:'sn-wrap sn-visit'},
    h('div',{class:'rv'},h('span',{class:'sn-kick'},'Come on in'),h('h2',null,'Visit us'),
      h('ul',{class:'sn-contact'},
        C.addr?h('li',null,snIc('pin',22),h('div',null,h('small',null,'Address'),h('a',{href:C.maps,target:'_blank',rel:'noopener'},C.addr+', '+C.city),S(C.x.corner)?h('span',null,S(C.x.corner)):null)):null,
        C.tel?h('li',null,snIc('phone',22),h('div',null,h('small',null,'Phone'),h('a',{href:C.tel},C.phoneTxt))):null,
        order?h('li',null,snIc('bag',22),h('div',null,h('small',null,'Delivery'),h('a',{href:order,target:'_blank',rel:'noopener'},S(C.x.orderLabel)||'Order online'))):null),
      h('div',{class:'sn-cta'},C.maps?h('a',{class:'sn-btn blue',href:C.maps,target:'_blank',rel:'noopener'},snIc('pin',18,'sn-bi'),'Get directions'):null,call('line')),
      notes.length?h('div',{class:'sn-gk'},h('b',null,S(C.x.notesTitle)||'Good to know'),h('ul',{class:'sn-notes2'},notes.map((n,i)=>h('li',null,snIc(['plate','heart','clock','sun','egg','cup','pin','star'][i%8],18),n)))):null),
    h('div',{class:'sn-hours-card rv'},h('h3',null,snIc('clock',22),'Hours'),hoursList,st?h('p',{class:'sn-live '+(st.open?'on':'')},h('i'),st.t):null),
    grpBox,
    mapBox));

  const foot=h('footer',{class:'sn-foot'},h('div',{class:'sn-wrap sn-foot-in'},
    h('div',null,h('div',{class:'sn-brand'},snIc('sun',30,'sn-logo'),h('span',null,h('b',null,name.split(/\s+/)[0]),h('small',null,name.split(/\s+/).slice(1).join(' ')))),h('p',null,S(C.x.footLine)||'')),
    h('div',null,h('b',null,'Hours'),h('p',null,C.daysOpen===7&&C.hours.every(x=>x===C.hours[0])?'Every day, '+C.hours[0]:DAYS.map((d,i)=>d.slice(0,3)+' '+(C.hours[i]||'Closed')).join(' · '))),
    h('div',null,h('b',null,'Find us'),h('p',null,[C.addr,C.city].filter(Boolean).join(', ')),C.tel?h('a',{href:C.tel},C.phoneTxt):null)));

  const chk=()=>h('div',{class:'sn-chk','aria-hidden':'true'});
  const bigFoot=h('div',{class:'sn-bigfoot'},h('div',{class:'sn-wrap sn-bigfoot-in'},h('b',null,name.split(/\s+/)[0]+'!'),h('span',null,'See you at breakfast.')));
  const root0=h('div',{class:'sn fw'+(big?' big':'')},top,nav,hero,chk(),marquee,pickSec,menuSec,favSec,revSec,storySec,visit,chk(),bigFoot,foot);
  /* phones: horizontal rows roll like the dish ticker (CSS transform, same speed); a touch pauses them */
  const autoRow=sel=>{ const el=root0.querySelector(sel); if(!el||!matchMedia('(max-width: 860px)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const kids=[...el.children]; if(kids.length<2) return;
    const track=h('div',{class:'sn-roll-t'}); kids.forEach(k=>track.append(k)); kids.forEach(k=>{ const c=k.cloneNode(true); c.setAttribute('aria-hidden','true'); c.classList.add('rv-on'); track.append(c); });
    el.classList.add('sn-roll'); el.append(track);
    requestAnimationFrame(()=>{ const half=track.scrollWidth/2; track.style.animationDuration=Math.max(12,half/48)+'s'; });
    let t=0; const hold=()=>{ track.style.animationPlayState='paused'; clearTimeout(t); t=setTimeout(()=>{ track.style.animationPlayState='running'; },3000); };
    ['touchstart','pointerdown'].forEach(ev=>el.addEventListener(ev,hold,{passive:true})); };
  setTimeout(()=>['.sn-favs','.sn-mosaic','.sn-fam2'].forEach(autoRow),400);
  return root0;
}
/* ===================== REALTY (real estate agent: buy, sell, home value, follow) ===================== */
const RT_SVG={
  mail:'<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
  tiktok:'<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>',
  home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  sign:'<path d="M5 21V4"/><path d="M5 6h13v7H5"/><path d="M9 13v3M15 13v3"/>',
  value:'<path d="M4 20h16"/><path d="M6 16l4-5 3 3 5-7"/><path d="M15 7h3v3"/>',
  search:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'
};
function rtIco(k,size){ const s=h('span',{class:'rt-ic','aria-hidden':'true'}); s.innerHTML='<svg viewBox="0 0 24 24" width="'+(size||22)+'" height="'+(size||22)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(RT_SVG[k]||'')+'</svg>'; return s; }
function realty(C){
  const name=C.name||'Your Name';
  const first=name.split(/\s+/)[0];
  const firm=typeof C.x.brokerage==='string'?C.x.brokerage:'';
  const areaTxt=(typeof C.x.areaName==='string'&&C.x.areaName?C.x.areaName.replace(/-area$/i,''):(C.city||'').split(',')[0])||'local';
  const person=(typeof C.x.legalName==='string'&&C.x.legalName)||name.replace(/\s+Real Estate$/i,'');
  const office=(typeof C.x.officeCity==='string'&&C.x.officeCity)||'Asbury, IA';
  const licStates=(typeof C.x.licStates==='string'&&C.x.licStates)||'Iowa';
  const licMore=typeof C.x.licensedStates==='string'?C.x.licensedStates:'';
  const offAddr=typeof C.x.officeAddr==='string'?C.x.officeAddr:'', offPhone=typeof C.x.officePhone==='string'?C.x.officePhone:'';
  const ehoLogo=okUrl(C.x.ehoLogo), realtorLogo=okUrl(C.x.realtorLogo), idxText=typeof C.x.idxDisclaimer==='string'?C.x.idxDisclaimer:'';
  const licNo=(String(C.x.license||'').match(/#\s*([A-Z0-9-]+)/)||[])[1]||'';
  const kwLogo=okUrl(C.x.kwLogo)||(/^keller williams legacy group$/i.test(firm)?'https://riverbendwebco.com/demo/img/kw-legacy-logo.png':'');
  /* official Market Center DBA logo goes in x.kwLogo (file from KW Connect, unmodified); until then a labeled placeholder */
  const kwMark=(cls)=>h('span',{class:'rt-kw '+(cls||'')+(kwLogo?'':' ph'),},kwLogo?h('img',{src:kwLogo,alt:firm||'Keller Williams'}):(()=>{ const f=firm||'Keller Williams Legacy Group'; const m=f.match(/^(Keller Williams)\s+(.+)$/i); return m?[h('b',null,m[1]),h('small',null,m[2])]:[h('b',null,f)]; })());
  const pTitle=person+', REALTOR\u00ae';
  const photo=(u=>/\/gill-[\w-]*-bw\.jpg$/.test(u)?'https://riverbendwebco.com/demo/img/gill-4k-color.jpg':u)(okUrl(C.x.photo));
  const site=okUrl(C.x.searchUrl)||'';
  const digits=C.phone.replace(/\D/g,'').slice(-10);
  const sms=digits.length===10?'sms:+1'+digits:'';
  const mail=(subj,body)=>C.email?'mailto:'+C.email+'?subject='+encodeURIComponent(subj||'')+(body?'&body='+encodeURIComponent(body):''):'';
  /* every form opens the visitor's own email app (or texts) with the details filled in */
  const send=(subj,lines)=>{ const body=lines.filter(Boolean).join('\n'); const u=mail(subj,body)||(sms?sms+'?&body='+encodeURIComponent(subj+'\n'+body):''); if(u) location.href=u; };
  const F=(C.x.follow&&typeof C.x.follow==='object')?C.x.follow:{};
  const A=k=>Array.isArray(C.x[k])?C.x[k]:[];
  const S=v=>typeof v==='string'?v:'';
  const facts=A('facts').filter(f=>f&&f.v&&f.k).slice(0,4);
  const guides=A('areaGuide').filter(g=>g&&S(g.n)).slice(0,8);
  const areas=guides.length?guides.map(g=>S(g.n)):A('areas').filter(a=>typeof a==='string').slice(0,8);
  const before=A('before').filter(b=>b&&S(b.t)).slice(0,4);
  const langs=A('langs').filter(l=>l&&S(l.n)).slice(0,4);
  const sold=A('sold').filter(x=>x&&S(x.a)).slice(0,8);
  const guide=A('guide').filter(x=>typeof x==='string').slice(0,8);
  const links=[['r-buy','Buy'],['r-sell','Sell'],['r-value','Home Value'],['r-areas','Areas'],['r-about','About'],['r-contact','Contact']].filter(([id])=>id!=='r-areas'||areas.length);
  const go=id=>()=>routeTo(id);
  function routeTo(id){ const t=document.getElementById(id); const pg=t&&t.closest('.rt-pg'); const want=pg?pg.dataset.pg:''; if(curPage()!==want){ pendingScroll=id; location.hash=want?want:'home'; } else if(t) scrollTo(id); }
  let pendingScroll=''; const PAGES=['search','buyers','sellers','neighborhoods','about','privacy','terms','idx']; const curPage=()=>{ const hsh=location.hash.slice(1); return PAGES.includes(hsh)?hsh:''; };
  const btn=(cls,href,label,ext,onclick)=>href?h('a',Object.assign({class:'rt-btn '+cls,href},ext?{target:'_blank',rel:'noopener'}:{}),label):h('button',{type:'button',class:'rt-btn '+cls,onclick},label);
  const svg=(k,n)=>{ const d=h('span',{class:'rt-cic','aria-hidden':'true'}); d.innerHTML='<svg viewBox="0 0 24 24" width="'+(n||22)+'" height="'+(n||22)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(RT_SVG[k]||'')+'</svg>'; return d; };
  const head=(kick,title,sub,cls)=>h('div',{class:'rt-head rv '+(cls||'')},kick?h('span',{class:'rt-kick'},kick):null,h('h2',null,title),sub?h('p',null,sub):null);
  const money=n=>'$'+Math.round(n).toLocaleString('en-US');

  /* ---------- small form helpers ---------- */
  const field=(label,el,wide)=>h('label',{class:'rt-fl'+(wide?' wide':'')},h('span',null,label),el);
  const inp=(type,ph,req,extra)=>h('input',Object.assign({type,placeholder:ph||''},req?{required:true}:{},extra||{}));
  const sel=(opts,extra)=>h('select',extra||null,opts.map(o=>h('option',{value:o},o)));
  const toggles=(list,multi)=>{ const box=h('div',{class:'rt-tg'}); list.forEach(t=>{ const b=h('button',{type:'button','aria-pressed':'false'},t); b.onclick=()=>{ if(!multi) box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false')); b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true'); }; box.append(b); }); box.val=()=>[...box.querySelectorAll('[aria-pressed="true"]')].map(b=>b.textContent).join(', '); return box; };
  /* TCPA consent: unchecked, required, right above the submit button on every form that collects a phone number */
  const consent=()=>h('label',{class:'rt-consent'},h('input',{type:'checkbox',required:true,'data-consent':'1'}),h('span',null,'By checking this box and submitting, you agree to receive calls and text messages from '+((typeof C.x.legalName==='string'&&C.x.legalName)||name.replace(/\s+Real Estate$/i,''))+' with '+(firm||'Keller Williams Legacy Group')+' regarding your real estate inquiry. Msg & data rates may apply. Reply STOP to opt out.'));
  const consentOk=f=>{ const c=f.querySelector('[data-consent]'); return !c||c.checked; };
  /* a form shown one step at a time, with a progress bar */
  const stepper=(title,panels,onDone,doneMsg)=>{
    let i=0; const bar=h('i'); const count=h('span',{class:'rt-sp-n'}); const err=h('p',{class:'rt-err',role:'alert'});
    const back=h('button',{type:'button',class:'rt-btn outline'},'Back'), next=h('button',{type:'submit',class:'rt-btn dark'},'Next');
    const done=h('div',{class:'rt-done',hidden:true},h('b',null,'Thanks, your message is ready to send.'),h('p',null,doneMsg));
    const show=()=>{ panels.forEach((p,k)=>p.hidden=k!==i); bar.style.width=((i+1)/panels.length*100)+'%'; count.textContent='Step '+(i+1)+' of '+panels.length; back.hidden=i===0; next.textContent=i===panels.length-1?'Send':'Next'; err.textContent=''; };
    const form=h('form',{class:'rt-sp',novalidate:true,onsubmit:e=>{ e.preventDefault(); const bad=[...panels[i].querySelectorAll('[required]')].find(x=>x.type==='checkbox'?!x.checked:!String(x.value).trim()); if(bad){ err.textContent=bad.type==='checkbox'?'Please check the consent box to continue.':'Please fill in the required fields.'; bad.focus(); return; } if(i<panels.length-1){ i++; show(); return; } onDone(); form.hidden=true; done.hidden=false; }},
      h('div',{class:'rt-sp-top'},h('b',null,title),count),h('div',{class:'rt-sp-bar'},bar),...panels,err,h('div',{class:'rt-sp-nav'},back,next));
    back.onclick=()=>{ if(i>0){ i--; show(); } };
    show(); return h('div',{class:'rt-tool rv'},form,done);
  };

  /* ---------- top ---------- */
  const NAVL=[['home','Home'],['search','Search'],['buyers','Buyers'],['sellers','Sellers'],['neighborhoods','Neighborhoods'],['about','About & Contact']];
  const navA=([k,l])=>h('a',{href:'#'+k,'data-nav':k},l);
  const nav=h('header',{class:'rt-nav solid'},h('div',{class:'rt-wrap rt-nav-in'},
    h('a',{class:'rt-brand',href:'#home'},h('span',{class:'rt-brand-t'},h('b',null,pTitle),h('span',null,firm))),
    h('nav',{class:'rt-links'},NAVL.map(navA)),
    h('div',{class:'rt-nav-r'},kwMark('nav'),h('a',{class:'rt-btn gold rt-cta',href:'#about','data-go':'r-consult',onclick:e=>{e.preventDefault();routeTo('r-consult');}},h('span',{class:'rt-cta-l'},'Schedule a '),'Consultation'))),
    h('nav',{class:'rt-mlinks','aria-label':'Pages'},h('a',{class:'rt-mcta',href:'#about',onclick:e=>{e.preventDefault();routeTo('r-consult');}},'Schedule a Consultation'),NAVL.map(navA)));
  const AREA_IMG={dubuque:'https://riverbendwebco.com/demo/img/gill-dubuque.jpg',asbury:'https://riverbendwebco.com/demo/img/gill-asbury.jpg',peosta:'https://riverbendwebco.com/demo/img/gill-peosta.jpg',dyersville:'https://riverbendwebco.com/demo/img/gill-dyersville.jpg'};
  const areaImg=(n,fb)=>AREA_IMG[String(n||'').toLowerCase().trim()]||fb;
  const heroHome=okUrl(C.x.heroHome)||AREA_IMG.dubuque;
  const heroFallback='https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=75';
  const hImg=h('img',{src:heroHome,alt:''}); hImg.onerror=()=>{ if(hImg.src!==heroFallback) hImg.src=heroFallback; };
  const hq=h('input',{type:'search',placeholder:'City, ZIP, address or MLS #','aria-label':'Search homes'});
  const htype=h('select',{'aria-label':'Property type'},['Any type','House','Condo / Townhome','Multi-family','Land / Acreage','Farm'].map(o=>h('option',null,o)));
  const hero=h('section',{class:'rt-hero',id:'r-top'},
    heroHome===AREA_IMG.dubuque?h('div',{class:'rt-hero-bg lights','aria-hidden':'true'},
      h('div',{class:'rt-lfill'},h('img',{src:AREA_IMG.dubuque.replace('.jpg','-off.jpg'),alt:''}),h('img',{class:'on',src:AREA_IMG.dubuque,alt:''})),
      h('div',{class:'rt-lfit'},h('img',{src:AREA_IMG.dubuque.replace('.jpg','-off.jpg'),alt:''}),h('img',{class:'on',src:AREA_IMG.dubuque,alt:''}))):h('div',{class:'rt-hero-bg','aria-hidden':'true'},hImg),
    h('div',{class:'rt-wrap rt-hero-in'},
      h('span',{class:'rt-hero-kick'},'Serving '+(S(C.x.areaName)?S(C.x.areaName).replace(/-area$/i,''):C.city||'the area')+' and surrounding communities'),
      h('h1',null,person),
      h('div',{class:'rt-hero-firm'},'REALTOR\u00ae  \u00b7  '+firm),
      C.tag?h('p',{class:'rt-lead'},C.tag):null,
      h('form',{class:'rt-hsearch',onsubmit:e=>{ e.preventDefault(); sQ.value=hq.value; if(htype.value!=='Any type') sType.value=htype.value; location.hash='search'; }},hq,htype,h('button',{type:'submit',class:'rt-btn gold'},'Search Homes')),
      langs.length?h('div',{class:'rt-langs'},h('span',null,'Speaks'),langs.map(l=>h('b',{lang:S(l.code)||null},S(l.native)||S(l.n)))):null,
      h('div',{class:'rt-hero-btns'},btn('line',null,'What Is My Home Worth?',false,go('r-value')),btn('line',null,'Schedule a Consultation',false,go('r-consult')))));
  const card=(k,t,p,label,href,ext,onclick,img)=>{ const c=h('button',{type:'button',class:'rt-card',onclick},h('img',{class:'rt-card-img',src:img,alt:''}),h('div',{class:'rt-card-in'},h('h3',null,t),h('p',null,p),h('span',{class:'rt-card-go'},label,ico('arrow',14,'')))); return c; };
  const intro=h('section',{class:'rt-intro',id:'r-intro'},h('div',{class:'rt-wrap rt-intro-in2'},
    photo?h('img',{class:'rt-intro-ph rv',src:photo,alt:person+', '+firm}):null,
    h('div',{class:'rv'},h('span',{class:'rt-kick'},'Meet your REALTOR®'),h('h2',null,person),h('p',{class:'rt-firm-line'},firm),
      h('p',null,String(C.about||'').split('\n')[0]),
      h('div',{class:'rt-row'},h('a',{class:'rt-btn dark',href:'#about'},'More About '+first),btn('outline',null,'Schedule a Consultation',false,go('r-consult'))))));
  const cards=h('section',{class:'rt-cards-sec'},h('div',{class:'rt-wrap rt-cards'},
    card('home','Buy with '+first,'From first-time buyers to move-up buyers and downsizers, '+first+' guides you through every step.','Search Homes',null,false,()=>{location.hash='search';},'https://riverbendwebco.com/demo/img/gill-buy.jpg'),
    card('sign','Sell with '+first,'A clear plan to price, prepare and market your home, so it sells with less stress.','Sell My Home',null,false,go('r-sell'),'https://riverbendwebco.com/demo/img/gill-sell.jpg'),
    card('value','What is my home worth?','Get a free, no-pressure estimate of what your home could sell for in today’s market.','Get My Estimate',null,false,go('r-value'),'https://riverbendwebco.com/demo/img/gill-value.jpg')));

  const factsRow=facts.length?h('section',{class:'rt-facts-sec'},h('div',{class:'rt-wrap rt-facts-g'},
    h('h2',null,'Why ',h('br'),first),facts.map(f=>h('div',{class:'rt-fact rv'},h('b',null,String(f.v)),h('span',null,String(f.k)))))):null;

  /* ---------- about: story, background, languages ---------- */
  const about=h('section',{class:'rt-sec',id:'r-about'},h('div',{class:'rt-wrap'},
    h('div',{class:'rt-about'},
      h('div',{class:'rv'},h('span',{class:'rt-kick'},'About '+first),h('h2',null,'Work with a dedicated REALTOR® today.'),
        h('p',{class:'rt-about-t'},C.about||''),
        h('div',{class:'rt-row'},btn('dark',null,'Start Your Journey Today',false,go('r-contact')))),
      photo?h('img',{class:'rt-about-ph rv',src:photo,alt:name}):null),
    (before.length||langs.length)?h('div',{class:'rt-why'},
      before.length?h('div',{class:'rt-before rv'},h('h3',null,S(C.x.beforeTitle)||'Before real estate'),h('ul',null,before.map(b=>h('li',null,h('b',null,S(b.t)),S(b.d)?h('span',null,S(b.d)):null)))):null,
      langs.length?h('div',{class:'rt-lang rv'},h('h3',null,'Speaks your language'),h('p',null,first+' can work with you in '+langs.map(l=>S(l.n)).join(', ').replace(/, ([^,]*)$/,' or $1')+'.'),
        h('ul',null,langs.map(l=>h('li',null,h('b',{lang:S(l.code)||null},S(l.hello)||S(l.native)||S(l.n)),h('span',null,S(l.n)))))):null):null));

  /* ---------- buyers: steps, search questionnaire, payment calculator, guide ---------- */
  const steps=list=>h('ol',{class:'rt-steps'},list.map((t,i)=>h('li',{class:'rv'},h('b',null,String(i+1).padStart(2,'0')),h('h3',null,t[0]),h('p',null,t[1]))));
  const qTowns=toggles(areas.length?areas.concat(['Not sure yet']):['Not sure yet'],true);
  const qPrice=sel(['Under $200,000','$200,000 to $300,000','$300,000 to $400,000','$400,000 to $550,000','Over $550,000','Not sure yet']);
  const qBeds=sel(['Any','2+','3+','4+','5+']), qBaths=sel(['Any','1+','2+','3+']);
  const qWhen=toggles(['As soon as possible','1 to 3 months','3 to 6 months','Just looking'],false);
  const qLoan=toggles(['Yes','Not yet','Paying cash'],false);
  const qName=inp('text','Your name',true,{autocomplete:'name'}), qPhone=inp('tel','Best phone',true,{autocomplete:'tel'}), qMail=inp('email','Email (optional)',false,{autocomplete:'email'}), qNote=h('textarea',{rows:'3',placeholder:'Must-haves, like a garage, yard or first-floor bedroom'});
  const search=stepper('Start my home search',[
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'Where would you like to live?'),qTowns),
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'What are you looking for?'),h('div',{class:'rt-fg'},field('Price range',qPrice,true),field('Bedrooms',qBeds),field('Bathrooms',qBaths)),field('Anything else?',qNote,true)),
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'When would you like to move?'),qWhen,h('p',{class:'rt-q'},'Are you pre-approved for a loan?'),qLoan),
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'Where should '+first+' send matching homes?'),h('div',{class:'rt-fg'},field('Name',qName),field('Phone',qPhone),field('Email',qMail,true)),consent())],
    ()=>send('Home search request from '+qName.value,['I am looking for a home.','Towns: '+(qTowns.val()||'Not sure'),'Price range: '+qPrice.value,'Bedrooms: '+qBeds.value+'  Bathrooms: '+qBaths.value,'Moving: '+(qWhen.val()||'Not sure'),'Pre-approved: '+(qLoan.val()||'Not sure'),qNote.value?'Notes: '+qNote.value:'','',qName.value,qPhone.value,qMail.value]),
    first+' will reach out with homes that match what you are looking for.');
  search.id='r-search';

  const cPrice=inp('number','',false,{value:'300000',min:'0',step:'1000',inputmode:'numeric'}), cDown=inp('number','',false,{value:'10',min:'0',max:'100',step:'1',inputmode:'decimal'}), cRate=inp('number','',false,{value:'6.5',min:'0',max:'20',step:'0.125',inputmode:'decimal'}), cTerm=sel(['30 years','20 years','15 years']), cTax=inp('number','',false,{placeholder:'0',min:'0',step:'100',inputmode:'numeric'}), cIns=inp('number','',false,{placeholder:'0',min:'0',step:'100',inputmode:'numeric'});
  const oTotal=h('b',{class:'rt-calc-big'}), oPI=h('span'), oTI=h('span'), oLoan=h('span');
  const calc=()=>{ const P=Math.max(0,+cPrice.value||0), d=Math.min(100,Math.max(0,+cDown.value||0)), L=P*(1-d/100), r=(+cRate.value||0)/1200, n=parseInt(cTerm.value,10)*12; const pi=r?L*r/(1-Math.pow(1+r,-n)):L/n; const ti=((+cTax.value||0)+(+cIns.value||0))/12; oTotal.textContent=money(pi+ti)+'/mo'; oPI.textContent=money(pi); oTI.textContent=money(ti); oLoan.textContent=money(L); };
  [cPrice,cDown,cRate,cTerm,cTax,cIns].forEach(x=>{ x.addEventListener('input',calc); x.addEventListener('change',calc); });
  const calcBox=h('div',{class:'rt-tool rt-calc rv'},
    h('div',{class:'rt-sp-top'},h('b',null,'Estimate your monthly payment')),
    h('div',{class:'rt-fg'},field('Home price ($)',cPrice,true),field('Down payment (%)',cDown),field('Interest rate (%)',cRate),field('Loan term',cTerm),field('Property tax per year ($)',cTax),field('Insurance per year ($)',cIns)),
    h('div',{class:'rt-calc-out'},h('small',null,'Estimated payment'),oTotal,h('dl',null,h('div',null,h('dt',null,'Loan amount'),h('dd',null,oLoan)),h('div',null,h('dt',null,'Principal and interest'),h('dd',null,oPI)),h('div',null,h('dt',null,'Taxes and insurance'),h('dd',null,oTI)))),
    h('p',{class:'rt-fine'},'Estimate only. The rate shown is an example, not a quote. Rates change daily, so talk to a lender for real numbers.'),
    btn('dark',null,'Talk to '+first+' about buying',false,go('r-search')));
  calc();

  const gName=inp('text','Your name',true,{autocomplete:'name'}), gMail=inp('email','Email',true,{autocomplete:'email'});
  const gDone=h('p',{class:'rt-done-line',hidden:true},'Thanks. Your request is ready to send, and '+first+' will email you the guide.');
  const guideBox=guide.length?h('div',{class:'rt-guide rv'},
    h('div',null,h('span',{class:'rt-kick'},'Free download'),h('h3',null,S(C.x.guideTitle)||'The First-Time Home Buyer Guide'),h('p',null,'A simple guide to buying your first home in the '+(S(C.x.areaName)||'local')+' market. Inside:'),h('ol',null,guide.map(t=>h('li',null,t)))),
    h('form',{class:'rt-guide-f',onsubmit:e=>{ e.preventDefault(); if(!gName.value.trim()||!gMail.value.trim()) return; send('Please send me the first-time buyer guide',['Hi '+first+', please email me your first-time home buyer guide.','',gName.value,gMail.value]); gDone.hidden=false; }},
      field('Name',gName,true),field('Email',gMail,true),h('button',{type:'submit',class:'rt-btn solid'},'Send Me the Guide'),gDone)):null;

  const buy=h('section',{class:'rt-sec',id:'r-buy'},h('div',{class:'rt-wrap'},
    head('For buyers','A clear path from first showing to closing day.'),
    steps([['Plan','Talk through your budget, timeline and must-haves, and get connected with a lender if you need one.'],['Search','See homes that match what you want, and tour the ones worth your time.'],['Offer','Write a strong offer, negotiate the details and get through inspection and appraisal.'],['Close','Sign, get your keys and move in.']]),
    h('div',{class:'rt-tools'},search,calcBox),
    guideBox,
    site?h('div',{class:'rt-row'},btn('outline',site,'Browse All Homes for Sale',true)):null));

  /* ---------- sellers: steps + home value form ---------- */
  const vAddr=inp('text','Street address',true,{autocomplete:'street-address'}), vCity=inp('text','City',true,{autocomplete:'address-level2'});
  const vType=toggles(['House','Townhome','Condo','Land or lot','Other'],false);
  const vBeds=sel(['1','2','3','4','5+']), vBaths=sel(['1','1.5','2','2.5','3+']), vSq=inp('number','About how many square feet?',false,{min:'0',inputmode:'numeric'});
  const vCond=toggles(['Move-in ready','Needs a few updates','Needs work'],false);
  const vWhen=toggles(['Within 3 months','3 to 6 months','6 to 12 months','Just curious'],false);
  const vName=inp('text','Your name',true,{autocomplete:'name'}), vPhone=inp('tel','Best phone',true,{autocomplete:'tel'}), vMail=inp('email','Email (optional)',false,{autocomplete:'email'});
  const value=stepper('What is my home worth?',[
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'Which home?'),h('div',{class:'rt-fg'},field('Address',vAddr,true),field('City',vCity,true)),h('p',{class:'rt-q'},'Type of home'),vType),
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'Tell '+first+' a little about it'),h('div',{class:'rt-fg'},field('Bedrooms',vBeds),field('Bathrooms',vBaths),field('Square feet',vSq,true)),h('p',{class:'rt-q'},'Condition'),vCond),
    h('div',{class:'rt-sp-p'},h('p',{class:'rt-q'},'When might you sell?'),vWhen,h('div',{class:'rt-fg'},field('Name',vName),field('Phone',vPhone),field('Email',vMail,true)),consent())],
    ()=>send('Home value request: '+vAddr.value,['Please send me a free estimate of what my home is worth.','Address: '+vAddr.value+', '+vCity.value,'Type: '+(vType.val()||'Not given'),'Bedrooms: '+vBeds.value+'  Bathrooms: '+vBaths.value+(vSq.value?'  About '+vSq.value+' sq ft':''),'Condition: '+(vCond.val()||'Not given'),'Selling: '+(vWhen.val()||'Not sure'),'',vName.value,vPhone.value,vMail.value]),
    first+' will look at recent sales near you and get back to you with an estimate.');
  const sell=h('section',{class:'rt-sec gray',id:'r-sell'},h('div',{class:'rt-wrap'},
    head('For sellers','Get your home ready, priced right and in front of buyers.'),
    steps([['Price','Review recent sales nearby to set a price that brings in buyers.'],['Prepare','Simple fixes and staging tips that help your home show well.'],['Market','Photos, listing and social media posts to put your home in front of local buyers.'],['Close','Review offers, negotiate and handle the paperwork through closing.']]),
    h('div',{class:'rt-value',id:'r-value-s'},
      h('div',{class:'rv'},h('span',{class:'rt-kick'},'Free home value'),h('h2',null,'What is your home worth?'),h('p',{class:'rt-cp'},'Answer a few quick questions. '+first+' will compare your home with recent sales nearby and send you a free estimate. No pressure and no obligation.'),
        h('ul',{class:'rt-checks'},['Takes about a minute','Based on real local sales','Free, with no obligation to list'].map(t=>h('li',null,t)))),
      value)));

  /* ---------- proof: just sold and reviews, shown only when there are real ones ---------- */
  const revs=C.reviews.slice(0,6);
  const proof=(sold.length||revs.length)?h('section',{class:'rt-sec',id:'r-proof'},h('div',{class:'rt-wrap'},
    sold.length?[head('Recent results','Just sold'),h('div',{class:'rt-sold'},sold.map(x=>h('div',{class:'rt-sold-i rv'},okUrl(x.p)?h('img',{src:okUrl(x.p),alt:''}):h('div',{class:'rt-sold-ph'}),h('span',{class:'rt-sold-tag'},S(x.s)||'Sold'),h('b',null,S(x.a)),S(x.d)?h('small',null,S(x.d)):null)))]:null,
    revs.length?[head('Reviews','What clients say',C.reviewsSource||'',sold.length?'rt-mt':''),h('div',{class:'rt-revs'},revs.map(r=>h('figure',{class:'rt-rev rv'},h('div',{class:'rt-stars','aria-label':r.stars+' out of 5 stars'},'★'.repeat(r.stars||5)),h('blockquote',null,r.text),h('figcaption',null,r.name))))]:null)):null;

  /* ---------- areas with short guides ---------- */
  const panel=h('div',{class:'rt-ag',hidden:true,'aria-live':'polite'});
  const openGuide=(g,tile)=>{ const was=tile.getAttribute('aria-expanded')==='true'; areasWrap.querySelectorAll('.rt-area').forEach(t=>t.setAttribute('aria-expanded','false')); if(was){ panel.hidden=true; return; } tile.setAttribute('aria-expanded','true');
    const pts=S(g.p).split('|').map(t=>t.trim()).filter(Boolean);
    panel.replaceChildren(h('div',{class:'rt-ag-in'},h('div',null,h('small',null,'Area guide'),h('h3',null,S(g.n)),h('p',null,S(g.t))),pts.length?h('ul',null,pts.map(t=>h('li',null,t))):null,
      h('div',{class:'rt-ag-btns'},site?btn('solid',site,'See Homes in '+S(g.n),true):null,btn('line',null,'Ask '+first+' about '+S(g.n),false,()=>send('Question about '+S(g.n),['Hi '+first+', I have a question about living in '+S(g.n)+'.',''])))));
    panel.hidden=false; panel.scrollIntoView({behavior:'smooth',block:'nearest'}); };
  const areasWrap=h('div',{class:'rt-areas'},areas.map((a,i)=>{ const g=guides[i]; const t=h(g?'button':(site?'a':'div'),Object.assign({class:'rt-area rv'},g?{type:'button','aria-expanded':'false'}:(site?{href:site,target:'_blank',rel:'noopener'}:{})),
      h('span',{class:'rt-area-n','aria-hidden':'true'},String(i+1).padStart(2,'0')),
      h('div',null,h('small',null,'Explore'),h('b',null,a),h('em',null,g?'Area guide ':'Search Listings ',ico('arrow',13,''))));
    const ai=areaImg(a,''); if(ai){ t.style.backgroundImage='linear-gradient(180deg,rgba(19,39,68,.15) 20%,rgba(19,39,68,.88) 100%),url("'+ai+'")'; t.style.backgroundSize='cover'; t.style.backgroundPosition='center'; t.classList.add('has-img'); }
    if(g) t.onclick=()=>openGuide(g,t); return t; }));
  const areasSec=areas.length?h('section',{class:'rt-sec dark',id:'r-areas'},h('div',{class:'rt-wrap'},
    head('Neighborhoods','Search Listings By Area',guides.length?'Tap a town for a quick guide and homes for sale.':''),areasWrap,panel)):null;

  /* ---------- follow ---------- */
  const socIc=k=>k==='tt'?(()=>{ const d=h('span',{class:'rt-sic'}); d.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+RT_SVG.tiktok+'</svg>'; return d; })():h('span',{class:'rt-sic'},ico(k==='fb'?'i-fb':'i-ig',26,''));
  const tile=(k,label,url,handle)=>{ const u=okUrl(url); const kids=[socIc(k),h('b',null,label),h('span',null,u?(typeof handle==='string'&&handle?handle:'Follow '+first):'Link coming soon')];
    return u?h('a',{class:'rt-soc rv',href:u,target:'_blank',rel:'noopener'},kids):h('div',{class:'rt-soc rv off'},kids); };
  const follow=h('section',{class:'rt-sec gray',id:'r-follow'},h('div',{class:'rt-wrap'},
    head('Follow along','New listings, open houses and local market updates','Follow '+first+' for homes as they hit the market, open house times and quick tips for buyers and sellers.'),
    h('div',{class:'rt-socs'},tile('fb','Facebook',F.facebook,F.facebookName),tile('ig','Instagram',F.instagram,F.instagramName),tile('tt','TikTok',F.tiktok,F.tiktokName))));

  /* ---------- contact ---------- */
  const fName=inp('text','First Name *',true,{autocomplete:'given-name'}), lName=inp('text','Last Name',false,{autocomplete:'family-name'}), fMail=inp('email','Email',false,{autocomplete:'email'}), fPhone=inp('tel','Phone *',true,{autocomplete:'tel'}), fMsg=h('textarea',{rows:'4',placeholder:'Message'});
  const cErr=h('p',{class:'rt-err',role:'alert'});
  const form=h('form',{class:'rt-form',onsubmit:e=>{ e.preventDefault(); if(!consentOk(form)){ cErr.textContent='Please check the consent box to send.'; return; } cErr.textContent=''; send('Website message from '+(fName.value||'a visitor'),[fMsg.value,'',[fName.value,lName.value].join(' ').trim(),fPhone.value,fMail.value]); }},
    h('div',{class:'rt-f2'},fName,lName),h('div',{class:'rt-f2'},fMail,fPhone),fMsg,consent(),cErr,h('button',{type:'submit',class:'rt-btn dark'},'Send'));
  const contact=h('section',{class:'rt-sec',id:'r-contact'},h('div',{class:'rt-wrap rt-contact'},
    h('div',{class:'rv'},h('span',{class:'rt-kick'},'Contact'),h('h2',null,'Your '+(S(C.x.areaName)||'local')+' REALTOR® for buying and selling'),
      h('ul',{class:'rt-cl'},
        C.tel?h('li',null,h('small',null,'Call or text'),h('a',{href:C.tel},C.phoneTxt)):null,
        C.email?h('li',null,h('small',null,'Email'),h('a',{href:mail('')},C.email)):null,
        (C.addr||C.city)?h('li',null,h('small',null,'Office'),h('a',{href:C.maps,target:'_blank',rel:'noopener'},[firm,C.addr,C.city].filter(Boolean).join(', '))):null)),
    h('div',{class:'rv'},h('h2',null,'Connect with '+first),h('p',{class:'rt-cp'},'Questions about buying, selling or what your home is worth? Send a message and '+first+' will get back to you.'),form)));

  /* ---------- consultation booking form (ends the buyer and seller pages, and About) ---------- */
  const consult=(id,topic)=>{ const n=inp('text','Your name *',true,{autocomplete:'name'}), ph=inp('tel','Phone *',true,{autocomplete:'tel'}), em=inp('email','Email',false,{autocomplete:'email'});
    const tp=sel(['Buying a home','Selling a home','Buying and selling','What is my home worth?','Something else']); if(topic) tp.value=topic;
    const dt=inp('date','',false); const tm=sel(['Any time','Morning','Afternoon','Evening']); const how=sel(['In person','Phone call','Video call']); const msg=h('textarea',{rows:'3',placeholder:'Anything '+first+' should know?'});
    const ok=h('p',{class:'rt-done-line',hidden:true},'Thanks! Your request is ready to send, and '+first+' will confirm a time with you.');
    const f=h('form',{class:'rt-consult-f',novalidate:true,onsubmit:e=>{ e.preventDefault(); if(!n.value.trim()||!ph.value.trim()){ ok.hidden=false; ok.textContent='Please add your name and phone number.'; return; } if(!consentOk(f)){ ok.hidden=false; ok.textContent='Please check the consent box to send.'; return; } send('Consultation request from '+n.value,['I would like to schedule a consultation.','Topic: '+tp.value,'Preferred day: '+(dt.value||'Flexible')+', '+tm.value,'Meet by: '+how.value,msg.value?'Notes: '+msg.value:'','',n.value,ph.value,em.value]); ok.hidden=false; ok.textContent='Thanks! Your request is ready to send, and '+first+' will confirm a time with you.'; }},
      h('div',{class:'rt-fg'},field('Name',n),field('Phone',ph),field('Email',em,true),field('What can '+first+' help with?',tp,true),field('Preferred day',dt),field('Time of day',tm),field('Meet by',how,true),field('Notes',msg,true)),
      consent(),h('button',{type:'submit',class:'rt-btn gold'},'Request My Consultation'),ok);
    return h('section',{class:'rt-sec navy',id},h('div',{class:'rt-wrap rt-consult'},
      h('div',{class:'rv'},h('span',{class:'rt-kick'},'Free consultation'),h('h2',null,'Schedule a consultation with '+first),
        h('p',{class:'rt-cp'},'Pick a day and time that works for you. No pressure, just clear answers about your next move.'),
        h('ul',{class:'rt-checks'},['30 minutes, in person or by phone','A plan for your timeline and budget','Free, with no obligation'].map(t=>h('li',null,t)))),
      h('div',{class:'rt-tool rv'},f))); };

  /* ---------- home: quick home value form ---------- */
  const qa=inp('text','Property address *',true,{autocomplete:'street-address'}), qn=inp('text','Name *',true,{autocomplete:'name'}), qe=inp('email','Email',false,{autocomplete:'email'}), qp=inp('tel','Phone *',true,{autocomplete:'tel'});
  const qok=h('p',{class:'rt-done-line',hidden:true});
  const homeValue=h('section',{class:'rt-sec rt-hv',id:'r-value'},h('div',{class:'rt-wrap rt-hv-in'},
    h('div',{class:'rv'},h('span',{class:'rt-kick'},'Home valuation'),h('h2',null,'What’s my home worth?'),
      h('p',{class:'rt-cp'},first+' will compare your home with recent sales nearby and send you a free, no-obligation estimate.'),
      h('ul',{class:'rt-checks'},['Based on real local sales','Tips to sell for more','Expert advice, not a robot number'].map(t=>h('li',null,t)))),
    h('form',{class:'rt-tool rt-hv-f rv',novalidate:true,onsubmit:e=>{ e.preventDefault(); if(!qa.value.trim()||!qn.value.trim()||!qp.value.trim()){ qok.hidden=false; qok.textContent='Please add the address, your name and phone.'; return; } if(!consentOk(e.target)){ qok.hidden=false; qok.textContent='Please check the consent box to send.'; return; } send('Home value request: '+qa.value,['Please send me a free estimate of what my home is worth.','Address: '+qa.value,'',qn.value,qp.value,qe.value]); qok.hidden=false; qok.textContent='Thanks! '+first+' will get back to you with your estimate.'; }},
      h('div',{class:'rt-sp-top'},h('b',null,'Get your free home valuation')),field('Address',qa,true),h('div',{class:'rt-fg'},field('Name',qn),field('Phone',qp),field('Email',qe,true)),consent(),h('button',{type:'submit',class:'rt-btn gold'},'Get My Home Value'),qok)));

  /* ---------- home: featured listings (live MLS listings once IDX is connected) ---------- */
  const LST=A('listings').filter(l=>l&&S(l.a)&&okUrl(l.p)).slice(0,6);
  const featured=h('section',{class:'rt-sec gray',id:'r-featured'},h('div',{class:'rt-wrap'},
    head('Featured listings','Homes for sale in the '+areaTxt+' area'),
    h('div',{class:'rt-ftabs',role:'tablist'},['For Sale','Sold'].map((t,i)=>{ const b=h('button',{type:'button',role:'tab',class:i?'':'on','aria-selected':i?'false':'true'},t); b.onclick=()=>{ b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-selected',x===b?'true':'false');}); }; return b; }),h('a',{class:'rt-viewall',href:'#search'},'View All')),
    LST.length?h('div',{class:'rt-lgrid'},LST.map(l=>h('a',{class:'rt-lcard rv',href:okUrl(l.u)||site||'#search',target:okUrl(l.u)||site?'_blank':null,rel:'noopener'},h('div',{class:'rt-lph'},h('img',{src:okUrl(l.p),alt:S(l.a)}),h('span',null,S(l.s)||'For Sale')),h('div',{class:'rt-lb'},h('b',null,S(l.price)),h('span',null,S(l.a)),S(l.d)?h('small',null,S(l.d)):null))))
      :h('div',{class:'rt-lempty rv'},h('div',null,h('b',null,'Live MLS listings'),h('p',null,'New listings, price changes and open houses from the MLS show here automatically once the IDX feed is connected.')),
        h('div',{class:'rt-row'},h('a',{class:'rt-btn dark',href:'#search'},'Search All Homes'),site?btn('outline',site,'Browse All Listings',true):null))));

  /* ---------- search page: filters, map, saved search alerts ---------- */
  const sQ=inp('search','City, ZIP, address or MLS #',false), sMin=sel(['No min','$100,000','$150,000','$200,000','$250,000','$300,000','$400,000','$500,000','$750,000']), sMax=sel(['No max','$150,000','$200,000','$250,000','$300,000','$400,000','$500,000','$750,000','$1,000,000+']);
  const sBeds=sel(['Any','1+','2+','3+','4+','5+']), sBaths=sel(['Any','1+','2+','3+','4+']), sType=sel(['Any type','House','Condo / Townhome','Multi-family','Land / Acreage','Farm']), sAcre=sel(['Any','1/4+ acre','1+ acre','5+ acres','10+ acres','40+ acres']);
  const filters=()=>['Where: '+(sQ.value||'Anywhere'),'Price: '+sMin.value+' to '+sMax.value,'Beds: '+sBeds.value+'  Baths: '+sBaths.value,'Type: '+sType.value,'Acreage: '+sAcre.value];
  const aN=inp('text','Name *',true), aE=inp('email','Email *',true), aF=sel(['Instantly','Daily','Weekly']); const aOk=h('p',{class:'rt-done-line',hidden:true});
  const mapQ=encodeURIComponent((S(C.x.areaName)||C.city||'Dubuque, IA').replace(/-area$/i,'')+' Iowa');
  const searchPage=h('section',{class:'rt-sec',id:'r-findhomes'},h('div',{class:'rt-wrap'},
    h('div',{class:'rt-srch'},
      h('form',{class:'rt-tool rt-sfilters',onsubmit:e=>{ e.preventDefault(); if(site) window.open(site,'_blank','noopener'); }},
        h('div',{class:'rt-sp-top'},h('b',null,'Filter homes')),field('Location',sQ,true),
        h('div',{class:'rt-fg'},field('Min price',sMin),field('Max price',sMax),field('Beds',sBeds),field('Baths',sBaths),field('Property type',sType,true),field('Acreage / land',sAcre,true)),
        h('button',{type:'submit',class:'rt-btn gold'},'Show Matching Homes'),
),
      h('div',{class:'rt-smap'},h('iframe',{src:'https://www.google.com/maps?q='+mapQ+'&z=11&output=embed',title:'Map of the search area',referrerpolicy:'no-referrer-when-downgrade'}))),
    h('div',{class:'rt-alert rv'},h('div',null,h('span',{class:'rt-kick'},'Saved search'),h('h3',null,'Get new listings before anyone else'),h('p',null,'Save this search and '+first+' will send you new homes that match, price drops and open houses.')),
      h('form',{class:'rt-alert-f',novalidate:true,onsubmit:e=>{ e.preventDefault(); if(!aN.value.trim()||!aE.value.trim()){ aOk.hidden=false; aOk.textContent='Please add your name and email.'; return; } send('Saved search and listing alerts for '+aN.value,['Please send me listing alerts ('+aF.value.toLowerCase()+') for this search:'].concat(filters(),['',aN.value,aE.value])); aOk.hidden=false; aOk.textContent='Saved! You will start getting matching homes by email.'; }},
        h('div',{class:'rt-fg'},field('Name',aN),field('Email',aE),field('How often',aF,true)),h('button',{type:'submit',class:'rt-btn dark'},'Save Search & Get Alerts'),h('p',{class:'rt-unsub dark'},'Unsubscribe at any time. ',h('a',{href:'#privacy'},'View our Privacy Policy'),'.'),aOk))));

  /* ---------- legal pages ---------- */
  const legalPage=(title,secs)=>h('section',{class:'rt-sec'},h('div',{class:'rt-wrap rt-legalpg'},h('p',{class:'rt-legal-upd'},'Last updated: '+new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'})),
    secs.map(([hd,...ps])=>[hd?h('h2',null,hd):null,ps.map(t=>Array.isArray(t)?h('ul',null,t.map(x=>h('li',null,x))):h('p',null,t))])));
  const today=new Date().getFullYear();
  const who=person+', REALTOR®, with '+firm;
  const where=firm+', '+[offAddr,office].filter(Boolean).join(', ');
  const reach=[C.phoneTxt,C.email].filter(Boolean).join(' or ');
  const privacy=legalPage('Privacy Policy',[
    [null,'This Privacy Policy explains how '+who+' ("we," "us") collects, uses and protects information when you use this website. By using the site, you agree to this policy.'],
    ['Information we collect','When you fill out a form on this site (home valuation, consultation, home search, property alerts or contact), we collect the information you enter, such as:',['Your name, email address and phone number','Property details, such as an address you want valued','Your home search preferences, timeline and any notes you send'],'We may also collect basic technical information automatically, such as browser type, pages visited and general location, through cookies and similar tools.'],
    ['How we use your information',['To respond to your inquiry and provide the real estate services you request','To send home valuations, listing alerts, market updates and other information you ask for','To schedule and confirm consultations and showings','To improve this website and our services','To comply with legal, licensing and brokerage requirements']],
    ['Calls and text messages','If you check the consent box on a form, you agree to receive calls and text messages from '+person+' with '+firm+' about your real estate inquiry, which may include automated messages. Consent is not a condition of buying or selling property. Msg & data rates may apply. Reply STOP to opt out at any time, or HELP for help.'],
    ['Email','You can unsubscribe from marketing emails at any time by using the unsubscribe link in any email or by contacting us. We will honor your request promptly.'],
    ['How we share information','We do not sell your personal information. We may share it only:',['With '+firm+' and its affiliated Keller Williams Realty systems used to manage client relationships and transactions','With service providers who help us operate this site or send messages, who may use it only for that purpose','With other parties to your transaction (for example, a lender, title company or inspector) when you ask us to','When required by law, regulation or a valid legal request']],
    ['Third-party services','This site may use third-party tools such as maps, listing (IDX) data providers and analytics. Those providers have their own privacy policies, and we are not responsible for their practices.'],
    ['Cookies','We may use cookies to remember your preferences and understand how visitors use the site. You can turn off cookies in your browser settings, though some features may not work as intended.'],
    ['Data security','We use reasonable safeguards to protect your information, but no method of transmission over the internet is completely secure.'],
    ['Children','This site is not intended for children under 13, and we do not knowingly collect information from them.'],
    ['Your choices','You may ask us to update or delete the information you have given us, or to stop contacting you, by reaching out at '+(reach||'the contact information below')+'.'],
    ['Changes to this policy','We may update this policy from time to time. Changes take effect when posted on this page.'],
    ['Contact',who+'. Office: '+where+'.'+(reach?' Reach us at '+reach+'.':'')]]);
  const terms=legalPage('Terms of Use',[
    [null,'These Terms of Use apply to your use of this website, operated by '+who+'. By using the site, you agree to these terms.'],
    ['Information only','Content on this site, including home value estimates, payment calculators and market information, is for general information only. It is not an appraisal and is not legal, tax, mortgage or financial advice. Estimates are not guaranteed.'],
    ['Listing information','Property listings and data are deemed reliable but not guaranteed and should be independently verified. Listings may be sold, withdrawn or changed without notice. Square footage, acreage, school and tax information should be confirmed.'],
    ['No agency relationship','Using this website, sending a form or receiving information does not create an agency or brokerage relationship. A brokerage relationship with '+firm+' begins only when you sign a written agreement as required by Iowa law.'],
    ['Brokerage','Each Office Is Independently Owned and Operated. '+person+' is licensed to practice real estate in the State of Iowa.'],
    ['Fair housing','We are committed to the letter and spirit of the federal Fair Housing Act and the Iowa Civil Rights Act. We do not discriminate on the basis of race, color, religion, sex, disability, familial status, national origin, sexual orientation, gender identity or any other protected class.'],
    ['Acceptable use','You agree not to copy, scrape or resell listing data, interfere with the site, or use it for any unlawful purpose. IDX listing data may be used only for your personal, non-commercial use.'],
    ['Third-party links','This site may link to other websites, such as listing search tools or maps. We are not responsible for the content or practices of those sites.'],
    ['Limitation of liability','To the extent allowed by law, '+person+' and '+firm+' are not liable for any loss arising from your use of this site or reliance on its content.'],
    ['Governing law','These terms are governed by the laws of the State of Iowa.'],
    ['Contact','Questions about these terms? Contact '+who+', '+where+'.']]);
  const idx=legalPage('MLS / IDX Disclaimer',[
    [null,'IDX/MLS listing data and attribution provided by the East Central Iowa Association of REALTORS® (ECIAAR). Information deemed reliable but not guaranteed.'],
    ['About this data','Listing information on this site comes from the Internet Data Exchange (IDX) program of the MLS. Listings held by brokerage firms other than '+firm+' are marked with the name of the listing brokerage.'],
    ['Personal use only','IDX information is provided exclusively for consumers’ personal, non-commercial use and may not be used for any purpose other than to identify prospective properties consumers may be interested in purchasing.'],
    ['Accuracy','All information, including square footage, lot size, school districts and taxes, should be independently verified. Data is updated regularly, but listings may change or no longer be available.'],
    ['Copyright','© '+today+' East Central Iowa Association of REALTORS®. All rights reserved.']]);

  /* ---------- footer on every page: brokerage, licensing and fair housing ---------- */
  const eho=()=>{ const d=h('span',{class:'rt-eho',role:'img','aria-label':'Equal Housing Opportunity'}); d.innerHTML='<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M6 22L24 8l18 14"/><path d="M11 19v21h26V19"/><path d="M17 26h14M17 32h14" stroke-width="3"/></svg><small>EQUAL HOUSING<br>OPPORTUNITY</small>'; return d; };
  const col=(t,items)=>h('div',null,h('h4',null,t),h('ul',null,items.filter(Boolean)));
  const li=(href,label)=>h('li',null,h('a',{href},label));
  const foot=h('footer',{class:'rt-foot'},h('div',{class:'rt-wrap'},
    h('div',{class:'rt-foot-g'},
      h('div',{class:'rt-foot-b'},h('b',null,pTitle),h('span',{class:'rt-foot-firm'},firm),kwMark('foot')),
      col('Explore',[li('#search','Search homes'),li('#buyers','Buyer guide'),li('#sellers','Seller guide'),li('#neighborhoods','Neighborhoods'),li('#about','About & contact')]),
      col('Contact',[C.tel?h('li',null,'Direct: ',h('a',{href:C.tel},C.phoneTxt)):null,offPhone?h('li',null,'Office: ',h('a',{href:'tel:+1'+offPhone.replace(/\D/g,'').slice(-10)},offPhone)):h('li',{class:'rt-offphone','data-slot':'officePhone',hidden:true}),C.email?h('li',null,h('a',{href:mail('')},C.email)):null,h('li',null,[offAddr,office].filter(Boolean).join(', '))])),
    h('div',{class:'rt-comply'},
      h('div',{class:'rt-comply-t'},
        /* Licensing line. To add Illinois or Wisconsin later, set x.licensedStates (for example "Illinois and Wisconsin") and it appends here. */
        h('p',null,'Each Office Is Independently Owned and Operated. Licensed to practice real estate in the State of Iowa'+(licMore?' and the State of '+licMore:'')+'.'+(licNo?' Iowa license #'+licNo+'.':'')),
        h('p',{class:'rt-idxblock',id:'r-idx-note'},idxText||'IDX/MLS listing data and attribution provided by the East Central Iowa Association of REALTORS\u00ae (ECIAAR). Information deemed reliable but not guaranteed.'),
        h('p',{class:'rt-legal-links'},'\u00a9 '+today+' All rights reserved.  ',h('a',{href:'#privacy'},'Privacy Policy'),'  \u00b7  ',h('a',{href:'#terms'},'Terms of Use'),'  \u00b7  ',h('a',{href:'#idx'},'MLS / IDX Disclaimer'))),
      h('div',{class:'rt-comply-l'},ehoLogo?h('img',{class:'rt-clogo',src:ehoLogo,alt:'Equal Housing Opportunity'}):eho(),realtorLogo?h('img',{class:'rt-clogo',src:realtorLogo,alt:'REALTOR\u00ae'}):h('span',{class:'rt-realtor',role:'img','aria-label':'REALTOR'},h('b',null,'R'),h('small',null,'REALTOR\u00ae'))))));

  /* text button that stays on screen on phones */
  const fab=sms?h('a',{class:'rt-fab',href:sms+'?&body='+encodeURIComponent('Hi '+first+', I found you on your website. ')},ico('chat',18,''),'Text '+first):null;

  /* ---------- pages ---------- */
  const pgHead=(kick,title,sub)=>h('header',{class:'rt-pghead'},h('div',{class:'rt-wrap'},h('span',{class:'rt-kick'},kick),h('h1',null,title),sub?h('p',null,sub):null,title.indexOf(person)>=0?h('p',{class:'rt-firm-line'},firm):null));
  const PG=(id,...kids)=>h('div',{class:'rt-pg','data-pg':id,hidden:true},...kids);
  /* ---------- home sections laid out like the reference site ---------- */
  const IMGS=['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1800&q=75','https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=75','https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1800&q=75','https://images.unsplash.com/photo-1758448756207-54505680d130?auto=format&fit=crop&w=1800&q=75','https://images.unsplash.com/photo-1706808849777-96e0d7be3bb7?auto=format&fit=crop&w=1800&q=75','https://images.unsplash.com/photo-1761013320045-d29e4f10bcbc?auto=format&fit=crop&w=1800&q=75'];
  const G2=guides.length?guides:areas.map(n=>({n,t:''}));
  const areaPanels=G2.length?h('section',{class:'rt-apanels'},G2.slice(0,2).map((g,i)=>{ const im=h('img',{src:areaImg(g.n,IMGS[i]),alt:''}); im.onerror=()=>{ im.src=IMGS[2]; };
    return h('div',{class:'rt-apanel'},im,h('div',{class:'rt-apanel-in rv'},h('h2',null,S(g.n)),S(g.t)?h('p',null,S(g.t)):null,h('a',{class:'rt-btn line',href:'#search',onclick:()=>{ sQ.value=S(g.n)+', IA'; }},'Search Homes in '+S(g.n)))); })):null;
  const whoBand=h('section',{class:'rt-who'},h('img',{class:'rt-who-bg',src:IMGS[3],alt:''}),h('div',{class:'rt-wrap rt-who-in rv'},
    h('span',{class:'rt-kick'},'Who I am'),h('h2',null,'Local. Honest. On your side.'),h('p',null,String(C.about||'').split('\n').slice(-1)[0]),h('a',{class:'rt-btn solid',href:'#about'},'Meet '+first)));
  const bestHead=h('div',{class:'rt-wrap rt-best-h rv'},h('span',{class:'rt-kick'},'Simply the best'),h('h2',null,'The right home is closer than you think.'));
  const guidesHome=G2.length?h('section',{class:'rt-sec gray'},h('div',{class:'rt-wrap'},head('Neighborhoods','Our local market guides'),
    h('div',{class:'rt-mguides'},G2.slice(0,4).map((g,i)=>h('a',{class:'rt-mguide rv',href:'#neighborhoods'},h('img',{src:areaImg(g.n,IMGS[(i+2)%6]),alt:''}),h('div',null,h('h3',null,S(g.n)),h('span',null,'Learn More',ico('arrow',13,'')))))))):null;
  const trust=h('section',{class:'rt-sec'},h('div',{class:'rt-wrap rt-bio'},photo?h('img',{class:'rt-bio-ph rv',src:photo,alt:pTitle+', '+firm}):null,
    h('div',{class:'rv'},h('span',{class:'rt-kick'},'REALTOR\u00ae'),h('h2',null,pTitle),h('p',{class:'rt-firm-line'},firm),h('p',{class:'rt-bio-t'},String(C.about||'').split('\n')[0]),
      h('ul',{class:'rt-trust'},[['Trusted agent','Clear answers and honest advice at every step.'],['Local expert','Lives in the '+areaTxt+' area and knows the neighborhoods.'],['Prompt response','Calls, texts and emails answered fast.']].map(([t,d])=>h('li',null,h('b',null,t),h('span',null,d)))),
      btn('dark',null,'Schedule a Consultation',false,go('r-consult')))));
  const alN=inp('email','Email address *',true), alOk=h('p',{class:'rt-done-line',hidden:true});
  const alerts=h('section',{class:'rt-alerts'},h('div',{class:'rt-wrap rt-alerts-in rv'},h('div',null,h('h2',null,'Sign up for property alerts & more'),h('p',null,'Get new listings, open houses and market updates from '+first+'.')),
    h('form',{class:'rt-alerts-f',novalidate:true,onsubmit:e=>{ e.preventDefault(); if(!alN.value.trim()){ alOk.hidden=false; alOk.textContent='Please add your email.'; return; } send('Property alerts sign-up',['Please send me property alerts and market updates.','',alN.value]); alOk.hidden=false; alOk.textContent='Thank you! You are on the list.'; }},alN,h('button',{type:'submit',class:'rt-btn gold'},'Submit'),h('p',{class:'rt-unsub'},'Unsubscribe at any time. ',h('a',{href:'#privacy'},'View our Privacy Policy'),'.'),alOk)));
  const workWith=h('section',{class:'rt-work'},h('div',{class:'rt-wrap rt-work-in rv'},h('span',{class:'rt-kick'},'Work with us'),h('h2',null,'Ready to make your move?'),h('p',null,'Whether you are buying, selling or just curious about the market, '+first+' is here to help.'),
    h('div',{class:'rt-row'},h('a',{class:'rt-btn gold',href:'#about'},'Contact Us'),btn('line',null,'Schedule a Consultation',false,go('r-consult')))));
  const homePg=h('div',{class:'rt-pg','data-pg':''},hero,trust,areaPanels,featured,h('section',{class:'rt-best'},bestHead,cards),guidesHome,proof,homeValue,alerts,workWith);
  const pages=[homePg,
    PG('search',pgHead('Property search','Search homes for sale','Filter by price, beds, baths, property type and acreage, then save your search to get new listings first.'),searchPage),
    PG('buyers',pgHead('Buyer guide','Buying a home in the '+areaTxt+' area','Step by step, from pre-approval to closing day.'),buy,consult('r-consult-b','Buying a home')),
    PG('sellers',pgHead('Seller guide','Selling your home in the '+areaTxt+' area','How we price, prepare and market your home, start to finish.'),sell,consult('r-consult-s','Selling a home')),
    PG('neighborhoods',pgHead('Neighborhood guides','Find your community','Lifestyle highlights for the towns '+first+' knows best. Ask for the latest market report for any area.'),areasSec,h('section',{class:'rt-sec gray'},h('div',{class:'rt-wrap rt-stats'},h('div',null,h('span',{class:'rt-kick'},'Market stats'),h('h2',null,'Want the numbers for your neighborhood?'),h('p',{class:'rt-cp'},'Median sale price, days on market and homes for sale change every month. '+first+' will send you a free, up-to-date market report for any area.')),btn('gold',null,'Request a Market Report',false,()=>send('Market report request',['Hi '+first+', please send me the latest market report for my area.','Area: ','']))))),
    PG('about',pgHead('About & contact','Meet '+person),about,factsRow?factsRow.cloneNode(true):null,follow,contact,consult('r-consult','')),
    PG('privacy',pgHead('Legal','Privacy Policy'),privacy),PG('terms',pgHead('Legal','Terms of Use'),terms),PG('idx',pgHead('Legal','MLS / IDX Disclaimer'),idx)];
  const page=h('div',{class:'rt lux'},nav,h('main',{class:'rt-main'},pages),foot,fab);
  const route=()=>{ const cur=curPage(); pages.forEach(p=>p.hidden=p.dataset.pg!==cur); nav.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('on',(a.dataset.nav==='home'?'':a.dataset.nav)===cur));
    if(pendingScroll){ const id=pendingScroll; pendingScroll=''; requestAnimationFrame(()=>scrollTo(id)); } else window.scrollTo(0,0);
    page.querySelectorAll('.rt-pg:not([hidden]) .rv').forEach(e=>e.classList.add('rv-on')); };
  addEventListener('hashchange',route); setTimeout(route,0);
  const onScroll=()=>{ if(!nav.isConnected){ removeEventListener('scroll',onScroll); return; } if(fab) fab.classList.toggle('on',scrollY>400); };
  addEventListener('scroll',onScroll,{passive:true});
  return page;
}
/* ===================== MARKETING PLAN (Riverbend offer for a demo's business) ===================== */
/* Website plans: keep in step with the Pricing section of the homepage (tools/homepage_source.html).
   PRICING_V3 switches the demos to Agreement 3.0 pricing; flip it to true only when the owner approves the new pricing. */
const PRICING_V3=true;
const MK_WEB_21=[
  {id:'web1',name:'Starter',price:109,per:'mo',label:'per month, $0 down (12-month agreement). Or $499 upfront + $50/mo, save $209',what:'Everything you need to get your business online. 100% custom, no per-page pricing. $0 down at $109 a month with a 12-month agreement, or $499 upfront then $50 a month, month-to-month.',more:["Fully custom website, pages based on your business needs","Mobile-friendly design, hosting and SSL","SEO foundation and Google Business Profile setup","Website security and maintenance","1 website update per month, done within 3 business days","Standard email support"],idea:()=>''},
  {id:'web2',name:'Custom (most popular)',price:179,per:'mo',label:'per month, $0 down (12-month agreement). Or $999 upfront + $75/mo, save $249',what:'Built for businesses ready to grow. $0 down at $179 a month with a 12-month agreement, or $999 upfront then $75 a month, month-to-month.',more:["Everything in Starter","3 website updates per month, done within 2 business days","Priority business-hours support","Ongoing SEO and local search optimization","Google Business Profile assistance","Analytics and a quarterly performance review","Select new features: forms, galleries, booking, menus and integrations"],idea:()=>''},
  {id:'web3',name:'Premium (24/7 support)',price:349,per:'mo',label:'per month, $0 down (12-month agreement). Or $2,499 upfront + $100/mo, save $489',what:'Our highest level of service, with 24/7 support availability from a real person on our team. $0 down at $349 a month with a 12-month agreement, or $2,499 upfront then $100 a month, month-to-month.',more:["Everything in Custom","Unlimited website updates, routine ones within 1 business day","24/7 support availability: critical emergencies get priority attention around the clock","Major redesigns, custom features and new functionality, planned with you","Advanced ongoing SEO management","Monthly performance reports and strategy consultation","Dedicated account contact"],idea:()=>''}
];
const MK_WEB_V3=[
  {id:'web1',name:'Starter',price:249,per:'mo',label:'per month, $0 down (12-month minimum). Or $999 upfront + $149/mo (6-month minimum), save $1,200 a year',what:'A professional site to get your business online.',opts:{z:249,zmin:'12-month minimum, then month-to-month',up:999,then:149,save:'$1,200',umin:'6-month minimum, then month-to-month'},more:["Custom designed website", "Unlimited routine website updates", "Secure hosting and maintenance", "Standard business-hours support"],always:true,idea:()=>''},
  {id:'web2',name:'Custom',price:399,per:'mo',label:'per month, $0 down (12-month minimum). Or $1,499 upfront + $249/mo (6-month minimum), save $1,800 a year',what:'A more personalized site for growing businesses.',opts:{z:399,zmin:'12-month minimum, then month-to-month',up:1499,then:249,save:'$1,800',umin:'6-month minimum, then month-to-month'},more:["Everything included in Starter", "Enhanced custom design", "Expanded website functionality", "More personalized user experiences", "Priority business-hours support"],always:true,badge:'Most popular',idea:()=>''},
  {id:'web3',name:'Premium',price:499,per:'mo',label:'per month, $0 down (12-month minimum). Or $1,999 upfront + $299/mo (6-month minimum), save $2,400 a year',what:'Advanced design, features and 24/7 support.',opts:{z:499,zmin:'12-month minimum, then month-to-month',up:1999,then:299,save:'$2,400',umin:'6-month minimum, then month-to-month'},more:["Everything included in Custom", "Premium custom website development", "Advanced interactive design", "24/7 emergency support"],always:true,idea:()=>''}
];
const MK_WEB=PRICING_V3?MK_WEB_V3:MK_WEB_21;
/* Old per-demo plan wording saved in demo data, brought up to date under the new pricing */
const V3TXT=t=>!PRICING_V3||typeof t!=='string'?t:t.replace(/\$499 setup, low monthly upkeep\./g,'$0 down, or a $999 development fee.').replace(/Your own website, \$499 setup/g,'Your own custom website, $0 down').replace(/2 small updates a month(, handled by us)?/g,'Unlimited routine website updates').replace(/Your 2 small updates/g,'Your routine updates');
const MK_SOCIAL=[
  {id:'soc1',more:["3 posts a week, shared to both your Facebook and Instagram pages", "We write the captions and make the graphics for your specials, events and drawings", "We use photos you send us from your phone, cropped and touched up", "Posts go out on a set schedule, timed for when your customers are online", "You see and approve the month's plan before anything posts", "A short report each month: reach, new followers and your best posts"],name:'Social Starter',price:90,per:'mo',what:'We run your Facebook and Instagram: 3 posts a week in total, shared to both pages, about your food, specials and events. Plus a short monthly report.',idea:C=>C.specials[0]?'Posts every week for '+C.specials[0].title+', with photos.':''},
  {id:'soc2',more:["Everything in Social Starter", "Weekly stories for the day's special, live music and last-minute news", "2 short Reels a month, edited from video clips you send us", "We answer comments and messages for you and flag anything that needs you", "Reminder posts before events like live music and your monthly drawing"],name:'Social Growth',price:199,per:'mo',what:'The same 3 posts a week, plus weekly stories, 2 short Reels a month, and we answer comments and messages for you.',idea:C=>{ const f=pickFavs(C)[0]; return f?'A short Reel of your '+f.name+' to show people what they are missing.':''; }}
];
const MK=[
  {id:'club',more:["A sign-up form on your website, plus a QR code you can post at the bar", "We write and send your specials and event news to everyone on the list", "Text or email, whichever your customers prefer", "Opt-in only, with an easy way to unsubscribe", "A monthly count of how many people have joined"],name:'Email or text club for specials',price:49,per:'mo',what:'Guests sign up on your site, and we send your specials and events to them for you.',idea:C=>C.specials[0]?'A text to your club before '+C.specials[0].title+(C.specials[0].when?' ('+C.specials[0].when+')':'')+'.':''},
  {id:'qr',more:["Table tents designed to match your logo and colors", "The QR code opens your live website menu, so price changes never mean reprinting", "Links to your specials and your Facebook page in the same scan", "Print-ready files you can take to any printer"],name:'QR menu and table tents',price:75,per:'one-time',what:'Table tents with a QR code that opens your menu, specials and social pages.',idea:()=>''},
  {id:'order',name:'Online ordering or reservations setup',price:150,per:'one-time',label:'one-time setup fee',more:["Carry-out ordering right from your website, with orders sent to you by email or text", "Or we connect DoorDash, Grubhub and Uber Eats so they show up on your site", "Reservations or call-ahead requests instead, if that fits you better", "We set it up, test it and walk your staff through it"],what:'We connect online ordering, carry-out or reservations to your website. One-time $150 setup fee.',idea:()=>'We can connect apps like DoorDash, Grubhub and Uber Eats, so customers can order from your website.'},
  {id:'gbp',name:'Google Business Profile management only',price:99,per:'mo',what:'We manage your Google Business Profile for you, so customers searching nearby find current hours, photos and details.',more:["Keep your hours, contact details and photos current on Google","Post updates to your profile","Available on its own, without a website plan"],idea:()=>''},
  {id:'photo',name:'Professional photo shoot',price:150,range:'$150 to $300',per:'one-time',label:'one-time, price depends on the shoot',what:'A professional photo shoot of your business, your work or your products, for your website and social pages.',more:["Real photos of your own business instead of stock images","Edited and ready to use on your website and social pages"],idea:()=>''},
  {id:'logo',name:'Logo or wordmark',price:150,range:'$150 to $250',per:'one-time',label:'one-time, price depends on the project',what:'A new logo or wordmark for your business, designed to match your website.',more:["Designed around your business name and style","Files you can use on your website, signs and print"],idea:()=>''}
];
function bbMkArt(){
  const L=[['Corned beef on wheat',{bread:'Wheat',meat:'Corned beef',cheese:'Swiss',tops:['Sauerkraut'],sauce:'Thousand Island',heat:'Toasted'}],
    ['Roast beef on a pretzel roll',{bread:'Pretzel roll',meat:'Roast beef',cheese:'Cheddar',tops:['Onion','Lettuce'],sauce:'Horseradish',heat:'Toasted'}],
    ['Chicken salad croissant',{bread:'Croissant',meat:'Chicken salad',cheese:'Provolone',tops:['Lettuce','Tomato'],sauce:'Mayo',heat:'Cold',side:'Homemade chips'}],
    ['Garden veggie on a bagel',{bread:'Bagel',meat:'Veggie',cheese:'Provolone',tops:['Lettuce','Tomato','Onion','Peppers','Pickles'],sauce:'Honey mustard',heat:'Cold',drink:'Cold brew'}]];
  const art=h('div',{class:'mp-bbart'}), cap=h('figcaption',null,''); let i=0;
  const show=()=>{ if(!art.isConnected&&i>0){ clearInterval(t); return; } const e=L[i%L.length]; art.innerHTML=bbSvg(Object.assign({side:'No side',drink:'No drink'},e[1]),'bb-stack',false); cap.textContent='Now building: '+e[0]; i++; };
  const t=setInterval(show,4600); show();
  return h('figure',{class:'mp-photo mp-bbfig'},art,cap);
}
/* Service businesses (cleaning, tree care, auto, real estate...) get service wording instead of bar/restaurant wording */
function mkIsService(C){ if(['oldschool','coffeetree','monks','pancho','kalmes'].indexOf(C.variant)>=0) return false; if(document.body.classList.contains('t-trade')) return true;
  if(['chakra','realty','zephyr','mutual','homy','shadetree','abauto','cloud','kcwash','bloom','elawn'].indexOf(C.variant)>=0) return true;
  return /clean|maid|tree|lawn|landscap|auto|motor|repair|mechanic|tire|realt|real estate|stone|granite|counter|window|door|glass|wheel|truck|salon|barber|plumb|electric|roof|hvac|heating|construct|contract|paint|pest|pool|moving|storage|vape|smoke|insur|law|dental|clinic|fitness|gym/i.test((C.name||'')+' '+(C.cat||'')); }
function mkServiceItem(m,C){ const t={
  club:{name:'Email or text list for reminders and deals',what:'Customers sign up on your site, and we send your seasonal reminders, deals and news to them for you.',more:['A sign-up form on your website, plus a QR code for your counter, truck or invoices','We write and send your reminders, deals and news to everyone on the list','Text or email, whichever your customers prefer','Opt-in only, with an easy way to unsubscribe','A monthly count of how many people have joined'],idea:'A reminder text before your busy season, with a link to book or call.'},
  qr:{name:'QR yard signs and review cards',what:'Yard signs, cards or truck magnets with a QR code that opens your website, estimate request or Google reviews.',more:['Yard signs for job sites, so neighbors can scan and ask for an estimate','Small cards or stickers to leave with customers so they can scan and leave a Google review','Designed to match your logo and colors','The QR code opens your live website, so changes never mean reprinting','Print-ready files you can take to any printer'],idea:'Put a sign in the yard while you work. Neighbors scan it and ask for an estimate.'},
  order:{name:'Online booking or quote requests setup',what:'We connect online booking, appointment requests or a quote form to your website. One-time $150 setup fee.',more:['A booking or quote request form on your website, sent to you by email or text','Or we connect the scheduling app you already use','Customers can send photos of the job with their request','We set it up, test it and walk you through it'],idea:'Customers can request an estimate or book a time right from your website, any time of day.'}}[m.id];
  if(C.variant==='bloom'){ const bl={
    club:{name:'Text list for flash days and openings',what:'Clients sign up on your site, and we text them your flash days, last-minute openings and news for you.',more:['A sign-up form on your website, plus a QR code for your counter and cards','We write and send your flash days, openings and news to everyone on the list','Text or email, whichever your clients prefer','Opt-in only, with an easy way to unsubscribe','A monthly count of how many people have joined'],idea:'A text when a spot opens up this week, with a link to book.'},
    qr:{name:'QR aftercare cards',what:'Small cards you hand out after every tattoo. The QR code opens an aftercare page on your website with your own instructions, and can link to your Google reviews.',more:['An aftercare page on your website, written with your instructions','Cards designed to match your shop, with a QR code on each one','The QR code opens your live page, so changes never mean reprinting','Add a second QR code or link for leaving a Google review','Print-ready files you can take to any printer'],idea:'Hand one to every client after their session. They scan it for aftercare and leave a review when they are happy.'}}[m.id];
    if(bl) return Object.assign({},m,{name:bl.name,what:bl.what,more:bl.more,idea:()=>bl.idea}); }
  if(!t) return m; return Object.assign({},m,{name:t.name,what:t.what,more:t.more,idea:()=>t.idea}); }
function marketing(C){
  const money=n=>'$'+n.toLocaleString('en-US');
  const unit=m=>m.label||(m.per==='mo'?'per month':'one-time');
  const today=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
  const ovr=(k,id)=>{ const o=C.x[k]; return o&&typeof o==='object'&&typeof o[id]==='string'?o[id]:''; };
  /* Special deal pricing (x.mkDeal = {planId:{z,up,then}}): regular prices struck through, deal prices shown, savings computed */
  const dealOf=m=>{ const d=C.x.mkDeal&&typeof C.x.mkDeal==='object'?C.x.mkDeal[m.id]:null; if(!d||!m.opts) return null; const z=+d.z, up=+d.up, th=+d.then; return (z>0&&up>0&&th>0&&z>th)?{z,up,then:th}:null; };
  const dealOpts=(m,d)=>[
    h('div',{class:'mo-opt mo-deal'},h('em',null,'$0 down'),h('s',{class:'mo-was'},money(m.opts.z)+' a month'),h('b',null,money(d.z)),h('span',null,'per month'),h('small',null,m.opts.zmin+'.')),
    h('div',{class:'mo-opt mo-opt2 mo-deal'},h('em',null,'Pay upfront and save'),h('s',{class:'mo-was'},money(m.opts.up)+' down, then '+money(m.opts.then)+' a month'),h('b',null,money(d.up)),h('span',null,'down payment'),h('small',null,'Then '+money(d.then)+' a month ('+'was '+money(m.opts.then)+'). '+m.opts.umin+'.'),h('strong',{class:'mo-sv'},'Saves '+money((d.z-d.then)*12)+' a year vs. $0 down'))];
  const offer=(m,ix,kind)=>{ const ov=C.x.mkIdeas&&typeof C.x.mkIdeas==='object'?C.x.mkIdeas[m.id]:''; const idea=(typeof ov==='string'&&ov)||m.idea(C);
    return h('article',{class:'mo-item mo-'+kind+(m.opts?' mo-has2':'')},
      h('div',{class:'mo-num'},String(ix+1).padStart(2,'0')),
      h('div',{class:'mo-body'},
        h('h3',null,ovr('mkName',m.id)||m.name,m.badge?h('span',{class:'mo-badge'},m.badge):null),
        h('p',{class:'mo-what'},ovr('mkWhat',m.id)||m.what),
        (()=>{ const om=C.x.mkMore&&typeof C.x.mkMore==='object'&&Array.isArray(C.x.mkMore[m.id])?C.x.mkMore[m.id].filter(t=>typeof t==='string'):null; const OLDP3=[['Everything in Essentials, no setup fee','Everything included in Starter'],['Everything in Growth','Everything included in Custom'],['Unlimited updates within 24 hours','Unlimited routine website updates'],['Same-day updates','24/7 priority support for critical website emergencies'],['2 small updates a month, handled by us','Unlimited routine website updates'],['Custom 3-page mobile-ready website','Professionally designed custom website'],['Weekly Google posts and photo updates','Advanced website functionality'],['Quarterly design refresh','Advanced interactive design'],['Local SEO tune-ups and a yearly design refresh','Foundational SEO setup']]; const OLDP=[['Everything in Essentials, no setup fee','Everything included in Starter'],['Everything in Growth','Everything included in Custom'],['You own the site files once setup is paid','You own the site files once setup is paid upfront'],['Unlimited updates within 24 hours','3 website updates per month, priority business-hours support'],['Same-day updates','Unlimited updates and 24/7 support availability'],['2 small updates a month, handled by us','1 website update per month'],['Custom 3-page mobile-ready website','Fully custom website, no per-page pricing'],['Weekly Google posts and photo updates','Advanced ongoing SEO management'],['Quarterly design refresh','Monthly strategy consultation'],['Local SEO tune-ups and a yearly design refresh','Local SEO tune-ups']]; const fixOld=t=>{ for(const [x,y] of (PRICING_V3?OLDP3:OLDP)) if(t===x) return y; return t; }; const L=om?(/^web/.test(m.id)?om.map(fixOld):om):m.more; return (C.mkMore||m.always)&&L?h('ul',{class:'mo-more'},L.map(t=>h('li',null,t))):null; })(),
        idea?h('div',{class:'mo-ex'},h('span',null,'Example for '+C.name),h('p',null,idea)):null),
      h('div',{class:'mo-price'+(m.opts?' mo-two':'')},m.opts?(dealOf(m)?dealOpts(m,dealOf(m)):[h('div',{class:'mo-opt'},h('em',null,'$0 down'),h('b',null,money(m.opts.z)),h('span',null,'per month'),h('small',null,m.opts.zmin)),h('div',{class:'mo-opt mo-opt2'},h('em',null,'Pay upfront and save'),h('b',null,money(m.opts.up)),h('span',null,'one-time development fee'),h('small',null,'Then '+money(m.opts.then)+' a month. '+m.opts.umin+'. Saves '+m.opts.save+' a year.'))]):[h('b',null,m.range||money(m.price)),(()=>{ const u=unit(m), ix2=u.indexOf('. Or '); if(kind==='plan'&&ix2>0) return [h('span',null,u.slice(0,ix2)),h('div',{class:'mo-alt'},h('em',null,'Or pay upfront'),h('strong',null,u.slice(ix2+5).replace(/^(\$[\d,]+ upfront)/,'$1')))]; return h('span',null,u); })()])); };
  const soc=[C.fb?h('a',{href:C.fb,target:'_blank',rel:'noopener'},'Facebook'):null,C.ig?h('a',{href:C.ig,target:'_blank',rel:'noopener'},'Instagram'):null].filter(Boolean);
  const hide=(Array.isArray(C.x.mkHide)?C.x.mkHide.filter(x=>typeof x==='string'):[]).concat(C.mkHide);
  const SVC=mkIsService(C);
  const svcWeb=m=>!SVC?m:Object.assign({},m,{what:m.what.replace('For busy businesses that want','For businesses that want'),more:m.more.map(t=>t.replace('Monthly event and specials promo banner','Monthly promo banner for your deals and seasonal services').replace('Weekly specials and events banners','Weekly deals and seasonal promo banners').replace('Review requests: QR table cards and a text link','Review requests: QR cards and a text link').replace('Menu or services setup','Services and pricing setup'))});
  const svcSoc=m=>!SVC?m:Object.assign({},m,{more:m.more.map(t=>t.replace('your specials, events and drawings','your services, jobs and deals').replace("the day's special, live music and last-minute news",'jobs in progress, before-and-afters and openings in your schedule').replace('Reminder posts before events like live music and your monthly drawing','Reminder posts before your busy seasons and deals')),what:m.what.replace(/about your food, specials and events/,'about your work, services and deals')});
  const adds=MK.filter(m=>hide.indexOf(m.id)<0).map(m=>SVC?mkServiceItem(m,C):m), plans=MK_SOCIAL.filter(m=>hide.indexOf(m.id)<0).map(svcSoc);
  const webs=MK_WEB.filter(m=>hide.indexOf(m.id)<0).map(svcWeb); let sn=0; const num=()=>String(++sn).padStart(2,'0');
  /* optional recommended package, priced from the live plan list so totals stay right */
  const pickBox=()=>{ const ids=Array.isArray(C.x.mkPick)?C.x.mkPick.filter(x=>typeof x==='string'):[]; const all=MK_WEB.concat(MK_SOCIAL,MK); const items=ids.map(id=>all.find(m=>m.id===id)).filter(Boolean); if(!items.length) return null;
    const mo=items.filter(m=>m.per==='mo').reduce((a,m)=>a+m.price,0), once=items.filter(m=>m.per!=='mo').reduce((a,m)=>a+m.price,0);
    return h('div',{class:'mp-pick'},h('div',{class:'mp-pick-h'},typeof C.x.mkPickTitle==='string'&&C.x.mkPickTitle?C.x.mkPickTitle:'Recommended starting plan'),
      h('ul',null,items.map(m=>h('li',null,h('span',null,ovr('mkName',m.id)||m.name),h('b',null,(m.range||money(m.price))+(m.per==='mo'?'/mo':' one-time'))))),
      h('div',{class:'mp-pick-t'},h('span',null,'Total'),h('b',null,(mo?money(mo)+'/mo':'')+(mo&&once?' + ':'')+(once?money(once)+' one-time':''))),
      typeof C.x.mkPickNote==='string'&&C.x.mkPickNote?h('p',{class:'mp-pick-n'},C.x.mkPickNote):null,
      playList().length?h('button',{type:'button',class:'mp-pick-go',onclick:()=>{ const t=document.getElementById('mk-play'); if(t) t.scrollIntoView({behavior:'smooth'}); }},'See what we will do for each package'):null); };
  /* plan-by-plan playbook: what we do, a sample month and real examples */
  const playList=()=>(Array.isArray(C.x.mkPlay)?C.x.mkPlay:[]).filter(p=>p&&typeof p.id==='string'&&typeof p.t==='string');
  const playSec=()=>{ const list=playList(); if(!list.length) return null; const all=MK_WEB.concat(MK_SOCIAL,MK); const picks=Array.isArray(C.x.mkPick)?C.x.mkPick:[];
    const L=v=>typeof v==='string'?v.split('|').map(t=>t.trim()).filter(Boolean):[];
    const col=(title,items,cls)=>items.length?h('div',{class:'mk-pc '+(cls||'')},h('h4',null,title),h('ul',null,items.map(t=>{ const m=t.match(/^([^:]{2,24}):\s*(.+)$/); return h('li',null,m&&cls==='month'?[h('b',null,m[1]),' ',m[2]]:t); }))):null;
    return h('section',{id:'mk-play'},
      h('div',{class:'mp-label'},h('span',null,num()),typeof C.x.mkPlayTitle==='string'&&C.x.mkPlayTitle?C.x.mkPlayTitle:'What we will do for you'),
      h('p',{class:'mp-sub'},typeof C.x.mkPlaySub==='string'&&C.x.mkPlaySub?C.x.mkPlaySub:'Plan by plan: what comes with each package, what a month looks like and real examples.'),
      h('div',{class:'mk-play'},list.map(p=>{ const m=all.find(x=>x.id===p.id); const price=m?(m.range||money(m.price))+(m.per==='mo'?'/mo':' one-time'):'';
        return h('article',{class:'mk-pl'+(picks.indexOf(p.id)>=0?' pick':'')},
          h('div',{class:'mk-pl-h'},h('div',null,picks.indexOf(p.id)>=0?h('span',{class:'mk-tag'},'In the recommended plan'):null,h('h3',null,p.t),typeof p.w==='string'&&p.w?h('p',null,V3TXT(p.w)):null),price?h('b',{class:'mk-pl-p'},price):null),
          h('div',{class:'mk-pl-g'},col('What we do',L(V3TXT(p.d)),'do'),col('A sample month',L(V3TXT(p.m)),'month'),col('Real examples',L(p.e),'ex'))); })),
      typeof C.x.mkPlayNote==='string'&&C.x.mkPlayNote?h('p',{class:'mk-play-n'},C.x.mkPlayNote):null); };
  const secWeb=()=>webs.length?h('section',null,
        h('div',{class:'mp-label'},h('span',null,num()),'Website plans'),
        h('p',{class:'mp-sub'},'Hosting, security and a real person handling updates come with every plan. Choose one.'),
        h('div',{class:'mo-list'},webs.map((m,i)=>offer(m,i,'plan')))):null;
  const secSoc=()=>h('section',null,
        h('div',{class:'mp-label'},h('span',null,num()),'Social media management'),
        h('p',{class:'mp-sub'},'Monthly plans. Choose one.'),
        h('div',{class:'mo-list'},plans.map((m,i)=>offer(m,i,'plan'))));
  const secAdd=()=>h('section',null,
        h('div',{class:'mp-label'},h('span',null,num()),'Add-ons'),
        h('p',{class:'mp-sub'},'Add any of these to a plan.'),
        h('div',{class:'mo-list'},adds.map((m,i)=>offer(m,i,'add'))));
  return h('div',{class:'mp'+(/^[a-z]{3,20}$/.test(C.variant||'')?' mk-'+C.variant:'')},
    h('header',{class:'mp-bar'},h('div',{class:'mp-in'},
      h('span',{class:'mp-brand'},'Riverbend Web Co.'),
      h('a',{class:'mp-back',href:'?d='+encodeURIComponent(slug)},'View website demo'))),
    h('section',{class:'mp-cover'},h('div',{class:'mp-in'},
      h('div',{class:'mp-cover-l'},
        okUrl(C.x.mkLogo)?h('img',{class:'mp-wlogo',src:okUrl(C.x.mkLogo),alt:C.name}):null,
        typeof C.x.mkWord==='string'&&C.x.mkWord?h('div',{class:'mp-word'},C.x.mkWord):null,
        h('div',{class:'mp-eyebrow'},'Marketing proposal'),
        h('h1',null,(typeof C.x.mkTitle==='string'&&C.x.mkTitle)||'Website and local marketing for '+(C.name||'your business')),
        h('p',null,(typeof C.x.mkLead==='string'&&C.x.mkLead)||'Your own website first, then a simple monthly plan to keep '+(C.name||'your business')+' in front of local customers on Google, Facebook and Instagram.'),
        pickBox()),
      h('dl',{class:'mp-meta'},
        h('div',null,h('dt',null,'Prepared for'),h('dd',null,C.name||'')),
        h('div',null,h('dt',null,'Prepared by'),h('dd',null,'Riverbend Web Co., Dubuque')),
        h('div',null,h('dt',null,'Date'),h('dd',null,today)),
        soc.length?h('div',null,h('dt',null,'Pages we would manage'),h('dd',null,soc.map((a,i)=>[i?', ':'',a]))):null),
      C.logo?h('img',{class:'mp-logo',src:C.logo,alt:C.name}):null,
      C.variant==='bigbill'?bbMkArt():null,
      okUrl(C.x.mkPhoto)?h('figure',{class:'mp-photo'},bg(h('div',{class:'ph'}),okUrl(C.x.mkPhoto)),typeof C.x.mkCap==='string'&&C.x.mkCap?h('figcaption',null,C.x.mkCap):null):null)),
    h('main',{class:'mp-in mo'},
      playSec(),
      (C.x.mkSocLast?[secWeb,secAdd,secSoc]:[secWeb,secSoc,secAdd]).map(f=>f()),
      h('p',{class:'mp-fine mo-fine'},'Every website plan includes a fully custom design, desktop and mobile optimization, secure hosting and SSL, unlimited routine updates, ongoing maintenance, security monitoring, foundational SEO and Google Business Profile setup assistance. Prices are for Riverbend Web Co. services. Marketing plans and add-ons can be added to any website plan. Every term is in the service agreement.')));
}
function mapBox(label,href,fill){
  const NS='http://www.w3.org/2000/svg', s=document.createElementNS(NS,'svg'); s.setAttribute('viewBox','0 0 320 170'); s.setAttribute('aria-hidden','true'); if(fill) s.setAttribute('preserveAspectRatio','xMidYMid slice');
  s.innerHTML='<rect width="320" height="170" fill="#1a1a1e"/><g stroke="#2c2c32" stroke-width="7"><path d="M0 40h250M0 95h240M0 145h230M60 0v170M130 0v170M200 0v170"/></g><g stroke="#3a3a42" stroke-width="2"><path d="M0 68h245M0 120h235M95 0v170M165 0v170"/></g><path d="M262 0 C 240 50, 290 90, 262 170 L320 170 L320 0Z" fill="#1e3a5f"/><circle cx="130" cy="95" r="18" fill="rgba(232,163,61,.2)"/><path d="M130 72c-8 0-14 6-14 14 0 10 14 22 14 22s14-12 14-22c0-8-6-14-14-14z" fill="var(--gold)"/><circle cx="130" cy="86" r="5" fill="#1a1205"/>';
  const t=document.createElementNS(NS,'text'); t.setAttribute('x','66'); t.setAttribute('y','91'); t.setAttribute('fill','#6b6b74'); t.setAttribute('font-size','8'); t.setAttribute('font-family','sans-serif'); t.textContent=label; s.append(t);
  return h('div',{class:'mapbox'},s,href?h('a',{href,target:'_blank',rel:'noopener',class:'map-go'},'Directions →'):null);
}

/* ===================== LOUNGE (Ember & Oak design) ===================== */
function lounge(C){
  const G=groups(C.items,'Menu');
  const drinkKey=G.names.find(k=>/drink|cocktail|bar|beer|wine|spirit|tap/i.test(k));
  const favs=C.items.filter(i=>i.desc).slice(0,3); if(favs.length<3) C.items.forEach(i=>{ if(favs.length<3&&favs.indexOf(i)<0) favs.push(i); });
  const nav=h('div',{class:'lg-nav'},
    C.logo?h('img',{src:C.logo,alt:C.name,class:'lg-logo-img'}):h('span',{class:'lg-logo'},C.name),
    h('nav',null,C.items.length?jump('l-menu','Menu'):null,drinkKey?jump('l-bar','Bar'):null,C.specials.length?jump('l-events','Events'):null,jump('l-events','Book an Event','rsv')));
  const heroEl=bg(h('section',{class:'lg-hero ph'},h('div',{class:'in'},
    h('span',{class:'lg-eyebrow'},[C.cat,C.city.split(',')[0]].filter(Boolean).join(' · ')),
    h('h2',null,C.tag||C.name),C.about?h('p',null,short(C.about,200)):null)),
    C.hero,'linear-gradient(0deg,rgba(12,10,9,.96) 8%,rgba(12,10,9,.35) 60%,rgba(12,10,9,.55))');
  const photos=h('div',{class:'lg-photos'},[0,1,2,3,4].map(i=>bg(h('div',{class:'ph'}),C.pic(i))));
  const chef=favs.length?h('section',{class:'lg-sec'},h('div',{class:'chef'},bg(h('div',{class:'ph'}),C.pic(5)),
    h('div',{class:'chef-body'},h('span',{class:'lg-eyebrow'},'House Favorites'),h('h3',null,'What our guests come back for'),C.about?h('p',null,short(C.about,180)):null,
      h('div',{class:'season'},favs.map(i=>h('div',null,h('span',null,h('b',null,i.name),i.desc?h('small',null,i.desc):null),i.price?h('span',{class:'p'},i.price):null)))))):null;
  let menu=null;
  if(C.items.length){
    const list=h('div',{class:'lg-menu',id:'lgMenu'});
    const show=k=>list.replaceChildren(...G.map[k].map(i=>h('div',{class:'lg-item'},h('div',null,h('b',null,i.name),i.desc?h('small',null,i.desc):null),h('span',{class:'dots'}),i.price?h('span',{class:'p'},i.price):null)));
    const tabs=G.names.length>1?h('div',{class:'lg-tabs',role:'tablist'},G.names.slice(0,6).map((k,ix)=>{ const b=h('button',{type:'button',class:ix?null:'on'},k); b.addEventListener('click',()=>{ tabs.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); show(k); }); return b; })):null;
    show(G.names[0]);
    menu=h('section',{class:'lg-sec',id:'l-menu',style:'padding-top:8px'},h('h3',null,'The Menu'),C.today?h('p',{class:'lg-sub'},'Open today '+C.today):null,tabs,list);
  }
  const bar=drinkKey?h('section',{class:'lg-sec',id:'l-bar',style:'border-top:1px solid #292524'},h('h3',null,'Behind the Bar'),h('p',{class:'lg-sub'},'A few of our favorites'),
    h('div',{class:'notes'},G.map[drinkKey].slice(0,3).map((i,ix)=>h('div',{class:'note-card'},bg(h('div',{class:'ph'}),C.pic(6+ix)),h('div',{class:'b'},h('h4',null,i.name),i.price?h('div',{class:'spirit'},i.price):null,i.desc?h('p',{class:'note-d'},i.desc):null))))):null;
  const ok=h('div',{class:'lg-ok'},h('h4',null,'Thank you, your request is in.'),h('p',{style:'color:#A8A29E'},'This is a preview. On your live site, requests go straight to your inbox.'));
  const form=bookingForm(C,'lg-form',ok,[['Your Name','text','Jane Smith'],['Phone or Email','text','(563) 555-0100'],['Event Date','date',''],['Guests','text','20']]);
  const events=h('section',{class:'lg-sec',id:'l-events',style:'border-top:1px solid #292524'},h('h3',null,C.specials.length?'Events & Private Parties':'Private Events & Parties'),
    h('p',{class:'lg-sub'},'Birthdays, rehearsal dinners, holiday parties. Tell us about your evening.'),
    h('div',{class:'events-wrap'},h('div',null,bg(h('div',{class:'ph'}),C.pic(8)),C.specials.length?h('ul',{class:'ev-perks'},C.specials.slice(0,5).map(s=>h('li',null,[s.title,s.when].filter(Boolean).join(' · ')))):null),h('div',null,form,ok)));
  const foot=h('div',{class:'lg-foot'},h('span',null,h('b',null,C.name),[C.addr,C.city].filter(Boolean).length?' · '+[C.addr,C.city].filter(Boolean).join(', '):''),C.today?h('span',null,'Today '+C.today):null,C.phoneTxt?h('a',{href:C.tel||null},C.phoneTxt):null,socials(C));
  return h('div',{class:'demo lounge on'},nav,heroEl,photos,chef,menu,bar,events,foot);
}
function bookingForm(C,cls,ok,fields,selectOpts){
  const f=h('form',{class:cls},fields.map(([l,t,ph],i)=>h('div',{class:i>1&&fields.length%2?'':null},h('label',null,l),h('input',{type:t,placeholder:ph||null,required:i<2?'':null,'aria-label':l}))),
    selectOpts?h('div',{class:'full'},h('label',null,'Service'),h('select',null,selectOpts.map(o=>h('option',null,o)))):null,
    h('div',{class:'full'},h('label',null,'Details'),h('textarea',{rows:'3',placeholder:'Tell us what you need'})),
    h('button',{class:'full',type:'submit'},'Send Request'));
  f.addEventListener('submit',e=>{ e.preventDefault();
    if(C.email){ const v=[...f.querySelectorAll('input,select,textarea')].map(x=>(x.getAttribute('aria-label')||x.previousSibling&&x.previousSibling.textContent||'')+': '+x.value).join('\n'); location.href='mailto:'+C.email+'?subject='+encodeURIComponent('Request from website')+'&body='+encodeURIComponent(v); }
    f.style.display='none'; ok.style.display='block'; });
  return f;
}

/* ===================== TRADE (Bluff City Pro design) ===================== */
function trade(C){
  const G=groups(C.items,'');
  const svcNames=G.names.filter(Boolean).length?G.names.filter(Boolean):C.items.map(i=>i.name);
  const top=h('div',{class:'tr-top'},h('span',null,ico('i-clock',13),' '+(C.city?'Serving '+C.city+' and the surrounding area':'Locally owned and operated')),C.phoneTxt?h('span',null,'Call us: ',h('b',null,C.phoneTxt)):null);
  const nav=h('div',{class:'tr-nav'},h('span',{class:'tr-logo'},C.logo?h('img',{src:C.logo,alt:C.name,class:'tr-logo-img'}):[ico('roof',22,''),C.name]),
    h('div',{class:'r'},C.phoneTxt?h('a',{class:'tr-phone',href:C.tel||null},ico('phone',15),' '+C.phoneTxt):null,h('button',{class:'tr-cta',type:'button',onclick:()=>scrollTo('t-form')},'Free Estimate')));
  const ok=h('div',{class:'tr-ok'},h('div',{class:'chk'},ico('check',28,'')),h('strong',{style:'font-size:1.1rem'},'Request received!'),h('p',{style:'color:#64748B;font-size:.9rem;margin-top:4px'},'This is a preview. On your live site, estimate requests go straight to your phone and inbox.'));
  const form=h('form',null,h('h4',null,'Request a Free Estimate'),h('p',{class:'s'},'Tell us about the job and we’ll get back to you.'),
    h('input',{required:'',placeholder:'Your name','aria-label':'Your name'}),h('input',{required:'',placeholder:'Phone number','aria-label':'Phone number',inputmode:'tel'}),h('input',{placeholder:'Street address or town','aria-label':'Address'}),
    svcNames.length?h('select',{'aria-label':'Service needed'},svcNames.slice(0,8).map(o=>h('option',null,o)),h('option',null,'Something else')):null,
    h('button',{type:'submit'},'Get My Free Estimate →'));
  form.addEventListener('submit',e=>{ e.preventDefault(); if(C.email){ const v=[...form.querySelectorAll('input,select')].map(x=>x.getAttribute('aria-label')+': '+x.value).join('\n'); location.href='mailto:'+C.email+'?subject='+encodeURIComponent('Estimate request')+'&body='+encodeURIComponent(v); } form.style.display='none'; ok.style.display='block'; });
  const badges=[C.cat?['i-badge',C.cat]:null,C.city?['pin','Serving '+C.city.split(',')[0]]:null,C.today?['i-clock',/closed/i.test(C.today)?'Closed today':'Open today '+C.today]:null].filter(Boolean);
  const heroEl=bg(h('section',{class:'tr-hero ph'},h('div',null,h('h2',null,C.tag||C.name),C.about?h('p',null,short(C.about,190)):null,
      badges.length?h('div',{class:'tr-badges'},badges.map(([i,t])=>h('span',null,ico(i,15),' '+t))):null),
    h('div',{class:'tr-form',id:'t-form'},form,ok)),C.hero,'linear-gradient(90deg,rgba(15,23,42,.92) 0%,rgba(15,23,42,.75) 55%,rgba(30,64,175,.45) 100%)');
  const stats=[C.items.length?[String(svcNames.length),'Services']:null,C.daysOpen?[String(C.daysOpen),'Days a week']:null,C.phoneTxt?['Call',C.phoneTxt]:null,C.city?[C.city.split(',')[0],'Home base']:null].filter(Boolean);
  const statsEl=stats.length?h('div',{class:'tr-stats'},stats.map(([b,s])=>h('div',null,h('b',null,b),h('small',null,s)))):null;
  const area=C.city?h('section',{class:'tr-sec'},h('div',{class:'area'},h('strong',null,ico('pin',20,''),'Serving '+C.city+' and the surrounding area'),C.hasHours?h('div',{class:'towns'},DAYS.map((d0,i)=>C.hours[i]?h('span',null,d0.slice(0,3)+' '+C.hours[i]):null)):null)):null;
  let svcs=null;
  if(C.items.length){
    const named=G.names.filter(Boolean);
    const cards=named.length?named.map(k=>h('div',{class:'tr-svc'},h('div',{class:'ic'},ico('roof',20,'')),h('b',null,k),h('ul',null,G.map[k].slice(0,6).map(i=>h('li',null,i.name+(i.price?' · '+i.price:'')))))):
      C.items.slice(0,9).map(i=>h('div',{class:'tr-svc'},h('div',{class:'ic'},ico('check',20,'')),h('b',null,i.name),(i.desc||i.price)?h('ul',null,i.desc?h('li',null,i.desc):null,i.price?h('li',null,i.price):null):null));
    svcs=h('section',{class:'tr-sec',style:'padding-top:4px'},h('h3',null,'Our Services'),h('p',{class:'lead2'},'One call covers it.'),h('div',{class:'tr-svcs'},cards));
  }
  const projects=C.own.length?h('section',{class:'tr-sec',style:'padding-top:4px'},h('h3',null,'Our Work'),h('p',{class:'lead2'},'Real photos from real jobs.'),
    h('div',{class:'projects'},C.own.slice(0,6).map(u=>h('div',{class:'proj'},bg(h('div',{class:'ph'},C.cat?h('em',null,C.cat):null),u),h('div',{class:'b'},h('b',null,C.name),C.city?h('small',null,C.city):null))))):null;
  const offers=C.specials.length?h('section',{class:'tr-sec',style:'padding-top:4px'},h('h3',null,'Current Offers'),h('p',{class:'lead2'},'Ask about these when you call.'),
    h('div',{class:'tr-svcs'},C.specials.slice(0,3).map(s=>h('div',{class:'tr-svc'},h('div',{class:'ic'},ico('star',20,'')),h('b',null,s.title),h('ul',null,s.when?h('li',null,s.when):null,s.detail?h('li',null,s.detail):null))))):null;
  const foot=h('div',{class:'tr-foot'},
    h('div',null,h('h5',null,C.name),[C.addr,C.city].filter(Boolean).join(', '),C.phoneTxt?[h('br'),C.phoneTxt]:null),
    C.hasHours?h('div',null,h('h5',null,'Hours'),DAYS.map((d0,i)=>C.hours[i]?[d0.slice(0,3)+' '+C.hours[i],h('br')]:null)):null,
    (C.email||C.fb||C.ig)?h('div',null,h('h5',null,'Get in Touch'),C.email?[C.email,h('br')]:null,socials(C)):null);
  return h('div',{class:'demo trade on'},top,nav,heroEl,statsEl,area,svcs,offers,projects,foot);
}

/*@@DD_SITE_JS@@ D&D Wrecker Roadside code lives in dd/code/site.js (inserted by build_demo.py) */

/* Rollin' contact links (from their sign: Instagram, TikTok, phone, email, hashtag) */
const RI_ICO={ig:['M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z','M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z','M17.5 6.5h.01'],tt:['M14 3v11.5a3.5 3.5 0 1 1-3-3.46','M14 3c.5 2.6 2.4 4.4 5 4.6'],ph:['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'],em:['M3 5h18v14H3z','m3 6 9 7 9-7'],hs:['M5 9h14M5 15h14M10 3 8 21M16 3l-2 18']};
function riIco(k){ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true'); s.setAttribute('fill','none'); s.setAttribute('stroke','currentColor'); s.setAttribute('stroke-width','1.9'); s.setAttribute('stroke-linecap','round'); s.setAttribute('stroke-linejoin','round'); (RI_ICO[k]||[]).forEach(d=>{ const p=document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',d); s.append(p); }); return s; }
function riFoot(C){ const K=(C.x||{}).contact||{}; const links=[C.tel?['ph',C.tel,C.phoneTxt]:null,C.email?['em','mailto:'+C.email,'Email']:null,Array.isArray(K.instagram)?['ig',okUrl(K.instagram[1]),'Instagram']:null,Array.isArray(K.tiktok)?['tt',okUrl(K.tiktok[1]),'TikTok']:null].filter(l=>l&&l[1]);
  return h('footer',{class:'ri-foot'},h('div',{class:'ri-w ri-foot-in'},h('span',null,"© "+new Date().getFullYear()+" Rollin' Icecream"+(K.hashtag?' · '+K.hashtag:'')),h('div',{class:'ri-foot-l'},links.map(l=>h('a',Object.assign({href:l[1],'aria-label':l[2]},/^https?:/.test(l[1])?{target:'_blank',rel:'noopener'}:{}),riIco(l[0]),h('span',null,l[2])))))); }
function riContact(C,cls){ const K=(C.x||{}).contact||{}; const em=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.email||'')?C.email:'';
  const row=(k,label,val,href,ext)=>h('a',Object.assign({class:'ri-ct',href},ext?{target:'_blank',rel:'noopener'}:{}),h('i',null,riIco(k)),h('span',null,h('small',null,label),h('b',null,val)));
  return h('div',{class:'ri-contact '+(cls||'')},
    C.tel?row('ph','Call or text',C.phoneTxt,C.tel):null,
    em?row('em','Email',em,'mailto:'+em):null,
    Array.isArray(K.instagram)&&okUrl(K.instagram[1])?row('ig','Instagram',K.instagram[0],okUrl(K.instagram[1]),true):null,
    Array.isArray(K.tiktok)&&okUrl(K.tiktok[1])?row('tt','TikTok',K.tiktok[0],okUrl(K.tiktok[1]),true):null,
    K.hashtag?h('div',{class:'ri-ct'},h('i',null,riIco('hs')),h('span',null,h('small',null,'Tag your rolls'),h('b',null,K.hashtag))):null); }
/* ---------- Rollin' Icecream: factory-tour style (inspired by the Haagen-Dazs Factory Tour) ---------- */
function rollin(C){
  const X=C.x||{}, P=X.pics||{};
  const u=(id,w)=>/^img\/[a-z0-9._-]+$/.test(id||'')?id:/^[0-9]{10,13}-[0-9a-f]{12}$/.test(id||'')?'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+(w||900)+'&q=82':'';
  const logo=/^img\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'';
  if(!document.getElementById('riFonts')) document.head.append(h('link',{id:'riFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,600..900,100&family=DM+Sans:wght@400;500;700&display=swap'}));
  const steps=(X.steps||[]).filter(s=>Array.isArray(s)&&s[0]);
  const why=(X.why||[]).filter(s=>Array.isArray(s)&&s[0]);
  const go=id=>scrollTo(id);
  const sprink=n=>{ const cols=['#F6A6C1','#C8B6F0','#9EE3CF','#FFE08A','#FFF1E0']; return Array.from({length:n},(_,i)=>h('i',{class:'ri-sp',style:'left:'+((i*37)%100)+'%;top:'+((i*53+11)%100)+'%;background:'+cols[i%5]+';--d:'+(6+i%5)+'s;--r:'+(i*47%180)+'deg'})); };

  const nav=h('header',{class:'ri-nav'},h('div',{class:'ri-w ri-nav-in'},
    h('a',{class:'ri-brand',href:'#top',onclick:e=>{e.preventDefault();go('top');}},logo?h('img',{src:logo,alt:"Rollin' Icecream logo"}):null,h('b',null,"Rollin' Icecream")),
    h('nav',{class:'ri-links'},[['ri-tour','The roll tour'],['ri-why','Why rolled'],['ri-gal','Fresh off the plate']].map(([id,t])=>h('button',{type:'button',onclick:()=>go(id)},t)),h('a',{href:'?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'')+'&view=catering'},'Catering'),h('button',{type:'button',onclick:()=>go('ri-end')},'Contact')),
    h('div',{class:'ri-nav-r'},h('a',{class:'ri-btn ri-cat-btn',href:'?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'')+'&view=catering'},'Catering'),h('button',{type:'button',class:'ri-btn ri-ct-btn',onclick:()=>go('ri-end')},'Contact'),h('button',{type:'button',class:'ri-btn',onclick:()=>go('ri-end')},'Come roll with us'))));

  // hero: logo in a spinning ring, giant outlined title, floating cups
  const ringTxt='FRESH ROLLED ICE CREAM · MADE TO ORDER · '+(C.city||'MARYLAND').toUpperCase()+' · ';
  const ring=h('div',{class:'ri-ring','aria-hidden':'true'},ringTxt.repeat(2).split('').map((ch,i,a)=>h('span',{style:'transform:rotate('+(i*360/a.length)+'deg)'},ch)));
  const floats=['hero1','hero2','hero3','hero4','hero5'].map((k,i)=>u(P[k],500)?h('div',{class:'ri-fl f'+i,'data-depth':String([.6,.35,.5,.25,.45][i])},h('img',{src:u(P[k],500),alt:'',loading:'eager'})):null);
  const hero=h('section',{class:'ri-hero',id:'top'},h('div',{class:'ri-sprinkles'},sprink(26)),
    h('h1',{class:'ri-outline','aria-label':"Rollin' Icecream"},h('span',null,"ROLLIN'"),h('span',null,'ICECREAM')),
    h('div',{class:'ri-stage'},floats,h('div',{class:'ri-center'},ring,logo?h('img',{class:'ri-logo',src:logo,alt:"Rollin' Icecream"}):null)),
    h('div',{class:'ri-hero-t'},h('p',{class:'ri-script'},'rolled right in front of you'),h('p',{class:'ri-lead'},'Sweet cream poured on an ice-cold plate, chopped, spread thin and rolled up fresh, one cup at a time.'),
      h('div',{class:'ri-hero-b'},h('button',{type:'button',class:'ri-btn lg',onclick:()=>go('ri-tour')},'Take the roll tour'),h('button',{type:'button',class:'ri-btn ghost lg',onclick:()=>go('ri-gal')},'See the rolls'))),
    h('button',{type:'button',class:'ri-scroll',onclick:()=>go('ri-tour'),'aria-label':'Scroll down'},h('i')));
  const marq=h('div',{class:'ri-marq','aria-hidden':'true'},h('div',null,Array.from({length:2},()=>h('span',null,['Rolled fresh','Made to order','Watch it happen','One cup at a time','Mix-ins in every bite'].map(t=>h('b',null,t,h('i'))))))); 

  // roll tour: sticky steps with a big circular photo
  const imgs=steps.map((s,i)=>u(P['s'+(i+1)],1400));
  const big=h('div',{class:'ri-disc'},imgs.map((src,i)=>src?h('img',{src,alt:steps[i][0],class:i?null:'on'}):h('span')),h('svg',{}));
  const prog=document.createElementNS('http://www.w3.org/2000/svg','svg'); prog.setAttribute('viewBox','0 0 100 100'); prog.setAttribute('class','ri-prog');
  const pc=document.createElementNS('http://www.w3.org/2000/svg','circle'); [['cx',50],['cy',50],['r',48]].forEach(a=>pc.setAttribute(...a)); prog.append(pc); big.lastChild.replaceWith(prog);
  const num=h('b',{class:'ri-num'},'01');
  const rows=steps.map((s,i)=>h('li',{class:'ri-step'+(i?'':' on')},h('em',null,String(i+1).padStart(2,'0')),h('div',null,h('h3',null,s[0]),h('p',null,s[1]))));
  const tour=h('section',{class:'ri-tour',id:'ri-tour',style:'--n:'+steps.length},h('div',{class:'ri-tour-pin'},h('div',{class:'ri-w ri-tour-in'},
    h('div',{class:'ri-tour-l'},h('p',{class:'ri-kick'},'The roll tour'),h('h2',{class:'ri-h2'},'From pour to cup in '+(['zero','one','two','three','four','five','six','seven','eight'][steps.length]||steps.length)+' steps'),h('ol',{class:'ri-steps'},rows)),
    h('div',{class:'ri-tour-r'},big,num))));
  let curStep=-1;
  const tourTick=()=>{ const r=tour.getBoundingClientRect(); const tot=tour.offsetHeight-innerHeight; const p=Math.min(1,Math.max(0,-r.top/Math.max(1,tot))); const k=Math.min(steps.length-1,Math.floor(p*steps.length*0.999));
    pc.style.strokeDashoffset=String(302*(1-p));
    if(k!==curStep){ curStep=k; rows.forEach((el,j)=>{ el.classList.toggle('on',j===k); el.classList.toggle('done',j<k); }); [...big.querySelectorAll('img')].forEach((m,j)=>m.classList.toggle('on',j===k)); num.textContent=String(k+1).padStart(2,'0'); } };

  const whySec=h('section',{class:'ri-why',id:'ri-why'},h('div',{class:'ri-w'},h('div',{class:'ri-center-h rv'},h('p',{class:'ri-kick'},'Why rolled'),h('h2',{class:'ri-h2'},'Not scooped. Rolled.')),
    h('div',{class:'ri-cards'},why.map((w,i)=>h('div',{class:'ri-card rv'+(i?' d'+i:'')},h('span',null,String(i+1).padStart(2,'0')),h('h3',null,w[0]),h('p',null,w[1]))))));

  const gal=(P.g||[]).map(id=>u(id,1000)).filter(Boolean);
  const shot=(src,i,dup)=>h('figure',{class:'ri-shot',style:'--t:'+((i%2)?'3deg':'-3deg'),'aria-hidden':dup?'true':null},h('img',{src,alt:dup?'':'Rolled ice cream',draggable:'false'}));
  const track=h('div',{class:'ri-track'},gal.map((src,i)=>shot(src,i,false)),gal.map((src,i)=>shot(src,i,true)));
  // endless auto-scroll; pauses on hover, drag or touch
  let dn=false,sx=0,sl=0,hold=false,resume=0,pos=0,last=0;
  const half=()=>{ const k=track.children; return k.length>gal.length? k[gal.length].offsetLeft-k[0].offsetLeft : 0; };
  const wrap=()=>{ const H=half(); if(H>0){ if(track.scrollLeft>=H) track.scrollLeft-=H; else if(track.scrollLeft<0) track.scrollLeft+=H; } };
  track.addEventListener('pointerdown',e=>{ dn=true; sx=e.clientX; sl=track.scrollLeft; track.classList.add('drag'); });
  addEventListener('pointerup',()=>{ if(dn){ dn=false; track.classList.remove('drag'); resume=performance.now()+1500; pos=track.scrollLeft; } });
  track.addEventListener('pointermove',e=>{ if(dn){ track.scrollLeft=sl-(e.clientX-sx); wrap(); } });
  track.addEventListener('mouseenter',()=>{ hold=true; }); track.addEventListener('mouseleave',()=>{ hold=false; pos=track.scrollLeft; });
  track.addEventListener('touchstart',()=>{ resume=performance.now()+3000; },{passive:true});
  track.addEventListener('scroll',()=>{ if(dn||performance.now()<resume) pos=track.scrollLeft; },{passive:true});
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glide=t=>{ const dt=Math.min(50,t-(last||t)); last=t;
    if(!calm&&!dn&&!hold&&t>resume&&track.isConnected){ const r=track.getBoundingClientRect(); if(r.bottom>0&&r.top<innerHeight){ pos+=dt*0.045; const H=half(); if(H>0&&pos>=H) pos-=H; track.scrollLeft=pos; } }
    requestAnimationFrame(glide); };
  requestAnimationFrame(glide);
  const galSec=h('section',{class:'ri-gal',id:'ri-gal'},h('div',{class:'ri-w ri-gal-h rv'},h('div',null,h('p',{class:'ri-kick'},'Fresh off the plate'),h('h2',{class:'ri-h2'},'Every cup is a little different')),h('p',{class:'ri-small'},'Hover to pause, drag to look around')),track);

  const end=h('section',{class:'ri-end',id:'ri-end'},h('div',{class:'ri-sprinkles'},sprink(18)),
    h('h2',{class:'ri-outline sm'},h('span',null,'SEE YOU AT'),h('span',null,'THE PLATE')),
    h('div',{class:'ri-end-c rv'},logo?h('img',{src:logo,alt:''}):null,h('p',{class:'ri-script'},"come roll with us"),h('h3',{class:'ri-book'},((X.contact||{}).book)||'Book us for your next event!'),
      h('div',{class:'ri-end-b'},h('a',{class:'ri-btn lg',href:'?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'')+'&view=catering'},'Plan your event'),C.tel?h('a',{class:'ri-btn ghost lg',href:C.tel},'Call '+C.phoneTxt):null),
      riContact(C,'dark')));
  const foot=riFoot(C);

  const root2=h('div',{class:'ri'},nav,h('main',null,hero,marq,tour,whySec,galSec,end),foot);
  // mouse parallax for floating cups + scroll effects
  const fl=()=>[...root2.querySelectorAll('.ri-fl')];
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    addEventListener('pointermove',e=>{ const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5; fl().forEach(f=>{ const d=+f.dataset.depth; f.style.setProperty('--mx',(x*60*d)+'px'); f.style.setProperty('--my',(y*60*d)+'px'); }); },{passive:true});
  }
  let tk=false; const onS=()=>{ tk=false; tourTick(); const y=scrollY; root2.querySelector('.ri-nav').classList.toggle('sc',y>30); const o=root2.querySelector('.ri-hero .ri-outline'); if(o) o.style.transform='translateY('+(y*.25)+'px)'; fl().forEach(f=>f.style.setProperty('--sy',(-y*(+f.dataset.depth)*.5)+'px')); };
  addEventListener('scroll',()=>{ if(!tk){ tk=true; requestAnimationFrame(onS); } },{passive:true}); requestAnimationFrame(onS);
  return root2;
}
/* ---------- Rollin' catering inquiry page (?view=catering); demo form, nothing is sent ---------- */
function rollinCatering(C){
  const X=C.x||{}, P=X.pics||{};
  const dq='?d='+encodeURIComponent(new URLSearchParams(location.search).get('d')||'');
  const u=id=>/^img\/[a-z0-9._-]+$/.test(id||'')?id:/^[0-9]{10,13}-[0-9a-f]{12}$/.test(id||'')?'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=900&q=82':'';
  const logo=/^img\/[a-z0-9._-]+$/.test(X.logo||'')?X.logo:'';
  if(!document.getElementById('riFonts')) document.head.append(h('link',{id:'riFonts',rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,600..900,100&family=DM+Sans:wght@400;500;700&display=swap'}));
  const nav=h('header',{class:'ri-nav sc'},h('div',{class:'ri-w ri-nav-in'},
    h('a',{class:'ri-brand',href:dq},logo?h('img',{src:logo,alt:"Rollin' Icecream logo"}):null,h('b',null,"Rollin' Icecream")),
    h('nav',{class:'ri-links'},[['ri-tour','The roll tour'],['ri-why','Why rolled'],['ri-gal','Fresh off the plate']].map(([id,t])=>h('a',{href:dq+'#'+id},t)),h('a',{href:dq+'&view=catering',class:'on','aria-current':'page'},'Catering'),h('a',{href:dq+'#ri-end'},'Contact')),
    h('div',{class:'ri-nav-r'},h('a',{class:'ri-btn ri-cat-btn',href:dq+'&view=catering'},'Catering'),h('a',{class:'ri-btn ri-ct-btn',href:dq+'#ri-end'},'Contact'),h('a',{class:'ri-btn ghost',href:dq},'Back to home'))));
  const floats=['hero1','hero2','hero3','hero4'].map((k,i)=>u(P[k])?h('div',{class:'ri-fl c'+i},h('img',{src:u(P[k]),alt:''})):null);
  const hero=h('section',{class:'ri-chero'},floats,h('h1',{class:'ri-outline ri-cout','aria-hidden':'true'},h('span',null,'CATERING')),
    h('div',{class:'ri-chero-t'},h('p',{class:'ri-script'},'bring the roll to your event'),h('h2',{class:'ri-h2'},'Rolled ice cream, made right in front of your guests'),
      h('p',{class:'ri-lead'},'Birthdays, weddings, school events, office parties and festivals. Tell us about your event and we will follow up with options and a quote.'),(C.x&&C.x.contact&&C.x.contact.book)?h('p',{class:'ri-script sm'},C.x.contact.book):null,
      h('a',{class:'ri-btn lg',href:'#ri-form',onclick:e=>{ e.preventDefault(); scrollTo('ri-form'); }},'Start your inquiry')));
  const how=h('div',{class:'ri-chow'},[['Tell us about it','Date, place, guest count and the kind of event.'],['We follow up','We reach out with options, flavors and a quote.'],['We roll it fresh','Every cup is rolled to order for your guests.']].map((s,i)=>h('div',{class:'ri-chow-i rv'+(i?' d'+i:'')},h('span',null,String(i+1).padStart(2,'0')),h('div',null,h('h3',null,s[0]),h('p',null,s[1])))));
  // form
  const types=['Birthday','Wedding','School','Corporate','Festival','Other'];
  let type='';
  const typeBox=h('div',{class:'ri-chips',role:'radiogroup','aria-label':'Event type'},types.map(t=>h('button',{type:'button',role:'radio','aria-checked':'false',onclick:e=>{ type=t; [...typeBox.children].forEach(b=>{ const on=b===e.currentTarget; b.classList.toggle('on',on); b.setAttribute('aria-checked',String(on)); }); }},t)));
  const fld=(lbl,type2,name,ph,req,extra)=>h('label',{class:'ri-f'},h('span',null,lbl,req?h('em',null,' *'):null),h('input',Object.assign({type:type2,name,placeholder:ph||'',required:req||null},extra||{})));
  const guests=h('input',{type:'range',min:'10',max:'500',step:'10',value:'50',name:'guests',oninput:e=>{ gOut.textContent=e.target.value+(e.target.value==='500'?'+':''); }});
  const gOut=h('b',null,'50');
  const msg=h('p',{class:'ri-ferr',role:'alert'});
  const form=h('form',{class:'ri-form',novalidate:true,onsubmit:e=>{ e.preventDefault(); const f=e.currentTarget; const bad=[...f.querySelectorAll('input[required]')].filter(i=>!i.value.trim()||!i.checkValidity());
      f.querySelectorAll('.ri-f').forEach(l=>l.classList.remove('bad')); bad.forEach(i=>i.closest('.ri-f').classList.add('bad'));
      if(bad.length){ msg.textContent='Please fill in the highlighted fields.'; bad[0].focus(); return; }
      msg.textContent=''; card.replaceChildren(done()); card.scrollIntoView({behavior:'smooth',block:'center'}); }},
    h('div',{class:'ri-frow'},fld('Your name','text','name','First and last name',true,{autocomplete:'name'}),fld('Phone','tel','phone','(555) 555-5555',true,{autocomplete:'tel'})),
    fld('Email','email','email','you@example.com',true,{autocomplete:'email'}),
    h('div',{class:'ri-f'},h('span',null,'Type of event'),typeBox),
    h('div',{class:'ri-frow'},fld('Event date','date','date','',true),fld('Start time','time','time','',false)),
    fld('Event location','text','where','City or venue',true),
    h('label',{class:'ri-f'},h('span',null,'About how many guests? ',gOut),guests,h('div',{class:'ri-range-l'},h('small',null,'10'),h('small',null,'500+'))),
    h('label',{class:'ri-f'},h('span',null,'Anything else?'),h('textarea',{name:'notes',rows:4,placeholder:'Indoor or outdoor, flavors you love, dietary needs, budget...'})),
    msg,h('button',{type:'submit',class:'ri-btn lg ri-fsend'},'Send inquiry'),
    h('p',{class:'ri-fnote'},'Demo: this form does not send anything yet.'));
  const done=()=>h('div',{class:'ri-done'},logo?h('img',{src:logo,alt:''}):null,h('h3',null,'Thanks, we got it!'),h('p',null,"In the live site, your inquiry goes straight to Rollin' Icecream and they reach out to plan your event."),h('p',{class:'ri-fnote'},'Demo: nothing was sent.'),h('a',{class:'ri-btn lg',href:dq},'Back to home'));
  const card=h('div',{class:'ri-fcard rv',id:'ri-form'},h('h2',null,'Catering inquiry'),h('p',{class:'ri-fsub'},'Takes about a minute.'),form);
  const body=h('section',{class:'ri-cbody'},h('div',{class:'ri-w ri-cgrid'},h('div',{class:'ri-cleft'},h('p',{class:'ri-kick'},'How it works'),h('h2',{class:'ri-h2'},'Three easy steps'),how,
      h('div',{class:'ri-cdirect rv'},h('h3',null,'Rather talk it through?'),h('p',null,'Call, text or message us anytime.'),riContact(C,'light')),
      h('div',{class:'ri-cphotos'},['hero2','hero3'].map(k=>u(P[k])?h('div',{class:'rv'},h('img',{src:u(P[k]),alt:'Rolled ice cream'})):null))),card));
  const foot=riFoot(C);
  return h('div',{class:'ri ri-catpage'},nav,h('main',null,hero,body),foot);
}
/* ===================== TABLE ORDER (restaurant ordering demo) =====================
   Online ordering on the restaurant's own site: pickup or delivery (customer picks DoorDash or
   Uber Eats, each with its own quote), Square checkout, live order tracking, a phone-number rewards
   portal with a text code, and a "behind the scenes" view showing the Square POS ticket and where
   the money goes. Everything is simulated in the browser (localStorage); nothing is charged or sent. */
const TRP=id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=600&h=600&q=70';
const TR_MENU=[
  ['Starters','Garlic Bread',7,'Toasted Italian loaf, garlic butter, parsley, marinara for dipping','1573140401552-3fab0b24306f'],
  ['Starters','Bruschetta',10,'Grilled bread, tomato, basil, olive oil','1572695157366-5e585ab2b69f'],
  ['Starters','Caesar Salad',9,'Romaine, parmesan, house croutons, Caesar dressing','1550304943-4f24f54ddde9'],
  ['Starters','Fried Calamari',13,'Lightly breaded, lemon, marinara',''],
  ['Pasta','Spaghetti & Meatballs',17,'House meatballs, marinara, parmesan','1515516969-d4008cc6241a'],
  ['Pasta','Fettuccine Alfredo',16,'Cream, butter, parmesan','1645112411341-6c4fd023714a'],
  ['Pasta','Lasagna',18,'Layers of beef ragu, ricotta and mozzarella','1574894709920-11b28e7367e3'],
  ['Pasta','Penne alla Vodka',16,'Tomato cream, a touch of chili','1621996346565-e3dbc646d9a9'],
  ['Pasta','Pappardelle Bolognese',19,'Wide ribbons, slow-cooked beef and pork ragu','1611270629569-8b357cb88da9'],
  ['Pasta','Linguine with Clams',21,'Garlic, white wine, chili, parsley','1595295333158-4742f28fbd85'],
  ['Pizza','Margherita',15,'Tomato, fresh mozzarella, basil','1574071318508-1cdbab80d002'],
  ['Pizza','Pepperoni',16,'Tomato, mozzarella, pepperoni','1628840042765-356cda07504e'],
  ['Pizza','Supreme',18,'Sausage, pepperoni, peppers, onion, olives','1565299624946-b28f40a0ae38'],
  ['Subs','Meatball Sub',12,'Meatballs, marinara, provolone on a toasted roll',''],
  ['Subs','Chicken Parm Sub',13,'Breaded chicken, marinara, mozzarella',''],
  ['Subs','Italian Sub',12,'Ham, salami, capicola, provolone, lettuce, tomato, Italian dressing',''],
  ['Desserts','Tiramisu',8,'Espresso-soaked ladyfingers, mascarpone, cocoa','1571877227200-a0d98ea607e9'],
  ['Desserts','Cannoli',6,'Crisp shell, sweet ricotta, chocolate chips',''],
  ['Drinks','Soft Drink',3,'Coke, Diet Coke, Sprite or root beer',''],
  ['Drinks','Iced Tea',3,'Fresh brewed, unsweetened','1556679343-c7306c1976bc'],
  ['Drinks','Italian Soda',4,'Raspberry, peach or vanilla','']
].map(([group,name,price,desc,ph],i)=>({id:'m'+i,group,name,price,desc,photo:ph?TRP(ph):''}));
const TR_REWARDS=[
  {id:'drink',pts:40,label:'Free soft drink',hint:'Adds a soft drink to your order',match:/^(soft drink|iced tea|italian soda)$/i,add:'Soft Drink'},
  {id:'dessert',pts:80,label:'Free tiramisu',hint:'Adds a tiramisu to your order',match:/^tiramisu$/i,add:'Tiramisu'},
  {id:'sub',pts:120,label:'Free sub',hint:'Any sub in your order is on us',group:'Subs'},
  {id:'pasta',pts:180,label:'Free pasta dinner',hint:'Any pasta in your order is on us',group:'Pasta'}
];
const TR_PROV={doordash:{name:'DoorDash',api:'DoorDash Drive',color:'#EB1700',courier:'Dasher'},uber:{name:'Uber Eats',api:'Uber Direct',color:'#06C167',courier:'Uber Eats courier'}};
const TR_TAX=0.07, TR_START_PTS=120;
const trMoney=n=>'$'+(Math.round(n*100)/100).toFixed(2);
function trPrice(p){ if(typeof p==='number') return p; const m=String(p||'').match(/(\d+(?:\.\d{1,2})?)/); return m?parseFloat(m[1]):0; }
function trHash(s){ let x=2166136261; for(const c of String(s)){ x^=c.charCodeAt(0); x=Math.imul(x,16777619); } return (x>>>0); }

function tableOrder(C){
  const isTest=/^test restaurant demo$/i.test(C.name.trim());
  const brand=String(C.x.brand||(isTest?'Cortelli’s':C.name)||'Restaurant');
  const city=C.city||'Dubuque, IA', town=city.split(',')[0];
  const KEY='trDemo2:'+(C.name||'x');
  const menu=(C.items.length?C.items.map((i,ix)=>({id:'c'+ix,group:i.group||'Menu',name:i.name,price:trPrice(i.price),desc:i.desc||'',photo:i.photo||''})):TR_MENU).filter(i=>i.price>0);
  const byName=n=>menu.find(i=>i.name.toLowerCase()===String(n).toLowerCase());
  /* per-restaurant settings (sales tax %, sample rewards) come from the demo data; Cortelli's keeps the defaults */
  const POS=C.x.pos==='clover'?'Clover':'Square';
  const TAX=typeof C.x.tax==='number'?C.x.tax/100:TR_TAX;
  const REW=Array.isArray(C.x.rewards)&&C.x.rewards.length?C.x.rewards.map(r=>Object.assign({},r,r.names?{match:new RegExp('^('+String(r.names).replace(/[.*+?^${}()[\]\\]/g,'\\$&')+')$','i')}:{})):TR_REWARDS;
  /* ---------- state (this browser only) ---------- */
  let S={cart:[],mode:'delivery',addr:'',provider:'doordash',tip:0.18,accounts:{},session:'',reward:'',orders:[]};
  try{ const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s&&typeof s==='object') S=Object.assign(S,s); }catch(e){}
  if(!TR_PROV[S.provider]) S.provider='doordash';
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} };
  /* Live mode: when the backend has Square connected for this restaurant, checkout, rewards and status are real
     (Square test account in test mode). Otherwise everything stays simulated in this browser. */
  const LIVE={on:false,test:true,appId:'',loc:'',delivery:true,sms:true,clover:false,payNow:false,payLater:false,uber:false};
  let LQ=null, lqT=0;   // live Uber quote for the typed address (only when the restaurant has Uber Direct connected)
  const post=b=>fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({site:slug},b))}).then(r=>r.json()).catch(()=>({ok:false,error:'network'}));
  const acct=()=>LIVE.on?(S.lm||null):(S.session&&S.accounts[S.session]?S.accounts[S.session]:null);
  const setMember=m=>{ S.lm=m?{pts:m.pts,label:m.phone||m.email,history:(m.hist||[]).map(x=>({when:x.d,what:x.t,pts:x.p}))}:null; };
  const P=()=>TR_PROV[S.provider];
  const put=(el,...k)=>el.replaceChildren(...k.flat(9).filter(x=>x!=null&&x!==false));

  /* ---------- quotes and totals ---------- */
  function quotes(){
    if(!/\d[\dA-Za-z\-\/]*\s+\S+/.test(S.addr)) return null;
    if(LIVE.uber){ const L=LQ; return L&&L.ok&&L.addr===S.addr.trim()?{miles:0,uber:{fee:L.fee,eta:L.eta}}:null; }
    const miles=1.2+(trHash(S.addr.toLowerCase().replace(/\s+/g,' ').trim())%470)/100;
    const base=Math.min(10.99,6.99+Math.max(0,miles-1.5)*0.9);
    const r=f=>{ f=Math.floor(f)+0.99; return Math.min(10.99,Math.max(6.49,f)); };
    const dd=r(base), ub=dd<=6.99?7.49:Math.round((dd-0.5)*100)/100;
    return {miles:Math.round(miles*10)/10,doordash:{fee:dd,eta:22+Math.round(miles*3.2)},uber:{fee:ub,eta:24+Math.round(miles*3.4)}};
  }
  function rewardLine(){
    const r=REW.find(x=>x.id===S.reward), a=acct(); if(!r||!a) return null;
    const ls=S.cart.map(l=>menu.find(m=>m.id===l.id)).filter(it=>it&&(r.group?it.group===r.group:r.match.test(it.name)));
    return {r,amt:ls.length?Math.max(...ls.map(i=>i.price)):0};
  }
  function totals(){
    const sub=S.cart.reduce((t,l)=>{ const it=menu.find(m=>m.id===l.id); return t+(it?it.price*l.qty:0); },0);
    const rw=rewardLine(), disc=rw?rw.amt:0, Q=quotes(), q=Q?Q[S.provider]:null;
    const food=Math.max(0,sub-disc), tax=Math.round(food*TAX*100)/100;
    const del=S.mode==='delivery'&&q?q.fee:0, tip=Math.round(food*S.tip*100)/100;
    return {sub,disc,rw,food,tax,del,tip,total:Math.round((food+tax+del+tip)*100)/100,Q,q,count:S.cart.reduce((t,l)=>t+l.qty,0)};
  }

  /* ---------- small helpers ---------- */
  const toastBox=h('div',{class:'tr-toasts','aria-live':'polite'});
  function toast(title,msg,ms){ const t=h('div',{class:'tr-toast'},h('b',null,title),msg?h('span',null,msg):null); toastBox.append(t); requestAnimationFrame(()=>t.classList.add('on')); setTimeout(()=>{ t.classList.remove('on'); setTimeout(()=>t.remove(),300); },ms||4200); }
  const icon=(d,s)=>{ const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('viewBox','0 0 24 24'); sv.setAttribute('width',s||18); sv.setAttribute('height',s||18); sv.setAttribute('aria-hidden','true'); sv.setAttribute('fill','none'); sv.setAttribute('stroke','currentColor'); sv.setAttribute('stroke-width','1.9'); sv.setAttribute('stroke-linecap','round'); sv.setAttribute('stroke-linejoin','round'); sv.innerHTML=d; return sv; };
  const I={bag:'<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',car:'<path d="M3 13l2-5h14l2 5v5h-3m-12 0H3v-5"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M3 13h18"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.1 9.5l6.1-.9L12 3z"/>',phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',store:'<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0"/><path d="M5 12v8h14v-8"/>',printer:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',pot:'<path d="M4 10h16v3a7 7 0 01-7 7h-2a7 7 0 01-7-7v-3z"/><path d="M8 6c0-1 1-2 2-2M12 6c0-1 1-2 2-2"/>',call:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',down:'<path d="M6 9l6 6 6-6"/>'};

  /* ---------- hero + bar ---------- */
  const heroPic=C.hero&&!/1551632436/.test(C.hero)?C.hero:'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2200&q=72';
  const go=id=>scrollTo(id);
  const startOrder=m=>{ S.mode=m; save(); refresh(); go('tr-order'); };
  const hero=h('section',{class:'o2-hero tr-hero'},bg(h('div',{class:'o2-hero-bg'}),heroPic),h('div',{class:'o2-hero-shade tr-shade'}),
    h('div',{class:'o2-hero-c tr-hero-c'},h('p',{class:'tr-eyebrow'},(C.cat||'Italian Kitchen')+' · '+town),h('h1',{class:'o2-mark'},brand),
      h('p',{class:'tr-hero-tag'},C.tag||'Handmade pasta, stone-baked pizza and Sunday-sauce subs. Order ahead for pickup or have it delivered.'),
      h('div',{class:'tr-hero-cta'},h('button',{type:'button',class:'tr-btn gold',onclick:()=>startOrder('delivery')},icon(I.car,18),'Order delivery'),h('button',{type:'button',class:'tr-btn ghost',onclick:()=>startOrder('pickup')},icon(I.store,18),'Order pickup')),
      C.today?h('p',{class:'tr-hero-open'},h('i'),'Open today · '+C.today):null),
    h('button',{type:'button',class:'tr-hero-down','aria-label':'Scroll to the menu',onclick:()=>go('tr-order')},icon(I.down,22)));
  const cartCount=h('span',{class:'tr-count'},'0');
  const cartBtn=h('button',{type:'button',class:'tr-cartbtn',onclick:()=>openCart()},icon(I.bag,19),h('span',{class:'tr-cart-l'},'Cart'),cartCount);
  const trackLink=h('button',{type:'button',class:'tr-tracklink',hidden:true,onclick:()=>openTrack()},icon(I.clock,16),h('span',{class:'tr-track-l'},'Track order'));
  const bar=h('header',{class:'o2-bar on tr-bar'},h('div',{class:'o2-bar-in'},h('button',{type:'button',class:'o2-bar-mark',onclick:()=>window.scrollTo({top:0,behavior:'smooth'})},brand),
    h('nav',{class:'o2-bar-nav'},jump('tr-order','Menu'),jump('tr-rewards','Rewards'),jump('tr-story','Our Story'),jump('tr-visit','Visit')),
    h('div',{class:'tr-bar-r'},trackLink,cartBtn)));

  /* ---------- order setup: pickup/delivery, address, courier choice ---------- */
  const modeBtns={};
  const modeRow=h('div',{class:'tr-mode',role:'group','aria-label':'Pickup or delivery'},
    ['delivery','pickup'].map(m=>{ const b=h('button',{type:'button'},icon(m==='delivery'?I.car:I.store,18),m==='delivery'?'Delivery':'Pickup'); b.addEventListener('click',()=>{ S.mode=m; save(); refresh(); }); modeBtns[m]=b; return b; }));
  const addrIn=h('input',{type:'text',class:'tr-addr',placeholder:'Street address, city, ZIP',value:S.addr,autocomplete:'street-address','aria-label':'Delivery address'});
  const ST_END=/(?:^|[\s,])(?:AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|Maryland|Virginia|West Virginia|Delaware|Pennsylvania|District of Columbia)\s*$/i;
  const cityOk=a=>{ if(/\b\d{5}\b/.test(a)) return true; const rest=a.replace(ST_END,'').replace(/[,\s]+$/,''), p=rest.split(','); return (p.length>=2&&p[1].trim().length>0)||rest.split(/\s+/).length>=4; };
  function fetchQuote(){
    if(!LIVE.uber||S.mode!=='delivery') return;
    const a=S.addr.trim(); if(!/\d[\dA-Za-z\-\/]*\s+\S+/.test(a)||!cityOk(a)||(LQ&&LQ.addr===a)) return;
    clearTimeout(lqT); lqT=setTimeout(async()=>{ const r=await post({action:'rest_quote',addr:a}); if(a!==S.addr.trim()) return; LQ=r&&r.ok?{ok:true,addr:a,fee:r.fee,eta:r.eta,at:Date.now()}:{ok:false,addr:a,at:Date.now()}; refresh(); },700);
  }
  setInterval(()=>{ if(LIVE.uber&&LQ&&Date.now()-LQ.at>200000){ LQ=null; fetchQuote(); refresh(); } },30000);
  addrIn.addEventListener('input',()=>{ S.addr=addrIn.value.slice(0,120); save(); refresh(); fetchQuote(); });
  const addrRow=h('label',{class:'tr-addr-row'},icon(I.pin,18),addrIn);
  const provBox=h('div',{class:'tr-provs',role:'radiogroup','aria-label':'Choose your delivery service'});
  const pickupBox=h('div',{class:'tr-pickinfo'});
  function drawProviders(){
    const Q=quotes();
    put(provBox,h('p',{class:'tr-provs-h'},'Choose who delivers'),
      Object.keys(TR_PROV).filter(k=>!LIVE.uber||k==='uber').map(k=>{ const pv=TR_PROV[k], q=Q&&Q[k], on=S.provider===k;
        const b=h('button',{type:'button',role:'radio','aria-checked':on?'true':'false',class:'tr-prov'+(on?' on':''),style:'--pc:'+pv.color},
          h('span',{class:'tr-prov-dot'}),h('span',{class:'tr-prov-n'},h('b',null,pv.name),h('small',null,q?(q.eta+'–'+(q.eta+8)+' min'):(LIVE.uber&&LQ&&LQ.addr===S.addr.trim()&&!LQ.ok?'Not available at this address':LIVE.uber&&/\d[\dA-Za-z\-\/]*\s+\S+/.test(S.addr)&&!cityOk(S.addr.trim())?'Add your city and ZIP':LIVE.uber&&/\d[\dA-Za-z\-\/]*\s+\S+/.test(S.addr)?'Getting your fee...':LIVE.uber?'Street, city and ZIP for a fee':'Enter your address for a quote'))),
          h('span',{class:'tr-prov-p'},q?trMoney(q.fee):''),h('span',{class:'tr-prov-ck'},on?icon(I.check,14):null));
        b.addEventListener('click',()=>{ S.provider=k; save(); refresh(); }); return b; }));
    put(pickupBox,icon(I.clock,18),h('span',null,h('b',null,'Ready in about 20 minutes'),' at '+brand+', '+town+'. We’ll text you when it’s ready.'));
  }
  const testBar=h('div',{class:'tr-testbar',hidden:true},h('b',null,'Test mode'),h('span',null,'Orders go to a '+POS+' test account and appear in the test POS. Pay with card 4111 1111 1111 1111. Nothing is really charged.'));
  const setup=h('div',{class:'tr-setup rv'},h('div',{class:'tr-setup-top'},modeRow,addrRow),provBox,pickupBox);

  /* ---------- menu (rows with thumbnails, like a real ordering site) ---------- */
  const groupsList=[...new Set(menu.map(i=>i.group))];
  const chipBtns=[];
  const chips=h('div',{class:'tr-chips'},groupsList.map((g,gi)=>{ const b=h('button',{type:'button',onclick:()=>{ const t=document.getElementById('tr-g-'+gi); if(t) window.scrollTo({top:t.getBoundingClientRect().top+scrollY-128,behavior:'smooth'}); }},g); chipBtns.push(b); return b; }));
  const qtyEls={};
  function addBtn(it){
    const box=h('div',{class:'tr-ab'});
    const draw=()=>{ const l=S.cart.find(x=>x.id===it.id);
      if(!l){ put(box,h('button',{type:'button',class:'tr-plus','aria-label':'Add '+it.name,onclick:e=>{ e.stopPropagation(); addItem(it.id); }},icon(I.plus,18))); return; }
      put(box,h('div',{class:'tr-step'},h('button',{type:'button','aria-label':'Remove one '+it.name,onclick:e=>{ e.stopPropagation(); setQty(it.id,l.qty-1); }},icon(I.minus,15)),h('span',null,String(l.qty)),h('button',{type:'button','aria-label':'Add one more '+it.name,onclick:e=>{ e.stopPropagation(); setQty(it.id,l.qty+1); }},icon(I.plus,15)))); };
    qtyEls[it.id]=draw; draw(); return box;
  }
  const menuBox=h('div',{class:'tr-menu'},groupsList.map((g,gi)=>h('div',{class:'tr-group',id:'tr-g-'+gi,'data-gi':gi},h('h3',null,g),
    h('div',{class:'tr-rows'},menu.filter(i=>i.group===g).map(it=>h('article',{class:'tr-rowi'+(it.photo?'':' np')},
      h('div',{class:'tr-rowi-t'},h('b',null,it.name),it.desc?h('p',null,it.desc):null,h('span',{class:'tr-rowi-p'},trMoney(it.price))),
      h('div',{class:'tr-rowi-r'},it.photo?h('div',{class:'tr-thumb',role:'img','aria-label':it.name,style:'background-image:'+cssUrl(it.photo)}):null,addBtn(it))))))));
  const order=h('section',{class:'tr-order',id:'tr-order'},
    h('div',{class:'o2-w tr-order-h rv'},h('div',null,h('small',{class:'o2-label'},'Order online'),h('h2',null,'Our menu')),
      h('p',null,'Same prices as in the restaurant. Earn 1 point for every dollar.')),
    h('div',{class:'o2-w'},testBar,setup),
    h('div',{class:'tr-chips-w'},h('div',{class:'o2-w'},chips)),
    h('div',{class:'o2-w'},menuBox));
  function addItem(id){ const l=S.cart.find(x=>x.id===id); if(l) l.qty++; else S.cart.push({id,qty:1}); save(); refresh(); const it=menu.find(m=>m.id===id); if(it&&innerWidth>860) toast('Added to your order',it.name,1800); }
  function setQty(id,q){ S.cart=S.cart.map(l=>l.id===id?Object.assign({},l,{qty:Math.max(0,Math.min(20,q))}):l).filter(l=>l.qty>0); save(); refresh(); }

  /* ---------- rewards sign-in: phone or email + a one-time code, every visit ----------
     The sign-in lives only in this page (not saved), and ends when an order is placed,
     so points always go to, and come off, the person who proved it is their phone or email. */
  const TERMS_V='RT-2026-11-30';
  const rewardsBody=h('div',{class:'tr-portal-b'});
  let pending=null, mtoken='';
  S.session=''; S.lm=null; delete S.mtoken;
  const fmtPhone=d=>'('+d.slice(0,3)+') '+d.slice(3,6)+'-'+d.slice(6);
  function signOut(){ S.session=''; S.lm=null; mtoken=''; S.reward=''; save(); refresh(); }
  function signedInToast(pts){ toast('You’re signed in','You have '+pts+' points.'); }
  function signInForm(){
    if(pending){
      const codeIn=h('input',{type:'text',inputmode:'numeric',autocomplete:'one-time-code',maxlength:'6',class:'tr-in tr-code',placeholder:pending.test?'1111':'••••••','aria-label':'Sign-in code'});
      const err=h('p',{class:'tr-err','aria-live':'polite'});
      const verify=async()=>{
        if(LIVE.on){ const r=await post({action:'rest_verify',contact:pending.contact,code:codeIn.value});
          if(!r.ok){ err.textContent={code:'That code doesn’t match. Check it and try again.',tries:'Too many tries. Send a new code.',expired:'That code expired. Send a new one.'}[r.error]||'Something went wrong. Try again.'; if(r.error==='tries'||r.error==='expired'){ pending=null; setTimeout(refresh,1400); } return; }
          pending=null; mtoken=r.mtoken; setMember(r.member); save(); refresh(); signedInToast(r.member.pts); return; }
        if(Date.now()>pending.exp){ err.textContent='That code expired. Send a new one.'; return; }
        if(codeIn.value.replace(/\D/g,'')!==pending.code){ pending.tries++; err.textContent=pending.tries>=3?'Too many tries. Send a new code.':'That code doesn’t match. Try again.'; if(pending.tries>=3){ pending=null; setTimeout(refresh,1400); } return; }
        const k=pending.key; pending=null; if(!S.accounts[k]) S.accounts[k]={pts:TR_START_PTS,history:[]}; S.session=k; save(); refresh(); signedInToast(S.accounts[k].pts); };
      codeIn.addEventListener('keydown',e=>{ if(e.key==='Enter') verify(); });
      setTimeout(()=>codeIn.focus(),50);
      return h('div',{class:'tr-signin'},h('p',{class:'tr-lbl'},pending.test?'Enter your code for '+pending.show:'Enter the 6-digit code we '+(pending.kind==='email'?'emailed to ':'texted to ')+pending.show),pending.test?h('p',{class:'tr-testcard'},'Test mode: the code is 1111.'):null,codeIn,err,
        h('button',{type:'button',class:'tr-btn gold wide',onclick:verify},'Sign in'),h('button',{type:'button',class:'tr-link',onclick:()=>{ pending=null; refresh(); }},'Use a different number or email'));
    }
    const inp=h('input',{type:'text',inputmode:'email',autocomplete:'email',class:'tr-in',placeholder:'Mobile number or email','aria-label':'Mobile number or email'});
    const agree=h('input',{type:'checkbox',class:'tr-agree-box'});
    const err=h('p',{class:'tr-err','aria-live':'polite'});
    const send=async()=>{
      const v=inp.value.trim(); if(!v){ err.textContent='Enter your mobile number or email.'; return; }
      if(!agree.checked){ err.textContent='Check the box to agree to the Rewards & Text Terms before we send a code.'; return; }
      const isEmail=/@/.test(v), digits=v.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
      if(LIVE.on){
        const r=await post({action:'rest_code',contact:v,agree:true,terms:TERMS_V});
        if(!r.ok){ err.textContent={contact:'Enter a 10-digit mobile number or an email address.',busy:'Too many codes. Wait a few minutes and try again.',nosms:'Text codes are not set up yet. Use your email instead.',terms:'Please refresh the page to see the latest terms.'}[r.error]||'Something went wrong. Try again.'; return; }
        pending={contact:v,kind:r.kind,show:r.kind==='email'?v.toLowerCase():fmtPhone(digits),test:!!r.demoCode}; refresh();
        if(!r.demoCode) toast('Check your email','We sent a 6-digit code to '+v+'.',6000);
        return; }
      if(!isEmail&&digits.length!==10){ err.textContent='Enter a 10-digit mobile number or an email address.'; return; }
      if(isEmail&&!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)){ err.textContent='Check your email address.'; return; }
      pending={key:isEmail?v.toLowerCase():digits,kind:isEmail?'email':'phone',show:isEmail?v.toLowerCase():fmtPhone(digits),code:'1111',test:true,tries:0,exp:Date.now()+10*60*1000}; refresh(); };
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter') send(); });
    return h('div',{class:'tr-signin'},h('p',{class:'tr-lbl'},'Mobile number or email'),inp,
      h('label',{class:'tr-agree'},agree,h('span',null,'I agree to the ',h('button',{type:'button',class:'tr-link in',onclick:e=>{ e.preventDefault(); openTerms(); }},'Rewards & Text Terms'),'.')),
      h('p',{class:'tr-disclose'},'By checking the box, you agree that '+brand+' may send you one text message (if you enter a mobile number) or one email with a one-time sign-in code each time you ask for one. No marketing messages. Message and data rates may apply. Reply HELP for help or STOP to stop texts. Agreeing to texts is not a condition of purchase: you can use your email instead.'),
      err,h('button',{type:'button',class:'tr-btn gold wide',onclick:send},'Send me a code'));
  }
  function drawPortal(){
    const a=acct();
    if(a){
      const next=REW.find(r=>r.pts>a.pts), pct=next?Math.round(a.pts/next.pts*100):100;
      put(rewardsBody,
        h('div',{class:'tr-pts'},h('small',null,'Signed in · '+(LIVE.on?a.label:(/@/.test(S.session)?S.session:fmtPhone(S.session)))),h('div',{class:'tr-pts-n'},h('b',null,String(a.pts)),h('span',null,'points')),
          h('div',{class:'tr-prog'},h('i',{style:'width:'+pct+'%'})),h('p',null,next?(next.pts-a.pts)+' points to your next reward: '+next.label.toLowerCase()+'.':'You can claim any reward.')),
        h('div',{class:'tr-rw-list'},REW.map(r=>{ const can=a.pts>=r.pts, on=S.reward===r.id;
          return h('div',{class:'tr-rw'+(can?'':' locked')+(on?' on':'')},h('i',null,icon(I.star,17)),h('div',null,h('b',null,r.label),h('span',null,r.pts+' points')),
            h('button',{type:'button',class:'tr-btn sm '+(on?'line':'gold'),disabled:!can&&!on,onclick:()=>{ if(on){ S.reward=''; save(); refresh(); return; } useReward(r); }},on?'Remove':can?'Use':'Locked')); })),
        a.history&&a.history.length?h('div',{class:'tr-hist'},h('small',null,'Recent activity'),a.history.slice(0,4).map(o=>h('div',null,h('span',null,o.when+' · '+o.what),h('b',{class:o.pts<0?'neg':null},(o.pts>=0?'+':'')+o.pts)))):null,
        h('div',{class:'tr-row'},h('button',{type:'button',class:'tr-link',onclick:signOut},'Sign out')),
        h('p',{class:'tr-fine'},'For your security you sign in with a new code every visit and for every order.'+((!LIVE.on||LIVE.test)?' '+(LIVE.on?'Test mode: ':'Demo: ')+'new members start with '+TR_START_PTS+' points so you can try a reward.':'')));
      return;
    }
    put(rewardsBody,signInForm(),h('p',{class:'tr-fine'},'New here? You’re enrolled the first time you sign in. You sign in with a new code every time, so your points are safe on any phone or computer.'));
  }
  /* ---------- Rewards & Text Terms ---------- */
  const termsBox=h('div',{class:'tr-terms',role:'dialog','aria-modal':'true','aria-label':'Rewards and Text Terms',hidden:true,onclick:e=>{ if(e.target===termsBox) closeTerms(); }});
  function closeTerms(){ termsBox.hidden=true; }
  function openTerms(){
    const contact=C.phoneTxt?' or call '+C.phoneTxt:'';
    put(termsBox,h('div',{class:'tr-terms-in'},h('div',{class:'tr-dh'},h('div',null,h('b',null,'Rewards & Text Terms'),h('small',null,brand+' · Version '+TERMS_V.replace(/^RT-/,''))),h('button',{type:'button',class:'tr-x','aria-label':'Close',onclick:closeTerms},icon(I.x,20))),
      h('div',{class:'tr-terms-b'},
        h('h4',null,'1. Signing in'),h('p',null,'To place an order, earn points or use a reward, you sign in with your mobile number or email address and a one-time 6-digit code. You get a new code every visit and for every order. Codes expire after 10 minutes. Never share your code.'),
        h('h4',null,'2. Text messages'),h('p',null,'If you enter a mobile number and check the box, you agree that '+brand+' may send one automated text message to that number with a one-time sign-in code each time you ask for one. We send a code only when you ask. We do not send marketing or promotional texts. Message and data rates may apply. Reply HELP for help'+contact+'. Reply STOP to stop texts; you can still sign in with your email. Agreeing to texts is not a condition of any purchase. Carriers are not liable for delayed or undelivered messages.'),
        h('h4',null,'3. Email'),h('p',null,'If you enter an email address, we send one email with a one-time sign-in code each time you ask for one. We do not send marketing emails from this sign-in.'),
        h('h4',null,'4. Earning points'),h('p',null,'You earn 1 point for every dollar spent on food and drinks, after any reward and before tax, delivery fees and tips. Points are added to the account you signed in with after your payment goes through.'),
        h('h4',null,'5. Using rewards'),h('p',null,'Points for a reward come off your balance only when that order is paid. A declined or failed payment does not use points. Points have no cash value, cannot be sold, transferred or exchanged for cash, and are not available through delivery apps.'),
        h('h4',null,'6. Your information'),h('p',null,'We keep your phone number or email, points and order history to run the rewards program and your orders. We do not sell it. We record when you agreed to these terms.'),
        h('h4',null,'7. Changes'),h('p',null,brand+' may change or end the rewards program. Changes will be posted here with a new version date.'),
        LIVE.test||!LIVE.on?h('p',{class:'tr-fine'},'This is a sample restaurant website. Points and orders here are for testing only.'):null),
      h('div',{class:'tr-df'},h('span'),h('button',{type:'button',class:'tr-btn gold',onclick:closeTerms},'Close'))));
    termsBox.hidden=false;
  }
  function useReward(r){
    const a=acct(); if(!a){ go('tr-rewards'); toast('Sign in first','Enter your phone number to use points.'); return; }
    if(a.pts<r.pts){ toast('Not enough points yet',(r.pts-a.pts)+' more points needed.'); return; }
    S.reward=r.id;
    const has=S.cart.some(l=>{ const it=menu.find(m=>m.id===l.id); return it&&(r.group?it.group===r.group:r.match.test(it.name)); });
    if(!has&&r.add){ const it=byName(r.add); if(it) S.cart.push({id:it.id,qty:1}); }
    save(); refresh();
    toast('Reward added',has||r.add?r.label+' is on this order.':'Add a '+(r.group||'').toLowerCase().replace(/s$/,'')+' from the menu to use it.');
  }
  const rewards=h('section',{class:'tr-rewards',id:'tr-rewards'},h('div',{class:'o2-w tr-rw-in'},
    h('div',{class:'rv'},h('small',{class:'o2-label'},brand+' Rewards'),h('h2',null,'Eat well. Earn more.'),
      h('p',{class:'tr-rw-lead'},'Earn 1 point for every dollar. Sign in with your phone number or email and a one-time code to check your points, earn on every order and use a reward at checkout.'),
      h('div',{class:'tr-tiers'},REW.map(r=>h('div',null,h('b',null,String(r.pts)),h('small',null,'points'),h('span',null,r.label))))),
    h('div',{class:'tr-portal rv'},h('div',{class:'tr-portal-h'},icon(I.star,20),h('b',null,'Check my points')),rewardsBody)));

  /* ---------- story + gallery (photos only, no invented claims) ---------- */
  const pics=['1555396273-367ea4eb4db5','1574071318508-1cdbab80d002','1515516969-d4008cc6241a','1571877227200-a0d98ea607e9'].map(id=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w=1200&q=70');
  const story=h('section',{class:'o2-sec tr-story',id:'tr-story'},h('div',{class:'o2-w tr-story-in'},
    h('div',{class:'tr-story-pics rv'},pics.map((u,i)=>h('div',{class:'tr-sp p'+i,role:'img','aria-label':'Photo from '+brand,style:'background-image:'+cssUrl(u)}))),
    h('div',{class:'rv'},h('small',{class:'o2-label'},'Our Story'),h('h2',null,C.x.storyH||'A neighborhood Italian kitchen'),
      h('p',{class:'o2-lead'},C.about||('At '+brand+' the sauce simmers all afternoon, the dough is stretched to order and the meatballs are rolled by hand. Come in for a long dinner with friends, grab a sub for lunch, or order online and we’ll have it hot and ready.')),
      h('div',{class:'tr-story-cta'},h('button',{type:'button',class:'tr-btn gold',onclick:()=>go('tr-order')},'Start an order'),C.phoneTxt?h('a',{class:'tr-btn line',href:C.tel||null},icon(I.call,17),C.phoneTxt):null))));

  /* ---------- cart drawer ---------- */
  const drawer=h('aside',{class:'tr-drawer',role:'dialog','aria-modal':'true','aria-label':'Your order',hidden:true});
  const scrim=h('div',{class:'tr-scrim',hidden:true,onclick:()=>closeCart()});
  let step='cart', info={name:'',phone:'',email:'',notes:''};
  function closeCart(){ drawer.classList.remove('on'); scrim.classList.remove('on'); setTimeout(()=>{ drawer.hidden=true; scrim.hidden=true; },250); document.documentElement.classList.remove('tr-lock'); }
  function openCart(){ step='cart'; drawCart(); drawer.hidden=false; scrim.hidden=false; requestAnimationFrame(()=>{ drawer.classList.add('on'); scrim.classList.add('on'); }); document.documentElement.classList.add('tr-lock'); }
  function sumRows(T){
    return h('div',{class:'tr-sum'},
      h('div',null,h('span',null,'Subtotal'),h('span',null,trMoney(T.sub))),
      T.rw&&T.rw.amt?h('div',{class:'disc'},h('span',null,T.rw.r.label),h('span',null,'-'+trMoney(T.rw.amt))):null,
      h('div',null,h('span',null,'Tax'),h('span',null,trMoney(T.tax))),
      S.mode==='delivery'?h('div',null,h('span',null,'Delivery fee · '+P().name),h('span',null,T.q?trMoney(T.del):'—')):null,
      h('div',null,h('span',null,S.mode==='delivery'?'Driver tip':'Tip'),h('span',null,trMoney(T.tip))),
      h('div',{class:'tot'},h('span',null,'Total'),h('span',null,trMoney(T.total))));
  }
  function drawCart(){
    const T=totals();
    const head=h('div',{class:'tr-dh'},h('div',null,h('b',null,step==='cart'?'Your order':'Checkout'),h('small',null,brand+' · '+(S.mode==='delivery'?'Delivery':'Pickup'))),h('button',{type:'button',class:'tr-x','aria-label':'Close',onclick:closeCart},icon(I.x,20)));
    if(!S.cart.length){ put(drawer,head,h('div',{class:'tr-empty'},icon(I.bag,30),h('p',null,'Your order is empty.'),h('button',{type:'button',class:'tr-btn gold',onclick:()=>{ closeCart(); go('tr-order'); }},'Browse the menu'))); return; }
    if(step==='cart'){
      const lines=h('div',{class:'tr-lines'},S.cart.map(l=>{ const it=menu.find(m=>m.id===l.id); if(!it) return null;
        return h('div',{class:'tr-line'},it.photo?h('div',{class:'tr-line-pic',style:'background-image:'+cssUrl(it.photo)}):h('div',{class:'tr-line-pic np'},icon(I.pot,18)),h('div',{class:'tr-line-t'},h('b',null,it.name),h('span',null,trMoney(it.price*l.qty))),
          h('div',{class:'tr-step'},h('button',{type:'button','aria-label':'Remove one',onclick:()=>{ setQty(it.id,l.qty-1); drawCart(); }},icon(I.minus,14)),h('span',null,String(l.qty)),h('button',{type:'button','aria-label':'Add one',onclick:()=>{ setQty(it.id,l.qty+1); drawCart(); }},icon(I.plus,14)))); }));
      const a=acct();
      const rw=a?h('div',{class:'tr-drw'},h('div',{class:'tr-drw-h'},icon(I.star,16),h('b',null,a.pts+' points'),h('span',null,'Tap a reward to use it')),
        h('div',{class:'tr-drw-l'},REW.filter(r=>a.pts>=r.pts||S.reward===r.id).map(r=>h('button',{type:'button',class:S.reward===r.id?'on':null,onclick:()=>{ if(S.reward===r.id){ S.reward=''; save(); refresh(); } else useReward(r); drawCart(); }},r.label))),
        T.rw&&!T.rw.amt?h('p',{class:'tr-err'},'Add a '+(T.rw.r.group||'').toLowerCase().replace(/s$/,'')+' to use this reward.'):null)
        :h('button',{type:'button',class:'tr-drw-in',onclick:()=>{ closeCart(); go('tr-rewards'); }},icon(I.star,16),'Sign in with your phone or email to use points');
      const where=S.mode==='delivery'?h('div',{class:'tr-where'},icon(I.car,18),h('div',null,h('b',null,T.q?'Delivery by '+P().name+' · '+T.q.eta+'–'+(T.q.eta+8)+' min':'Delivery'),h('span',null,S.addr||'No address yet')),h('button',{type:'button',class:'tr-link',onclick:()=>{ closeCart(); go('tr-order'); }},'Change'))
        :h('div',{class:'tr-where'},icon(I.store,18),h('div',null,h('b',null,'Pickup · about 20 min'),h('span',null,brand+', '+town)),h('button',{type:'button',class:'tr-link',onclick:()=>{ closeCart(); go('tr-order'); }},'Change'));
      const tips=h('div',{class:'tr-tips'},h('p',{class:'tr-lbl'},S.mode==='delivery'?'Tip your '+P().courier:'Tip the kitchen'),h('div',null,[0,0.15,0.18,0.2].map(p=>h('button',{type:'button',class:S.tip===p?'on':null,onclick:()=>{ S.tip=p; save(); drawCart(); }},p?Math.round(p*100)+'%':'None'))));
      const can=S.mode==='pickup'||!!T.q;
      put(drawer,head,h('div',{class:'tr-db'},where,lines,rw,tips,sumRows(T)),
        h('div',{class:'tr-df'},h('button',{type:'button',class:'tr-btn gold wide',disabled:!can,onclick:()=>{ step='checkout'; drawCart(); }},can?'Go to checkout · '+trMoney(T.total):'Add a delivery address first')));
      return;
    }
    const a=acct();
    if(!a){
      put(drawer,head,h('div',{class:'tr-db'},
        h('div',{class:'tr-gate'},icon(I.star,20),h('div',null,h('b',null,'Sign in to place your order'),h('span',null,'Enter your mobile number or email and we’ll send a one-time code. Every order is tied to you, so your points always count, on any phone.'))),
        signInForm(),sumRows(T)),
        h('div',{class:'tr-df'},h('button',{type:'button',class:'tr-link',onclick:()=>{ step='cart'; drawCart(); }},'Back'),h('button',{type:'button',class:'tr-btn gold',disabled:true},'Place order · '+trMoney(T.total))));
      return;
    }
    const nm=h('input',{type:'text',class:'tr-in',autocomplete:'name',placeholder:'Full name',value:info.name,'aria-label':'Full name'});
    const ph=h('input',{type:'tel',class:'tr-in',autocomplete:'tel',placeholder:'Mobile number',value:info.phone||(LIVE.on?(S.lm&&/^\(/.test(S.lm.label)?S.lm.label:''):(/^\d{10}$/.test(S.session)?fmtPhone(S.session):'')),'aria-label':'Mobile number'});
    const em=LIVE.on?h('input',{type:'email',class:'tr-in',autocomplete:'email',placeholder:'Email for your receipt (optional)',value:info.email||'','aria-label':'Email'}):null;
    const nt=h('input',{type:'text',class:'tr-in',placeholder:S.mode==='delivery'?'Gate code, door, building (optional)':'Notes for the kitchen (optional)',value:info.notes,'aria-label':'Notes'});
    const err=h('p',{class:'tr-err','aria-live':'polite'});
    const cardHost=h('div',{class:'tr-sqcard'});
    const pay=h('div',{class:'tr-pay'},h('div',{class:'tr-pay-h'},h('b',null,'Payment'),h('span',null,'Secured by '+POS+'')),
      LIVE.on&&LIVE.clover?h('div',{class:'tr-pay-box'},
        LIVE.payLater&&LIVE.payNow?h('div',{class:'tr-tips'},h('div',null,...[['pickup',S.mode==='delivery'?'Pay on delivery':'Pay at pickup'],['now','Pay now online']].map(([k,l])=>h('button',{type:'button',class:payAt()===k?'on':null,onclick:()=>{ S.payAt=k; save(); drawCart(); }},l)))):null,
        h('p',null,payAt()==='pickup'?(S.mode==='delivery'?'Your order goes straight to the kitchen. Pay when it arrives.':'Your order goes straight to the kitchen. Pay at the counter when you pick it up.'):'After you tap Place order you pay on Clover’s secure checkout page (card, Apple Pay or Google Pay), then come right back here to track your order.'),LIVE.test?h('p',{class:'tr-testcard'},'Test mode: this is Clover’s sandbox. Use one of Clover’s test cards. Nothing is really charged.'):null)
      :LIVE.on?h('div',{class:'tr-pay-box'},cardHost,LIVE.test?h('p',{class:'tr-testcard'},'Test mode: use card 4111 1111 1111 1111, any future date, CVV 111, ZIP 12345. Nothing is really charged.'):null)
      :h('div',{class:'tr-pay-box'},h('div',{class:'tr-card'},h('span',null,'Card number'),h('span',null,'MM / YY'),h('span',null,'CVV'),h('span',null,'ZIP')),
        h('p',null,'Demo: no card needed and nothing is charged. On the live site this is '+POS+'’s secure card form with Apple Pay and Google Pay.')));
    if(LIVE.on&&!LIVE.clover) mountCard(cardHost);
    const place=async e=>{ info={name:nm.value.trim().slice(0,60),phone:ph.value.trim().slice(0,20),email:em?em.value.trim().slice(0,120):'',notes:nt.value.trim().slice(0,140)};
      if(!info.name){ err.textContent='Add your name so we know whose order it is.'; nm.focus(); return; }
      if(info.phone.replace(/\D/g,'').length<10){ err.textContent='Add a mobile number for order updates.'; ph.focus(); return; }
      if(!LIVE.on){ placeOrder(); return; }
      const b=e.currentTarget; if(b.disabled) return; const label=b.textContent; b.disabled=true; b.textContent='Placing order...'; err.textContent='';
      const msg=await placeLive(); if(msg){ err.textContent=msg; b.disabled=false; b.textContent=label; } };
    put(drawer,head,h('div',{class:'tr-db'},
      h('p',{class:'tr-lbl'},'Your details'),nm,ph,em,nt,pay,
      h('p',{class:'tr-fine'},'Signed in as '+(LIVE.on?a.label:(/@/.test(S.session)?S.session:fmtPhone(S.session)))+'. You’ll earn '+Math.floor(T.food)+' points with this order.'),
      sumRows(T),err),
      h('div',{class:'tr-df'},h('button',{type:'button',class:'tr-link',onclick:()=>{ step='cart'; drawCart(); }},'Back'),h('button',{type:'button',class:'tr-btn gold',onclick:place},'Place order · '+trMoney(T.total))));
    setTimeout(()=>nm.focus(),60);
  }

  /* ---------- live checkout (Square Web Payments SDK; card details never touch our server) ---------- */
  let sqp=null, card=null, liveIdem='';
  const loadSq=()=>window.Square?Promise.resolve():new Promise((res,rej)=>{ const sc=document.createElement('script'); sc.src=LIVE.test?'https://sandbox.web.squarecdn.com/v1/square.js':'https://web.squarecdn.com/v1/square.js'; sc.onload=res; sc.onerror=rej; document.head.appendChild(sc); });
  async function mountCard(host){
    try{ if(card){ const c0=card; card=null; try{ await c0.destroy(); }catch(e){} }
      await loadSq(); if(!sqp) sqp=window.Square.payments(LIVE.appId,LIVE.loc);
      const c=await sqp.card(); if(!host.isConnected){ try{ c.destroy(); }catch(e){} return; }
      await c.attach(host); card=c;
    }catch(e){ host.replaceChildren(h('p',{class:'tr-err'},'The secure card form did not load. Refresh the page and try again.')); }
  }
  async function placeLive(){
    if(LIVE.clover) return placeClover();
    if(!card) return 'The card form is still loading. Try again in a moment.';
    let t=null; try{ t=await card.tokenize(); }catch(e){}
    if(!t||t.status!=='OK') return (t&&t.errors&&t.errors[0]&&t.errors[0].message)||'Check your card details and try again.';
    if(!liveIdem) liveIdem=('w'+Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g,'').slice(0,40);
    const T=totals();
    const r=await post({action:'rest_order',idem:liveIdem,source:t.token,name:info.name,phone:info.phone,email:info.email,notes:info.notes,mode:S.mode,provider:S.provider,addr:S.addr,
      tip:Math.round(S.tip*100),reward:T.rw&&T.rw.amt?S.reward:'',mtoken:mtoken,items:S.cart.map(l=>({id:l.id,qty:l.qty}))});
    if(!r.ok){
      if(r.error!=='network') liveIdem='';
      if(r.error==='signin'){ mtoken=''; S.lm=null; S.reward=''; save(); setTimeout(()=>drawCart(),1500); }
      return {declined:'Your card was declined. Try another card.',network:'Connection problem. Tap Place order again. You won’t be charged twice.',busy:'Too many orders from this number. Wait a few minutes and try again.',
        signin:'Your sign-in ended. Sign in again with a new code to place this order.',points:'Not enough points for that reward.',rewarditem:'Add the reward item to your order first.',address:'Add your delivery address.',
        nodelivery:'Online delivery isn’t available yet. Choose pickup.',needcity:'Add your city and ZIP to the delivery address.',undeliverable:'We can’t deliver to that address. Check it or choose pickup.',courier:'Delivery is not available right now. Try again or choose pickup.',phone:'Add a 10-digit mobile number.',email:'Check your email address.',empty:'Your order is empty.'}[r.error]||'Something went wrong and you were not charged. Try again.';
    }
    liveIdem=''; const o=r.order;
    S.orders.unshift({id:o.no,key:o.key,live:true,stage:0,at:Date.now(),mode:o.mode,provider:o.prov,addr:o.addr,name:info.name,notes:info.notes,
      lines:o.lines.map(l=>({name:l.name,qty:l.qty,price:l.price/100})),sub:o.sub,disc:o.disc,reward:o.reward,tax:o.tax,del:o.del,tip:o.tip,total:o.total,eta:o.eta,miles:o.miles,pts:o.pts,receipt:o.receipt,speed:1});
    S.orders=S.orders.slice(0,10); S.cart=[]; S.reward=''; mtoken=''; S.lm=null; save();
    closeCart(); refresh(); openTrack(o.no);
    toast('Order placed','Order #'+o.no+' is in the kitchen. You earned '+o.pts+' points. Your balance is now '+r.member.pts+'.',7000);
    return '';
  }

  /* ---------- Clover: price on our server, pay on Clover's hosted page, come back here ---------- */
  const errText=e=>({network:'Connection problem. Tap Place order again.',busy:'Too many orders from this number. Wait a few minutes and try again.',
    signin:'Your sign-in ended. Sign in again with a new code to place this order.',points:'Not enough points for that reward.',rewarditem:'Add the reward item to your order first.',address:'Add your delivery address.',
    nodelivery:'Online delivery isn’t available yet. Choose pickup.',needcity:'Add your city and ZIP to the delivery address.',undeliverable:'We can’t deliver to that address. Check it or choose pickup.',courier:'Delivery is not available right now. Try again or choose pickup.',phone:'Add a 10-digit mobile number.',email:'Check your email address.',empty:'Your order is empty.',laterpickup:'Pay at pickup works for pickup orders. Switch to Pickup.',clover:'The restaurant’s system did not take the order. Call to order.',notready:'Online payments are not switched on yet.'}[e]||'Something went wrong and you were not charged. Try again.');
  function payAt(){ return LIVE.payLater&&(!LIVE.payNow||(S.payAt||'pickup')==='pickup')?'pickup':'now'; }
  async function placeClover(){
    if(!liveIdem) liveIdem=('w'+Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g,'').slice(0,40);
    const T=totals();
    const r=await post({action:'rest_order',idem:liveIdem,name:info.name,phone:info.phone,email:info.email,notes:info.notes,mode:S.mode,provider:S.provider,addr:S.addr,
      payAt:payAt(),tip:Math.round(S.tip*100),reward:T.rw&&T.rw.amt?S.reward:'',mtoken:mtoken,items:S.cart.map(l=>({id:String(l.id).replace(/^c/,'m'),qty:l.qty}))});
    if(r.ok&&r.later){ liveIdem=''; const o=r.order;
      S.orders.unshift({id:o.no,key:o.key,live:true,stage:1,at:Date.now(),mode:o.mode,provider:o.prov,addr:o.addr,name:info.name,notes:info.notes,
        lines:o.lines.map(l=>({name:l.name,qty:l.qty,price:l.price/100})),sub:o.sub,disc:o.disc,reward:o.reward,tax:o.tax,del:o.del,tip:o.tip,total:o.total,eta:o.eta,miles:o.miles,pts:0,receipt:'',speed:1});
      S.orders=S.orders.slice(0,10); S.cart=[]; S.reward=''; mtoken=''; S.lm=null; save();
      closeCart(); refresh(); openTrack(o.no);
      toast('Order sent to the kitchen','Order #'+o.no+' is on its way to the kitchen. Pay '+trMoney(o.total)+(o.mode==='delivery'?' when it arrives.':' at the counter when you pick it up.'),8000);
      return ''; }
    if(!r.ok||!r.redirect){
      if(r.error!=='network') liveIdem='';
      if(r.error==='signin'){ mtoken=''; S.lm=null; S.reward=''; save(); setTimeout(()=>drawCart(),1500); }
      return errText(r.error);
    }
    S.cloverPending={no:r.order.no,at:Date.now()}; save();
    location.href=r.redirect; return '';
  }
  async function cloverReturn(){
    const q=new URLSearchParams(location.search), res=q.get('clover'), k=q.get('k')||'';
    if(!res) return;
    q.delete('clover'); q.delete('k'); history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash);
    if(res!=='ok'){ S.cloverPending=null; save(); toast('Payment not finished','Your order was not placed and you were not charged. Your cart is still here.',7000); return; }
    const r=await post({action:'rest_clover_done',key:k,result:'ok'});
    if(!r||!r.ok||!r.paid){ toast('Checking your payment','We could not confirm the payment yet. If Clover showed a receipt, your order is in. Call the restaurant if you are unsure.',9000); return; }
    const o=r.order;
    if(!S.orders.some(x=>x.key===o.key)) S.orders.unshift({id:o.no,key:o.key,live:true,stage:1,at:o.at||Date.now(),mode:o.mode,provider:o.prov,addr:o.addr,name:info.name,notes:'',
      lines:o.lines.map(l=>({name:l.name,qty:l.qty,price:l.price/100})),sub:o.sub,disc:o.disc,reward:o.reward,tax:o.tax,del:o.del,tip:o.tip,total:o.total,eta:o.eta,miles:o.miles,pts:o.pts,receipt:'',speed:1});
    S.orders=S.orders.slice(0,10); S.cart=[]; S.reward=''; S.cloverPending=null; mtoken=''; S.lm=null; save();
    refresh(); openTrack(o.no);
    toast('Order placed','Order #'+o.no+' is paid and sent to the kitchen. You earned '+o.pts+' points'+(r.member?'. Your balance is now '+r.member.pts:'')+'.',8000);
  }

  /* ---------- placing an order ---------- */
  function placeOrder(){
    const T=totals(), now=Date.now();
    const id=(now.toString(36).slice(-4)+Math.floor(Math.random()*36).toString(36)).toUpperCase();
    const lines=S.cart.map(l=>{ const it=menu.find(m=>m.id===l.id); return it?{name:it.name,qty:l.qty,price:it.price}:null; }).filter(Boolean);
    const ac=S.accounts[S.session]; if(!ac) return;
    const pts=Math.floor(T.food), used=T.rw&&T.rw.amt?T.rw.r.pts:0;
    ac.pts=Math.max(0,ac.pts-used)+pts;
    ac.history.unshift({when:new Date(now).toLocaleDateString([], {month:'short',day:'numeric'}),what:'Order #'+id+(used?' (used '+T.rw.r.label.toLowerCase()+')':''),pts:pts-used}); ac.history=ac.history.slice(0,8);
    const o={id,at:now,mode:S.mode,provider:S.provider,addr:S.addr,name:info.name,notes:info.notes,lines,sub:T.sub,disc:T.disc,reward:T.rw&&T.rw.amt?T.rw.r.label:'',tax:T.tax,del:T.del,tip:T.tip,total:T.total,eta:T.q?T.q.eta:20,miles:T.Q?T.Q.miles:0,pts,speed:1};
    S.orders.unshift(o); S.orders=S.orders.slice(0,10); S.cart=[]; S.reward=''; S.session=''; save();
    closeCart(); refresh(); openTrack(o.id);
    toast('Order placed','Order #'+o.id+' · you earned '+pts+' points. Your balance is now '+ac.pts+'.',6000);
  }

  /* ---------- tracking ----------
     Demo timeline in seconds. The live site follows Square order updates and the courier's webhooks. */
  const DEL=[{t:0,s:0,h:'Order confirmed',d:'The restaurant has your order.'},{t:4,s:1,h:'Preparing your food',d:'The kitchen is making your order now.'},
             {t:16,s:1,h:'%C is heading to '+brand,d:'Your food is almost ready for pickup.'},{t:34,s:2,h:'Out for delivery',d:'%C picked up your order and is on the way.'},{t:90,s:3,h:'Delivered',d:'Enjoy your meal. Thanks for ordering direct.'}];
  const PU=[{t:0,s:0,h:'Order confirmed',d:'The restaurant has your order.'},{t:4,s:1,h:'Preparing your food',d:'The kitchen is making your order now.'},{t:45,s:2,h:'Ready for pickup',d:'Head to the pickup shelf inside the front door.'}];
  const track=h('section',{class:'tr-track',id:'tr-track',hidden:true});
  let trackId='', tickT=0;
  function openTrack(id){ trackId=id||(S.orders[0]&&S.orders[0].id)||''; if(!trackId) return; track.hidden=false; drawTrack(); setTimeout(()=>go('tr-track'),60); clearInterval(tickT); tickT=setInterval(drawTrack,1000); }
  const ROUTE='M120 92 C200 92 230 96 250 140 S300 214 380 214 S470 230 520 262';
  function mapSvg(o,phase,t){
    const NS='http://www.w3.org/2000/svg', sv=document.createElementNS(NS,'svg'); sv.setAttribute('viewBox','0 0 640 340'); sv.setAttribute('class','tr-map'); sv.setAttribute('role','img'); sv.setAttribute('aria-label','Map of your delivery');
    const col=TR_PROV[o.provider].color;
    let s='<defs><filter id="trsh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#2B1A12" flood-opacity=".25"/></filter></defs>';
    s+='<rect width="640" height="340" fill="#EFE8DC"/>';
    s+='<path d="M560 0 C540 80 600 140 580 220 S610 320 640 340 L640 0Z" fill="#CFE0EC"/>';
    s+='<rect x="18" y="210" width="130" height="100" rx="10" fill="#DDE8D3"/><rect x="300" y="20" width="120" height="70" rx="10" fill="#DDE8D3"/>';
    [[30,30,70,40],[30,120,70,60],[170,20,100,50],[170,180,60,90],[290,110,70,60],[430,30,90,60],[440,120,70,60],[260,250,90,70],[400,250,90,60]].forEach(b=>{ s+='<rect x="'+b[0]+'" y="'+b[1]+'" width="'+b[2]+'" height="'+b[3]+'" rx="6" fill="#E5DCCD"/>'; });
    ['M0 92 H640','M0 214 H640','M250 0 V340','M380 0 V340','M120 0 V340','M0 290 H560'].forEach(d=>{ s+='<path d="'+d+'" stroke="#FFFFFF" stroke-width="11" fill="none"/>'; });
    s+='<path class="tr-route-bg" d="'+ROUTE+'" stroke="#C9B69C" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="2 12"/>';
    s+='<path class="tr-route" d="'+ROUTE+'" stroke="#2B1A12" stroke-width="6" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>';
    s+='<g transform="translate(120 92)" filter="url(#trsh)"><circle r="20" fill="#2B1A12"/><path d="M-8 -3h16v10h-16z M-9 -3l2.5-6h13l2.5 6" fill="none" stroke="#FBF5EC" stroke-width="2" stroke-linejoin="round"/></g>';
    s+='<g transform="translate(520 262)" filter="url(#trsh)"><circle r="20" fill="#8A5536"/><path d="M-8 2l8-8 8 8v8h-16z" fill="#FBF5EC"/></g>';
    s+='<text x="120" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#2B1A12" font-family="sans-serif">'+brand.replace(/[<&]/g,'')+'</text><text x="520" y="302" text-anchor="middle" font-size="13" font-weight="700" fill="#2B1A12" font-family="sans-serif">You</text>';
    sv.innerHTML=s;
    if(phase){
      const route=sv.querySelector('.tr-route'); const L=route.getTotalLength();
      let x=120,y=92;
      if(phase==='to'){ x=40+80*t; y=214-122*t; }
      else { const q=route.getPointAtLength(L*Math.min(1,t)); x=q.x; y=q.y; route.setAttribute('stroke-dashoffset',String(1-Math.min(1,t))); }
      const g=document.createElementNS(NS,'g'); g.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+')'); g.setAttribute('filter','url(#trsh)');
      g.innerHTML='<circle r="17" fill="#FFFFFF"/><circle r="12" fill="'+col+'"/><path d="M-6 1l2-5h8l2 5v4h-12z" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>';
      sv.append(g);
    }
    return sv;
  }
  function drawTrack(){
    const o=S.orders.find(x=>x.id===trackId); if(!o){ track.hidden=true; clearInterval(tickT); return; }
    if(o.live) return drawTrackLive(o);
    const pv=TR_PROV[o.provider]||TR_PROV.doordash;
    const el=(Date.now()-o.at)/1000*(o.speed||1);
    const L=o.mode==='delivery'?DEL:PU, end=L[L.length-1].t;
    let cur=0; L.forEach((s,i)=>{ if(el>=s.t) cur=i; });
    const st=L[cur], done=cur===L.length-1;
    if(done) clearInterval(tickT);
    const arrive=new Date(o.at+o.eta*60000), fT=d=>d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
    const minsLeft=Math.max(1,Math.ceil((end-el)/end*o.eta));
    const stages=o.mode==='delivery'?['Confirmed','Preparing','On the way','Delivered']:['Confirmed','Preparing','Ready'];
    const sub=s=>s.replace('%C','Your '+pv.courier).replace(/^Your (\w)/,(m,c)=>'Your '+c);
    let side;
    if(o.mode==='delivery'){
      let phase=null,t=0; if(el>=16&&el<34){ phase='to'; t=(el-16)/18; } else if(el>=34){ phase='route'; t=Math.min(1,(el-34)/(end-34)); }
      side=h('div',{class:'tr-tmap'},mapSvg(o,phase,t),h('div',{class:'tr-courier'},h('span',{class:'tr-courier-i',style:'background:'+pv.color},icon(I.car,18)),
        h('div',null,h('b',null,cur>=2?'Your '+pv.courier:'Finding your '+pv.courier),h('span',null,'Delivery by '+pv.name+' · '+o.miles+' mi')),
        C.tel?h('a',{class:'tr-courier-c',href:C.tel,'aria-label':'Call the restaurant'},icon(I.call,17)):null));
    } else side=h('div',{class:'tr-tmap tr-tpick'},icon(I.store,34),h('b',null,'Pickup at '+brand),h('span',null,town+' · look for the pickup shelf inside the front door'));
    put(track,h('div',{class:'o2-w'},h('div',{class:'tr-tcard'},
      h('div',{class:'tr-thead'},h('div',null,h('small',null,'Order #'+o.id+' · '+(o.mode==='delivery'?'Delivery':'Pickup')),h('h2',null,sub(st.h)),h('p',null,sub(st.d))),
        h('div',{class:'tr-teta'+(done?' done':'')},done?icon(I.check,28):[h('small',null,o.mode==='delivery'?'Arriving':'Ready'),h('b',null,fT(arrive)),h('span',null,minsLeft+' min')])),
      h('div',{class:'tr-stages',style:'--n:'+stages.length},h('div',{class:'tr-bar-bg'},h('i',{style:'width:'+(st.s/(stages.length-1)*100)+'%'})),
        stages.map((n,i)=>h('div',{class:'tr-stg'+(i<st.s?' done':i===st.s?' now':'')},h('i',null,i<=st.s?icon(I.check,13):null),h('span',null,n)))),
      h('div',{class:'tr-tbody'},side,
        h('div',{class:'tr-tsum'},h('small',null,'Your order'),o.lines.map(l=>h('div',null,h('span',null,l.qty+'×  '+l.name),h('span',null,trMoney(l.price*l.qty)))),
          o.reward?h('div',{class:'disc'},h('span',null,o.reward),h('span',null,'-'+trMoney(o.disc))):null,
          h('div',{class:'tot'},h('span',null,'Total paid'),h('span',null,trMoney(o.total))),
          h('p',null,'+'+o.pts+' reward points'),
          o.mode==='delivery'?h('p',null,'Delivering to '+o.addr):null,
          h('div',{class:'tr-tbtns'},!done?h('button',{type:'button',class:'tr-link',onclick:()=>{ o.speed=(o.speed||1)>=6?1:6; save(); }},(o.speed||1)>=6?'Normal speed':'Speed up demo'):null,
            h('button',{type:'button',class:'tr-link',onclick:()=>{ track.hidden=true; clearInterval(tickT); }},'Hide')))))));
    trackLink.hidden=!S.orders.length;
  }

  /* Live status comes from the order in Square: the kitchen moves it along in Square POS. */
  function drawTrackLive(o){
    const pv=TR_PROV[o.provider]||TR_PROV.doordash, del=o.mode==='delivery';
    if(!o._p||Date.now()-o._p>8000){ o._p=Date.now(); post({action:'rest_status',key:o.key}).then(r=>{ if(r&&r.ok){ if(r.stage<0) o.canceled=true; else if(r.stage!==o.stage){ o.stage=r.stage; save(); } } }); }
    const stg=Math.max(0,o.stage||0), done=stg>=3||o.canceled;
    if(done) clearInterval(tickT);
    const names=del?['Confirmed','Preparing','Ready','With courier']:['Confirmed','Preparing','Ready','Picked up'];
    const heads=del?['Order confirmed','Preparing your food','Waiting for your '+pv.courier,'Out for delivery']:['Order confirmed','Preparing your food','Ready for pickup','Picked up'];
    const descs=del?['The kitchen has your order.','The kitchen is making your order now.','Your food is packed and ready for the courier.','Your '+pv.courier+' has your order and is on the way.']
      :['The kitchen has your order.','The kitchen is making your order now.','Head to the pickup shelf inside the front door.','Enjoy your meal. Thanks for ordering direct.'];
    const ready=new Date(o.at+(del?o.eta:20)*60000), fT=d=>d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
    const side=del?h('div',{class:'tr-tmap'},mapSvg(o,null,0),h('div',{class:'tr-courier'},h('span',{class:'tr-courier-i',style:'background:'+pv.color},icon(I.car,18)),
        h('div',null,h('b',null,'Delivery by '+pv.name),h('span',null,'Live courier map turns on when '+pv.api+' is connected.'))))
      :h('div',{class:'tr-tmap tr-tpick'},icon(I.store,34),h('b',null,'Pickup at '+brand),h('span',null,town+' · look for the pickup shelf inside the front door'));
    put(track,h('div',{class:'o2-w'},h('div',{class:'tr-tcard'},
      LIVE.test?h('p',{class:'tr-livetag'},'Test mode · this order is in the restaurant’s '+POS+' test account'):null,
      h('div',{class:'tr-thead'},h('div',null,h('small',null,'Order #'+o.id+' · '+(del?'Delivery':'Pickup')),h('h2',null,o.canceled?'Order canceled':heads[stg]),h('p',null,o.canceled?'Call the restaurant if you have questions.':descs[stg])),
        h('div',{class:'tr-teta'+(done?' done':'')},done?icon(o.canceled?I.x:I.check,28):[h('small',null,del?'Arriving about':'Ready about'),h('b',null,fT(ready))])),
      h('div',{class:'tr-stages',style:'--n:4'},h('div',{class:'tr-bar-bg'},h('i',{style:'width:'+(stg/3*100)+'%'})),
        names.map((n,i)=>h('div',{class:'tr-stg'+(i<stg?' done':i===stg?' now':'')},h('i',null,i<=stg?icon(I.check,13):null),h('span',null,n)))),
      h('div',{class:'tr-tbody'},side,
        h('div',{class:'tr-tsum'},h('small',null,'Your order'),o.lines.map(l=>h('div',null,h('span',null,l.qty+'×  '+l.name),h('span',null,trMoney(l.price*l.qty)))),
          o.reward?h('div',{class:'disc'},h('span',null,o.reward),h('span',null,'-'+trMoney(o.disc))):null,
          h('div',{class:'tot'},h('span',null,'Total paid'),h('span',null,trMoney(o.total))),
          h('p',null,'+'+o.pts+' reward points'),
          del?h('p',null,'Delivering to '+o.addr):null,
          h('div',{class:'tr-tbtns'},o.receipt?h('a',{class:'tr-link',href:o.receipt,target:'_blank',rel:'noopener'},''+POS+' receipt'):null,
            h('button',{type:'button',class:'tr-link',onclick:()=>{ track.hidden=true; clearInterval(tickT); }},'Hide')))))));
    trackLink.hidden=!S.orders.length;
  }

  /* ---------- behind the scenes (for the restaurant) ---------- */
  const owner=h('section',{class:'tr-owner',id:'tr-owner'});
  let ownerOpen=false;
  function ticket(o){
    const t=new Date(o.at), ready=new Date(o.at+(o.mode==='delivery'?16:20)*60000), pv=TR_PROV[o.provider]||TR_PROV.doordash;
    const f=d=>d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
    return h('div',{class:'tr-ticket'},h('b',null,'ONLINE ORDER  #'+o.id),h('span',null,f(t)+'  ·  '+(o.mode==='delivery'?'DELIVERY ('+pv.name.toUpperCase()+')':'PICKUP')),
      h('span',null,(o.mode==='delivery'?'Courier pickup ':'Ready ')+f(ready)),h('hr'),
      o.lines.map(l=>h('div',{class:'tl'},h('span',null,l.qty+'  '+l.name),h('span',null,trMoney(l.price*l.qty)))),
      o.reward?h('div',{class:'tl'},h('span',null,'REWARD: '+o.reward),h('span',null,'-'+trMoney(o.disc))):null,
      o.notes?h('p',null,'NOTE: '+o.notes):null,h('hr'),h('span',null,o.name),h('b',null,'PAID  '+trMoney(o.total)));
  }
  function drawOwner(){
    const o=S.orders[0];
    const toggle=h('button',{type:'button',class:'tr-own-t','aria-expanded':ownerOpen?'true':'false',onclick:()=>{ ownerOpen=!ownerOpen; drawOwner(); }},
      h('div',null,h('small',null,'For restaurant owners'),h('b',null,'Behind the scenes: how this connects to '+POS+'')),icon(I.down,22));
    if(!ownerOpen){ put(owner,h('div',{class:'o2-w'},toggle)); return; }
    const flow=h('div',{class:'tr-flow'},[[I.bag,'Customer orders here','Menu, pickup or delivery, tip, rewards.'],[I.printer,''+POS+' takes the payment and sends the ticket','Shows in '+POS+' POS and prints on the kitchen printer, like any online order.'],[I.car,'The courier is booked','DoorDash Drive or Uber Direct (Uber Eats couriers). Status comes back to this page.'],[I.star,'Points are added',(POS===''+POS+''?''+POS+' Loyalty':'Clover Rewards')+', the same account the customer uses in the restaurant.']].map(([ic,t,s],i)=>h('div',{class:'tr-flow-c'},h('i',null,icon(ic,20)),h('small',null,'Step '+(i+1)),h('b',null,t),h('span',null,s))));
    let money=null;
    if(o){
      const pv=TR_PROV[o.provider]||TR_PROV.doordash;
      const card=Math.round((o.total*0.029+0.30)*100)/100, keep=Math.round((o.sub-o.disc-card)*100)/100;
      const lo=Math.round((o.sub-o.disc)*0.15*100)/100, hi=Math.round((o.sub-o.disc)*0.30*100)/100;
      money=h('div',{class:'tr-money'},h('small',{class:'o2-label'},'Order #'+o.id+': where the money goes'),
        [['Customer paid',trMoney(o.total),''],['Food (after rewards)',trMoney(o.sub-o.disc),'Restaurant'],['Sales tax',trMoney(o.tax),'Restaurant collects and pays the state'],
         o.mode==='delivery'?['Delivery fee',trMoney(o.del),'Paid by the customer, passed to '+pv.api]:null,
         ['Tip',trMoney(o.tip),o.mode==='delivery'?'Goes to the courier':'Goes to the staff'],
         ['Card processing (est.)','-'+trMoney(card),''+POS+' online rate, 2.9% + 30¢'],
         ['Restaurant keeps from the food',trMoney(keep),'']].filter(Boolean).map(r=>h('div',{class:'tr-mrow'},h('span',null,r[0]),h('em',null,r[2]),h('b',null,r[1]))),
        h('p',{class:'tr-fine'},'The same food through a delivery app: '+trMoney(lo)+' to '+trMoney(hi)+' in commission (15% to 30% depending on the plan), and the app keeps the customer’s contact details.'));
    }
    put(owner,h('div',{class:'o2-w'},toggle,h('div',{class:'tr-own-b'},
      h('p',{class:'tr-own-lead'},'Every order lands in '+POS+' POS like an online order, prints in the kitchen and pays out to the restaurant’s '+POS+' account. The customer pays the delivery fee, so the restaurant keeps the full menu price.'),
      flow,h('div',{class:'tr-owner-g'},
        h('div',null,h('small',{class:'o2-label'},'Kitchen ticket ('+POS+' POS)'),o?ticket(o):h('div',{class:'tr-ticket empty'},h('span',null,'Place a test order and its kitchen ticket appears here.')),
          h('p',{class:'tr-fine'},'Delivery orders go into '+POS+' as pickup orders for the courier, which is how '+POS+' handles delivery booked outside its own apps.')),
        h('div',null,money||h('div',{class:'tr-money empty'},h('p',null,'Place a test order to see the full money breakdown.')),
          h('button',{type:'button',class:'tr-link',onclick:()=>{ if(!confirm('Clear the demo cart, orders and rewards accounts on this device?')) return; try{ localStorage.removeItem(KEY); }catch(e){} location.reload(); }},'Reset demo'))))));
  }

  /* ---------- visit + footer ---------- */
  const visit=h('section',{class:'o2-sec tr-visit',id:'tr-visit'},h('div',{class:'o2-w tr-visit-in'},
    h('div',{class:'rv'},h('small',{class:'o2-label'},'Visit'),h('h2',null,'Dine in, pick up or delivery'),
      h('p',{class:'o2-lead'},'Find us in '+town+'. Delivery reaches most of the area through DoorDash and Uber Eats.'),
      C.phoneTxt?h('a',{class:'tr-btn line',href:C.tel||null},icon(I.call,17),'Call '+C.phoneTxt):null),
    C.hasHours?h('div',{class:'tr-hours rv'},h('small',{class:'o2-label'},'Hours'),osHours(C).map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v)))):null));
  const foot=h('footer',{class:'o2-foot'},h('div',{class:'o2-w o2-foot-in'},h('span',{class:'o2-foot-mark'},brand),
    h('div',{class:'o2-foot-cols'},h('div',null,h('small',null,'Order'),h('div',{class:'o2-foot-nav'},jump('tr-order','Menu'),jump('tr-rewards','Rewards'),h('button',{type:'button',class:'tr-foot-terms',onclick:()=>openTerms()},'Rewards & Text Terms'))),
      h('div',null,h('small',null,'Visit'),h('p',null,town)),
      C.phoneTxt?h('div',null,h('small',null,'Call'),h('p',null,h('a',{href:C.tel||null},C.phoneTxt))):null),
    h('small',{class:'o2-copy'},'© '+new Date().getFullYear()+' '+brand)));

  const mBar=h('button',{type:'button',class:'tr-mbar',hidden:true,onclick:()=>openCart()});

  /* highlight the menu section in view */
  if('IntersectionObserver' in window){ const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ const gi=+e.target.dataset.gi; chipBtns.forEach((b,i)=>b.classList.toggle('on',i===gi)); } }),{rootMargin:'-45% 0px -50% 0px'}); menuBox.querySelectorAll('.tr-group').forEach(g=>io.observe(g)); }

  function refresh(){
    const T=totals();
    cartCount.textContent=String(T.count); cartBtn.classList.toggle('has',T.count>0);
    Object.values(qtyEls).forEach(f=>f());
    Object.entries(modeBtns).forEach(([m,b])=>b.classList.toggle('on',S.mode===m));
    const del=S.mode==='delivery';
    modeBtns.delivery.hidden=LIVE.on&&!LIVE.delivery;
    addrRow.hidden=!del; provBox.hidden=!del; pickupBox.hidden=del;
    drawProviders();
    mBar.hidden=!T.count; put(mBar,h('span',null,T.count+' item'+(T.count===1?'':'s')),h('b',null,'View order · '+trMoney(T.total)));
    trackLink.hidden=!S.orders.length;
    drawPortal(); drawOwner();
    if(!drawer.hidden) drawCart();
  }
  addEventListener('keydown',e=>{ if(e.key!=='Escape') return; if(!termsBox.hidden) closeTerms(); else if(!drawer.hidden) closeCart(); });
  const page=h('div',{class:'demo o2 tr'},hero,bar,order,track,rewards,story,visit,owner,foot,drawer,scrim,mBar,termsBox,toastBox);
  refresh();
  if(S.orders[0]&&Date.now()-S.orders[0].at<(S.orders[0].live?90:3)*60*1000) setTimeout(()=>openTrack(S.orders[0].id),200);
  if(!C.items.length||POS==='Clover') post({action:'rest_config'}).then(r=>{
    if(!r||!r.ok||!r.live) return;
    Object.assign(LIVE,{on:true,test:!!r.test,appId:r.appId,loc:r.locationId,delivery:!!r.delivery,sms:!!r.sms,clover:r.pos==='clover',payNow:!!r.payNow,payLater:!!r.payLater,uber:!!r.uber});
    if(LIVE.uber){ S.provider='uber'; LQ=null; fetchQuote(); }
    (r.menu||[]).forEach(m=>{ const id=LIVE.clover?String(m.id).replace(/^m/,'c'):m.id, it=menu.find(x=>x.id===id); if(it&&typeof m.price==='number') it.price=m.price; });
    testBar.hidden=!LIVE.test; S.reward='';
    if(!LIVE.delivery&&S.mode==='delivery') S.mode='pickup';
    S.lm=null; mtoken='';
    save(); refresh(); cloverReturn();
  });
  return page;
}

/* ===================== INDIAN MENU BOOK (indmenu variant) =====================
   Modern dark layout built around the restaurant's own printed menu, which you flip through
   like a real book (drag, swipe, click, arrow keys). Every dish is typed up so it can be
   searched; tapping a result turns the book to that page. Prices are from their menu photos. */
const IM_IMG=n=>'/demo/assets/indian-menu/'+n+'.webp';
let IM_PAGES=[];
const IM_ART='<path pathLength="1" d="M262 372H738"/><path pathLength="1" d="M292 362H708"/> <path pathLength="1" d="M410 362V272H590V362"/> <path pathLength="1" d="M440 362V300Q440 268 470 252Q490 240 500 222Q510 240 530 252Q560 268 560 300V362"/> <path pathLength="1" d="M462 362V312Q462 290 482 278Q494 270 500 258Q506 270 518 278Q538 290 538 312V362"/> <path pathLength="1" d="M436 272Q420 240 438 210Q458 178 500 162Q542 178 562 210Q580 240 564 272"/> <path pathLength="1" d="M500 162V142"/><circle pathLength="1" cx="500" cy="137" r="4.5"/><path pathLength="1" d="M500 132V118"/> <path pathLength="1" d="M394 272V244H426V272"/><path pathLength="1" d="M392 244Q394 226 410 216Q426 226 428 244"/><path pathLength="1" d="M410 216V206"/> <path pathLength="1" d="M574 272V244H606V272"/><path pathLength="1" d="M572 244Q574 226 590 216Q606 226 608 244"/><path pathLength="1" d="M590 216V206"/> <path pathLength="1" d="M410 362H372V300H410"/><path pathLength="1" d="M590 362H628V300H590"/> <path pathLength="1" d="M382 362V330Q382 318 391 312Q400 318 400 330V362"/><path pathLength="1" d="M600 362V330Q600 318 609 312Q618 318 618 330V362"/> <path pathLength="1" d="M346 362V222"/><path pathLength="1" d="M360 362V222"/><path pathLength="1" d="M342 222H364"/><path pathLength="1" d="M344 222Q346 206 353 200Q360 206 362 222"/><path pathLength="1" d="M353 200V190"/><path pathLength="1" d="M342 262H364"/><path pathLength="1" d="M342 302H364"/> <path pathLength="1" d="M640 362V222"/><path pathLength="1" d="M654 362V222"/><path pathLength="1" d="M636 222H658"/><path pathLength="1" d="M638 222Q640 206 647 200Q654 206 656 222"/><path pathLength="1" d="M647 200V190"/><path pathLength="1" d="M636 262H658"/><path pathLength="1" d="M636 302H658"/> <path pathLength="1" d="M300 362V246"/><path pathLength="1" d="M312 362V246"/><path pathLength="1" d="M296 246H316"/><path pathLength="1" d="M298 246Q300 232 306 226Q312 232 314 246"/><path pathLength="1" d="M306 226V218"/><path pathLength="1" d="M296 290H316"/><path pathLength="1" d="M296 326H316"/> <path pathLength="1" d="M688 362V246"/><path pathLength="1" d="M700 362V246"/><path pathLength="1" d="M684 246H704"/><path pathLength="1" d="M686 246Q688 232 694 226Q700 232 702 246"/><path pathLength="1" d="M694 226V218"/><path pathLength="1" d="M684 290H704"/><path pathLength="1" d="M684 326H704"/>';
const IM_SECS=[{"t":"Soups","n":"","i":[["Lentil Soup","5.95","Traditional lentil purée with delicate spices","v"],["Coconut Soup","4.95","Coconut, cream and pistachio, served sweet","v"],["Tomato Soup","5.95","Tomato and cream with spices, topped with croutons","v"],["Chicken Soup","5.95","Boneless chicken with herbs and spices",""]]},{"t":"Appetizers","n":"","i":[["Meat Platter","11.95","Meat samosa, chicken pakora, fish pakora and papadam",""],["Fish or Chicken Pakora","8.95","Mildly spiced strips in lentil flour batter, fried golden",""],["Meat Samosa","9.95","Two crisp turnovers stuffed with ground lamb and peas",""],["Vegetable Samosa","6.95","Two crisp turnovers stuffed with potato and peas","v"],["Vegetarian Platter","10.95","Veg pakora, aloo tikki, samosa, cheese pakora and papad","v"],["Cheese Pakora","6.95","Homemade cheese and vegetable fritters","v"],["Aloo Tikki","6.95","Spiced mashed potato patties, fried","v"],["Bhel Puri","6.95","Crispy rice, potatoes and peppers with yogurt and tamarind","v"],["Chat Papri","6.95","Crispy noodles, potatoes and chickpeas with yogurt and mint","v"],["Chat Samosa","8.95","Samosa with chickpeas, yogurt, onions and mint chutney","v"],["Pani Puri","6.95","Hollow wheat puris filled with potatoes and chickpeas","v"],["Pakora","6.95","Spinach and onion fritters, five pieces","v"]]},{"t":"Sides & Chutneys","n":"","i":[["Raita","2.95","Homemade yogurt with cucumber and herbs","v"],["Roasted or Fried Papad","2.95","Thin lentil wafers with black pepper","v"],["Mango Chutney","3.50","Sweet, mildly spiced mango","v"],["Masala Papad","3.50","Lentil wafer topped with tomato, onion and herbs","v"],["Mint Chutney","2.95","Tangy mint sauce","v"],["Plain Yogurt","2.95","Homemade plain yogurt","v"]]},{"t":"Salads","n":"","i":[["Fresh Salad","6.95","Lettuce, tomato, cucumber and onion with lemon","v"],["Bean Salad","8.95","Mixed beans and tomato with olive oil dressing","v"],["Kachumber","6.95","Diced cucumber, tomato, onion and cilantro","v"]]},{"t":"Tandoori Specialties","n":"Spiced between mild and medium","i":[["Tandoori Chicken","17.95 / 22.95","Yogurt and spice marinade. Half (4 pcs) or full (6 pcs)",""],["Tandoori Chicken Tikka","19.95","Marinated boneless chicken breast from the clay oven",""],["Seekh Kabab","21.95","Minced lamb with ginger and onions",""],["Boti Kabab","21.95","Cubed lamb in a yogurt marinade",""],["Tandoori Shrimp","22.95","Marinated shrimp roasted in the clay oven",""],["Salmon Fish Tikka","24.95","Fresh salmon with aromatic herbs",""],["Tandoori Mix Grill","25.95","Tandoori chicken, seekh kabab, chicken tikka and boti kabab",""]]},{"t":"Chicken","n":"17.95 each","i":[["Chicken Tikka Masala","","Tandoori chicken in a creamy tomato sauce",""],["Butter Chicken","","Butter cream sauce with herbs",""],["Chicken Makhni","","Cream and coconut sauce",""],["Chicken Korma","","Cream, coconut and almonds",""],["Chicken Badam Korma","","Cream and nuts",""],["Chicken Kashmiri","","Almonds, cashews and cream",""],["Chicken Curry","","Boneless chicken curry, spiced to taste",""],["Chicken Madras","","Coconut, mustard seed and red chili",""],["Chicken Vandaloo","","Potatoes and hot spices",""],["Chicken Saag","","Spinach curry",""],["Chicken Jalfrazie","","Green vegetables and onions",""],["Chicken Bhuna","","Mushrooms, broccoli and peppers",""],["Chicken Krahi","","Wok-cooked with ginger, onions and peppers",""],["Chicken Mango","","Mango, bell peppers and broccoli",""],["Chicken Vegetable","","Cauliflower, carrots, potatoes and peas",""],["Chana Chicken Masala","","Chickpeas, onions and tomatoes",""],["Methi Chicken","","Onions and fenugreek",""],["Lemon Chicken","","Ginger, lemon and garlic",""],["Achari Chicken","","Hot mixed pickle curry",""],["Chili Chicken","","Peppers with a tangy soy glaze",""],["Chicken Rogan Josh","","Cashew and mint sauce",""]]},{"t":"Lamb","n":"19.95 each","i":[["Lamb Tikka Masala","","Clay-oven lamb in a tomato cream sauce",""],["Lamb Korma","","Cream and nuts",""],["Lamb Curry","","Classic curry sauce",""],["Lamb Rogan Josh","","Cashew and mint sauce",""],["Lamb Vandaloo","","Potatoes and hot spices",""],["Lamb Saag","","Spinach and herbs",""],["Lamb Krahi","","Wok-cooked with onion, peppers and tomato",""],["Lamb Bahaar","","Eggplant and herbs",""],["Lamb Vegetable","","Cauliflower, carrots, potatoes and peas",""],["Lamb Chana Masala","","Chickpeas and spices",""],["Lamb Mango","","Mango and broccoli",""],["Lamb Jalfrazie","","Peppers, onions and tomatoes",""],["Lamb Madras","","Coconut, mustard seed and red chili",""],["Lemon Lamb","","Ginger, lemon and garlic",""],["Achari Lamb","","Hot pickled curry sauce",""],["Keema Matar","","Minced lamb with peas and herbs",""]]},{"t":"Seafood","n":"21.95 each","i":[["Shrimp Tikka Masala","","Shrimp in a creamy tomato sauce with peppers",""],["Fish Tikka Masala","","Salmon in a tomato cream sauce",""],["Shrimp Malai","","Shrimp, mushrooms, cream and coconut",""],["Shrimp Goan Curry","","Shrimp in coconut milk curry",""],["Shrimp Masala","","Shrimp, green vegetables and tomatoes",""],["Shrimp Saag","","Shrimp with spinach",""],["Shrimp Bhuna","","Shrimp, broccoli, peppers and tomatoes",""],["Shrimp Krahi","","Wok-cooked shrimp with peppers and ginger",""],["Shrimp Vandaloo","","Shrimp, potatoes and hot spices",""],["Fish Masala","","Spiced yogurt fish with green peppers",""],["Fish Krahi","","Wok-cooked fish with peppers and tomatoes",""],["Fish Saag","","Fish curry with spinach",""],["Fish Vandaloo","","Boneless fish, potatoes and hot spices",""]]},{"t":"Paneer & Vegetable","n":"","i":[["Paneer Tikka Masala","","Homemade cheese in a creamy tomato sauce","v"],["Paneer Makhani","","Cheese cubes in tomato, coconut and butter","v"],["Paneer Butter Masala","","Cheese cubes in tomato sauce and butter","v"],["Shahi Paneer","","Shredded cheese with peas, tomatoes and cream","v"],["Palak Paneer","","Spinach with homemade cheese and mild spices","v"],["Matar Paneer","","Homemade cheese with green peas","v"],["Paneer Dopeaza","","Cheese with tomatoes, yogurt and herbs","v"],["Paneer Krahi","","Cheese with onions, peppers and tomatoes","v"],["Paneer Bhurji","","Shredded cheese with tomatoes and peppers","v"],["Kashmiri Capsicum","","Peppers stuffed with potatoes and paneer in a mild cream sauce","v"],["Nav Rattan Korma","","Garden vegetables in cream sauce with nuts","v"],["Malai Kofta","","Vegetable and paneer balls in a spiced tomato cream sauce","v"],["Kaju Korma","","Cashews in a creamy sauce with herbs","v"],["Veg. Tikka Masala","","Mixed vegetables in tikka masala sauce","v"],["Aloo Palak","","Potatoes and spinach with ginger and garlic","v"],["Mix Veg Curry","","Mixed vegetables in a tomato herb sauce","vg"],["Aloo Baingan","","Potatoes and eggplant with ginger and garlic","vg"],["Channa Masala","","Chickpeas and diced potatoes with spices","vg"],["Kashmiri Rajma","","Red kidney beans with onions and Kashmiri spices","vg"]]},{"t":"Dal & Vegetable","n":"15.95 each","i":[["Dall Makhani","","Black lentils simmered in butter with garlic and tomatoes","v"],["Tarka Dall","","Yellow lentils with garlic, ginger and spices","vg"],["Channa Saag","","Chickpeas with spinach and herbs","vg"],["Aloo Gobi","","Cauliflower, potato and spices","vg"],["Aloo Matar Tamatar","","Potatoes, peas and tomato curry","vg"],["Eggplant Bharta","","Roasted eggplant with garlic, peas and onions","vg"],["Bhindi Masala","","Okra with onions, tomatoes and spices","vg"],["Potato Curry","","Potatoes with tomatoes, cumin and fenugreek","vg"],["Veg. Mango","","Mixed vegetables with sweet and sour mango","vg"],["Veg. Vandaloo","","Mixed vegetables in a tangy hot curry sauce","vg"],["Mushroom Broccoli","","Mushrooms and broccoli with onions and tomatoes","vg"]]},{"t":"Biryani & Rice","n":"","i":[["Pillau Rice","14.95","Basmati rice with peas and carrots","v"],["Vegetable Biryani","16.95","Basmati rice with vegetables and nuts","v"],["Paneer Biryani","16.95","Basmati rice with homemade cheese and nuts","v"],["Egg Biryani","16.95","Basmati rice with egg and fresh herbs",""],["Chicken Biryani","18.95","Saffron chicken with cashews and raisins",""],["Lamb Biryani","21.95","Basmati rice with lamb and nuts",""],["Shrimp Biryani","21.95","Basmati rice with jumbo shrimp and nuts",""],["Chef's Special Biryani","24.95","Saffron rice with shrimp, fish and chicken",""]]},{"t":"Breads","n":"Baked fresh in our tandoori oven","i":[["Naan","2.50","Leavened bread from the clay oven","v"],["Butter Naan","3.50","Brushed with butter","v"],["Garlic Naan","4.95","Garlic and fresh herbs","v"],["Onion Naan","3.50","Topped with onion","v"],["Spinach Naan","3.50","Spinach and spices","v"],["Aloo Naan","3.50","Stuffed with spiced potatoes","v"],["Cheese Naan","4.95","Filled with cheese","v"],["Chilli Naan","3.95","Topped with hot chilies","v"],["Kashmiri Naan","5.95","Sweet, with almonds, coconut and raisins","v"],["Keema Naan","6.95","Stuffed with spiced minced lamb",""],["Chocolate Naan","4.95","Stuffed with chocolate","v"],["Cheese Pizza Naan","8.95","Naan with cheese and pizza sauce","v"],["Roti","2.50","Whole wheat bread","v"],["Tandoori Roti","2.50","Whole wheat, baked in the tandoor","v"],["Poori","3.50","Light, puffed fried bread","v"],["Paratha","2.50","Multi-layered, made with butter","v"],["Laccha Paratha","3.50","Flaky layered paratha","v"],["Onion Paratha","2.95","Filled with onions and spices","v"],["Spinach Paratha","3.50","Filled with spinach and spices","v"],["Aloo Paratha","3.50","Stuffed with potatoes and peas","v"],["Garlic Paratha","3.50","Stuffed with garlic","v"],["Keema Paratha","6.95","Stuffed with minced lamb and spices",""],["Bread Basket","10.95","Paratha, roti, naan and onion naan","v"]]},{"t":"Lunch: Meat Luncheon","n":"Tue to Fri 11:30 to 2:30, Sat 12 to 2:30. Served with rice","i":[["Chicken Curry","13.95","Chicken curry",""],["Chicken Korma","13.95","Cream, coconut and almonds",""],["Chicken Saag","13.95","Chicken with spinach",""],["Chicken Vandaloo","13.95","Very hot, with potatoes",""],["Chicken Tandoori","14.95","Tandoori chicken",""],["Lamb Curry","14.95","Lamb curry",""],["Lamb Korma","14.95","Cream, coconut and almonds",""],["Lamb Saag","14.95","Lamb with spinach",""],["Lamb Vandaloo","14.95","Very hot, with potatoes",""],["Keema Curry","14.95","Ground lamb curry",""],["Shrimp Curry","14.95","Shrimp curry",""],["Shrimp Korma","14.95","Cream, coconut and almonds",""]]},{"t":"Lunch: Vegetable Luncheon","n":"Served with rice","i":[["Saag Paneer","12.95","Spinach with paneer","v"],["Malai Kofta","12.95","Vegetable kofta balls in curry","v"],["Dall Makhani","12.95","Black lentil curry","v"],["Tarka Dall","12.95","Yellow lentil curry","v"],["Baigan Bharta","12.95","Roasted eggplant curry","v"],["Aloo Channa Masala","12.95","Chickpeas and potatoes","v"],["Aloo Matar Tamatar","12.95","Peas, potatoes and tomato","v"],["Mixed Vegetable Curry","12.95","Mixed vegetables","v"],["Channa Saag","12.95","Chickpeas and spinach","v"]]},{"t":"Kids","n":"","i":[["Chicken Pakora","8.95","Five pieces",""],["Mac & Cheese","7.95","Macaroni and cheese","v"],["Cheese Pizza Naan","8.95","Naan with cheese and pizza sauce","v"]]},{"t":"Desserts","n":"","i":[["Gulab Jamun","2.95","Fried milk balls in rosewater syrup","v"],["Rasgulla","2.95","Cheese dumplings in sweet syrup","v"],["Ras Malai","2.95","Cheese dumplings in cream sauce","v"],["Kheer","3.50","Rice pudding with almonds","v"],["Kulfi Badam Pista","3.95","Milk, almonds and pistachio","v"],["Gajar Halwa","4.50","Sweet carrots with cashews","v"],["Mango Pudding","4.50","Mango with mixed fruit","v"],["NY Style Cheesecake","4.50","Classic cheesecake","v"]]},{"t":"Drinks","n":"No refills on lassi, shakes and chai","i":[["Mango Lassi","3.95","Yogurt and mango","v"],["Lassi","3.95","Sweet or salty yogurt with rose water","v"],["Strawberry Lassi","3.95","Yogurt and strawberry","v"],["Som Ras","3.95","Mango milkshake","v"],["Mango Drink","3.95","Mango juice","v"],["Pina Colada","3.95","Non-alcoholic","v"],["Lemonade","3.50","Lemonade","v"],["Chai Tea","2.95","Indian milky tea","v"],["Spiced Iced Tea","2.95","Sweet or unsweet","v"],["Darjeeling Hot Tea","2.95","Indian black tea","v"],["Black Coffee","2.95","Black coffee","v"],["Soda","2.95","Coca-Cola, Diet Coke, Dr Pepper, Sprite","v"],["Milk","1.95","Milk","v"]]},{"t":"Beer","n":"","i":[["Bira, 1947, Flying Horse, Taj Mahal","4.95","India, 12 oz",""],["King Chakra, Chakra, Old Monk, Power 10000","8.95","India, 22 oz",""],["Heineken, Warsteiner, Stella Artois, Corona","4.95","12 oz",""],["Amstel Light, Cooper Stout","4.95","12 oz",""],["Bold Rock Hard Cider","4.95","Apple, 12 oz",""],["Augustiner Edelstoff","6.00","Germany, can",""],["Hobgoblin","6.95","England, 12 oz",""],["Veltins","7.95","Germany, 12 oz",""],["Domestic beer","","Budweiser, Bud Light, Coors Light, Miller Lite, Michelob",""]]}];
/* flat list for search; pg is filled in when the book is paginated */
const IM_MENU=[];IM_SECS.forEach((sec,si)=>{ const each=(sec.n.match(/^\$?([\d.]+)\s*each/)||[])[1]||''; sec.each=each; sec.i.forEach(([n,p,d,f])=>IM_MENU.push({sec:sec.t,si,n,ps:p||(each?each:''),d,veg:!!f,vegan:f==='vg',pg:0})); });

function indMenu(C){
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches, FINE=matchMedia('(pointer:fine)').matches;
  if(!document.getElementById('im-fonts')){ const l=document.createElement('link'); l.id='im-fonts'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=Jost:wght@400;500;600&family=Libre+Baskerville&display=swap'; document.head.append(l); }
  const svg=(d,s)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg','svg'); e.setAttribute('viewBox','0 0 24 24'); e.setAttribute('width',s||18); e.setAttribute('height',s||18); e.setAttribute('fill','none'); e.setAttribute('stroke','currentColor'); e.setAttribute('stroke-width','1.6'); e.setAttribute('stroke-linecap','round'); e.setAttribute('stroke-linejoin','round'); e.setAttribute('aria-hidden','true'); e.innerHTML=d; return e; };
  const IC={l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',zoom:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.3 3 2.5 3.2C11 9 11 6 12 3z"/>',leaf:'<path d="M5 19c9 0 14-6 14-15C10 4 5 9 5 19zM5 19l7-7"/>',bowl:'<path d="M3 11h18a9 9 0 01-18 0zM8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>',plate:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',gift:'<rect x="3" y="8" width="18" height="5"/><path d="M5 13v8h14v-8M12 8v13M12 8C10 4 6 4 6 6.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6 8-6s7 1.5 8 6"/>',check:'<path d="M5 12l5 5 9-10"/>'};
  const money=n=>'$'+n.toFixed(2);
  const price=it=>it.ps?it.ps.split(' / ').map(x=>'$'+x).join(' / '):'';
  const go=id=>{ const t=document.getElementById(id); if(t) window.scrollTo({top:t.getBoundingClientRect().top+scrollY-70,behavior:RM?'auto':'smooth'}); };
  const name=C.name||'Our kitchen', brand=name.replace(/\s+restaurant$/i,'');
  const city=(C.city||'').replace(/,\s*([a-z]{2})$/i,(m,st)=>', '+st.toUpperCase());
  const UP=(id,w)=>'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+(w||1600)+'&q=72';
  const palace=(cls)=>{ const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','250 100 500 285'); s.setAttribute('class','im-palace '+(cls||'')); s.setAttribute('aria-hidden','true');
    s.innerHTML='<g class="im-lines" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+IM_ART+'</g>'; return s; };
  let menuJump=null;
  const toMenu=p=>{ go('im-menu'); setTimeout(()=>{ if(menuJump) menuJump(p); },RM?0:650); };

  /* ---------- header: links left, logo centered, call right ---------- */
  const nav=h('header',{class:'im-nav'},h('div',{class:'im-nav-in'},
    h('nav',{class:'im-links'},[['im-menu','Menu'],['im-dishes','Popular'],['im-lunch','Lunch'],['im-visit','Visit']].map(([id,t])=>h('button',{type:'button',onclick:()=>go(id)},t))),
    h('button',{type:'button',class:'im-logo','aria-label':brand+' home',onclick:()=>window.scrollTo({top:0,behavior:RM?'auto':'smooth'})},h('img',{src:IM_IMG('logo-maroon'),alt:brand+', authentic Indian cuisine',width:'900',height:'735'})),
    h('div',{class:'im-nav-r'},h('button',{type:'button',class:'im-loy-btn',onclick:()=>loyOpen()},svg(IC.star,16),h('span',null,'Loyalty Program')),C.tel?h('a',{class:'im-tel',href:C.tel,'aria-label':'Call '+C.phoneTxt},svg(IC.phone,17),h('span',null,C.phoneTxt)):null)));


  /* ---------- loyalty program popup (sign in with phone or email + one-time code, like the Cortelli's rewards) ----------
     Demo only: nothing is sent and points live on this device. In demo mode the code is always 1111.
     The rewards list is a sample until it is set to India Palace's real program. */
  const LK='imLoyal:'+(C.name||'');
  const LOY=[{pts:50,t:'Free mango lassi'},{pts:100,t:'Free garlic naan and samosa'},{pts:200,t:'$15 off your next meal'}];
  const lget=()=>{ try{ return JSON.parse(localStorage.getItem(LK)||'null'); }catch(e){ return null; } };
  const lset=v=>{ try{ localStorage.setItem(LK,JSON.stringify(v)); }catch(e){} };
  const loyBox=h('div',{class:'im-loy',role:'dialog','aria-modal':'true','aria-label':brand+' Loyalty Program',hidden:true,onclick:e=>{ if(e.target===loyBox) loyClose(); }});
  const loyBody=h('div',{class:'im-loy-b'});
  function loyOpen(){ loyDraw(); loyBox.hidden=false; document.documentElement.classList.add('im-lock'); requestAnimationFrame(()=>loyBox.classList.add('on')); setTimeout(()=>{ const f=loyBox.querySelector('input,button.im-btn'); if(f) f.focus(); },80); }
  function loyClose(){ loyBox.classList.remove('on'); document.documentElement.classList.remove('im-lock'); setTimeout(()=>{ loyBox.hidden=true; },260); }
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&!loyBox.hidden) loyClose(); });
  let pend=null;
  function loyDraw(){ const a=lget();
    if(a&&a.in){ const next=LOY.find(r=>r.pts>a.pts), pct=next?Math.round(a.pts/next.pts*100):100;
      loyBody.replaceChildren(h('p',{class:'im-script'},'welcome back'),h('h3',null,'Your points'),
        h('div',{class:'im-loy-pts'},h('b',null,String(a.pts)),h('span',null,'points')),
        h('div',{class:'im-loy-bar'},h('i',{style:'width:'+pct+'%'})),
        h('p',{class:'im-loy-next'},next?(next.pts-a.pts)+' points until '+next.t.toLowerCase()+'.':'You can redeem every reward.'),
        h('div',{class:'im-loy-card'},svg(IC.user,18),h('span',null,h('b',null,'Member '+a.no),h('small',null,'Show this at the register to earn and redeem.'))),
        h('ul',{class:'im-loy-list'},LOY.map(r=>h('li',{class:a.pts>=r.pts?'ok':null},h('em',null,r.pts),h('span',null,r.t),a.pts>=r.pts?svg(IC.check,16):null))),
        h('div',{class:'im-loy-row'},h('button',{type:'button',class:'im-btn line dark',onclick:()=>{ const v=lget(); v.in=false; lset(v); loyDraw(); }},'Sign out'),h('button',{type:'button',class:'im-btn',onclick:loyClose},'Done')),
        h('p',{class:'im-loy-fine'},'Demo: sample rewards and points on this device only. We set this to '+brand+'’s real program.'));
      return; }
    if(pend){ const code=h('input',{type:'text',inputmode:'numeric',autocomplete:'one-time-code',maxlength:'6',placeholder:'Enter the code','aria-label':'Verification code'}), err=h('p',{class:'im-loy-err','aria-live':'polite'});
      const verify=()=>{ if(code.value.trim()!=='1111'){ err.textContent='That code does not match. In this demo the code is 1111.'; return; }
        const old=lget(); const v=old&&old.id===pend?old:{id:pend,pts:0,no:String(Math.floor(100000+Math.random()*900000))}; v.in=true; if(!old||old.id!==pend) v.pts=0; lset(v); pend=null; loyDraw(); };
      code.addEventListener('keydown',e=>{ if(e.key==='Enter') verify(); });
      loyBody.replaceChildren(h('p',{class:'im-script'},'almost there'),h('h3',null,'Enter your code'),h('p',{class:'im-loy-p'},'We sent a 6-digit code to '+pend+'. Demo: use 1111, nothing is sent.'),code,err,
        h('div',{class:'im-loy-row'},h('button',{type:'button',class:'im-btn line dark',onclick:()=>{ pend=null; loyDraw(); }},'Back'),h('button',{type:'button',class:'im-btn',onclick:verify},'Verify')));
      setTimeout(()=>code.focus(),50); return; }
    const inp=h('input',{type:'text',inputmode:'email',autocomplete:'tel email',placeholder:'Phone number or email','aria-label':'Phone number or email'});
    const agree=h('input',{type:'checkbox'}), err=h('p',{class:'im-loy-err','aria-live':'polite'});
    const send=()=>{ const v=inp.value.trim(), digits=v.replace(/\D/g,''); const ok=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)||digits.length===10||(digits.length===11&&digits[0]==='1');
      if(!ok){ err.textContent='Enter a 10-digit phone number or an email address.'; return; } if(!agree.checked){ err.textContent='Check the box to agree to the program terms first.'; return; }
      pend=v.includes('@')?v.toLowerCase():'('+digits.slice(-10,-7)+') '+digits.slice(-7,-4)+'-'+digits.slice(-4); loyDraw(); };
    inp.addEventListener('keydown',e=>{ if(e.key==='Enter') send(); });
    loyBody.replaceChildren(h('p',{class:'im-script'},'join or sign in'),h('h3',null,'Earn points every visit'),
      h('p',{class:'im-loy-p'},'Use your phone number or email. New members join the first time they sign in, and you get a fresh code every time so your points stay safe.'),
      inp,h('label',{class:'im-loy-agree'},agree,h('span',null,'I agree to the '+brand+' Loyalty Program terms and to get a one-time sign-in code. No marketing texts.')),err,
      h('button',{type:'button',class:'im-btn wide',onclick:send},'Send my code'),
      h('p',{class:'im-loy-fine'},'Demo: the code is 1111 and nothing is sent.'));
  }
  loyBox.append(h('div',{class:'im-loy-in'},
    h('div',{class:'im-loy-side'},h('img',{src:IM_IMG('logo'),alt:''}),h('b',null,'Loyalty Program'),
      h('ol',null,[[IC.user,'Join with your phone or email'],[IC.star,'Earn points every visit'],[IC.gift,'Trade points for rewards']].map(([ic,t])=>h('li',null,h('span',null,svg(ic,18)),t)))),
    loyBody,h('button',{type:'button',class:'im-loy-x','aria-label':'Close',onclick:loyClose},svg(IC.x,20))));

  /* ---------- hero slider ---------- */
  const slides=['hero1','hero2','hero3'];
  const slideEls=slides.map((k,i)=>h('div',{class:'im-slide'+(i===0?' on':''),style:'background-image:'+cssUrl(IM_IMG(k))}));
  let si=0; const dots=slides.map((_,i)=>h('button',{type:'button',class:i===0?'on':null,'aria-label':'Show photo '+(i+1),onclick:()=>show(i,true)}));
  function show(i,user){ si=(i+slides.length)%slides.length; slideEls.forEach((e,k)=>e.classList.toggle('on',k===si)); dots.forEach((e,k)=>e.classList.toggle('on',k===si)); if(user) restart(); }
  let timer=null; const restart=()=>{ clearInterval(timer); if(!RM) timer=setInterval(()=>show(si+1),6500); };
  const wave=document.createElementNS('http://www.w3.org/2000/svg','svg'); wave.setAttribute('class','im-wave'); wave.setAttribute('viewBox','0 0 1440 90'); wave.setAttribute('preserveAspectRatio','none'); wave.setAttribute('aria-hidden','true');
  wave.innerHTML='<path d="M0 46C160 8 300 8 450 34S760 92 940 62 1260 4 1440 40V90H0Z" fill="currentColor"/>';
  const hero=h('section',{class:'im-hero',id:'im-top'},h('div',{class:'im-slides','aria-hidden':'true'},slideEls),h('div',{class:'im-hero-shade'}),
    h('div',{class:'im-hero-in'},
      palace('im-hero-mark'),
      h('p',{class:'im-hero-script'},'Authentic'),
      h('h1',null,'Indian Cuisine'),
      h('p',{class:'im-hero-sub'},[brand,city].filter(Boolean).join(' · ')),
      h('div',{class:'im-hero-cta'},h('button',{type:'button',class:'im-btn',onclick:()=>go('im-menu')},'View our menu'),C.tel?h('a',{class:'im-btn line',href:C.tel},'Call '+C.phoneTxt):null)),
    h('button',{type:'button',class:'im-arr l','aria-label':'Previous photo',onclick:()=>show(si-1,true)},svg(IC.l,22)),
    h('button',{type:'button',class:'im-arr r','aria-label':'Next photo',onclick:()=>show(si+1,true)},svg(IC.r,22)),
    h('div',{class:'im-dots'},dots),
    wave,
  );

  /* ---------- popular dishes ---------- */
  const pick=n=>IM_MENU.find(i=>i.n===n);
  const pop=['Chicken Biryani','Lamb Biryani',"Chef's Special Biryani",'Tandoori Mix Grill','Tandoori Chicken','Shrimp Tikka Masala','Dall Makhani','Garlic Naan'].map(pick).filter(Boolean);
  const row=it=>h('button',{type:'button',class:'im-pop-row',onclick:()=>toMenu(it.pg||1)},h('span',{class:'im-pop-l'},h('b',null,it.n),h('i'),h('em',null,price(it))),h('span',{class:'im-pop-d'},it.d+(it.vegan?'. Vegan':it.veg?'. Vegetarian':'')));
  const now=new Date(), dow=now.getDay(), mins=now.getHours()*60+now.getMinutes();
  const lunchNow=(dow>=2&&dow<=5&&mins>=690&&mins<870)||(dow===6&&mins>=720&&mins<870);
  const lunchCard=h('div',{class:'im-lunch-card im-fade',id:'im-lunch'},h('div',{class:'im-lunch-pic',style:'background-image:'+cssUrl(IM_IMG('hero3'))}),
    h('div',{class:'im-lunch-t'},h('p',{class:'im-script'},lunchNow?'lunch is on now':'lunch specials'),h('h2',null,'Lunch from $12.95'),
      h('p',null,'Every lunch plate comes with rice. Choose from 12 meat and 9 vegetable curries.'),
      h('p',{class:'im-lunch-hrs'},h('span',null,'Tuesday through Friday 11:30 to 2:30'),h('span',null,'Saturday 12:00 to 2:30')),
      h('div',{class:'im-lunch-cta'},h('button',{type:'button',class:'im-btn',onclick:()=>toMenu(pgOf('Lunch: Meat Luncheon'))},'See the lunch menu'))));
  const dishes=h('section',{class:'im-dishes',id:'im-dishes'},h('div',{class:'im-w im-dl'},
    h('div',{class:'im-fade'},h('p',{class:'im-script'},'from our kitchen'),h('h2',null,'Popular Dishes'),h('div',{class:'im-pop1'},pop.map(row))),
    lunchCard));

  /* ---------- the menu book with a real page curl ---------- */
  /* typeset menu pages from their own menu (Cinzel names, Cormorant descriptions), flowed into pages automatically */
  const PW=760, PH=1056;
  const secHead=(sec,cont)=>h('div',{class:'im-mp-sec'},h('h3',null,h('i'),sec.t.replace(/^Lunch: /,'')+(cont?' (cont.)':''),h('i')),!cont&&sec.n?h('p',null,sec.n.replace(/^(\d)/,'$$$1')):null);
  const itemEl=it=>h('div',{class:'im-mp-it','data-n':it.n},h('div',{class:'im-mp-l'},h('b',null,it.n,it.vegan?h('sup',null,'V'):null),h('i'),it.ps&&!IM_SECS[it.si].each?h('em',null,price(it)):null),it.d?h('p',null,it.d):null);
  const pageShell=(n,total)=>h('div',{class:'im-mp'},h('div',{class:'im-mp-top'},h('img',{src:IM_IMG('mark-maroon'),alt:''}),h('span',null,brand)),h('div',{class:'im-mp-body'}),h('div',{class:'im-mp-foot'},h('span',null,'Authentic Indian Cuisine'),h('span',null,String(n))));
  let PAGES=[];
  function paginate(){
    const meas=h('div',{class:'im-measure','aria-hidden':'true'}); document.body.append(meas);
    PAGES=[]; let cur=null, body=null;
    const fresh=()=>{ meas.replaceChildren(pageShell(PAGES.length+1)); body=meas.querySelector('.im-mp-body'); cur={blocks:[]}; PAGES.push(cur); };
    const over=()=>body.scrollWidth>body.clientWidth+2||body.scrollHeight>body.clientHeight+2;
    const add=(blk,el)=>{ body.append(el); if(over()){ el.remove(); return false; } cur.blocks.push(blk); return true; };
    fresh();
    IM_SECS.forEach((sec,si)=>{ const items=IM_MENU.filter(m=>m.si===si);
      if(!add({h:si},secHead(sec))){ fresh(); add({h:si},secHead(sec)); }
      items.forEach((it,k)=>{ if(!add({it},itemEl(it))){
          const last=cur.blocks[cur.blocks.length-1]; let moveHead=false;
          if(last&&last.h===si&&k===0){ cur.blocks.pop(); moveHead=true; }
          fresh(); add(moveHead?{h:si}:{h:si,cont:true},secHead(sec,!moveHead)); add({it},itemEl(it)); }
        it.pg=PAGES.length; }); });
    meas.remove();
    IM_PAGES=[null].concat(PAGES.map(pg=>{ const t=[...new Set(pg.blocks.filter(b=>b.h!=null).map(b=>IM_SECS[b.h].t.replace(/^Lunch: /,'')))]; return {t:t.slice(0,2).join(' · ')||'Menu',s:t.join(', ')}; }));
  }
  const NP=()=>PAGES.length+2, LAST=()=>NP()-1;
  const buildPage=n=>{ const pg=pageShell(n); const body=pg.querySelector('.im-mp-body'); PAGES[n-1].blocks.forEach(b=>body.append(b.it?itemEl(b.it):secHead(IM_SECS[b.h],b.cont))); return pg; };
  const pageEl=p=>{
    if(p===0) return h('div',{class:'im-cover'},h('div',{class:'im-cover-in'},h('img',{src:IM_IMG('logo'),alt:'',draggable:'false'}),h('span',{class:'im-cover-hint'},'Turn the page',svg(IC.arrow,15))));
    if(p===LAST()) return h('div',{class:'im-cover'},h('div',{class:'im-cover-in'},h('small',null,'Thank you'),h('b',null,brand),
      C.addr||city?h('p',null,[C.addr,city].filter(Boolean).join(', ')):null,C.phoneTxt?h('p',null,C.phoneTxt):null,
      h('p',{class:'im-fine'},'Lunch Tue to Fri 11:30 to 2:30, Sat 12 to 2:30. 18% gratuity added for parties of 6 or more.'),h('p',{class:'im-fine'},'All of our food is cooked with various different spices and we are not responsible for any allergens.')));
    if(p>LAST()) return null;
    const wrap=h('div',{class:'im-mpw'}); const pg=buildPage(p); pg.style.transform='scale('+(W/PW).toFixed(5)+')'; wrap.append(pg); return wrap; };
  const book=h('div',{class:'im-book',tabindex:'0','aria-label':'Menu book. Use the left and right arrow keys to turn pages.'});
  const stage=h('div',{class:'im-stage'},book);
  const L={l:h('div',{class:'im-lay'}),u:h('div',{class:'im-lay'}),f:h('div',{class:'im-lay'}),b:h('div',{class:'im-lay im-flap'})};
  const flapWrap=h('div',{class:'im-flapw'},L.b);
  const edgeL=h('div',{class:'im-edge l'}), edgeR=h('div',{class:'im-edge r'});
  const zl=h('button',{type:'button',class:'im-zbtn l','aria-label':'Read this page up close',onclick:e=>{ e.stopPropagation(); if(zl._p) zoomOpen(zl._p); }},svg(IC.zoom,18));
  const zr=h('button',{type:'button',class:'im-zbtn r','aria-label':'Read this page up close',onclick:e=>{ e.stopPropagation(); if(zr._p) zoomOpen(zr._p); }},svg(IC.zoom,18));
  book.append(edgeL,edgeR,L.l,L.u,L.f,flapWrap,zl,zr);
  let two=false,W=0,H=0,s=0,busy=false,turnSt=null;
  const maxS=()=>two?Math.ceil(LAST()/2):LAST(), Lp=k=>two&&k>=1?2*k-1:null, Rp=k=>{ const r=two?2*k:k; return r<=LAST()?r:null; };
  const sFor=p=>two?Math.ceil(p/2):p;
  function box(p,side,x,opt){ opt=opt||{};
    const b=h('div',{class:'im-pg '+side+(p==null?' blank':''),style:'left:'+x+'px;width:'+W+'px;height:'+H+'px'});
    const c=p!=null?pageEl(p):null; if(c){ if(opt.mirror){ const m=h('div',{class:'im-mir'},c); b.append(m); } else b.append(c); }
    if(opt.ghost){ b.classList.add('ghost'); }
    b.append(h('i',{class:'im-gut'}),h('i',{class:'im-sh'})); return b; }
  const rx=()=>two?W:0;
  function idle(){ turnSt=null;
    L.l.replaceChildren(two&&Lp(s)!=null?box(Lp(s),'L',0):'');
    L.f.replaceChildren(box(Rp(s),'R',rx())); L.f.style.clipPath='none';
    L.u.replaceChildren(); flapWrap.style.display='none';
    book.style.transform=two&&s===0?'translateX('+(-W/2)+'px)':'none';
    const pl=Lp(s), pr=Rp(s);
    const real=x=>x!=null&&x>=1&&x<LAST(); zl._p=two&&real(pl)?pl:0; zr._p=real(pr)?pr:0; zl.hidden=!zl._p; zr.hidden=!zr._p;
    const left=two?(2*maxS()-2*s):(LAST()-s), done=two?2*s:s;
    edgeR.style.width=Math.max(2,left*1.6)+'px'; edgeL.style.width=two&&s>0?Math.max(2,done*1.6)+'px':'0px';
    ui(); }
  function setup(k,cy){ // forward turn from spread k to k+1
    const x=rx(); turnSt={k,cy,C:{x:x+W,y:cy},Cp:{x:x-W,y:cy},sp:x};
    L.l.replaceChildren(two&&Lp(k)!=null?box(Lp(k),'L',0):'');
    L.f.replaceChildren(box(Rp(k),'R',x)); L.u.replaceChildren(box(Rp(k+1),'R',x));
    const fs=h('i',{class:'im-fs'}), cs=h('i',{class:'im-cs'}), ls=h('i',{class:'im-ls'});
    L.f.firstChild.append(fs); L.u.firstChild.append(cs);
    L.b.replaceChildren(two?box(Lp(k+1),'L',x,{mirror:true}):box(Rp(k),'L',x,{ghost:true}));
    L.b.firstChild.append(ls);
    turnSt.fs=fs; turnSt.cs=cs; turnSt.ls=ls;
    flapWrap.style.display=''; zl.hidden=zr.hidden=true; }
  const clipRect=(pts,n,c,keep)=>{ const out=[]; for(let i=0;i<pts.length;i++){ const a=pts[i], b=pts[(i+1)%pts.length]; const da=a.x*n.x+a.y*n.y-c, db=b.x*n.x+b.y*n.y-c; const ina=keep>0?da>=0:da<0, inb=keep>0?db>=0:db<0;
    if(ina) out.push(a); if(ina!==inb){ const t=da/(da-db); out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}); } } return out; };
  const poly=ps=>ps.length<3?'polygon(0 0,0 0,0 0)':'polygon('+ps.map(p=>p.x.toFixed(1)+'px '+p.y.toFixed(1)+'px').join(',')+')';
  function band(el,M,n,len,side,x0){ // a strip along the fold line, on the corner side (-1) or spine side (+1)
    const th=Math.atan2(n.y,n.x)*180/Math.PI, big=(W+H)*2;
    el.style.width=len+'px'; el.style.height=big+'px';
    el.style.transform='translate('+(M.x-x0).toFixed(1)+'px,'+M.y.toFixed(1)+'px) rotate('+th.toFixed(2)+'deg) translate('+(side<0?-len:0)+'px,'+(-big/2)+'px)'; }
  function draw(P){ const t=turnSt; if(!t) return;
    const C0=t.C, A1={x:t.sp,y:t.cy}, A2={x:t.sp,y:H-t.cy}, d2=Math.hypot(W,H);
    let dx=P.x-A1.x, dy=P.y-A1.y, dd=Math.hypot(dx,dy); if(dd>W){ P={x:A1.x+dx*W/dd,y:A1.y+dy*W/dd}; }
    dx=P.x-A2.x; dy=P.y-A2.y; dd=Math.hypot(dx,dy); if(dd>d2){ P={x:A2.x+dx*d2/dd,y:A2.y+dy*d2/dd}; }
    const vx=P.x-C0.x, vy=P.y-C0.y, dist=Math.hypot(vx,vy);
    const prog=Math.max(0,Math.min(1,(C0.x-P.x)/(C0.x-t.Cp.x))); t.prog=prog; t.P=P;
    if(two&&t.k===0) book.style.transform='translateX('+(-W/2*(1-prog)).toFixed(1)+'px)';
    else if(two) book.style.transform='none';
    if(dist<0.6){ L.f.style.clipPath='none'; flapWrap.style.opacity='0'; return; }
    flapWrap.style.opacity='1';
    const n={x:vx/dist,y:vy/dist}, M={x:(C0.x+P.x)/2,y:(C0.y+P.y)/2}, c=M.x*n.x+M.y*n.y;
    const x=t.sp, R=[{x:x,y:0},{x:x+W,y:0},{x:x+W,y:H},{x:x,y:H}];
    L.f.style.clipPath=poly(clipRect(R,n,c,1));
    L.b.style.clipPath=poly(clipRect(R,n,c,-1));
    L.b.style.transform='matrix('+[1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.y,1-2*n.y*n.y,2*c*n.x,2*c*n.y].map(v=>v.toFixed(5)).join(',')+')';
    const k=Math.sin(Math.min(1,dist/(W*0.9))*Math.PI/2), lift=Math.min(1,dist/120);
    band(t.cs,M,n,Math.min(W*0.5,40+dist*0.18),-1,x); t.cs.style.opacity=(0.55*lift).toFixed(3);
    band(t.ls,M,n,Math.min(W*0.6,30+dist*0.3),-1,x); t.ls.style.opacity=(0.9*lift).toFixed(3);
    band(t.fs,M,n,Math.min(W*0.35,20+dist*0.12),1,x); t.fs.style.opacity=(0.4*k).toFixed(3);
  }
  const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
  function animTo(from,to,ms,arc){ return new Promise(res=>{ const t0=performance.now(); const lift=arc?(turnSt.cy>0?-1:1)*H*0.14:0;
    const step=now=>{ const u=Math.min(1,(now-t0)/(RM?1:ms)), e=ease(u); draw({x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e+lift*Math.sin(Math.PI*e)}); if(u<1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step); }); }
  async function turn(dir,ms){ if(busy) return; if(dir>0&&s>=maxS()||dir<0&&s<=0) return; busy=true; peel=null;
    if(dir>0){ setup(s,H); draw(turnSt.C); await animTo(turnSt.C,turnSt.Cp,ms||950,true); s++; }
    else { setup(s-1,H); draw(turnSt.Cp); await animTo(turnSt.Cp,turnSt.C,ms||950,true); s--; }
    idle(); busy=false; }
  async function jump(p){ const target=sFor(p); let guard=8; while(s!==target&&guard--){ await turn(target>s?1:-1,Math.abs(target-s)>1?520:950); } }
  menuJump=jump;
  // drag, swipe and tap
  let drag=null;
  const local=(e,rr)=>{ const r=rr||book.getBoundingClientRect(), sc=r.width/(two?2*W:W); return {x:(e.clientX-r.left)/sc,y:(e.clientY-r.top)/sc}; };
  book.addEventListener('pointerdown',e=>{ if(busy||e.button>0||e.target.closest('.im-zbtn')) return; const r0=book.getBoundingClientRect(), p=local(e,r0); drag={r:r0,id:e.pointerId,st:p,last:p,t:performance.now(),vx:0,moved:false,dir:0}; if(e.pointerType==='mouse') e.preventDefault(); });
  addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id){ if(FINE&&!busy&&!drag) hover(e); return; }
    const p=local(e,drag.r), dx=p.x-drag.st.x, dy=p.y-drag.st.y, now=performance.now();
    drag.vx=(p.x-drag.last.x)/Math.max(1,now-drag.t); drag.last=p; drag.t=now;
    if(!drag.moved){ if(Math.abs(dx)<7) return; if(Math.abs(dy)>Math.abs(dx)*1.2&&e.pointerType!=='mouse'){ drag=null; return; }
      const right=two?drag.st.x>W:dx<0; const dir=right?1:-1;
      if(dir>0&&s>=maxS()||dir<0&&s<=0){ drag=null; return; }
      drag.moved=true; drag.dir=dir; peel=null; busy=true;
      const cy=drag.st.y<H/2?0:H; setup(dir>0?s:s-1,cy); drag.P0=dir>0?turnSt.C:turnSt.Cp; }
    draw({x:drag.P0.x+dx,y:drag.P0.y+dy}); },{passive:true});
  addEventListener('pointerup',async e=>{ if(!drag||e.pointerId!==drag.id) return; const d=drag; drag=null;
    if(!d.moved){ if(e.target.closest&&e.target.closest('.im-zbtn')) return;
      if(two) turn(d.st.x>W?1:-1); else { const p=Rp(s); if(p!=null&&p>=1&&p<LAST()) zoomOpen(p); else turn(p===0?1:-1); } return; }
    const t=turnSt, fwd=d.dir>0;
    const commit=fwd?(t.prog>0.42||d.vx<-0.45):(t.prog<0.58||d.vx>0.45);
    const target=commit?(fwd?t.Cp:t.C):(fwd?t.C:t.Cp);
    await animTo(t.P,target,commit?420:320,false);
    if(commit) s+=d.dir; idle(); busy=false; });
  addEventListener('pointercancel',()=>{ if(drag&&drag.moved){ idle(); busy=false; } drag=null; });
  // a corner lifts a little when the mouse comes near it
  let peel=null;
  function hover(e){ if(!book.isConnected) return; const p=local(e); if(s>=maxS()) return;
    const x=rx()+W, near=[0,H].map(cy=>({cy,d:Math.hypot(p.x-x,p.y-cy)})).sort((a,b)=>a.d-b.d)[0];
    if(near.d<110&&p.x<=x+20&&p.x>=rx()){ if(!peel||peel.cy!==near.cy){ setup(s,near.cy); peel={cy:near.cy,cur:{...turnSt.C}}; }
      const C0=turnSt.C, k=1-near.d/110; peel.tg={x:C0.x-32-48*k,y:C0.y+(near.cy?-1:1)*(28+40*k)}; peelLoop(); }
    else if(peel){ peel.tg={...turnSt.C}; peel.out=true; peelLoop(); } }
  let peelOn=false;
  function peelLoop(){ if(peelOn) return; peelOn=true; const f=()=>{ if(!peel||busy){ peelOn=false; return; }
      peel.cur.x+=(peel.tg.x-peel.cur.x)*0.18; peel.cur.y+=(peel.tg.y-peel.cur.y)*0.18; draw(peel.cur);
      if(peel.out&&Math.hypot(peel.cur.x-peel.tg.x,peel.cur.y-peel.tg.y)<0.5){ peel=null; peelOn=false; idle(); return; }
      requestAnimationFrame(f); }; requestAnimationFrame(f); }
  book.addEventListener('pointerleave',()=>{ if(peel&&!busy&&turnSt){ peel.tg={...turnSt.C}; peel.out=true; peelLoop(); } });
  book.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){ e.preventDefault(); turn(1); } if(e.key==='ArrowLeft'){ e.preventDefault(); turn(-1); } });
  function layout(){ if(!PAGES.length) return; const keepPage=two?Math.max(0,2*s-1):s; two=innerWidth>=900;
    const avail=Math.min(stage.clientWidth-32,1160), maxH=Math.min(innerHeight*0.8,880);
    let pw=two?Math.min(avail/2,maxH*0.72):Math.min(avail,maxH*0.72,540); W=Math.round(pw); H=Math.round(pw/0.72);
    book.style.width=(two?2*W:W)+'px'; book.style.height=H+'px'; s=Math.min(maxS(),sFor(keepPage)); idle(); }
  const prevB=h('button',{type:'button',class:'im-turn','aria-label':'Previous page',onclick:()=>turn(-1)},svg(IC.l,22));
  const nextB=h('button',{type:'button',class:'im-turn','aria-label':'Next page',onclick:()=>turn(1)},svg(IC.r,22));
  const counter=h('span',{class:'im-count'});
  const pgOf=t=>{ const it=IM_MENU.find(m=>m.sec===t); return it?it.pg:1; };
  const cats=[['samosa','Appetizers','Appetizers'],['biryani','Biryani','Biryani & Rice'],['naan','Breads','Breads'],['paneer','Vegetarian','Paneer & Vegetable'],['veg-thali-l','Lunch','Lunch: Meat Luncheon'],['soup','Soups','Soups'],['gulab','Desserts','Desserts']];
  const tabs=cats.map(([img,t,sec])=>{ const b=h('button',{type:'button',class:'im-cat',onclick:()=>jump(pgOf(sec))},h('span',null,h('img',{src:IM_IMG(img),alt:''})),h('b',null,t)); b._sec=sec; return b; });
  function ui(){ prevB.disabled=s<=0; nextB.disabled=s>=maxS();
    const on=two?[Lp(s),Rp(s)]:[Rp(s)]; const real=on.filter(x=>x!=null&&x>=1&&x<LAST());
    counter.textContent=real.length?real.map(x=>IM_PAGES[x].t.split(' · ')[0]).join(' · '):(Rp(s)===0?'Cover':'Thank you');
    tabs.forEach(b=>b.classList.toggle('on',on.includes(pgOf(b._sec)))); }
  /* search */
  const q=h('input',{type:'search',placeholder:'Find a dish: biryani, naan, paneer...','aria-label':'Search the menu',autocomplete:'off'});
  const res=h('div',{class:'im-res',hidden:true}), found=h('p',{class:'im-found','aria-live':'polite'});
  q.addEventListener('input',()=>{ const v=q.value.trim().toLowerCase(); if(v.length<2){ res.hidden=true; return; }
    const hits=IM_MENU.filter(i=>(i.n+' '+i.d+' '+i.sec).toLowerCase().includes(v)).slice(0,8);
    res.replaceChildren(...(hits.length?hits.map(it=>h('button',{type:'button',onclick:()=>{ res.hidden=true; q.value=it.n; found.textContent=it.n+(price(it)?', '+price(it):'')+'. Turning to page '+it.pg+'.'; stage.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'}); jump(it.pg); }},
      h('span',null,h('b',null,it.n),h('small',null,it.sec+(it.vegan?' · Vegan':it.veg?' · Vegetarian':''))),h('em',null,price(it)))):[h('p',null,'No dish matches that. Try another word.')])); res.hidden=false; });
  q.addEventListener('keydown',e=>{ if(e.key==='Escape'){ res.hidden=true; q.blur(); } if(e.key==='Enter'){ const b=res.querySelector('button'); if(b) b.click(); } });
  const menuSec=h('section',{class:'im-menu',id:'im-menu'},h('div',{class:'im-w'},
    h('div',{class:'im-head light'},h('p',{class:'im-script'},'turn the page'),h('h2',null,'Our Menu')),
    h('div',{class:'im-cat-row'},tabs)),
    stage,h('div',{class:'im-ctrl'},prevB,counter,nextB),
    h('p',{class:'im-hint'},FINE?'Grab a page corner and drag it, or click a page to turn it. Use the magnifier to read up close.':'Swipe to turn the page. Tap a page to read it up close.'));
  /* zoom viewer */
  const zv=h('div',{class:'im-zoom',role:'dialog','aria-modal':'true','aria-label':'Menu page',hidden:true}); let zp=1;
  function zoomOpen(p){ zp=p; const lp=LAST()-1; const list=h('div',{class:'im-z-page'}); PAGES[p-1].blocks.forEach(b=>list.append(b.it?itemEl(b.it):secHead(IM_SECS[b.h],b.cont)));
    zv.replaceChildren(h('div',{class:'im-z-bar'},h('b',null,'Page '+p),h('div',null,
      h('button',{type:'button','aria-label':'Previous page',disabled:p<=1?'':null,onclick:()=>zoomOpen(p-1)},svg(IC.l,20)),
      h('button',{type:'button','aria-label':'Next page',disabled:p>=lp?'':null,onclick:()=>zoomOpen(p+1)},svg(IC.r,20)),
      h('button',{type:'button',class:'im-z-x','aria-label':'Close',onclick:zoomClose},svg(IC.x,22)))),h('div',{class:'im-z-scroll'},list));
    zv.hidden=false; document.documentElement.classList.add('im-lock'); requestAnimationFrame(()=>zv.classList.add('on')); setTimeout(()=>{ const x=zv.querySelector('.im-z-x'); if(x) x.focus(); },60); }
  function zoomClose(){ zv.classList.remove('on'); document.documentElement.classList.remove('im-lock'); setTimeout(()=>{ zv.hidden=true; if(sFor(zp)!==s) jump(zp); },250); }
  addEventListener('keydown',e=>{ if(zv.hidden) return; if(e.key==='Escape') zoomClose(); if(e.key==='ArrowRight'&&zp<LAST()-1) zoomOpen(zp+1); if(e.key==='ArrowLeft'&&zp>1) zoomOpen(zp-1); });

  const rows=osHours(C), mapQ=[C.name,C.addr,city].filter(Boolean).join(', ');
  const foot=h('footer',{class:'im-foot',id:'im-visit'},h('div',{class:'im-w im-foot-in'},
    h('div',null,h('img',{src:IM_IMG('logo'),alt:brand,class:'im-foot-logo'})),
    h('div',null,h('p',{class:'im-script'},'find us'),C.addr||city?h('p',null,[C.addr,city].filter(Boolean).join(', ')):null,C.tel?h('p',null,h('a',{href:C.tel},C.phoneTxt)):null,C.email?h('p',null,h('a',{href:'mailto:'+C.email},C.email)):null,
      C.hasHours?h('div',{class:'im-foot-hrs'},rows.map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v)))):null),
    mapQ?h('iframe',{class:'im-map',title:'Map to '+brand,referrerpolicy:'no-referrer-when-downgrade',src:'https://www.google.com/maps?q='+encodeURIComponent(mapQ)+'&output=embed'}):null),
    h('div',{class:'im-w im-foot-row'},h('span',null,'© '+new Date().getFullYear()+' '+name+(city?' · '+city:'')),h('span',null,'All of our food is cooked with various different spices and we are not responsible for any allergens. Some section photos are stock (Unsplash).')));

  const page=h('div',{class:'demo im'},nav,hero,dishes,menuSec,foot,zv,loyBox);
  requestAnimationFrame(()=>{ page.classList.add('ready'); restart(); const go2=()=>{ paginate(); layout(); }; let done=false; const once=()=>{ if(done) return; done=true; go2(); };
    if(document.fonts&&document.fonts.ready){ Promise.race([document.fonts.load('600 18px Cinzel').then(()=>document.fonts.ready),new Promise(r=>setTimeout(r,1800))]).then(once); } else once(); });
  let rt,lastW=innerWidth; addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(()=>{ if(Math.abs(innerWidth-lastW)>30||(innerWidth>=900)!==two){ lastW=innerWidth; if(!busy) layout(); } },160); });
  let tick=false;
  addEventListener('scroll',()=>{ if(tick) return; tick=true; requestAnimationFrame(()=>{ tick=false; nav.classList.toggle('solid',scrollY>20);
    if(!RM) page.querySelectorAll('[data-par]').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.bottom<-200||r.top>innerHeight+200) return; e.style.transform='translate3d(0,'+((r.top+r.height/2-innerHeight/2)*-(+e.dataset.par)).toFixed(1)+'px,0)'; }); }); },{passive:true});
  if('IntersectionObserver' in window&&!RM){ const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }),{threshold:.12}); requestAnimationFrame(()=>page.querySelectorAll('.im-fade').forEach(e=>io.observe(e))); }
  else page.querySelectorAll('.im-fade').forEach(e=>e.classList.add('in'));
  return page;
}

/* ===================== AND SHAWARMA (andshawarma.co) =====================
   Real menu, prices, photos, logo, hours and contact from their own site (Popmenu) and listings.
   Effects in the spirit of 360tableexperience.com: a 360 table you can drag to spin, word-by-word
   headline reveals, a pinned "build your bowl" scroll story, a horizontal chef-created gallery,
   an immersive dish viewer and a custom cursor. All motion is off for reduced-motion users. */
const AS_IMG=n=>'/demo/assets/and-shawarma/'+n+'.webp';
const AS_ORDER='https://www.andshawarma.co/popmenu-order';
const AS_MENU=[
  ['Chef Created Wraps','Classic Chicken Shawarma',12.99,'Saj bread, chicken, parsley salad, fries, pickles & regular garlic sauce','classic-chicken'],
  ['Chef Created Wraps','Supreme Chicken Shawarma',12.99,'Saj bread, chicken, hummus, tomatoes, lettuce, pickled red cabbage, pickles & regular garlic sauce','supreme-chicken'],
  ['Chef Created Wraps','Angus Beef Shawarma Wrap',15.99,'Saj bread, Angus beef shawarma, hummus, tomatoes, raw onions, pickles & tahini sauce','angus-wrap'],
  ['Chef Created Wraps','Classic Falafel Wrap',12.99,'Saj bread, 6 falafels, hummus, parsley salad, pickled turnips, cucumbers, tomatoes, pickled red cabbage, chickpeas, regular garlic sauce & tahini sauce','falafel-wrap'],
  ['Chef Created Bowls','Chicken Shawarma Rice Bowl',12.99,'Basmati rice, chicken shawarma, hummus, pickled turnips, tomatoes, cucumbers, pickled red cabbage, roasted corn & mild garlic sauce','chicken-bowl'],
  ['Chef Created Bowls','Angus Beef Shawarma Rice Bowl',15.99,'Basmati rice, Angus beef shawarma, tomatoes, cucumbers, raw onions, tzatziki sauce & mild garlic sauce','angus-bowl'],
  ['Chef Created Bowls','Falafel Rice Bowl',12.99,'Basmati rice, 5 falafels, hummus, pickled turnips, cucumbers, tomatoes, pickled red cabbage, chickpeas, roasted eggplant & mild garlic sauce','falafel-bowl'],
  ['Build Your Own','Create Your Wrap',12.99,'Saj bread with your choice of protein, toppings and sauces','classic-chicken'],
  ['Build Your Own','Create Your Bowl',12.99,'Your base, your protein, your toppings, your sauce','create-bowl'],
  ['Sides','Chicken Shawarma Fries',10.99,'Chicken shawarma piled on crispy fries','chicken-fries'],
  ['Sides','Beef Shawarma Fries',12.99,'Spiced beef shawarma atop crispy golden fries','beef-fries'],
  ['Sides','Classic Hummus With Pita',6.99,'','hummus'],
  ['Sides','Baba Ghanoush With Pita',6.99,'','baba-pita'],
  ['Sides','Falafels (5 pcs)',5.49,'','falafels'],
  ['Sides','Fried Dill Pickles (5 pcs)',8.49,'','pickles'],
  ['Sides','Chicken Tenders & Fries',9.99,'3 fried chicken tenders & fries','tenders'],
  ["Sides","Za'atar Fries",3.99,'Crispy fries seasoned with za’atar','zaatar'],
  ['Sides','Plain Fries',3.99,'','fries'],
  ['Sides','Basmati Rice',2.99,'','rice'],
  ['Sides','Pita Bread',1.25,'','pita'],
  ['Desserts','Pistachio Cake Slice',5.99,'','pistachio-cake'],
  ['Desserts','Chocolate Cake Slice',5.99,'','choc-cake'],
  ['Desserts','Fresh Pistachio Baklava (2 pc)',4.99,'','baklava'],
  ['Drinks','Mint Ayran (Yogurt Drink)',4.00,'','ayran-mint'],
  ['Drinks','Original Ayran (Yogurt Drink)',4.00,'','ayran'],
  ['Drinks','Lychee Drink (Murree Brewery)',3.50,'','d-lychee'],
  ['Drinks','Pomegranate Malt (Murree Brewery)',3.50,'','d-pom-malt'],
  ['Drinks','Peach Malt (Murree Brewery)',3.50,'','d-peach-malt'],
  ['Drinks','Lemon Malt (Murree Brewery)',3.50,'','d-lemon-malt'],
  ['Drinks','Jarritos Orange',3.50,'','d-jarritos-orange'],
  ['Drinks','Jarritos Pineapple',3.50,'','d-jarritos-pine'],
  ['Drinks','FREEZ Blue Hawaii',3.50,'','d-freez-blue'],
  ['Drinks','Pure Leaf Unsweetened Tea',3.50,'','d-tea-unsweet'],
  ['Drinks','Coke',2.50,'','d-coke'],
  ['Drinks','Coke Zero',2.50,'','d-coke-zero'],
  ['Drinks','Aquafina Water',1.99,'','d-water'],
  ['Drinks','Vimto Fruit Drink',2.99,'',''],
  ['Drinks','Sprite (bottle)',2.99,'',''],
  ['Sauces','House sauces',0.50,'Regular garlic, mild garlic, spicy garlic, vegan regular garlic, vegan mild garlic, tahini, harissa, schug (spicy), pomegranate molasses, poppy seed dressing & Mediterranean dressing','sauces']
].map(([g,n,p,d,img],i)=>({id:'as'+i,g,n,p,d,img:img?AS_IMG(img):''}));
const AS_SAUCES=['Regular Garlic','Mild Garlic','Spicy Garlic','Vegan Regular Garlic','Vegan Mild Garlic','Tahini','Harissa','Schug (Spicy)','Pomegranate Molasses','Poppy Seed Dressing','Mediterranean Dressing'];

function kabobRefined(C){
  /* A calm, restaurant-quality site: one hero, four signature dishes, a clean text menu, catering, visit. */
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money=n=>'$'+Number(n).toFixed(2);
  const ORDER=(C.x&&C.x.orderHref)||'/demo/?d=kabob-boys-ordering';
  /* Hearth platform: when the restaurant's Hearth address is known, every Order button opens real ordering there, and prices stay live. */
  const HEARTH=((C.x&&C.x.hearth)||new URLSearchParams(location.search).get('hearth')||'').replace(/\/$/,'');
  if(HEARTH&&!document.getElementById('hearth-embed')){ const s=document.createElement('script'); s.id='hearth-embed'; s.src=HEARTH+'/sdk/embed.js'; s.defer=true; document.head.appendChild(s); }
  const ob=(cls,...kids)=>HEARTH?h('button',{type:'button',class:cls,'data-hearth-order':'',onclick:()=>{ if(!window.HearthEmbed) location.href=ORDER; }},...kids):h('a',{class:cls,href:ORDER},...kids);
  if(!document.getElementById('kr-fonts')){ const l=document.createElement('link'); l.id='kr-fonts'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Public+Sans:wght@400;500;600;700&display=swap'; document.head.append(l); }
  const svg=(d,s)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg','svg'); e.setAttribute('viewBox','0 0 24 24'); e.setAttribute('width',s||18); e.setAttribute('height',s||18); e.setAttribute('fill','none'); e.setAttribute('stroke','currentColor'); e.setAttribute('stroke-width','1.8'); e.setAttribute('stroke-linecap','round'); e.setAttribute('stroke-linejoin','round'); e.setAttribute('aria-hidden','true'); e.innerHTML=d; return e; };
  const IC={arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"/>'};
  const go=id=>{ const t=document.getElementById(id); if(t) window.scrollTo({top:t.getBoundingClientRect().top+scrollY-72,behavior:RM?'auto':'smooth'}); };
  const G=groups(C.items,'Menu'); const brand=(C.x&&C.x.brand)||C.name;
  const first=(g,n)=>(G.map[g]||[]).filter(i=>C.itemPic(i)).slice(0,n);
  const sig=first('From The Grill',2).concat(first('House Specials',2));
  const open=C.today&&!/closed/i.test(C.today);

  /* nav */
  const burger=h('button',{type:'button',class:'kr-burger','aria-label':'Open menu','aria-expanded':'false'},svg(IC.menu,22));
  const links=[['kr-menu','Menu'],['kr-catering','Catering'],['kr-visit','Visit']];
  const drawer=h('div',{class:'kr-drawer',hidden:true},links.map(([id,t])=>h('button',{type:'button',onclick:()=>{ drawer.hidden=true; burger.setAttribute('aria-expanded','false'); go(id); }},t)),ob('kr-btn','Order online'));
  burger.addEventListener('click',()=>{ drawer.hidden=!drawer.hidden; burger.setAttribute('aria-expanded',drawer.hidden?'false':'true'); });
  const nav=h('header',{class:'kr-nav'},h('div',{class:'kr-wrap kr-nav-in'},
    h('button',{type:'button',class:'kr-logo',onclick:()=>window.scrollTo({top:0,behavior:RM?'auto':'smooth'})},brand),
    h('nav',{class:'kr-links','aria-label':'Main'},links.map(([id,t])=>h('button',{type:'button',onclick:()=>go(id)},t))),
    ob('kr-btn kr-nav-cta','Order online'),burger),drawer);

  /* hero */
  const heroPic=((C.items.find(i=>/chicken tikka/i.test(i.name))||C.items.find(i=>i.photo)||{}).photo||'').replace(/w=\d+/,'w=1600'); const heroBg=h('div',{class:'kr-hero-bg','aria-hidden':'true'}); bg(heroBg,heroPic||C.hero,'linear-gradient(180deg,rgba(14,12,10,.55) 0%,rgba(14,12,10,.35) 38%,rgba(14,12,10,.92) 100%)');
  const hero=h('section',{class:'kr-hero'},heroBg,h('div',{class:'kr-wrap kr-hero-in'},
    h('p',{class:'kr-eyebrow'},C.city||'Frederick, Maryland'),
    h('h1',null,'Flame-grilled kabobs,',h('br'),h('em',null,'fresh-baked naan.')),
    h('p',{class:'kr-lead'},C.tag||''),
    h('div',{class:'kr-cta'},ob('kr-btn','Order online',svg(IC.arrow,18)),h('button',{type:'button',class:'kr-btn line',onclick:()=>go('kr-menu')},'See the menu')),
    h('div',{class:'kr-facts'},
      h('div',null,h('b',null,open?'Open today':'Today'),h('span',null,C.today||'See hours')),
      C.tel?h('a',{href:C.tel},h('b',null,'Call'),h('span',null,C.phoneTxt)):null,
      C.maps?h('a',{href:C.maps,target:'_blank',rel:'noopener'},h('b',null,'Find us'),h('span',null,[C.addr,C.city].filter(Boolean).join(', '))):null)));

  /* signatures */
  const dish=i=>h('article',{class:'kr-dish rv'},h('div',{class:'kr-dish-ph',style:'background-image:url("'+C.itemPic(i)+'")',role:'img','aria-label':i.name}),
    h('div',{class:'kr-dish-t'},h('h3',null,i.name.replace(/^#\d+\s*/,'')),h('span',{'data-hearth-price':i.name},money(i.price))),h('p',null,short(i.desc||'',92)));
  const sigSec=sig.length?h('section',{class:'kr-sec',id:'kr-signature'},h('div',{class:'kr-wrap'},
    h('div',{class:'kr-head rv'},h('h2',null,'From the grill'),h('p',null,'Cooked over open flame, served on seasoned rice with fresh naan, chana and salad.')),
    h('div',{class:'kr-dishes'},sig.map(dish)))):null;

  /* menu */
  const gnav=h('div',{class:'kr-gnav'},h('div',{class:'kr-wrap'},G.names.map(n=>h('button',{type:'button',onclick:()=>go('kr-g-'+n.replace(/\W+/g,'-'))},n))));
  const menu=h('section',{class:'kr-sec kr-menu',id:'kr-menu'},h('div',{class:'kr-wrap'},h('div',{class:'kr-head rv'},h('h2',null,'The menu'),h('p',null,'Prepared fresh to order. Ask us about spice level, any plate can be made mild.'))),gnav,
    h('div',{class:'kr-wrap'},G.names.map(n=>h('div',{class:'kr-group rv',id:'kr-g-'+n.replace(/\W+/g,'-')},h('h3',null,n),
      h('ul',null,G.map[n].map(i=>h('li',{'data-hearth-item':''},h('div',{class:'kr-row'},h('span',{class:'kr-name'},i.name),h('i',{'aria-hidden':'true'}),h('span',{class:'kr-price','data-hearth-price':i.name},money(i.price))),i.desc?h('p',null,short(i.desc,150)):null)))))),
    h('div',{class:'kr-cta kr-center'},ob('kr-btn','Order online',svg(IC.arrow,18))));

  /* story */
  const about=h('section',{class:'kr-sec kr-story'},h('div',{class:'kr-wrap kr-story-in'},
    h('div',{class:'kr-story-ph rv',style:'background-image:url("'+(C.itemPic((G.map['House Specials']||C.items)[0])||C.hero)+'")',role:'img','aria-label':'A Kabob Boys plate'}),
    h('div',{class:'kr-story-t rv'},h('h2',null,(C.x&&C.x.storyH)||'Our story'),h('p',null,C.about||''))));

  /* catering */
  const cat=h('section',{class:'kr-sec kr-cater',id:'kr-catering'},h('div',{class:'kr-wrap kr-cater-in rv'},
    h('div',null,h('h2',null,'Catering for any size'),h('p',null,'Platters of kabobs, biryani, naan and sauces for offices, weddings and celebrations. Order 24 hours ahead and we will have it ready, hot, or delivered.')),
    h('div',{class:'kr-cta'},C.tel?h('a',{class:'kr-btn',href:C.tel},svg(IC.phone,18),'Call '+C.phoneTxt):null,C.email?h('a',{class:'kr-btn line',href:'mailto:'+C.email},'Email us'):null)));

  /* visit */
  const visit=h('section',{class:'kr-sec kr-visit',id:'kr-visit'},h('div',{class:'kr-wrap kr-visit-in'},
    h('div',{class:'rv'},h('h2',null,'Visit us'),h('p',{class:'kr-addr'},[C.addr,C.city].filter(Boolean).join(', ')),
      h('div',{class:'kr-cta'},C.maps?h('a',{class:'kr-btn',href:C.maps,target:'_blank',rel:'noopener'},svg(IC.pin,18),'Get directions'):null,C.tel?h('a',{class:'kr-btn line',href:C.tel},C.phoneTxt):null)),
    h('div',{class:'kr-hours rv'},h('h3',null,'Hours'),hoursRows(C))));
  const foot=h('footer',{class:'kr-foot'},h('div',{class:'kr-wrap'},h('span',null,'© '+new Date().getFullYear()+' '+brand),h('span',null,'Halal. Frederick, Maryland.'),HEARTH?h('a',{href:HEARTH+'/store/'},'Get the app and rewards'):null));

  const page=h('div',{class:'kr'},nav,h('main',null,hero,sigSec,menu,about,cat,visit),foot);
  const onScroll=()=>nav.classList.toggle('solid',scrollY>40); addEventListener('scroll',onScroll,{passive:true}); onScroll();
  return page;
}

function andShawarma(C){
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(pointer:fine)').matches;
  const money=n=>'$'+n.toFixed(2);
  if(!document.getElementById('as-fonts')){ const l=document.createElement('link'); l.id='as-fonts'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@300;500;700;800&family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap'; document.head.append(l); }
  const svg=(d,s)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg','svg'); e.setAttribute('viewBox','0 0 24 24'); e.setAttribute('width',s||18); e.setAttribute('height',s||18); e.setAttribute('fill','none'); e.setAttribute('stroke','currentColor'); e.setAttribute('stroke-width','1.8'); e.setAttribute('stroke-linecap','round'); e.setAttribute('stroke-linejoin','round'); e.setAttribute('aria-hidden','true'); e.innerHTML=d; return e; };
  const IC={arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',pin:'<path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',leaf:'<path d="M5 19c8 0 14-6 14-14C11 5 5 11 5 19z"/><path d="M5 19l7-7"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',flame:'<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z"/>',box:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',gift:'<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 12h18M12 8v13M12 8c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
  const igSvg='<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>', fbSvg='<path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8a0 0 0 010 0z"/>', ttSvg='<path d="M14 3v11a4 4 0 11-4-4M14 3c0 3 2 5 5 5"/>';
  const words=(txt,cls)=>h('span',{class:'as-words'+(cls?' '+cls:'')},txt.split(' ').map((w,i)=>[h('span',{class:'as-wd'},h('span',{style:'transition-delay:'+(i*55)+'ms'},w)),' ']));
  const town='Gaithersburg, MD';

  /* ---------- nav ---------- */
  const menuBtn=h('button',{type:'button',class:'as-burger','aria-label':'Open menu','aria-expanded':'false'},svg(IC.menu,22));
  const links=[['as-build','Build yours'],['as-signature','Signatures'],['as-menu','Menu'],['as-catering','Catering'],['as-visit','Visit']];
  const drawer=h('div',{class:'as-drawer',hidden:true},links.map(([id,t])=>h('button',{type:'button',onclick:()=>{ toggleNav(false); go(id); }},t)),h('a',{class:'as-btn red',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order online'));
  function toggleNav(on){ drawer.hidden=!on; menuBtn.setAttribute('aria-expanded',on?'true':'false'); }
  menuBtn.addEventListener('click',()=>toggleNav(drawer.hidden));
  const go=id=>{ const t=document.getElementById(id); if(t) window.scrollTo({top:t.getBoundingClientRect().top+scrollY-70,behavior:RM?'auto':'smooth'}); };
  const nav=h('header',{class:'as-nav'},h('div',{class:'as-nav-in'},
    h('button',{type:'button',class:'as-logo','aria-label':'And Shawarma home',onclick:()=>window.scrollTo({top:0,behavior:RM?'auto':'smooth'})},h('img',{src:AS_IMG('logo-light'),alt:'&Shawarma Mediterranean Crave',width:'826',height:'236'})),
    h('nav',{class:'as-links'},links.map(([id,t])=>h('button',{type:'button',onclick:()=>go(id)},t))),
    h('a',{class:'as-btn red sm',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order online'),menuBtn),drawer);

  /* ---------- hero: cinematic kitchen film that plays, then follows your scroll ----------
     A real clip of shawarma being sliced off the spit, cut into frames and drawn on a canvas.
     At the top it plays on its own; scrolling scrubs through it like a film. */
  const mob=innerWidth<861||innerHeight>innerWidth;
  const F=mob?{n:80,dir:'film/m/',fps:10}:{n:80,dir:'film/t/',fps:10,side:true};
  const fsrc=i=>'/demo/assets/and-shawarma/'+F.dir+String(i+1).padStart(3,'0')+'.webp';
  const cv=h('canvas',{class:'as-film-cv','aria-hidden':'true'}), cx=cv.getContext('2d');
  const frames=new Array(F.n); let loaded=0, shown=-1, cur=0;
  function loadFrames(){ let next=0; const one=()=>{ if(next>=F.n) return; const i=next++; const im=new Image(); im.decoding='async'; im.onload=()=>{ frames[i]=im; loaded++; if(i===0) draw(0,true); one(); }; im.onerror=one; im.src=fsrc(i); };
    for(let k=0;k<6;k++) one(); }
  function fit(){ const r=cv.getBoundingClientRect(), d=Math.min(devicePixelRatio||1,2); cv.width=Math.round(r.width*d); cv.height=Math.round(r.height*d); shown=-1; draw(Math.round(cur),true); }
  function draw(i,force){ i=Math.max(0,Math.min(F.n-1,i)); let k=i; while(k>0&&!frames[k]) k--; const im=frames[k]; if(!im||(!force&&k===shown)) return; shown=k;
    const cw=cv.width, ch=cv.height;
    if(F.side){ // tall shot on the right half, fading into the dark on the left where the text sits
      const boxW=Math.max(cw*0.56,ch*im.width/im.height), s=Math.max(boxW/im.width,ch/im.height)*zoom, w=im.width*s, hh=im.height*s, x0=cw-boxW;
      cx.fillStyle='#1c120c'; cx.fillRect(0,0,cw,ch);
      cx.save(); cx.beginPath(); cx.rect(x0,0,boxW,ch); cx.clip(); cx.drawImage(im,x0+(boxW-w)/2,(ch-hh)/2,w,hh); cx.restore();
      const g=cx.createLinearGradient(x0,0,x0+boxW*0.45,0); g.addColorStop(0,'rgba(28,18,12,1)'); g.addColorStop(1,'rgba(28,18,12,0)'); cx.fillStyle=g; cx.fillRect(x0,0,boxW*0.45+1,ch); return; }
    const s=Math.max(cw/im.width,ch/im.height)*zoom, w=im.width*s, hh=im.height*s; cx.drawImage(im,(cw-w)/2,(ch-hh)/2,w,hh); }
  let zoom=1.04, p=0, auto=0, last=performance.now(), scrolled=false;
  const beats=[
    {k:'Everyone’s welcome · '+town,t:['Pull up a chair.','You’re family here.'],d:'Halal Mediterranean, made fresh to order for everyone at the table.',cta:1},
    {k:'Off the spit',t:['Shawarma,','sliced and stacked.'],d:'Chicken and Angus beef shawarma, wrapped in warm saj bread or piled over basmati rice.'},
    {k:'Open late',t:['Come hungry.','Stay late.'],d:'Open till 2am all week, 3am Friday and Saturday. Pickup, delivery or a seat at our table.',cta:2}];
  const beatEls=beats.map((b,i)=>h('div',{class:'as-beat'+(i===0?' on':'')},h('p',{class:'as-kicker'},h('i'),b.k),
    h(i===0?'h1':'h2',null,b.t[0],h('br'),h('em',null,b.t[1])),h('p',{class:'as-beat-p'},b.d),
    b.cta?h('div',{class:'as-cta'},h('a',{class:'as-btn red',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order online',svg(IC.arrow,18)),b.cta===1?h('button',{type:'button',class:'as-btn ghost',onclick:()=>go('as-menu')},'See the menu'):h('a',{class:'as-btn ghost',href:C.maps||null,target:'_blank',rel:'noopener'},'Get directions')):null));
  const fbar=h('i');
  const xp=h('section',{class:'as-film',id:'as-top'},h('div',{class:'as-film-stage'},cv,h('div',{class:'as-film-grade'}),h('div',{class:'as-beats'},beatEls),
    h('div',{class:'as-film-prog'},fbar),h('div',{class:'as-film-scroll'},h('span',null,'Scroll'),h('i')),
    h('p',{class:'as-credit'},'Kitchen footage: Pexels stock clip. Your own kitchen footage goes here.')));
  let beatOn=0;
  function onXp(){ const r=xp.getBoundingClientRect(), tot=xp.offsetHeight-innerHeight; p=Math.min(1,Math.max(0,-r.top/Math.max(1,tot))); if(p>0.01) scrolled=true;
    const k=Math.min(beats.length-1,Math.floor(p*beats.length*0.999)); if(k!==beatOn){ beatOn=k; beatEls.forEach((e,i)=>e.classList.toggle('on',i===k)); }
    fbar.style.transform='scaleX('+p+')'; xp.classList.toggle('moved',p>0.02); }
  function filmTick(now){ if(!xp.isConnected) return; requestAnimationFrame(filmTick); const dt=Math.min(100,now-last); last=now;
    const r=xp.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) return;
    let target;
    if(!scrolled||p<0.01){ auto=(auto+dt*F.fps/1000)%(F.n*0.45); target=auto; }   // plays on its own at the top
    else target=p*(F.n-1);
    cur+=(target-cur)*(RM?1:Math.min(1,dt*0.012)); if(Math.abs(target-cur)>F.n*0.3) cur=target;
    zoom=1.02+(RM?0:p*0.08); draw(Math.round(cur),true); }
  addEventListener('resize',fit);
  requestAnimationFrame(()=>{ fit(); loadFrames(); if(!RM) requestAnimationFrame(filmTick); else draw(0,true); });

  /* ---------- real video loop: a wrap being made ---------- */
  const loopV=h('video',{class:'as-loop-v',muted:'',playsinline:'',loop:'',preload:'none',poster:AS_IMG('film/loop-wrap'),'aria-hidden':'true'},h('source',{src:'/demo/assets/and-shawarma/film/loop-wrap.mp4',type:'video/mp4'}));
  loopV.muted=true; loopV.setAttribute('muted','');
  if('IntersectionObserver' in window&&!RM) new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ loopV.play().catch(()=>{}); } else loopV.pause(); }),{threshold:.2}).observe(loopV);
  const loopBand=h('section',{class:'as-loop'},loopV,h('div',{class:'as-loop-shade'}),h('div',{class:'as-w as-loop-in'},h('div',{class:'as-fade'},
    h('p',{class:'as-kicker'},h('i'),'Made to order'),h('h2',null,'Wrapped warm, ',h('em',null,'your way.')),
    h('p',null,'Pick your protein, pile on toppings and finish with any of our 11 house sauces. Every wrap and bowl is built the way you order it.'),
    h('div',{class:'as-cta'},h('button',{type:'button',class:'as-btn red',onclick:()=>go('as-build')},'Build yours',svg(IC.arrow,18)))),
    h('p',{class:'as-credit'},'Footage: Pexels stock clip.')));

  const marquee=h('div',{class:'as-marquee','aria-hidden':'true'},h('div',{class:'as-mq'},[0,1].map(()=>h('span',null,['Chicken Shawarma','Angus Beef','Falafel','Saj Bread','Basmati Rice','Hummus','Garlic Sauce','Za’atar Fries','Baklava','Ayran'].map(t=>[t,h('em',null,'&')])))));

  /* ---------- build your own: pinned scroll story ---------- */
  const steps=[
    {n:'01',t:'Pick your base',d:'Basmati rice or greens for a bowl, or warm saj bread for a wrap.',chips:['Basmati rice','Greens','Saj bread wrap'],img:'create-bowl'},
    {n:'02',t:'Pick your protein',d:'Chicken, Angus beef, falafel, or a mix of chicken and beef.',chips:['Chicken shawarma','Angus beef shawarma','Falafel','Chicken & beef mix'],img:'chicken-bowl'},
    {n:'03',t:'Pile on toppings',d:'Fresh, pickled and roasted. Take as many as you like.',chips:['Hummus','Pickled turnips','Roasted corn','Pickled red cabbage','Chickpeas','Roasted eggplant','Parsley salad','Tomatoes','Cucumbers','Raw onions','Lettuce','Pickles'],img:'falafel-bowl'},
    {n:'04',t:'Drizzle the sauce',d:'Eleven house sauces, from mild garlic to spicy schug.',chips:AS_SAUCES,img:'angus-bowl'}];
  const stagePics=steps.map((s,i)=>h('div',{class:'as-stage-pic'+(i===0?' on':''),style:'background-image:'+cssUrl(AS_IMG(s.img))}));
  const stepEls=steps.map((s,i)=>h('div',{class:'as-step'+(i===0?' on':''),style:'--pic:'+cssUrl(AS_IMG(s.img))},h('small',null,s.n),h('h3',null,s.t),h('p',null,s.d),h('div',{class:'as-chips'},s.chips.map((c,j)=>h('span',{style:'transition-delay:'+(j*30)+'ms'},c)))));
  const bar=h('i');
  const build=h('section',{class:'as-build',id:'as-build'},h('div',{class:'as-build-pin'},
    h('div',{class:'as-build-head'},h('p',{class:'as-kicker dark'},h('i'),'Create your own'),h('h2',null,'Four steps. ',h('em',null,'Endless'),' cravings.')),
    h('div',{class:'as-build-grid'},h('div',{class:'as-steps'},stepEls,h('div',{class:'as-prog'},bar)),h('div',{class:'as-stage'},stagePics,h('div',{class:'as-stage-num'},steps.map((s,i)=>h('b',{class:i===0?'on':null},s.n))))),
    h('div',{class:'as-build-cta'},h('span',null,'Create Your Wrap or Create Your Bowl · ',h('b',null,'$12.99')),h('a',{class:'as-btn red sm',href:AS_ORDER,target:'_blank',rel:'noopener'},'Build yours',svg(IC.arrow,16)))));
  let stepOn=0;
  function onBuild(){
    const r=build.getBoundingClientRect(), total=build.offsetHeight-innerHeight;
    const p=Math.min(1,Math.max(0,-r.top/Math.max(1,total)));
    bar.style.transform='scaleY('+p+')';
    const k=Math.min(steps.length-1,Math.floor(p*steps.length*0.999));
    if(k!==stepOn){ stepOn=k; stepEls.forEach((e,i)=>e.classList.toggle('on',i===k)); stagePics.forEach((e,i)=>e.classList.toggle('on',i===k)); build.querySelectorAll('.as-stage-num b').forEach((e,i)=>e.classList.toggle('on',i===k)); }
    const local=(p*steps.length)%1;
    if(!RM) stagePics[k].style.transform='scale('+(1.04+local*0.06)+') rotate('+((local-0.5)*4)+'deg)';
  }

  /* ---------- chef created: horizontal gallery ---------- */
  const sig=AS_MENU.filter(i=>/^Chef Created/.test(i.g));
  const track=h('div',{class:'as-track'},sig.map((it,i)=>h('article',{class:'as-card','data-cursor':'View',tabindex:'0',role:'button','aria-label':'View '+it.n,onclick:()=>openDish(it),onkeydown:e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openDish(it); } }},
    h('div',{class:'as-card-pic'},h('img',{src:it.img,alt:it.n,width:'1200',height:'800'})),
    h('div',{class:'as-card-t'},h('small',null,String(i+1).padStart(2,'0')+' · '+it.g.replace('Chef Created ','').replace(/s$/,'')),h('h3',null,it.n),h('p',null,it.d),h('b',null,money(it.p))))));
  const signature=h('section',{class:'as-sig',id:'as-signature'},h('div',{class:'as-sig-pin'},
    h('div',{class:'as-sig-head'},h('p',{class:'as-kicker'},h('i'),'Chef created'),h('h2',null,words('The ones everybody'),' ',words('orders twice.','it')),h('p',{class:'as-sig-hint'},fine?'Keep scrolling. Click any dish for a closer look.':'Swipe across. Tap any dish for a closer look.')),
    track));
  function onSig(){
    if(innerWidth<861||RM){ track.style.transform=''; return; }
    const r=signature.getBoundingClientRect(), total=signature.offsetHeight-innerHeight, p=Math.min(1,Math.max(0,-r.top/Math.max(1,total)));
    const max=track.scrollWidth-track.parentElement.clientWidth+64; track.style.transform='translate3d('+(-p*Math.max(0,max)).toFixed(1)+'px,0,0)';
  }

  /* ---------- dish viewer ---------- */
  const viewer=h('div',{class:'as-viewer',role:'dialog','aria-modal':'true','aria-label':'Dish',hidden:true});
  function openDish(it){
    const pic=h('div',{class:'as-v-pic'},h('img',{src:it.img,alt:it.n}));
    if(fine&&!RM) pic.addEventListener('pointermove',e=>{ const r=pic.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5; pic.firstChild.style.transform='scale(1.12) translate('+(-x*30)+'px,'+(-y*30)+'px) rotateX('+(y*-6)+'deg) rotateY('+(x*6)+'deg)'; });
    pic.addEventListener('pointerleave',()=>{ pic.firstChild.style.transform=''; });
    const ing=it.d?it.d.replace(/ & /g,', ').split(', ').map(s=>s.trim()).filter(Boolean):[];
    viewer.replaceChildren(h('div',{class:'as-v-in'},pic,h('div',{class:'as-v-t'},
      h('small',null,it.g),h('h3',null,it.n),h('b',{class:'as-v-price'},money(it.p)),
      ing.length?h('div',{class:'as-v-ing'},h('p',null,'What’s inside'),h('ul',null,ing.map(x=>h('li',null,svg(IC.check,15),x[0].toUpperCase()+x.slice(1))))):null,
      h('div',{class:'as-v-cta'},h('a',{class:'as-btn red',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order this',svg(IC.arrow,18)),h('button',{type:'button',class:'as-btn ghost',onclick:closeDish},'Back to menu'))),
      h('button',{type:'button',class:'as-v-x','aria-label':'Close',onclick:closeDish},svg(IC.x,22))));
    viewer.hidden=false; requestAnimationFrame(()=>viewer.classList.add('on')); document.documentElement.classList.add('as-lock'); setTimeout(()=>viewer.querySelector('.as-v-x').focus(),50);
  }
  function closeDish(){ viewer.classList.remove('on'); document.documentElement.classList.remove('as-lock'); setTimeout(()=>{ viewer.hidden=true; },300); }
  viewer.addEventListener('click',e=>{ if(e.target===viewer) closeDish(); });
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&!viewer.hidden) closeDish(); });

  /* ---------- full menu ---------- */
  const groups=[...new Set(AS_MENU.map(i=>i.g))];
  let tab=groups[0];
  const tabBtns=groups.map(g=>h('button',{type:'button',role:'tab',onclick:()=>{ tab=g; drawMenu(); }},g));
  const list=h('div',{class:'as-list',role:'tabpanel'});
  function drawMenu(){
    tabBtns.forEach((b,i)=>{ const on=groups[i]===tab; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false'); });
    list.replaceChildren(...AS_MENU.filter(i=>i.g===tab).map(it=>h(it.img?'button':'div',Object.assign({class:'as-row'+(it.img?'':' np')},it.img?{type:'button','data-cursor':'View',onclick:()=>openDish(it)}:{}),
      it.img?h('span',{class:'as-row-pic',style:'background-image:'+cssUrl(it.img)}):null,
      h('span',{class:'as-row-t'},h('b',null,it.n),it.d?h('span',null,it.d):null),h('span',{class:'as-row-dots'}),h('span',{class:'as-row-p'},money(it.p)))));
    if(tab==='Sauces') list.append(h('p',{class:'as-note'},'50¢ each, on the side. The cups in the photo are their real house sauces.'));
    list.classList.remove('in'); void list.offsetWidth; list.classList.add('in');
  }
  const menu=h('section',{class:'as-menu',id:'as-menu'},h('div',{class:'as-w'},
    h('div',{class:'as-menu-head'},h('div',null,h('p',{class:'as-kicker dark'},h('i'),'The full menu'),h('h2',null,'Everything, ',h('em',null,'all halal.'))),
      h('a',{class:'as-btn dark',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order for pickup or delivery',svg(IC.arrow,18))),
    h('div',{class:'as-tabs',role:'tablist'},tabBtns),list,
    h('p',{class:'as-fine'},'Prices from the And Shawarma menu. Availability and prices may change.')));

  /* ---------- everyone's welcome (real food photos) ---------- */
  const welcome=h('section',{class:'as-welcome'},h('div',{class:'as-w'},
    h('div',{class:'as-wel-head as-fade'},h('p',{class:'as-kicker dark'},h('i'),'Everyone’s welcome'),h('h2',null,'A seat for ',h('em',null,'everybody.'))),
    h('div',{class:'as-wel-grid'},[
      ['tenders','Bring the kids','Chicken tenders and fries, plain fries and chocolate cake keep little ones happy.','Chicken Tenders & Fries'],
      ['falafel-bowl','Vegan & vegetarian','Falafel, hummus, baba ghanoush and vegan garlic sauces.','Falafel Rice Bowl'],
      ['chicken-bowl','100% halal','Everything on the menu is halal, so the whole table can order anything.','Chicken Shawarma Rice Bowl'],
      ['beef-fries','Night owls','Open till 2am all week and 3am Friday and Saturday.','Beef Shawarma Fries']
    ].map(([img,t,d,n])=>{ const it=AS_MENU.find(m=>m.n===n); return h('button',{type:'button',class:'as-wel as-fade','data-cursor':'View',onclick:()=>openDish(it)},h('span',{class:'as-wel-pic',style:'background-image:'+cssUrl(AS_IMG(img))}),h('span',{class:'as-wel-t'},h('b',null,t),h('span',null,d))); }))));
  /* ---------- the real table: their own overhead photo, every dish tappable ---------- */
  const tableDishes=[{u:727,v:467,n:'Classic Chicken Shawarma',l:'Wraps & za’atar fries'},{u:350,v:160,n:'Chicken Shawarma Rice Bowl',l:'Chicken bowl'},{u:1060,v:125,n:'Falafel Rice Bowl',l:'Falafel bowl'},{u:345,v:760,n:'Angus Beef Shawarma Rice Bowl',l:'Angus beef bowl'},{u:1185,v:685,n:'Create Your Bowl',l:'Build your own'},{u:240,v:455,n:'Classic Hummus With Pita',l:'Hummus'},{u:1168,v:380,n:'House sauces',l:'House sauces'}];
  const tableImg=h('div',{class:'as-real-img',style:'background-image:'+cssUrl(AS_IMG('table-top'))});
  const realTable=h('section',{class:'as-real'},h('div',{class:'as-w'},
    h('div',{class:'as-real-head as-fade'},h('p',{class:'as-kicker dark'},h('i'),'Our table'),h('h2',null,'Better ',h('em',null,'shared.')),h('p',null,'This is real food from our kitchen. Tap anything on the table.')),
    h('div',{class:'as-real-box as-fade'},tableImg,tableDishes.map(d=>{ const it=AS_MENU.find(m=>m.n===d.n); return h('button',{type:'button',class:'as-rpin',style:'left:'+(d.u/14).toFixed(2)+'%;top:'+(d.v/9.33).toFixed(2)+'%','aria-label':'View '+d.n,onclick:()=>openDish(it)},h('i'),h('span',null,d.l,h('b',null,money(it.p)))); }))));
  if(fine&&!RM) realTable.querySelector('.as-real-box').addEventListener('pointermove',e=>{ const r=e.currentTarget.getBoundingClientRect(); tableImg.style.transform='scale(1.06) translate('+(((e.clientX-r.left)/r.width-.5)*-2.4)+'%,'+(((e.clientY-r.top)/r.height-.5)*-2.4)+'%)'; });

  /* ---------- catering ---------- */
  const catering=h('section',{class:'as-cat',id:'as-catering'},h('div',{class:'as-cat-pic','data-par':'0.12',style:'background-image:'+cssUrl(AS_IMG('spread'))}),h('div',{class:'as-w as-cat-in'},h('div',{class:'as-cat-card as-fade'},
    h('p',{class:'as-kicker'},h('i'),'Catering'),h('h2',null,'Feed the whole ',h('em',null,'office.')),
    h('p',null,'Chef-crafted Mediterranean catering for corporate lunches and family events. Wraps and rice bowls with chicken, Angus beef or falafel, easy to tailor for dietary needs, allergies and spice levels.'),
    h('ul',null,[['Individually packaged bowls','Minimum of 10, so everyone gets their own.'],['Group bowls, sides and desserts','Hummus, baba ghanoush, fries and cake.'],['Delivery through ezCater','$100 minimum, changes up to 24 hours before.']].map(([t,d])=>h('li',null,svg(IC.box,18),h('span',null,h('b',null,t),d)))),
    h('div',{class:'as-cta'},h('a',{class:'as-btn red',href:'mailto:info@andshawarma.co?subject=Catering%20request'},'Request catering',svg(IC.arrow,18)),C.tel?h('a',{class:'as-btn ghost',href:C.tel},'Call '+C.phoneTxt):null))));

  /* ---------- visit ---------- */
  const rows=osHours(C);
  const visit=h('section',{class:'as-visit',id:'as-visit'},h('div',{class:'as-w as-visit-in'},
    h('div',{class:'as-fade'},h('p',{class:'as-kicker dark'},h('i'),'Visit'),h('h2',null,'Shady Grove Center, ',h('em',null,'Gaithersburg.')),
      h('div',{class:'as-info'},
        h('a',{href:C.maps||null,target:'_blank',rel:'noopener'},svg(IC.pin,20),h('span',null,h('b',null,C.addr||'15918 Shady Grove Rd'),C.city||town)),
        C.tel?h('a',{href:C.tel},svg(IC.phone,20),h('span',null,h('b',null,C.phoneTxt),'Call ahead or ask about catering')):null,
        C.email?h('a',{href:'mailto:'+C.email},svg(IC.mail,20),h('span',null,h('b',null,C.email),'Questions and catering')):null,
        h('a',{href:'https://squareup.com/gift/MLQBMG9YV4DM7/order',target:'_blank',rel:'noopener'},svg(IC.gift,20),h('span',null,h('b',null,'Gift cards'),'Send a crave to someone'))),
      h('div',{class:'as-social'},[['https://www.instagram.com/andshawarma/',igSvg,'Instagram'],['https://www.facebook.com/andshawarma',fbSvg,'Facebook'],['https://www.tiktok.com/@andshawarma',ttSvg,'TikTok']].map(([u,d,t])=>h('a',{href:u,target:'_blank',rel:'noopener','aria-label':t},svg(d,20))))),
    h('div',{class:'as-visit-r as-fade'},C.hasHours?h('div',{class:'as-hours'},h('p',null,svg(IC.clock,18),'Hours'),rows.map(r=>h('div',{class:r.today?'on':null},h('span',null,r.days),h('span',null,r.v)))):null,
      h('iframe',{class:'as-map',title:'Map to And Shawarma',referrerpolicy:'no-referrer-when-downgrade',src:'https://www.google.com/maps?q='+encodeURIComponent('And Shawarma, 15918 Shady Grove Rd, Gaithersburg, MD 20877')+'&output=embed'}))));

  const foot=h('footer',{class:'as-foot'},h('div',{class:'as-w as-foot-in'},h('img',{src:AS_IMG('logo-light'),alt:'&Shawarma Mediterranean Crave',class:'as-foot-logo',width:'826',height:'236'}),
    h('div',{class:'as-foot-big','aria-hidden':'true'},'Crave it. ',h('em',null,'Build it.')),
    h('div',{class:'as-foot-row'},h('span',null,'© '+new Date().getFullYear()+' And Shawarma · '+town),h('a',{class:'as-btn red sm',href:AS_ORDER,target:'_blank',rel:'noopener'},'Order online'))));

  /* ---------- cursor ---------- */
  let cursor=null;
  if(fine&&!RM){
    cursor=h('div',{class:'as-cur','aria-hidden':'true'},h('span'));
    let tx=0,ty=0,x=0,y=0;
    addEventListener('pointermove',e=>{ tx=e.clientX; ty=e.clientY; const t=e.target.closest&&e.target.closest('[data-cursor]'); const lbl=t?t.dataset.cursor:''; cursor.classList.toggle('big',!!lbl); cursor.firstChild.textContent=lbl||''; },{passive:true});
    (function mv(){ x+=(tx-x)*0.2; y+=(ty-y)*0.2; cursor.style.transform='translate3d('+x+'px,'+y+'px,0)'; if(document.body.contains(cursor)) requestAnimationFrame(mv); })();
  }

  /* ---------- scroll effects ---------- */
  const page=h('div',{class:'demo as'},nav,xp,marquee,welcome,loopBand,realTable,build,signature,menu,catering,visit,foot,viewer,cursor);
  let ticking=false;
  function onScroll(){ ticking=false; nav.classList.toggle('solid',scrollY>40); onXp(); onBuild(); onSig();
    if(!RM) page.querySelectorAll('[data-par]').forEach(e=>{ const r=e.parentElement.getBoundingClientRect(); e.style.transform='translate3d(0,'+(r.top*-(+e.dataset.par)).toFixed(1)+'px,0) scale(1.15)'; }); }
  addEventListener('scroll',()=>{ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } },{passive:true});
  addEventListener('resize',onScroll);
  if('IntersectionObserver' in window&&!RM){
    const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }),{rootMargin:'0px 0px -10% 0px'});
    requestAnimationFrame(()=>page.querySelectorAll('.as-words,.as-fade').forEach(e=>{ e.classList.add('pre'); io.observe(e); }));
  }
  drawMenu(); requestAnimationFrame(onScroll);
  return page;
}

function rbBar(C){
  if(C.x&&C.x.sample) return h('div',{class:'rb-bar'},h('div',{class:'rb-in'},
    h('div',{class:'t'},h('b',null,'Sample website'),h('em',{class:'rb-tag'},'Made-up business'),h('br'),h('span',null,'Every Riverbend site is custom-built around your business: your name, photos, colors, services and features.')),
    h('a',{class:'go',href:'https://riverbendwebco.com/#contact',target:'_blank',rel:'noopener'},'Make it yours')));
  return h('div',{class:'rb-bar'},h('div',{class:'rb-in'},
    h('div',{class:'t'},h('b',null,'Website preview for '+(C.name||'your business')),h('em',{class:'rb-tag'},'Demo · sample content'),h('br'),h('span',null,'Designed by Riverbend Web Co., Dubuque. $0 down, you own your domain.')),
    h('a',{class:'go',href:'https://riverbendwebco.com/#contact',target:'_blank',rel:'noopener'},'Make it yours')));
}
})();
