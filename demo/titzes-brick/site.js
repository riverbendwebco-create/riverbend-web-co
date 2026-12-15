
/* ---- Procedural brick tile (weathered sandy buff brick) ---- */
(function(){
  const W=120,H=44,C=6,R=8,TW=W*C,TH=H*R,cv=document.createElement('canvas');
  cv.width=TW;cv.height=TH;const g=cv.getContext('2d');
  let s=11;const rnd=(a=0,b=1)=>{s=(s*16807)%2147483647;return a+(s/2147483647)*(b-a)};
  g.fillStyle='#b4a78f';g.fillRect(0,0,TW,TH);
  for(let i=0;i<14000;i++){g.fillStyle=rnd()>.5?`rgba(70,58,44,${rnd(.04,.16)})`:`rgba(240,230,210,${rnd(.05,.2)})`;g.fillRect(rnd(0,TW),rnd(0,TH),rnd(1,2.6),rnd(1,2.6));}
  for(let r=0;r<R;r++)for(let k=-1;k<=C;k++){
    const x0=k*W+(r%2?W/2:0),y0=r*H,burnt=rnd()<.09,cool=rnd()<.15;
    const hue=burnt?rnd(18,24):rnd(27,38),sat=burnt?rnd(38,48):rnd(26,42),lit=burnt?rnd(44,52):cool?rnd(66,74):rnd(58,70);
    for(const dx of [0,-TW,TW]){
      const x=x0+dx+4,y=y0+4,w=W-8,h=H-8;if(x>TW||x+w<0)continue;
      const j=()=>rnd(-1.3,1.3);
      g.save();g.shadowColor='rgba(40,28,16,.5)';g.shadowBlur=3.5;g.shadowOffsetY=2;
      g.beginPath();g.moveTo(x+j()+2,y+j());g.lineTo(x+w+j()-2,y+j());g.lineTo(x+w+j(),y+h+j());g.lineTo(x+j(),y+h+j());g.closePath();
      g.fillStyle=`hsl(${hue} ${sat}% ${lit}%)`;g.fill();g.shadowColor='transparent';g.clip();
      const lg=g.createLinearGradient(0,y,0,y+h);lg.addColorStop(0,'rgba(255,244,222,.22)');lg.addColorStop(.35,'rgba(255,255,255,0)');lg.addColorStop(1,'rgba(60,40,20,.28)');
      g.fillStyle=lg;g.fillRect(x-2,y-2,w+4,h+4);
      for(let b=0;b<2;b++){const bx=x+rnd(0,w),by=y+rnd(0,h),rg=g.createRadialGradient(bx,by,0,bx,by,rnd(14,34));
        rg.addColorStop(0,rnd()>.5?'rgba(80,50,25,.16)':'rgba(255,235,200,.14)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(x,y,w,h);}
      for(let i=0;i<260;i++){g.fillStyle=rnd()>.5?`rgba(60,42,26,${rnd(.05,.22)})`:`rgba(255,240,215,${rnd(.05,.2)})`;g.fillRect(x+rnd(0,w),y+rnd(0,h),rnd(1,2.5),rnd(1,2.5));}
      for(let i=0;i<6;i++){g.fillStyle='rgba(50,34,20,.24)';g.beginPath();g.arc(x+rnd(2,w-2),y+rnd(2,h-2),rnd(.8,1.8),0,6.3);g.fill();}
      g.fillStyle='rgba(255,248,230,.35)';g.fillRect(x+2,y+1,w-4,1);g.fillStyle='rgba(50,35,20,.35)';g.fillRect(x+2,y+h-1.5,w-4,1.5);
      g.restore();
    }
  }
  for(let i=0;i<16;i++){const sx=rnd(0,TW),sw=rnd(18,40),lg=g.createLinearGradient(0,0,0,TH);lg.addColorStop(0,'rgba(50,34,20,.0)');lg.addColorStop(.3,`rgba(50,34,20,${rnd(.04,.09)})`);lg.addColorStop(1,'rgba(50,34,20,0)');g.fillStyle=lg;g.fillRect(sx,0,sw,TH);}
  document.documentElement.style.setProperty('--brick-img',`url(${cv.toDataURL('image/png')})`);
})();

/* ---- Neon sign + Edison bulb strands ---- */
(function(){
  const rig=document.getElementById('rig');if(!rig)return;
  const ns='http://www.w3.org/2000/svg';
  rig.innerHTML='<svg class="strands" aria-hidden="true"></svg><div class="neon" role="img" aria-label="Open"><span>Open</span></div>';
  const svg=rig.querySelector('svg'),neon=rig.querySelector('.neon');
  const el=(n,a,p)=>{const e=document.createElementNS(ns,n);for(const k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e};
  function bulb(x,y,i){
    const g=el('g',{transform:`translate(${x} ${y})`});
    el('line',{x1:0,y1:0,x2:0,y2:12,stroke:'#120a07','stroke-width':1.6},g);
    el('circle',{cx:0,cy:37,r:32,fill:'url(#halo)',class:'halo',style:`animation-delay:${(i*.53)%4}s`},g);
    el('rect',{x:-4,y:11,width:8,height:10,rx:1,fill:'#2b1d12',stroke:'#0c0603','stroke-width':.8},g);
    el('rect',{x:-4.5,y:15,width:9,height:1.6,fill:'#7a5a2c'},g);
    el('path',{d:'M-4 21 C-11 27 -12 38 -7 45 C-4 49 4 49 7 45 C12 38 11 27 4 21 Z',fill:'url(#glass)',stroke:'rgba(255,236,190,.55)','stroke-width':.8},g);
    el('path',{d:'M-2.5 22 L-2.5 38 L0 33 L2.5 38 L2.5 22',fill:'none',stroke:'#fff4cf','stroke-width':1.1,class:'fil'},g);
  }
  function strand(x0,y0,x1,y1){
    const sag=Math.min(80,Math.max(26,Math.abs(x1-x0)*.22)),cy=Math.max(y0,y1)+sag*1.6;
    const p=el('path',{d:`M${x0} ${y0} Q${(x0+x1)/2} ${cy} ${x1} ${y1}`,fill:'none',stroke:'#120a07','stroke-width':2.2});
    el('circle',{cx:x0,cy:y0,r:3.8,fill:'#8a6a34',stroke:'#120a07'});el('circle',{cx:x1,cy:y1,r:3.8,fill:'#8a6a34',stroke:'#120a07'});
    const L=p.getTotalLength(),n=Math.max(1,Math.round(L/72));
    for(let i=0;i<n;i++){const pt=p.getPointAtLength(L*(i+.5)/n);bulb(pt.x,pt.y,i+Math.round(x0))}
  }
  function build(){
    svg.replaceChildren();
    const rr=rig.getBoundingClientRect(),W=rr.width,H=rr.height;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
    const d=el('defs',{});
    d.innerHTML='<radialGradient id="halo"><stop offset="0" stop-color="#ffc766" stop-opacity=".55"/><stop offset=".45" stop-color="#ff9a3a" stop-opacity=".18"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient><radialGradient id="glass" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fff2c9"/><stop offset=".5" stop-color="#ffc872" stop-opacity=".9"/><stop offset="1" stop-color="#d98a2b" stop-opacity=".75"/></radialGradient>';
    const nr=neon.getBoundingClientRect(),y0=nr.top-rr.top+nr.height/2,lx=nr.left-rr.left,rx=nr.right-rr.left;
    strand(lx,y0,-6,y0-30);strand(rx,y0,W+6,y0-30);
  }
  build();addEventListener('resize',build);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(build);
})();

/* ---- Bunting flags ---- */
(function(){
  const svg=document.getElementById('bunting');if(!svg)return;const ns='http://www.w3.org/2000/svg',cols=['#b3161c','#f1e2c0','#f2a516'];
  const w=1440,n=24,step=w/n;
  const line=document.createElementNS(ns,'path');line.setAttribute('d',`M0 6 Q ${w/2} 36 ${w} 6`);line.setAttribute('stroke','#120a07');line.setAttribute('fill','none');line.setAttribute('stroke-width','2');svg.appendChild(line);
  for(let i=0;i<n;i++){
    const x=i*step+step/2,t=x/w,y=6+60*t*(1-t),hw=step*.42;
    const f=document.createElementNS(ns,'polygon');
    f.setAttribute('points',`${x-hw},${y} ${x+hw},${y} ${x},${y+46}`);
    f.setAttribute('fill',cols[i%3]);f.setAttribute('stroke','#120a07');f.setAttribute('stroke-width','1.5');
    f.style.transformOrigin=`${x}px ${y}px`;f.style.animationDelay=(i*.2)+'s';
    svg.appendChild(f);
  }
})();

/* ---- Ticker ---- */
(function(){
  const items=['New Menu','Koozies Are Back','Cold Drinks','Good Neighbors'];
  const one=items.map(t=>`${t}<b>/</b>`).join('');
  const t=document.getElementById('tick');if(t)t.innerHTML=one.repeat(4);
})();

/* ---- Scroll reveal ---- */
(function(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
})();

/* ---- Menu tabs ---- */
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  const sc=b.closest('.chalk')||document;
  sc.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  sc.querySelectorAll('.items').forEach(i=>i.classList.toggle('on',i.id===b.dataset.t));
}));

