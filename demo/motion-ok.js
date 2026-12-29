/* Demos turn their films off when a device has "reduce motion" / Windows "animation effects" off.
   That stays the default for visitors, with a button to play it. It always plays on Riverbend team devices
   (rbTeam is set by the Studio when signed in) and for anyone who pressed the button (rbMotion).
   Load it in <head> before the demo's own scripts: <script src="/demo/motion-ok.js" data-label="Play the ..."></script> */
(function(){
var mm=window.matchMedia,me=document.currentScript;if(!mm||!mm.call(window,'(prefers-reduced-motion: reduce)').matches)return;
var ok=false;try{ok=localStorage.getItem('rbTeam')==='1'||localStorage.getItem('rbMotion')==='1'}catch(e){}
if(ok){
  window.matchMedia=function(q){return /prefers-reduced-motion/.test(q)?mm.call(window,'not all'):mm.call(window,q)};
  var strip=function(){[].forEach.call(document.styleSheets,function(s){try{for(var i=s.cssRules.length-1;i>=0;i--){var r=s.cssRules[i];if(r.media&&/prefers-reduced-motion:\s*reduce/.test(r.media.mediaText))s.deleteRule(i)}}catch(e){}})};
  document.addEventListener('DOMContentLoaded',strip);window.addEventListener('load',strip);return}
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('button');b.type='button';b.textContent=(me&&me.getAttribute('data-label'))||'Play the animation';
  b.style.cssText='position:fixed;right:16px;bottom:16px;z-index:60;min-height:46px;padding:0 20px;border:1px solid rgba(255,255,255,.6);border-radius:3px;background:rgba(14,14,14,.88);color:#fff;font:600 15px/1 inherit;font-family:inherit;cursor:pointer';
  b.onclick=function(){try{localStorage.setItem('rbMotion','1')}catch(e){}if('scrollRestoration' in history)history.scrollRestoration='manual';scrollTo(0,0);location.reload()};document.body.appendChild(b)});
})();
