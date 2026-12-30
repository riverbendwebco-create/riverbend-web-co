/* The way in: a short film of the vault door (tools/vault/vault.py) that ends exactly on the hero's own picture. It plays once when the page opens.
   It never holds anyone up: the menu works the whole time, Skip and scrolling end it, and if it cannot start quickly the page simply opens on the hero. */
(function(){
'use strict';
var R=document.documentElement,hero=document.getElementById('top'),film=document.getElementById('film'),skip=document.getElementById('skipFilm'),again=document.getElementById('again');if(!hero||!film)return;
var tall=matchMedia('(max-aspect-ratio:1/1)'),v=null,over=true,wd=0;
function finish(fast){if(over)return;over=true;clearTimeout(wd);R.classList.remove('vin');R.classList.add('vin-done');film.classList.toggle('fast',!!fast);film.classList.add('gone');var o=v;setTimeout(function(){if(!over)return;if(o){o.pause();o.removeAttribute('src');o.load()}film.textContent='';film.hidden=true},700);again.hidden=false}
function play(){
 over=false;film.hidden=false;film.className='film';film.textContent='';R.classList.add('vin');R.classList.remove('vin-done');again.hidden=true;var k=tall.matches?'t':'w';film.style.backgroundImage='url(img/vault-'+k+'.webp)';
 v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='auto';v.disablePictureInPicture=true;v.src='img/vault-'+k+'.mp4';film.appendChild(v);
 v.addEventListener('timeupdate',function(){if(v.duration&&v.currentTime>v.duration-.75)R.classList.remove('vin')});v.addEventListener('ended',function(){finish()});v.addEventListener('error',function(){finish(true)});v.addEventListener('playing',function(){clearTimeout(wd);film.classList.add('on')});
 var p=v.play();if(p&&p.catch)p.catch(function(){if(document.visibilityState==='visible')finish(true)});
 function dog(){if(document.visibilityState!=='visible'){wd=setTimeout(dog,800);return}if(v.currentTime<.05)finish(true)}wd=setTimeout(dog,3500)}
skip.addEventListener('click',function(){finish(true)});again.addEventListener('click',function(){if(window.VaultTop)window.VaultTop();else scrollTo(0,0);play()});
addEventListener('scroll',function(){if(!over&&scrollY>innerHeight*.35)finish(true)},{passive:true});addEventListener('keydown',function(e){if(e.key==='Escape')finish(true)});
document.addEventListener('visibilitychange',function(){if(!over&&v&&document.visibilityState==='visible'&&v.paused&&!v.ended){var p=v.play();if(p&&p.catch)p.catch(function(){finish(true)})}});
if(R.classList.contains('vin'))play();else{film.hidden=true;R.classList.add('vin-done');again.hidden=matchMedia('(prefers-reduced-motion: reduce)').matches}
})();