/* ---- Passport stamps ---- */
(function(){
  const box=document.getElementById('slots'),pp=document.getElementById('passport');if(!box)return;
  for(let i=1;i<=6;i++){
    const s=document.createElement('button');s.className='slot';s.innerHTML=`<span>Stop ${i}</span>`;
    s.addEventListener('click',()=>{s.classList.add('done');
      if(box.querySelectorAll('.done').length===6)pp.classList.add('complete')});
    box.appendChild(s);
  }
})();

/* ---- Hero light follows cursor ---- */
(function(){
  const h=document.querySelector('.hero,.page-hero');if(!h)return;
  h.addEventListener('pointermove',e=>{const r=h.getBoundingClientRect();
    h.style.setProperty('--mx',(e.clientX-r.left)+'px');h.style.setProperty('--my',(e.clientY-r.top)+'px')});
})();

/* ---- active nav link + page transitions ---- */
(function(){
  const here=location.pathname.split('/').pop()||'index.html';const base=h=>h.split('#')[0].split('/').pop();
  document.querySelectorAll('nav ul a').forEach(a=>{if(base(a.getAttribute('href'))===here)a.classList.add('on')});
  document.querySelectorAll('a[href]').forEach(a=>{
    const h=a.getAttribute('href');
    if(!/^(\/demo\/titzes-brick\/)?[\w-]+\.html(#.*)?$/.test(h)||a.target)return;
    a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();
      document.body.classList.add('leaving');setTimeout(()=>location.href=h,260)});
  });
})();

