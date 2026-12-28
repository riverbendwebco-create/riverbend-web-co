(function(){
var B='/demo/tds-elite-window-cleaning/',$=function(s){return document.querySelector(s)};
var TABS=['All','Residential','Commercial','Before and after','Videos'],cur='All',P=[];
function ba(p){return'<div class="ba"><img src="'+B+p.before+'" alt="Before"><img class="af" src="'+B+p.after+'" alt="After"><span class="ln"></span><span class="lb" style="left:12px">Before</span><span class="lb" style="right:12px">After</span></div>'}
function show(){var l=P.filter(function(p){return cur==='All'||(cur==='Videos'?!!p.video:cur==='Before and after'?(p.before&&p.after):p.category===cur)});
 $('#gg').innerHTML=l.map(function(p,i){return'<button class="gc" type="button" data-i="'+P.indexOf(p)+'">'+ba(p)+'<h3></h3><small>'+p.category+(p.illustrative?' | Illustrative demonstration':'')+'</small></button>'}).join('');
 document.querySelectorAll('.gc h3').forEach(function(h,i){h.textContent=l[i].title});
 $('#ge').hidden=l.length>0;
 document.querySelectorAll('.gc').forEach(function(b){b.onclick=function(){open(+b.dataset.i)}})}
function open(i){var p=P[i],d=$('#lb');$('#lt').textContent=p.title;$('#lbody').innerHTML='<div class="ba">'+'<img src="'+B+p.before+'" alt="Before"><img class="af" src="'+B+p.after+'" alt="After"><span class="ln"></span><span class="lb" style="left:12px">Before</span><span class="lb" style="right:12px">After</span><input type="range" min="0" max="100" value="50" aria-label="Compare before and after"></div><p style="margin-top:14px;color:#a9c6db"></p><div class="row" style="margin-top:14px"><a class="btn go" href="'+B+'gallery/'+p.slug+'/">Open project page</a></div>';
 $('#lbody p').textContent=p.description;var r=$('#lbody input'),af=$('#lbody .af'),ln=$('#lbody .ln');r.oninput=function(){af.style.clipPath='inset(0 0 0 '+r.value+'%)';ln.style.left=r.value+'%'};d.showModal()}
$('#lx').onclick=function(){$('#lb').close()};$('#lb').addEventListener('click',function(e){if(e.target===this)this.close()});
$('#gt').innerHTML=TABS.map(function(t){return'<button type="button" aria-pressed="'+(t===cur)+'">'+t+'</button>'}).join('');
document.querySelectorAll('#gt button').forEach(function(b){b.onclick=function(){cur=b.textContent;document.querySelectorAll('#gt button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});show()}});
fetch(B+'data/projects.json').then(function(r){return r.json()}).then(function(j){P=j.projects.filter(function(p){return p.published}).sort(function(a,b){return b.date.localeCompare(a.date)});show()});
})();
