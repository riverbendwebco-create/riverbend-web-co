(function(){
  // quantity steppers
  document.addEventListener('click',function(e){var b=e.target.closest('.qtybox button[data-d]');if(!b)return;var i=b.parentNode.querySelector('input');i.value=Math.max(+i.min||0,Math.min(99,(+i.value||0)+ +b.dataset.d))});
  // product page variant picker
  var vd=document.getElementById('vdata');
  if(vd){var D=JSON.parse(vd.textContent),V=D.variants,form=document.getElementById('addform'),price=document.getElementById('price'),vid=document.getElementById('variant_id'),btn=document.getElementById('addbtn'),main=document.getElementById('mainimg');
    var fmt=function(c){return '$'+(c/100).toFixed(2)};
    function sel(){var o=[];for(var i=0;i<D.opts;i++){var r=form.querySelector('input[name=opt'+i+']:checked');o.push(r?r.value:null)}return o}
    function find(o){return V.find(function(v){return o.every(function(x,i){return x===null||v.o[i]===x})})}
    function update(){var o=sel(),v=find(o);
      form.querySelectorAll('.optval').forEach(function(s){s.textContent=o[+s.dataset.i]});
      // disable option values with no available variant given other selections
      for(var i=0;i<D.opts;i++)form.querySelectorAll('input[name=opt'+i+']').forEach(function(inp){var t=o.slice();t[i]=inp.value;var m=find(t);inp.disabled=false;inp.nextElementSibling.style.opacity=m&&m.avail?1:.55});
      if(!v){btn.disabled=true;btn.textContent='Unavailable';price.textContent='';return}
      vid.value=v.id;price.innerHTML=fmt(v.price)+(v.compare&&v.compare>v.price?' <s>'+fmt(v.compare)+'</s>':'');
      btn.disabled=!v.avail;btn.textContent=v.avail?'Add to cart':'Sold out';if(v.img&&main)main.src=v.img}
    form.addEventListener('change',update);update();
    document.querySelectorAll('.thumbs button').forEach(function(b){b.addEventListener('click',function(){main.src=b.dataset.src})})}
  // checkout: live tax/shipping
  var co=document.getElementById('coform');
  if(co){var st=document.getElementById('state');function quote(){var r=co.querySelector('input[name=rate]:checked');fetch('/checkout/quote?state='+encodeURIComponent(st.value)+'&rate='+(r?r.value:'')).then(function(x){return x.json()}).then(function(j){document.getElementById('t-ship').textContent=j.ship_fmt;document.getElementById('t-tax').textContent=j.tax_fmt;document.getElementById('t-total').textContent=j.total_fmt;var p=document.getElementById('paybtn');if(!p.disabled)p.textContent='Pay '+j.total_fmt})}
    st.addEventListener('change',quote);co.addEventListener('change',function(e){if(e.target.name==='rate')quote()});if(st.value)quote();else quote();
    co.addEventListener('submit',function(){setTimeout(function(){var p=document.getElementById('paybtn');if(p&&document.getElementById('pay-box').dataset.provider==='test'){p.disabled=true;p.textContent='Processing...'}},0)})}
})();
