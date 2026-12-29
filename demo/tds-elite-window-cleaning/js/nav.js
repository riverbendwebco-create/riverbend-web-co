/* Phone and tablet menu: the same links as the computer header. */
(function(){var h=document.querySelector('.nav'),b=h&&h.querySelector('.mb'),l=h&&h.querySelector('.links');if(!b||!l)return;
function set(o){h.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close menu':'Open menu')}
b.addEventListener('click',function(){set(!h.classList.contains('open'))});l.addEventListener('click',function(){set(false)});
document.addEventListener('click',function(e){if(!h.contains(e.target))set(false)});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&h.classList.contains('open')){set(false);b.focus()}});
addEventListener('scroll',function(){if(h.classList.contains('open')&&Math.abs(scrollY-y0)>60)set(false)},{passive:true});var y0=0;b.addEventListener('click',function(){y0=scrollY})})();
