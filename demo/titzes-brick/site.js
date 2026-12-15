
/* ---- Procedural brick tile ---- */
(function(){
  const W=120,H=44,C=6,R=8,c=document.createElement('canvas');
  c.width=W*C;c.height=H*R;const g=c.getContext('2d');
  g.fillStyle='#3a2a24';g.fillRect(0,0,c.width,c.height);
  const rnd=(a,b)=>a+Math.random()*(b-a);
  for(let r=0;r<R;r++){
    for(let k=-1;k<=C;k++){
      const x=k*W+(r%2?W/2:0), y=r*H;
      const h=rnd(5,14),s=rnd(38,52),l=rnd(24,36);
      for(const dx of [0,-C*W,C*W]){
        const px=x+dx; if(px>c.width||px+W<0) continue;
        g.fillStyle=`hsl(${h} ${s}% ${l}%)`;g.fillRect(px+3,y+3,W-6,H-6);
        const gr=g.createLinearGradient(0,y,0,y+H);
        gr.addColorStop(0,'rgba(255,200,150,.18)');gr.addColorStop(.5,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.28)');
        g.fillStyle=gr;g.fillRect(px+3,y+3,W-6,H-6);
        for(let i=0;i<40;i++){g.fillStyle=`rgba(${Math.random()>.5?'0,0,0':'255,220,180'},${rnd(.03,.12)})`;g.fillRect(px+rnd(3,W-5),y+rnd(3,H-5),rnd(1,3),rnd(1,3));}
      }
    }
  }
  document.documentElement.style.setProperty('--brick-img',`url(${c.toDataURL('image/png')})`);
})();

/* ---- String lights ---- */
(function(){
  const svg=document.getElementById('lights'),ns='http://www.w3.org/2000/svg';if(!svg)return;
  const d='M0 10 Q 180 80 360 18 T 720 18 T 1080 18 T 1440 10';
  const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke','#120a07');p.setAttribute('stroke-width','2');
  svg.appendChild(p);
  const L=p.getTotalLength(),n=26,cols=['#ffd774','#ff8a5c','#fff1b8','#ffb347'];
  for(let i=0;i<=n;i++){
    const pt=p.getPointAtLength(L*i/n),col=cols[i%cols.length];
    const halo=document.createElementNS(ns,'circle');
    halo.setAttribute('cx',pt.x);halo.setAttribute('cy',pt.y+9);halo.setAttribute('r',16);halo.setAttribute('fill',col);halo.setAttribute('opacity','.18');
    halo.setAttribute('class','bulb');halo.style.animationDelay=(i*.37%3)+'s';
    const b=document.createElementNS(ns,'circle');
    b.setAttribute('cx',pt.x);b.setAttribute('cy',pt.y+9);b.setAttribute('r',5.5);b.setAttribute('fill',col);
    b.setAttribute('class','bulb');b.style.animationDelay=(i*.37%3)+'s';
    svg.append(halo,b);
  }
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
  const items=['New Menu','Flag Crawl Tees','Koozies Are Back','Cold Drinks','Good Neighbors'];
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
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.items').forEach(i=>i.classList.toggle('on',i.id===b.dataset.t));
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
