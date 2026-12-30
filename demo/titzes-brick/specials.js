/* Draws the announcement under the hero and the Upcoming Specials & Events section from events.js.
   The day is always the day in Elizabeth, IL, whatever the visitor's own clock zone says. */
(function(){
  var DIR='/demo/titzes-brick/specials/',PHONE='(779) 202-4088',DAY=/^\d{4}-\d{2}-\d{2}$/;
  function today(){var p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});return p.year+'-'+p.month+'-'+p.day}
  function fmt(d,o){o.timeZone='UTC';return new Intl.DateTimeFormat('en-US',o).format(new Date(d+'T12:00:00Z'))}
  function live(){var t=today();return (window.TITZES_EVENTS||[]).filter(function(e){return e.published===true&&DAY.test(e.date)&&t<=(e.expires||e.endDate||e.date)}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0})}
  function h(tag,cls,kids){var n=document.createElement(tag);if(cls)n.className=cls;[].concat(kids||[]).forEach(function(k){if(k)n.append(k)});return n}
  function name(e){return e.occasion&&e.title.indexOf(e.occasion)===0?e.title.slice(e.occasion.length).trim():''}
  function longDate(e){var o={weekday:'long',month:'long',day:'numeric',year:'numeric'},s=fmt(e.date,o);return e.endDate&&e.endDate!==e.date?s+' to '+fmt(e.endDate,o):s}
  function card(e,i){
    var pic=h('img');pic.src=DIR+e.photo;pic.alt=e.photoAlt||'';pic.loading='lazy';pic.decoding='async';pic.width=1600;pic.height=900;
    if(e.photoSmall){pic.srcset=DIR+e.photoSmall+' 900w, '+DIR+e.photo+' 1600w';pic.sizes='(max-width:900px) 92vw, 560px'}
    pic.onerror=function(){fig.classList.add('nopic');pic.remove()};
    var leaf=h('time','ev-leaf',[h('span','wd',fmt(e.date,{weekday:'short'})),h('span','dn',fmt(e.date,{day:'numeric'})),h('span','mo',fmt(e.date,{month:'long'}))]);leaf.dateTime=e.date;leaf.setAttribute('aria-hidden','true');
    var fig=h('div','ev-pic',[pic,e.illustrative?h('span','ev-ill','Photo for illustration'):null]);
    var time=[e.startTime,e.endTime].filter(Boolean).join(' to '),tel=e.phone||PHONE,rest=name(e);
    var call=h('a','btn ev-call','Call '+tel);call.href='tel:+1'+tel.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');call.setAttribute('aria-label','Call Titze’s at '+tel+' about the '+e.title);
    var a=h('article','ev reveal',[fig,leaf,h('div','ev-txt',[
      h('h3','',rest?[h('span','oc',e.occasion),' ',h('span','nm',rest)]:[h('span','nm',e.title)]),
      h('p','ev-date',longDate(e)),
      time||e.price?h('p','ev-more',[time,e.price].filter(Boolean).join(', ')):null,
      h('p','ev-desc',e.text),call])]);
    a.style.setProperty('--d',(i*.14)+'s');return a}
  function announce(list){
    var f=list.filter(function(e){return e.featured}),box=document.getElementById('nyAnnounce');if(!box)return;
    box.replaceChildren();box.hidden=!f.length;document.documentElement.classList.toggle('has-announce',!!f.length);if(!f.length)return;
    var go=h('a','btn an-go',f.length>1?'See the Specials':'See the Special');go.href='#specials';
    box.append(h('div','an-in',[h('p','an-h',f[0].headline||'Coming up at Titze’s'),
      h('ul','an-l',f.slice(0,3).map(function(e){return h('li','',[h('b','',e.title),h('span','',fmt(e.date,{weekday:'long',month:'long',day:'numeric'}))])})),go]))}
  function section(list){
    var s=document.getElementById('specials');if(!s)return;var g=s.querySelector('.evs');s.hidden=!list.length;g.replaceChildren.apply(g,list.map(card));g.classList.toggle('one',list.length===1);
    var io=window.IntersectionObserver&&new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});
    [].forEach.call(g.children,function(c){io?io.observe(c):c.classList.add('in')})}
  /* the Daily Specials board: a dated special takes over its day during the week before it */
  function daily(){
    var t=Date.parse(today()+'T12:00:00Z'),evs=live().filter(function(e){var n=Math.round((Date.parse(e.date+'T12:00:00Z')-t)/864e5);return e.dailySpecial&&n>=0&&n<7});
    ['mon','tue','wed','thu','fri','sat','sun'].forEach(function(d){
      var box=document.getElementById('sp-'+d);if(!box)return;
      var full={mon:'Monday',tue:'Tuesday',wed:'Wednesday',thu:'Thursday',fri:'Friday',sat:'Saturday',sun:'Sunday'}[d];
      var ev=evs.filter(function(e){return fmt(e.date,{weekday:'short'}).toLowerCase()===d})[0],r=(window.TITZES_DAILY||{})[d],
        o=ev?{title:ev.title,text:ev.text,tag:fmt(ev.date,{weekday:'long',month:'long',day:'numeric'}),items:[[ev.startTime,ev.endTime].filter(Boolean).join(' to '),ev.price].filter(Boolean),photo:ev.photoSmall||ev.photo,alt:ev.photoAlt,ill:ev.illustrative}
          :r?{title:r.title,text:r.text,tag:r.tag,items:r.items||[],photo:d+'.jpg',alt:r.title}:{title:'Special coming soon',text:'Check back for our '+full+' special.',items:[]};
      var words=h('div','sp-t',[o.tag?h('em','fv ok',o.tag):null,h('div','row',h('span','',o.title)),h('p','',o.text),o.items.length?h('ul','spl',o.items.map(function(x){return h('li','',x)})):null]),fig=null;
      if(o.photo){var im=h('img');im.alt=o.alt||'';im.loading='lazy';im.onerror=function(){fig.classList.add('empty');im.remove()};fig=h('figure','sp-ph',[im,o.ill?h('span','ev-ill','Photo for illustration'):null]);im.src=DIR+o.photo}
      box.classList.toggle('sp-event',!!ev);box.replaceChildren(h('div','item',h('div','sp-w'+(fig?'':' solo'),[words,fig])))})}
  window.titzesDaily=daily;
  function measure(){var r=document.documentElement.style,n=document.querySelector('nav'),b=document.getElementById('nyAnnounce');if(n)r.setProperty('--nav-h',n.offsetHeight+'px');if(b)r.setProperty('--an-h',b.offsetHeight+'px')}
  addEventListener('resize',measure);addEventListener('load',measure);if(window.ResizeObserver)new ResizeObserver(measure).observe(document.getElementById('nyAnnounce')||document.body);
  var shown='';
  function draw(){var list=live(),k=today()+list.map(function(e){return e.date+e.title}).join('|');if(k===shown&&drawn)return;shown=k;drawn=true;announce(list);section(list);measure();daily()}
  var drawn=false;draw();
  /* a page left open past midnight cleans itself up */
  setInterval(draw,30000);document.addEventListener('visibilitychange',function(){if(!document.hidden)draw()});addEventListener('pageshow',draw);
})();
