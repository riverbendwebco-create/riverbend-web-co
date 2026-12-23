(function(){
'use strict';
var S=window.SFP,B=S.base,$=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var CATS={'available-pig':'Available Pigs','upcoming-pig':'Upcoming Pigs','past-pig':'Past Pigs','show-result':'Show Results','farm-update':'Farm Updates','announcement':'Announcements'};
var D=null,E=[],byId={},page=document.body.getAttribute('data-page');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function h(t,a,c){var e=document.createElement(t);for(var k in (a||{})){if(k==='class')e.className=a[k];else if(k==='html')e.innerHTML=a[k];else e.setAttribute(k,a[k])}(c||[]).forEach(function(x){e.appendChild(typeof x==='string'?document.createTextNode(x):x)});return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast(m){var t=$('.toast')||document.body.appendChild(h('div',{class:'toast',role:'status'}));t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2600)}
function fmt(d){if(!d)return'';var x=new Date(d.length<=10?d+'T12:00:00':d);return x.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}
function permalink(e){return D.site.baseUrl.replace(/\/$/,'')+'/g/'+e.id+'/'}
function collLink(ids,coll){var u=D.site.baseUrl.replace(/\/$/,'')+(coll?'/c/'+coll+'/':'/gallery/');return u+'?items='+ids.join(',')}
function src(m,w){var ws=m.srcset||[720];var best=ws.filter(function(x){return x>=w})[0]||ws[ws.length-1];return B+'media/web/'+m.id+'-'+best+'.webp'}
function thumb(m){return m.type==='video'?B+m.poster:src(m,720)}
function main0(e){return e.media[0]}
function sortE(a,b){return (b.publishedAt||'').localeCompare(a.publishedAt||'')||(b.capturedAt||'').localeCompare(a.capturedAt||'')}
function caption(e,short){
  var c,d=(e.description||'').trim(),t=e.title;
  switch(e.category){
    case 'past-pig':c="A look back at some of the pigs raised by Seffrood's Show Pigs. Explore our past pigs, show results and latest updates on our official website.";break;
    case 'show-result':c=t+". Congratulations to everyone involved. See more show results from Seffrood's Show Pigs on our official website.";break;
    case 'upcoming-pig':c="Coming soon from Seffrood's Show Pigs: "+t+". "+d;break;
    case 'available-pig':c="Now available from Seffrood's Show Pigs: "+t+". "+d+" Message us for details.";break;
    case 'announcement':c=t+". "+d;break;
    default:c=t+". "+d+" More updates from Seffrood's Show Pigs on our official website."}
  c=c.replace(/\s+/g,' ').trim();
  return short?c:c+'\n\n'+permalink(e)+'\n\n#SeffroodsShowPigs #ShowPigs';
}
function multiCaption(list){
  var cats={};list.forEach(function(e){cats[e.category]=1});var k=Object.keys(cats);
  var ids=list.map(function(e){return e.id}),coll=list[0].collection,same=list.every(function(e){return e.collection===coll});
  var c=k.length===1&&k[0]==='past-pig'?"A look back at some of the pigs raised by Seffrood's Show Pigs. Explore our past pigs, show results and latest updates on our official website."
    :k.length===1&&k[0]==='show-result'?"Show results from Seffrood's Show Pigs. See the full collection on our official website."
    :"New from Seffrood's Show Pigs. See more on our official website.";
  return c+'\n\n'+collLink(ids,same?coll:'')+'\n\n#SeffroodsShowPigs #ShowPigs';
}
function fbUrl(u){return 'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(u)}
function copy(txt,msg){
  function fallback(){var t=h('textarea',{style:'position:fixed;opacity:0'});t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove()}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast(msg)},function(){fallback();toast(msg)})}else{fallback();toast(msg)}
}
function blobOf(url){return fetch(url).then(function(r){if(!r.ok)throw new Error('fetch');return r.blob()})}
function saveBlob(blob,name){var a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500)}
function brandedUrl(m,kind){
  if(kind==='video'&&m.brandedVideo)return B+m.brandedVideo;
  if(kind==='og')return B+'media/og/'+m.parent+'.jpg';
  return B+'media/branded/'+m.id+'-'+(kind==='portrait'?'portrait':'landscape')+'.jpg'}
