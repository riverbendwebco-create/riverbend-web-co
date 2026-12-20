(function(){
  var TZ='America/Chicago';
  var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var SHORT=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var PHONE='(608) 439-5373';
  var DEFAULT={title:'Daily special',note:'Ask what is on today. Call '+PHONE+' or check the Facebook page.'};
  var SPECIAL={
    1:{title:'Monday lunch special',note:'Lunch is on. Stop in and ask what is cooking.',sig:true},
    3:{title:'Wednesday night tacos',note:'Taco night at the Village Inn.',sig:true},
    5:{title:'Friday fish fry',note:'The Wisconsin Friday tradition, served here.',sig:true}
  };
  var ORDER=[1,2,3,4,5,6,0];
  function todayIx(){
    try{
      var n=new Date().toLocaleDateString('en-US',{timeZone:TZ,weekday:'long'});
      var i=DAYS.indexOf(n); if(i>-1) return i;
    }catch(e){}
    return new Date().getDay();
  }
  var T=todayIx();
  function info(i){ return SPECIAL[i]||DEFAULT; }

  /* hero "today" panel */
  var td=info(T);
  document.getElementById('tDay').textContent=DAYS[T];
  document.getElementById('tWhat').textContent=td.title;
  document.getElementById('tNote').textContent=td.note;

  /* mark today's row */
  [].slice.call(document.querySelectorAll('#rows .row')).forEach(function(r){
    var days=r.getAttribute('data-days').split(',').map(Number);
    if(days.indexOf(T)>-1){
      r.classList.add('is-now');
      var d=r.querySelector('.r-day'), s=document.createElement('span');
      s.className='tn'; s.innerHTML='<span class="sq" aria-hidden="true"></span>Today'; d.appendChild(s);
    }
  });

  /* big headings reveal once */
  var rv=[].slice.call(document.querySelectorAll('.rv'));
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:0,rootMargin:'0px 0px -4% 0px'});
    rv.forEach(function(el){ io.observe(el); });
  } else rv.forEach(function(el){ el.classList.add('in'); });

  /* optional photos: drop img/hero.jpg and img/p1.jpg ... p6.jpg and they appear */
  function probe(src,ok){ var im=new Image(); im.onload=function(){ ok(im); }; im.src=src; }
  probe('img/hero.jpg',function(){
    var h=document.getElementById('hero'); document.getElementById('heroPhoto').style.backgroundImage='url(img/hero.jpg)'; h.classList.add('has-photo');
  });
  var mosaic=document.getElementById('mosaic'), got=[], pending=6;
  for(var n=1;n<=6;n++){ (function(n){
    var src='img/p'+n+'.jpg', im=new Image();
    im.onload=function(){ got[n]=im; done(); }; im.onerror=done; im.src=src;
  })(n); }
  function done(){
    if(--pending) return;
    var any=false;
    got.forEach(function(im,n){
      if(!im) return; any=true;
      var f=document.createElement('figure'); var el=document.createElement('img');
      el.src='img/p'+n+'.jpg'; el.alt='Photo from the Village Inn'; el.loading='lazy'; el.width=im.naturalWidth; el.height=im.naturalHeight;
      f.appendChild(el); mosaic.appendChild(f);
    });
    if(any) document.getElementById('gallery').hidden=false;
  }
})();
