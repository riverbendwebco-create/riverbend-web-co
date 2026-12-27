(function(){
var nav=document.querySelector('.nav');
function s(){nav&&nav.classList.toggle('solid',window.scrollY>40)}s();addEventListener('scroll',s,{passive:true});
var d=document.querySelector('.drawer'),m=document.querySelector('.menu'),x=document.querySelector('.drawer .x');
if(m)m.onclick=function(){d.classList.add('open');document.body.style.overflow='hidden'};
function c(){d.classList.remove('open');document.body.style.overflow=''}
if(x)x.onclick=c;if(d)d.querySelectorAll('a').forEach(function(a){a.onclick=c});
addEventListener('keydown',function(e){if(e.key==='Escape'&&d)c()});
// directory
var dir=document.getElementById('dir');
if(dir){
 var q=document.getElementById('q'),az=document.getElementById('az'),cards=[].slice.call(dir.children),em=document.getElementById('none'),on=false;
 function run(){var v=q.value.trim().toLowerCase(),n=0;
  var arr=cards.slice().sort(function(a,b){return on?a.dataset.last.localeCompare(b.dataset.last):a.dataset.i-b.dataset.i});
  arr.forEach(function(el){var ok=!v||el.dataset.name.indexOf(v)>-1;el.hidden=!ok;if(ok)n++;dir.appendChild(el)});
  em.hidden=n>0}
 q.oninput=run;az.onclick=function(){on=!on;az.setAttribute('aria-pressed',on);run()};
}
// demo forms
document.querySelectorAll('form[data-demo]').forEach(function(f){f.onsubmit=function(e){e.preventDefault();var o=f.querySelector('.ok');if(o)o.hidden=false;f.reset()}});
// hero search
var hs=document.getElementById('hs');
if(hs)hs.onsubmit=function(e){e.preventDefault();location.href=hs.dataset.to+'?'+new URLSearchParams(new FormData(hs)).toString()};
})();