function dlName(m,kind){return 'seffroods-show-pigs-'+m.id+'-'+kind+(kind==='video'?'.mp4':'.jpg')}
/* ---- zip (store only) ---- */
var crcT=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){var c=0xFFFFFFFF;for(var i=0;i<u8.length;i++)c=crcT[(c^u8[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){
  var parts=[],cd=[],off=0,enc=new TextEncoder();
  files.forEach(function(f){
    var name=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
    var lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,name.length,true);lh.setUint16(28,0,true);
    parts.push(lh.buffer,name,f.data);
    var ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
    cd.push(ch.buffer,name);off+=30+name.length+sz});
  var cdSize=0;cd.forEach(function(p){cdSize+=p.byteLength||p.length});
  var end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
  return new Blob(parts.concat(cd,[end.buffer]),{type:'application/zip'});
}
/* ---- dialogs ---- */
function dlg(id,title,html){
  var d=document.getElementById(id);if(d)d.remove();
  d=h('dialog',{id:id,'aria-labelledby':id+'T'});
  d.innerHTML='<div class="dlg-h"><h2 id="'+id+'T">'+esc(title)+'</h2><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="#fff" stroke-width="2.4"/></svg>Close</button></div><div class="dlg-b">'+html+'</div>';
  document.body.appendChild(d);
  $('.x',d).addEventListener('click',function(){d.close()});
  d.addEventListener('click',function(ev){if(ev.target===d)d.close()});
  d.addEventListener('close',function(){if(d._ret&&d._ret.focus)d._ret.focus()});
  d._ret=document.activeElement;
  return d;
}
function canShareFiles(){try{return !!(navigator.canShare&&navigator.share&&navigator.canShare({files:[new File([new Blob(['x'])],'a.jpg',{type:'image/jpeg'})]}))}catch(e){return false}}
/* ---- share panel (one or many) ---- */
function sharePanel(list){
  var multi=list.length>1,items=list.slice();
  var d=dlg('sharePanel','Prepare Facebook Post','<div class="panel"><div><h3>Preview</h3><div id="spPrev"></div><label class="muted" style="display:flex;gap:10px;align-items:center;margin-top:12px">Graphic format <select id="spFmt"><option value="landscape">Landscape 16:9</option><option value="portrait">Portrait 4:5</option>'+(items.some(function(e){return e.media[0].type==='video'&&e.media[0].brandedVideo})?'<option value="video">Branded video (MP4)</option>':'')+'</select></label></div><div><h3>Suggested caption</h3><label class="sr" for="spCap">Caption</label><textarea id="spCap" class="cap-ta"></textarea><div class="acts"><button class="btn btn-o" id="spCopy" type="button">Copy Caption</button><button class="btn btn-o" id="spLink" type="button">'+(multi?'Copy Collection Link':'Copy Link')+'</button></div><div class="acts"><button class="btn" id="spDl" type="button">'+(multi?'Download All (ZIP)':'Download Branded Media')+'</button><button class="btn btn-o" id="spShare" type="button" hidden>Share Media</button></div><div class="acts"><a class="btn btn-fb" id="spFb" target="_blank" rel="noopener">Continue to Facebook</a></div><p class="note" id="spNote"></p></div></div>');
  function link(){return multi?collLink(items.map(function(e){return e.id}),items.every(function(e){return e.collection===items[0].collection})?items[0].collection:''):permalink(items[0])}
  function cap(){return multi?multiCaption(items):caption(items[0])}
  function files(){var kind=$('#spFmt',d).value;return items.map(function(e){var m=main0(e);m.parent=e.id;return {m:m,kind:(kind==='video'&&m.type!=='video'?'landscape':kind),e:e}})}
  function drawPrev(){
    var k=$('#spFmt',d).value,box=$('#spPrev',d);box.innerHTML='';
    if(!multi){var m=main0(items[0]);m.parent=items[0].id;var img=h('img',{src:brandedUrl(m,k==='video'?'landscape':k).replace('.mp4','.jpg'),alt:'Branded preview of '+items[0].title,width:k==='portrait'?1080:1600,height:k==='portrait'?1350:900});box.appendChild(h('div',{class:'prev-box'},[img]));return}
    var ul=h('ul',{class:'prev-list'});
    items.forEach(function(e,i){var m=main0(e);m.parent=e.id;var kk=k==='video'?'landscape':k;
      var li=h('li',{},[h('img',{src:brandedUrl(m,kk),alt:e.title}),h('a',{class:'dl',href:brandedUrl(m,kk),download:dlName(m,kk)},['Download']),h('div',{class:'ctl'},[h('button',{type:'button','aria-label':'Move earlier'},['Up']),h('button',{type:'button','aria-label':'Move later'},['Down']),h('button',{type:'button','aria-label':'Remove'},['Remove'])])]);
      var b=$$('button',li);
      b[0].onclick=function(){if(i>0){items.splice(i-1,0,items.splice(i,1)[0]);refresh()}};
      b[1].onclick=function(){if(i<items.length-1){items.splice(i+1,0,items.splice(i,1)[0]);refresh()}};
      b[2].onclick=function(){if(items.length>1){items.splice(i,1);refresh()}else toast('Keep at least one item')};
      ul.appendChild(li)});
    box.appendChild(ul);
  }
  var edited=false;
  function refresh(){if(!edited)$('#spCap',d).value=cap();$('#spFb',d).href=fbUrl(link());drawPrev();if(window.SFP.onSel)window.SFP.onSel(items)}
  $('#spCap',d).addEventListener('input',function(){edited=true});
  $('#spFmt',d).addEventListener('change',drawPrev);
  $('#spCopy',d).onclick=function(){copy($('#spCap',d).value,'Caption copied')};
  $('#spLink',d).onclick=function(){copy(link(),'Link copied')};
  $('#spFb',d).addEventListener('click',function(){
    copy($('#spCap',d).value,'Caption copied. Paste it into your Facebook post.')});
  $('#spDl',d).onclick=function(){
    var fl=files(),btn=this;btn.disabled=true;
    Promise.all(fl.map(function(f){return blobOf(brandedUrl(f.m,f.kind)).then(function(b){return b.arrayBuffer().then(function(a){return {name:dlName(f.m,f.kind),data:new Uint8Array(a),blob:b}})})})).then(function(r){
      if(r.length===1)saveBlob(r[0].blob,r[0].name);else saveBlob(zip(r),'seffroods-show-pigs-media.zip');
      toast('Downloaded. Attach it to your Facebook post.')}).catch(function(){toast('Download failed. Try again.')}).then(function(){btn.disabled=false})};
  if(canShareFiles()){var sb=$('#spShare',d);sb.hidden=false;sb.onclick=function(){
    var fl=files();Promise.all(fl.map(function(f){return blobOf(brandedUrl(f.m,f.kind)).then(function(b){return new File([b],dlName(f.m,f.kind),{type:b.type||'image/jpeg'})})})).then(function(fs){
      var data={files:fs,text:$('#spCap',d).value};if(navigator.canShare(data))return navigator.share(data);toast('This device cannot share these files')}).catch(function(e){if(e&&e.name!=='AbortError')toast('Sharing was not completed')})}}
  $('#spNote',d).textContent='Facebook does not let a website fill in your post or attach files. Copy the caption, save the media, then continue to Facebook, paste the caption and add the saved '+(multi?'files':'file')+'. You confirm the final post.';
  refresh();d.showModal();return d;
}
/* ---- viewer ---- */
function viewer(list,i){
  var cur=i,d=dlg('viewer','','<div class="viewer"><div class="v-stage" id="vStage"><button class="v-nav v-prev" type="button" aria-label="Previous">&#8592;</button><div id="vMedia" style="display:contents"></div><button class="v-nav v-next" type="button" aria-label="Next">&#8594;</button></div><div class="v-side" id="vSide"></div></div>');
  $('#viewerT',d).textContent='Gallery viewer';
  function show(){
    var e=list[cur],m=main0(e),box=$('#vMedia',d);box.innerHTML='';
    if(m.type==='video'){var v=h('video',{controls:'',playsinline:'',preload:'metadata',poster:B+m.poster});v.appendChild(h('source',{src:B+m.file,type:'video/mp4'}));box.appendChild(v)}
    else box.appendChild(h('img',{src:src(m,1280),srcset:(m.srcset||[]).map(function(w){return B+'media/web/'+m.id+'-'+w+'.webp '+w+'w'}).join(','),sizes:'(max-width:900px) 96vw, 800px',alt:m.alt||e.title}));
    var side=$('#vSide',d);side.innerHTML='';
    side.appendChild(h('p',{class:'tagbar'},[CATS[e.category]||'Update']));
    side.appendChild(h('h2',{},[e.title]));
    if(e.description)side.appendChild(h('p',{},[e.description]));
    side.appendChild(h('p',{class:'meta'},['Published '+fmt(e.publishedAt)]));
    if(e.capturedLabel)side.appendChild(h('p',{class:'meta'},[e.capturedLabel+(e.historical?' (historical)':'')]));
    var a=h('a',{class:'btn btn-o',href:B+'g/'+e.id+'/'},['View Full Post']);side.appendChild(a);
    var sb=h('button',{class:'btn btn-fb',type:'button'},['Share on Facebook']);sb.onclick=function(){d.close();sharePanel([e])};side.appendChild(sb);
    var cb=h('button',{class:'btn btn-o',type:'button'},['Copy Link']);cb.onclick=function(){copy(permalink(e),'Link copied')};side.appendChild(cb);
    var db=h('button',{class:'btn btn-o',type:'button'},['Download Branded Media']);db.onclick=function(){m.parent=e.id;var k=m.type==='video'&&m.brandedVideo?'video':'landscape';blobOf(brandedUrl(m,k)).then(function(b){saveBlob(b,dlName(m,k))}).catch(function(){toast('Download failed')})};side.appendChild(db);
    side.appendChild(h('p',{class:'meta'},[(cur+1)+' of '+list.length]));
    $$('.v-nav',d).forEach(function(b){b.style.display=list.length>1?'':'none'});
    [1,-1].forEach(function(o){var n=list[(cur+o+list.length)%list.length];if(n&&main0(n).type!=='video')new Image().src=src(main0(n),1280)});
  }
  function go(o){cur=(cur+o+list.length)%list.length;show()}
  $('.v-prev',d).onclick=function(){go(-1)};$('.v-next',d).onclick=function(){go(1)};
  d.addEventListener('keydown',function(ev){if(ev.key==='ArrowRight')go(1);if(ev.key==='ArrowLeft')go(-1)});
  var sx=null,sy=null,st=$('#vStage',d);
  st.addEventListener('touchstart',function(ev){sx=ev.touches[0].clientX;sy=ev.touches[0].clientY},{passive:true});
  st.addEventListener('touchend',function(ev){if(sx===null)return;var dx=ev.changedTouches[0].clientX-sx,dy=ev.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1)},{passive:true});
  d.addEventListener('close',function(){var v=$('video',d);if(v)v.pause();history.replaceState(null,'',location.pathname+location.search)});
  show();d.showModal();
}
/* ---- cards / selection ---- */
var sel=[],selMode=false;
function card(e,list){
  var m=main0(e);
  var b=h('button',{class:'card',type:'button','data-id':e.id,'aria-pressed':'false'},[
    h('span',{class:'chk','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 12l5 5 11-11" stroke="#fff" stroke-width="3" fill="none"/></svg>'}),
    m.type==='video'?h('span',{class:'vid'},['Video']):document.createComment(''),
    h('span',{class:'ph'},[h('img',{src:thumb(m),alt:m.alt||e.title,loading:'lazy',width:m.w,height:m.h})]),
    h('span',{class:'cap'},[h('b',{},[e.title]),h('small',{},[e.capturedLabel||fmt(e.publishedAt)])])]);
  b.addEventListener('click',function(){
    if(selMode){toggle(e,b);return}
    var vis=list?list():[e];viewer(vis,Math.max(0,vis.indexOf(e)));
  });
  return b;
}
function toggle(e,b){var i=sel.indexOf(e);if(i>=0)sel.splice(i,1);else sel.push(e);b.setAttribute('aria-pressed',i<0?'true':'false');updateBar()}
function updateBar(){var c=$('#selCount');if(c)c.textContent=sel.length+(sel.length===1?' item selected':' items selected');var p=$('#selPrep');if(p)p.disabled=!sel.length;var cl=$('#selClear');if(cl)cl.disabled=!sel.length}
function ensureBar(getVisible){
  if($('.seltools'))return;
  var bar=h('div',{class:'seltools',role:'region','aria-label':'Selection'},[h('b',{id:'selCount',role:'status'},['0 items selected']),h('div',{class:'acts'},[
    h('button',{class:'btn btn-o',id:'selClear',type:'button'},['Clear Selection']),
    h('button',{class:'btn btn-o',id:'selAll',type:'button'},['Select All in Collection']),
    h('button',{class:'btn',id:'selPrep',type:'button'},['Prepare Facebook Post'])])]);
  document.body.appendChild(bar);
  $('#selClear').onclick=function(){sel=[];$$('.card').forEach(function(c){c.setAttribute('aria-pressed','false')});updateBar()};
  $('#selAll').onclick=function(){sel=getVisible().slice();$$('.card:not(.hide)').forEach(function(c){c.setAttribute('aria-pressed','true')});updateBar()};
  $('#selPrep').onclick=function(){if(sel.length)sharePanel(sel.slice())};
  updateBar();
}
function setSelMode(on,getVisible){
  selMode=on;document.body.classList.toggle('sel-on',on);var b=$('#selMode');if(b){b.setAttribute('aria-pressed',on);b.textContent=on?'Done Selecting':'Select Media'}
  if(on)ensureBar(getVisible);else{sel=[];$$('.card').forEach(function(c){c.setAttribute('aria-pressed','false')});updateBar()}
}
/* ---- pages ---- */
function params(){return new URLSearchParams(location.search)}
function visible(){return E.slice().sort(sortE)}
function initHeader(){
  var hd=$('#hdr'),nv=$('#nav'),mb=$('#menuBtn');
  function s(){hd.classList.toggle('solid',scrollY>30)}s();addEventListener('scroll',s,{passive:true});
  mb.onclick=function(){var o=nv.classList.toggle('open');mb.setAttribute('aria-expanded',o)};
  if(!reduce){
    var pars=$$('[data-par]'),tk=false;
    addEventListener('scroll',function(){if(tk)return;tk=true;requestAnimationFrame(function(){tk=false;var y=scrollY;if(y>innerHeight*1.2)return;pars.forEach(function(p){p.style.transform='translate3d(0,'+(y*parseFloat(p.getAttribute('data-par')))+'px,0)'})})},{passive:true});
    if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.12});$$('.band .h-lg,.res,.strip a').forEach(function(x){x.classList.add('rv');io.observe(x)})}
  }
}
function latest(){
  var box=$('#latestBox');if(!box)return;
  var pool=E.slice().sort(sortE),e=D.site.featuredId&&byId[D.site.featuredId]||pool[0];
  if(!e){box.innerHTML='<p class="muted">New posts will appear here.</p>';return}
  var m=main0(e),med=h('div',{class:'latest-media'});
  if(m.type==='video'){var v=h('video',{controls:'',playsinline:'',preload:'metadata',poster:B+m.poster});v.appendChild(h('source',{src:B+m.file,type:'video/mp4'}));med.appendChild(v)}
  else med.appendChild(h('img',{src:src(m,1280),alt:m.alt||e.title,width:m.w,height:m.h,loading:'lazy'}));
  var t=h('div',{},[h('p',{class:'tagbar'},[(e.historical?'Historical post, ':'')+(CATS[e.category]||'Update')]),h('h3',{style:'font-size:clamp(38px,5vw,64px);font-style:italic;line-height:.95'},[e.title]),
    h('p',{class:'meta'},['Published '+fmt(e.publishedAt)]),e.capturedLabel?h('p',{class:'meta'},[e.capturedLabel]):document.createComment(''),h('p',{},[e.description||'']),
    h('div',{class:'btns'},[h('a',{class:'btn',href:B+'g/'+e.id+'/'},['View Full Post']),h('a',{class:'btn btn-o',href:B+'gallery/'},['View Gallery']),(function(){var b=h('button',{class:'btn btn-fb',type:'button'},['Share on Facebook']);b.onclick=function(){sharePanel([e])};return b})()])]);
  box.innerHTML='';box.appendChild(med);box.appendChild(t);
}
function availability(){
  var av=E.filter(function(e){return e.category==='available-pig'&&e.status==='available'}),up=E.filter(function(e){return e.category==='upcoming-pig'});
  var sb=$('#pigsStatus');
  if(sb)sb.innerHTML=(av.length?'<strong>'+av.length+' available</strong>See the pigs below.':'<strong>Availability</strong>No pigs are listed as available right now. Contact us for upcoming availability.');
  var ab=$('#availBox');if(!ab)return;
  ab.innerHTML='';
  function sec(title,arr){ab.appendChild(h('h2',{class:'h-lg'},[title]));var g=h('div',{class:'grid'});arr.forEach(function(e){g.appendChild(card(e,function(){return arr}))});ab.appendChild(g)}
  if(av.length)sec('Available',av);
  if(up.length)sec('Upcoming',up);
  var sold=E.filter(function(e){return e.status==='sold'});
  if(!av.length&&!up.length){ab.appendChild(h('div',{class:'status-box'},[h('strong',{},['No pigs are listed as available right now']),'The farm confirms availability before anything is listed here. Contact us for upcoming availability.',h('p',{},[h('a',{class:'btn',href:B+'contact/'},['Ask About Availability'])])]))}
  if(sold.length)sec('Sold',sold);
}
function pastGrid(){
  var g=$('#pastGrid');if(!g)return;var arr=E.filter(function(e){return e.category==='past-pig'}).sort(sortE);
  arr.forEach(function(e){g.appendChild(card(e,function(){return arr}))});
}
function resultsStrip(){
  var s=$('#resultsStrip');if(!s)return;
  E.filter(function(e){return e.category==='show-result'}).sort(sortE).slice(0,4).forEach(function(e){s.appendChild(h('a',{href:B+'g/'+e.id+'/'},[h('img',{src:thumb(main0(e)),alt:main0(e).alt||e.title,loading:'lazy',width:main0(e).w,height:main0(e).h})]))});
}
function resultsPage(){
  var g=$('#resultsGrid');if(!g)return;
  E.filter(function(e){return e.category==='show-result'}).sort(sortE).forEach(function(e){
    var m=main0(e);var sb=h('button',{class:'btn btn-fb',type:'button'},['Share on Facebook']);sb.onclick=function(){sharePanel([e])};
    g.appendChild(h('article',{class:'res'},[h('img',{src:src(m,720),alt:m.alt||e.title,loading:'lazy',width:m.w,height:m.h}),h('div',{},[h('h3',{},[e.title]),h('p',{},[e.description]),e.capturedLabel?h('p',{class:'meta'},[e.capturedLabel]):document.createComment(''),h('div',{class:'btns'},[h('a',{class:'btn btn-o',href:B+'g/'+e.id+'/'},['View Full Post']),sb])])]))});
}
function galleryPage(){
  var grid=$('#grid');if(!grid)return;
  var cat=params().get('cat')||'all',year='',sort='new',only=(params().get('items')||'').split(',').filter(Boolean);
  var tabs=[['all','All Media']].concat(['available-pig','upcoming-pig','past-pig','show-result','farm-update'].map(function(k){return [k,CATS[k]]}),[['video','Videos']]);
  var f=$('#filters');
  tabs.forEach(function(t){var b=h('button',{type:'button',role:'tab','aria-selected':t[0]===cat?'true':'false','data-k':t[0]},[t[1]]);b.onclick=function(){cat=t[0];$$('button',f).forEach(function(x){x.setAttribute('aria-selected',x===b)});render()};f.appendChild(b)});
  var yrs={};E.forEach(function(e){var y=(e.capturedAt||e.publishedAt||'').slice(0,4);if(y)yrs[y]=1});
  Object.keys(yrs).sort().reverse().forEach(function(y){$('#yearSel').appendChild(h('option',{value:y},[y]))});
  $('#yearSel').onchange=function(){year=this.value;render()};$('#sortSel').onchange=function(){sort=this.value;render()};
  function list(){
    var a=only.length?only.map(function(id){return byId[id]}).filter(Boolean):E.filter(function(e){return cat==='all'||(cat==='video'?e.media.some(function(m){return m.type==='video'}):e.category===cat)});
    if(year)a=a.filter(function(e){return(e.capturedAt||e.publishedAt||'').slice(0,4)===year});
    if(!only.length)a=a.sort(sortE);if(sort==='old'&&!only.length)a.reverse();return a}
  function render(){
    var a=list(),keep=sel.slice();
    var old=$$('.card',grid),pos={};old.forEach(function(c){pos[c.getAttribute('data-id')]=c.getBoundingClientRect()});
    grid.innerHTML='';a.forEach(function(e){var c=card(e,list);if(sel.indexOf(e)>=0)c.setAttribute('aria-pressed','true');grid.appendChild(c)});
    $('#emptyMsg').hidden=a.length>0;
    if(!reduce)$$('.card',grid).forEach(function(c,i){c.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320,delay:Math.min(i,10)*25,fill:'backwards',easing:'ease-out'})});
    var u=new URL(location.href);if(cat==='all')u.searchParams.delete('cat');else u.searchParams.set('cat',cat);history.replaceState(null,'',u)}
  $('#selMode').onclick=function(){setSelMode(!selMode,list)};
  window.SFP.getVisible=list;render();
  if(only.length){$('#emptyMsg').insertAdjacentElement('beforebegin',h('p',{class:'note'},['Showing a shared selection. ',h('a',{href:B+'gallery/'},['View the full gallery'])]))}
}
function collectionPage(){
  var c=$('.coll');if(!c)return;var id=c.getAttribute('data-collection'),g=$('#collGrid'),only=(params().get('items')||'').split(',').filter(Boolean);
  var a=E.filter(function(e){return e.collection===id}).sort(sortE);if(only.length)a=only.map(function(i){return byId[i]}).filter(Boolean);
  a.forEach(function(e){g.appendChild(card(e,function(){return a}))});
  var bar=h('div',{class:'entry-acts'},[(function(){var b=h('button',{class:'btn btn-fb',type:'button'},['Share Collection']);b.onclick=function(){sharePanel(a.slice(0,12))};return b})(),(function(){var b=h('button',{class:'btn btn-o',type:'button'},['Copy Collection Link']);b.onclick=function(){copy(collLink(a.map(function(e){return e.id}),id),'Link copied')};return b})()]);
  g.insertAdjacentElement('beforebegin',bar);
}
function entryPage(){
  var s=$('.entry');if(!s)return;var e=byId[s.getAttribute('data-entry')];if(!e)return;
  var t=$('#entryTxt');
  t.appendChild(h('p',{class:'meta'},['Published '+fmt(e.publishedAt)+(e.capturedLabel?'. '+e.capturedLabel:'')+(e.historical?' (historical)':'')]));
  var m=main0(e);m.parent=e.id;
  var acts=h('div',{class:'entry-acts'});
  var sb=h('button',{class:'btn btn-fb',type:'button'},['Share on Facebook']);sb.onclick=function(){sharePanel([e])};
  var cb=h('button',{class:'btn btn-o',type:'button'},['Copy Link']);cb.onclick=function(){copy(permalink(e),'Link copied')};
  var db=h('button',{class:'btn btn-o',type:'button'},['Download Branded Media']);db.onclick=function(){var k=m.type==='video'&&m.brandedVideo?'video':'landscape';blobOf(brandedUrl(m,k)).then(function(b){saveBlob(b,dlName(m,k))})};
  acts.appendChild(sb);acts.appendChild(cb);acts.appendChild(db);acts.appendChild(h('a',{class:'btn btn-o',href:B+'gallery/'},['View Gallery']));t.appendChild(acts);
}
function contactForm(){
  var f=$('#inq');if(!f)return;
  f.addEventListener('submit',function(ev){ev.preventDefault();var ok=f.name.value.trim()&&f.contact.value.trim();$('#inqMsg').textContent=ok?'Thanks. This is a website demo, so nothing was sent yet.':'Please add your name and a phone or email.'});
}
initHeader();contactForm();
fetch(S.data).then(function(r){return r.json()}).then(function(d){
  D=d;E=d.entries.filter(function(e){return !e.hidden&&new Date(e.publishedAt)<=new Date(Date.now()+864e5)});E.forEach(function(e){byId[e.id]=e});
  latest();availability();pastGrid();resultsStrip();resultsPage();galleryPage();collectionPage();entryPage();
  window.SFP.ready=true;document.dispatchEvent(new Event('sfp-ready'));
}).catch(function(){var b=$('#latestBox');if(b)b.innerHTML='<p class="muted">Content could not be loaded. Refresh to try again.</p>'});
})();
