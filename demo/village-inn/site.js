(function(){
  var TZ='America/Chicago';
  var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var PHONE='(608) 439-5373';
  /* Winter hours as posted on the Village Inn Facebook page */
  var HOURS={0:'11 am to 8 pm',1:'11 am to 10 pm',2:null,3:'11 am to close',4:'11 am to 10 pm',5:'11 am to close',6:'11 am to close'};
  var DEFAULT={title:'Daily special',note:'Ask what is on today. Call '+PHONE+' or check the Facebook page.'};
  var SPECIAL={
    1:{title:'Monday lunch special',note:'Stop in for lunch and ask what is cooking.'},
    3:{title:'Wednesday night tacos',note:'Taco night at the Village Inn.'},
    5:{title:'Friday fish fry',note:'The Wisconsin Friday tradition, served here.'}
  };
  function todayIx(){
    try{
      var n=new Date().toLocaleDateString('en-US',{timeZone:TZ,weekday:'long'});
      var i=DAYS.indexOf(n); if(i>-1) return i;
    }catch(e){}
    return new Date().getDay();
  }
  var T=todayIx();

  /* today band */
  var h=HOURS[T], sp=SPECIAL[T]||DEFAULT, what=sp.title, note=sp.note;
  if(h===null){ what='Closed today'; note='Back Wednesday at 11 am, and Wednesday is taco night.'; }
  if(T===0) note=(SPECIAL[T]?note:'Ask what is on today.')+' Packers Sunday night games are the exception to the hours.';
  document.getElementById('tDay').textContent=DAYS[T];
  document.getElementById('tHours').textContent=h===null?'Closed':'Open '+h;
  document.getElementById('tWhat').textContent=what;
  document.getElementById('tNote').textContent=note;

  /* mark today in the specials list and the hours table */
  [].slice.call(document.querySelectorAll('#rows .row')).forEach(function(r){
    var days=r.getAttribute('data-days').split(',').map(Number);
    if(days.indexOf(T)>-1){
      r.classList.add('is-now');
      var d=r.querySelector('.r-day'), s=document.createElement('span');
      s.className='tn'; s.textContent='Today'; d.appendChild(s);
    }
  });
  var tr=document.querySelector('#tbl tr[data-d="'+T+'"]'); if(tr) tr.classList.add('is-now');

  /* big headings reveal once */
  var rv=[].slice.call(document.querySelectorAll('.rv'));
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); },{threshold:0,rootMargin:'0px 0px -4% 0px'});
    rv.forEach(function(el){ io.observe(el); });
  } else rv.forEach(function(el){ el.classList.add('in'); });

  /* optional photos: drop img/hero.jpg and img/p1.jpg ... p6.jpg and they appear */
  function probe(src,ok){ var im=new Image(); im.onload=function(){ ok(im); }; im.src=src; }
  probe('img/hero.jpg',function(){
    document.getElementById('heroPhoto').style.backgroundImage='url(img/hero.jpg)'; document.getElementById('hero').classList.add('has-photo');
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