/* ---- Waving American flag ---- */
(function(){
  const ns='http://www.w3.org/2000/svg';
  document.querySelectorAll('.flag-us').forEach((host,n)=>{
    const W=+host.dataset.w||160,Fh=W*126/240,P=+host.dataset.pole||120,sc=240/W,N=20,sw=W/N;
    const star=(cx,cy,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.4:r;d+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(2)+' '+(cy+rr*Math.sin(a)).toFixed(2)}return d+'Z'};
    let src='';for(let i=0;i<13;i++)src+=`<rect x="0" y="${(i*126/13).toFixed(2)}" width="240" height="${(126/13+.4).toFixed(2)}" fill="${i%2?'#f5efe0':'#b3161c'}"/>`;
    src+='<rect width="96" height="67.9" fill="#1b2a5c"/><g fill="#f5efe0">';
    for(let r=0;r<9;r++){const cnt=r%2?5:6,off=r%2?16:8;for(let k=0;k<cnt;k++)src+=`<path d="${star(off+k*16,6.8+r*6.78,2.7)}"/>`}
    src+='</g>';
    let sl='';
    for(let i=0;i<N;i++){const sh=.16*Math.sin(i*.95);
      sl+=`<g class="wv" style="--a:${(.35+i*.16).toFixed(2)};animation-delay:${(-i*.11).toFixed(2)}s"><svg x="${(6+i*sw).toFixed(2)}" y="3" width="${(sw+.6).toFixed(2)}" height="${Fh.toFixed(2)}" viewBox="${(i*sw*sc).toFixed(2)} 0 ${((sw+.6)*sc).toFixed(2)} 126" preserveAspectRatio="none"><use href="#usf${n}"/><rect width="240" height="126" fill="${sh>0?'#fff':'#000'}" opacity="${Math.abs(sh).toFixed(2)}"/></svg></g>`}
    host.innerHTML=`<svg viewBox="0 0 ${W+12} ${Fh+P+3}" width="${W+12}" aria-hidden="true" style="overflow:visible"><defs><g id="usf${n}">${src}</g></defs><rect x="0" y="0" width="4.5" height="${Fh+P+3}" fill="#cfc6b0" stroke="#40464a" stroke-width=".6"/><circle cx="2.2" cy="0" r="4.2" fill="#f2a516" stroke="#8a5a08" stroke-width=".6"/>${sl}</svg>`;
  });
})();

/* place the Everybody Loves Titze's logo: centered between the end of 'Warm neighbors.' and the hanging sign, level with that line */
(function(){
  const logo=document.getElementById('elLogo'); if(!logo) return;
  const hero=logo.parentElement, copy=hero.querySelector('.hero-copy'), sw=hero.querySelector('.sign-wrap'), hg=hero.querySelector('.hanging'), kick=copy.querySelector('.kicker'), l2=copy.querySelectorAll('h1 span')[1];
  function place(){
    if(innerWidth<=900){ logo.style.left=logo.style.top=''; logo.style.removeProperty('--elw'); logo.style.display=''; return; }
    const hr=hero.getBoundingClientRect(), R=e=>{ const r=e.getBoundingClientRect(); return {l:r.left-hr.left,r:r.right-hr.left,t:r.top-hr.top,b:r.bottom-hr.top}; };
    const k=R(kick), signLeft=sw.offsetLeft+(sw.offsetWidth-hg.offsetWidth)/2+14;
    const rg=document.createRange(); rg.selectNodeContents(l2); let l1r=k.r, l2t=0, l2b=0; [].forEach.call(rg.getClientRects(),r=>{ l1r=Math.max(l1r,r.right-hr.left); l2t=r.top-hr.top; l2b=r.bottom-hr.top; });
    const cx=(l1r+signLeft)/2;
    const w=Math.min(270,2*(cx-(l1r+18)),2*(signLeft-26-cx));
    if(w<150){ logo.style.display='none'; return; } logo.style.display='';
    logo.style.setProperty('--elw',w+'px');
    logo.style.left=(cx-w/2)+'px'; logo.style.top=((l2t+l2b)/2-w*505/1000/2)+'px';
  }
  addEventListener('resize',place); addEventListener('load',place); place();
})();

/* ---- phone only: tap a merch photo to enlarge ---- */
(function(){
  document.addEventListener('click',function(e){
    if(!window.matchMedia('(max-width:767px)').matches)return;
    var img=e.target.closest&&e.target.closest('.card .pic img');if(!img)return;
    var lb=document.createElement('div');lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','Enlarged photo');
    var big=document.createElement('img');big.src=img.currentSrc||img.src;big.alt=img.alt;
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Close photo');x.textContent='×';
    function close(){lb.remove();document.removeEventListener('keydown',key);}
    function key(ev){if(ev.key==='Escape')close();}
    lb.addEventListener('click',close);x.addEventListener('click',close);document.addEventListener('keydown',key);
    lb.appendChild(big);lb.appendChild(x);document.body.appendChild(lb);x.focus();
  });
})();
