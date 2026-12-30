(function(){
'use strict';
var S=window.SFP,B=S.base,$=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var ICON={arrow:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',x:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>',check:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12l5 5 11-11" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',play:'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M8 5v14l11-7z"/></svg>',share:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 13v6h16v-6M12 4v11M7 9l5-5 5 5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',sel:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="8.500" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M8 12l3 3 5-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',dl:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',link:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/></svg>',copy:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" stroke-width="2.200" fill="none"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" stroke="currentColor" stroke-width="2.200" fill="none"/></svg>',fb:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M13.500 22v-8.200h2.800l.5-3.300h-3.300V8.400c0-.9.4-1.700 1.800-1.700h1.600V3.900c-.3 0-1.300-.2-2.400-.2-2.500 0-4.100 1.500-4.100 4.200v2.600H7.600v3.300h2.800V22z"/></svg>',stack:'<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" stroke="currentColor" stroke-width="2" fill="none"/></svg>'};
var CATS={'available-pig':'Available Pigs','upcoming-pig':'Upcoming Pigs','past-pig':'Past Pigs','show-result':'Show Results','farm-update':'Farm Updates','announcement':'Announcements'};
var D=null,E=[],byId={},page=document.body.getAttribute('data-page');
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches,wantMotion=false;try{wantMotion=localStorage.getItem('sfpMotion')==='1'||localStorage.getItem('rbTeam')==='1'||localStorage.getItem('rbMotion')==='1'}catch(x){}
var reduce=calm&&!wantMotion;
if(calm&&wantMotion)[].forEach.call(document.styleSheets,function(s){try{for(var i=s.cssRules.length-1;i>=0;i--){var r=s.cssRules[i];if(r.media&&/prefers-reduced-motion/.test(r.media.mediaText))s.deleteRule(i)}}catch(x){}});
function h(t,a,c){var e=document.createElement(t);for(var k in (a||{})){if(k==='class')e.className=a[k];else if(k==='html')e.innerHTML=a[k];else e.setAttribute(k,a[k])}(c||[]).forEach(function(x){e.appendChild(typeof x==='string'?document.createTextNode(x):x)});return e}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast(m){var t=$('.toast')||document.body.appendChild(h('div',{class:'toast',role:'status'}));t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2600)}
function fmt(d){if(!d)return'';var x=new Date(d.length<=10?d+'T12:00:00':d);return x.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}
function permalink(e){return D.site.baseUrl.replace(/\/$/,'')+'/g/'+e.id+'/'}
function collLink(ids,coll){var u=D.site.baseUrl.replace(/\/$/,'')+(coll?'/c/'+coll+'/':'/gallery/');return u+'?items='+ids.join(',')}
function src(m,w){var ws=m.srcset||[720];var best=ws.filter(function(x){return x>=w})[0]||ws[ws.length-1];return B+'media/web/'+m.id+'-'+best+'.webp'}
function big(m){return m.full?B+'media/web/'+m.id+'-full.webp':src(m,1280)}
function thumb(m){return m.type==='video'?B+m.poster:src(m,720)}
function main0(e){return e.media[0]}
function sortE(a,b){return (b.publishedAt||'').localeCompare(a.publishedAt||'')||(b.capturedAt||'').localeCompare(a.capturedAt||'')}
function caption(e,short){
  var c,d=(e.description||'').trim(),t=e.title;
  switch(e.category){
    case 'past-pig':c="A look back at Seffrood's Show Pigs in Browntown, Wisconsin. Explore more of our past pigs, show results and latest updates on our website.";break;
    case 'show-result':c=t+". Congratulations to everyone involved. See more show results from Seffrood's Show Pigs on our official website.";break;
    case 'upcoming-pig':c="Coming soon from Seffrood's Show Pigs: "+t+". "+d;break;
    case 'available-pig':c="Now available from Seffrood's Show Pigs: "+t+". "+d+" Message us for details.";break;
    case 'announcement':c=t+". "+d;break;
    default:c=t+". "+d+" More updates from Seffrood's Show Pigs on our official website."}
  c=c.replace(/\s+/g,' ').trim();
  return short?c:permalink(e)+'\n\n'+c+'\n\n#SeffroodsShowPigs #ShowPigs';
}
function multiCaption(list){
  var cats={};list.forEach(function(e){cats[e.category]=1});var k=Object.keys(cats);
  var ids=list.map(function(e){return e.id}),coll=list[0].collection,same=list.every(function(e){return e.collection===coll});
  var c=k.length===1&&k[0]==='past-pig'?"A look back at Seffrood's Show Pigs in Browntown, Wisconsin. Explore more of our past pigs, show results and latest updates on our website."
    :k.length===1&&k[0]==='show-result'?"Show results from Seffrood's Show Pigs. See the full collection on our official website."
    :"New from Seffrood's Show Pigs. See more on our official website.";
  return collLink(ids,same?coll:'')+'\n\n'+c+'\n\n#SeffroodsShowPigs #ShowPigs';
}
function hostOf(u){try{return new URL(u).host.toUpperCase()}catch(e){return ''}}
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
function mkDialog(id){var d=document.getElementById(id);if(d)d.remove();d=h('dialog',{id:id});document.body.appendChild(d);d._ret=document.activeElement;d.addEventListener('close',function(){if(d._ret&&d._ret.focus)try{d._ret.focus()}catch(e){}});return d}
function canShareFiles(){try{return !!(navigator.canShare&&navigator.share&&navigator.canShare({files:[new File([new Blob(['x'])],'a.jpg',{type:'image/jpeg'})]}))}catch(e){return false}}
function cap(cls,label,icon,attrs){var b=h(attrs&&attrs.href?'a':'button',attrs||{});if(!attrs||!attrs.href)b.type='button';b.className='cap '+cls;b.innerHTML='<span>'+label+'</span>'+(icon||'');return b}
/* ---- selection state ---- */
var sel=[],selMode=false;
function selOn(e){return sel.indexOf(e)>=0}
function syncSel(){
  $$('.tile').forEach(function(t){t.setAttribute('aria-pressed',selOn(byId[t.getAttribute('data-id')])?'true':'false')});
  var bar=ensureBar();var on=selMode||sel.length>0;bar.classList.toggle('on',on);document.body.classList.toggle('sel-on',on);
  $('#selCount').textContent=sel.length+(sel.length===1?' item selected':' items selected');
  ['selPrev','selClear','selPrep'].forEach(function(i){$('#'+i).disabled=!sel.length});
  var mb=$('#selMode');if(mb){mb.setAttribute('aria-pressed',selMode);$('span',mb).textContent=selMode?'Done Selecting':'Select Media'}
}
function toggleSel(e){var i=sel.indexOf(e);if(i>=0)sel.splice(i,1);else sel.push(e);syncSel()}
function ensureBar(){
  var bar=$('.seltools');if(bar)return bar;
  bar=h('div',{class:'seltools',role:'region','aria-label':'Selected media'},[h('b',{id:'selCount',role:'status'},['0 items selected']),h('button',{id:'selPrev',type:'button'},['Preview']),h('button',{id:'selClear',type:'button'},['Clear']),h('button',{id:'selPrep',class:'go',type:'button'},['Prepare Facebook Post'])]);
  document.body.appendChild(bar);
  $('#selPrev').onclick=function(){viewer(sel.slice(),0)};
  $('#selClear').onclick=function(){sel=[];syncSel()};
  $('#selPrep').onclick=function(){sharePanel(sel.slice())};
  return bar;
}
/* ---- share panel ---- */
function sharePanel(list){
  var multi=list.length>1,items=list.slice();
  var d=mkDialog('sharePanel');
  d.innerHTML='<div class="sp" role="document"><div class="sp-h"><h2 id="spT"><span class="cic" aria-hidden="true">'+ICON.stack+'</span><span id="spTT"></span></h2><button class="round" type="button" id="spX" aria-label="Close">'+ICON.x+'</button></div><div class="sp-b"><div><h3>Suggested caption</h3><label class="sr" for="spCap">Caption</label><textarea id="spCap" class="cap-ta"></textarea><h3 class="h3b">How the post will look</h3><div id="spPrev"></div><label class="fmt">Graphic format <select id="spFmt"><option value="landscape">Landscape 16:9</option><option value="portrait">Portrait 4:5</option>'+(items.some(function(e){return e.media[0].type==='video'&&e.media[0].brandedVideo})?'<option value="video">Branded video (MP4)</option>':'')+'</select></label></div><div><h3>Share</h3><div class="btn-col" id="spActs"></div><p class="note" id="spNote"></p><p class="note"><a id="spDbg" href="#" target="_blank" rel="noopener">Preview looks old? Refresh the Facebook copy of this link</a></p></div></div></div>';
  d.setAttribute('aria-labelledby','spT');
  $('#spX',d).onclick=function(){d.close()};d.addEventListener('click',function(ev){if(ev.target===d)d.close()});
  function link(){return multi?collLink(items.map(function(e){return e.id}),items.every(function(e){return e.collection===items[0].collection})?items[0].collection:''):permalink(items[0])}
  function mkcap(){return multi?multiCaption(items):caption(items[0])}
  function files(){var kind=$('#spFmt',d).value;return items.map(function(e){var m=main0(e);m.parent=e.id;return {m:m,kind:(kind==='video'&&m.type!=='video'?'landscape':kind),e:e}})}
  var edited=false;
  function drawPrev(){
    var k=$('#spFmt',d).value,box=$('#spPrev',d);box.innerHTML='';
    if(!multi){var m=main0(items[0]);m.parent=items[0].id;box.appendChild(h('div',{class:'prev1'},[h('img',{src:brandedUrl(m,'landscape').replace('landscape',k==='portrait'?'portrait':'landscape'),alt:'Branded preview of '+items[0].title}),h('div',{class:'fbmeta'},[h('small',{},[hostOf(permalink(items[0]))]),h('b',{},[items[0].title+" | Seffrood's Show Pigs"])])]));return}
    var ul=h('ul',{class:'thumbs'});
    items.forEach(function(e,i){var m=main0(e);m.parent=e.id;var kk=k==='portrait'?'portrait':'landscape';
      var li=h('li',{},[h('img',{src:brandedUrl(m,kk),alt:e.title}),h('button',{class:'rm',type:'button','aria-label':'Remove '+e.title,html:ICON.x}),h('span',{class:'mv'},[h('button',{type:'button','aria-label':'Move earlier'},['<']),h('button',{type:'button','aria-label':'Move later'},['>'])])]);
      $('.rm',li).onclick=function(){if(items.length>1){items.splice(i,1);refresh()}else toast('Keep at least one item')};
      var mv=$$('.mv button',li);
      mv[0].onclick=function(){if(i>0){items.splice(i-1,0,items.splice(i,1)[0]);refresh()}};
      mv[1].onclick=function(){if(i<items.length-1){items.splice(i+1,0,items.splice(i,1)[0]);refresh()}};
      ul.appendChild(li)});
    box.appendChild(ul);
  }
  function refresh(){
    $('#spTT',d).textContent=multi?items.length+(items.length===1?' item selected':' items selected'):'Prepare Facebook Post';
    if(!edited)$('#spCap',d).value=mkcap();drawPrev();
    var fb=$('#spFb',d);if(fb)fb.href=fbUrl(link());var dg=$('#spDbg',d);if(dg)dg.href='https://developers.facebook.com/tools/debug/?q='+encodeURIComponent(link());
  }
  var acts=$('#spActs',d);
  var bCopy=cap('cap-o','Copy Caption',ICON.copy);bCopy.onclick=function(){copy($('#spCap',d).value,'Caption copied')};acts.appendChild(bCopy);
  var bSave=cap('cap-o',multi?'Save Selected Media':'Save Media',ICON.dl);
  function dlOne(f){return blobOf(brandedUrl(f.m,f.kind)).then(function(b){saveBlob(b,dlName(f.m,f.kind));return new Promise(function(r){setTimeout(r,350)})})}
  bSave.onclick=function(){var fl=files();bSave.disabled=true;fl.reduce(function(p,f){return p.then(function(){return dlOne(f)})},Promise.resolve()).then(function(){toast('Saved. Attach the media to your Facebook post.')}).catch(function(){toast('Save failed. Try again.')}).then(function(){bSave.disabled=false})};
  acts.appendChild(bSave);
  if(multi){var bZip=cap('cap-o','Download All (ZIP)',ICON.stack);bZip.onclick=function(){bZip.disabled=true;Promise.all(files().map(function(f){return blobOf(brandedUrl(f.m,f.kind)).then(function(b){return b.arrayBuffer().then(function(a){return {name:dlName(f.m,f.kind),data:new Uint8Array(a)}})})})).then(function(r){saveBlob(zip(r),'seffroods-show-pigs-media.zip');toast('ZIP downloaded')}).catch(function(){toast('Download failed')}).then(function(){bZip.disabled=false})};acts.appendChild(bZip)}
  if(canShareFiles()){var bSh=cap('cap-o','Share Media',ICON.share);bSh.onclick=function(){
    Promise.all(files().map(function(f){return blobOf(brandedUrl(f.m,f.kind)).then(function(b){return new File([b],dlName(f.m,f.kind),{type:b.type||'image/jpeg'})})})).then(function(fs){var data={files:fs,text:$('#spCap',d).value};if(navigator.canShare(data))return navigator.share(data);toast('This device cannot share these files')}).catch(function(e){if(e&&e.name!=='AbortError')toast('Sharing was not completed')})};acts.appendChild(bSh)}
  var bLink=cap('cap-o',multi?'Copy Collection Link':'Copy Link',ICON.link);bLink.onclick=function(){copy(link(),'Link copied')};acts.appendChild(bLink);
  var bFb=cap('cap-p','Open Facebook',ICON.fb,{id:'spFb',href:'#',target:'_blank',rel:'noopener'});bFb.addEventListener('click',function(){copy($('#spCap',d).value,'Caption copied. Paste it into your Facebook post.')});acts.appendChild(bFb);
  $('#spCap',d).addEventListener('input',function(){edited=true});$('#spFmt',d).addEventListener('change',drawPrev);
  $('#spNote',d).textContent='Facebook does not let a website fill in your post or attach files. Copy the caption, save the media, then open Facebook, paste the caption and add the saved '+(multi?'files':'file')+'. Nothing is posted until you confirm it. Facebook shows the web address of the link under the picture; until the farm has its own domain that address reads riverbendwebco.com, so the caption starts with the full link.';
  refresh();d.showModal();return d;
}
/* ---- viewer ---- */
function viewer(list,i){
  if(!list.length)return;var cur=i,d=mkDialog('viewer');
  d.setAttribute('aria-label','Media viewer');
  d.innerHTML='<div class="v" id="vv"><div class="v-top"><div><p class="arch" id="vCat"></p><h2 id="vTitle"></h2><p id="vDesc"></p></div><button class="round" type="button" id="vX" aria-label="Close viewer">'+ICON.x+'</button></div><button class="round v-nav v-prev" type="button" aria-label="Previous">'+ICON.arrow+'</button><div class="v-media" id="vMedia"></div><button class="round v-nav v-next" type="button" aria-label="Next">'+ICON.arrow+'</button><div class="v-count" id="vCount"></div><div class="v-bar" role="toolbar" aria-label="Media actions"><button type="button" id="vShare" class="pri">'+ICON.share+'<span>Share</span></button><button type="button" id="vSel" aria-pressed="false">'+ICON.sel+'<span>Select</span></button><button type="button" id="vSave">'+ICON.dl+'<span>Save</span></button><button type="button" id="vLink">'+ICON.link+'<span>Copy Link</span></button></div></div>';
  function show(){
    var e=list[cur],m=main0(e),box=$('#vMedia',d);box.innerHTML='';m.parent=e.id;
    if(m.type==='video'){var v=h('video',{controls:'',playsinline:'',preload:'metadata',poster:B+m.poster});v.appendChild(h('source',{src:B+m.file,type:'video/mp4'}));box.appendChild(v)}
    else {var at={src:big(m),alt:m.alt||e.title,width:m.w,height:m.h};if(!m.full){at.srcset=(m.srcset||[]).map(function(w){return B+'media/web/'+m.id+'-'+w+'.webp '+w+'w'}).join(',');at.sizes='94vw'}box.appendChild(h('img',at))}
    $('#vCat',d).textContent=(e.historical?'Archival, ':'')+(CATS[e.category]||'Update');$('#vTitle',d).textContent=e.title;
    $('#vDesc',d).textContent=[e.description,'Published '+fmt(e.publishedAt),e.capturedLabel].filter(Boolean).join('  |  ');
    $('#vCount',d).textContent=(cur+1)+' of '+list.length;$('#vSel',d).setAttribute('aria-pressed',selOn(e));
    $$('.v-nav',d).forEach(function(b){b.style.display=list.length>1?'':'none'});
    [1,-1].forEach(function(o){var n=list[(cur+o+list.length)%list.length];if(n&&main0(n).type!=='video')new Image().src=big(main0(n))});
  }
  function go(o){cur=(cur+o+list.length)%list.length;show();d._cur=cur}
  d._cur=cur;$('#vX',d).onclick=function(){d.close()};$('.v-prev',d).onclick=function(){go(-1)};$('.v-next',d).onclick=function(){go(1)};
  $('#vShare',d).onclick=function(){var e=list[cur];d.close();sharePanel(sel.length>1&&selOn(e)?sel.slice():[e])};
  $('#vSel',d).onclick=function(){toggleSel(list[cur]);$('#vSel',d).setAttribute('aria-pressed',selOn(list[cur]));if(sel.length)toast(sel.length+(sel.length===1?' item selected':' items selected'))};
  $('#vSave',d).onclick=function(){var e=list[cur],m=main0(e);m.parent=e.id;var k=m.type==='video'&&m.brandedVideo?'video':'landscape';blobOf(brandedUrl(m,k)).then(function(b){saveBlob(b,dlName(m,k))}).catch(function(){toast('Save failed')})};
  $('#vLink',d).onclick=function(){copy(permalink(list[cur]),'Link copied')};
  d.addEventListener('keydown',function(ev){if(ev.key==='ArrowRight')go(1);if(ev.key==='ArrowLeft')go(-1)});
  var sx=null,sy=null,st=$('#vv',d);
  st.addEventListener('touchstart',function(ev){sx=ev.touches[0].clientX;sy=ev.touches[0].clientY},{passive:true});
  st.addEventListener('touchend',function(ev){if(sx===null)return;var dx=ev.changedTouches[0].clientX-sx,dy=ev.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1)},{passive:true});
  d.addEventListener('close',function(){var v=$('video',d);if(v)v.pause()});
  show();d.showModal();return d;
}
/* ---- tiles ---- */
function tile(e,list){
  var m=main0(e);
  var b=h('button',{class:'tile',type:'button','data-id':e.id,'aria-pressed':'false','aria-label':e.title+(e.capturedLabel?', '+e.capturedLabel:'')},[
    h('img',{src:thumb(m),alt:m.alt||e.title,loading:'lazy',width:m.w,height:m.h}),
    m.type==='video'?h('span',{class:'vid',html:ICON.play}):document.createComment(''),
    h('span',{class:'chk','aria-hidden':'true',html:ICON.check}),
    h('span',{class:'cap2'},[e.title,h('small',{},[e.capturedLabel||fmt(e.publishedAt)])])]);
  b.addEventListener('click',function(){if(selMode){toggleSel(e);return}var vis=list?list():[e];viewer(vis,Math.max(0,vis.indexOf(e)))});
  if(selOn(e))b.setAttribute('aria-pressed','true');
  return b;
}
var tio=null;
function revealTiles(root){
  var ts=$$('.tile:not(.in)',root);
  if(reduce||!('IntersectionObserver' in window)){ts.forEach(function(t){t.classList.add('in')});return}
  if(!tio)tio=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){var t=x.target;t.style.transitionDelay=(t._d||0)+'ms';t.classList.add('in');tio.unobserve(t)}})},{threshold:.08,rootMargin:'0px 0px -4% 0px'});
  ts.forEach(function(t,i){t._d=(i%6)*70;tio.observe(t)});
}
/* ---- pages ---- */
function params(){return new URLSearchParams(location.search)}
function initHeader(){
  var hd=$('#hdr'),nv=$('.pillnav'),mb=$('#menuBtn');
  function s(){hd.classList.toggle('solid',scrollY>30)}s();addEventListener('scroll',s,{passive:true});
  mb.onclick=function(){var o=nv.classList.toggle('open');mb.setAttribute('aria-expanded',o)};
  if(!reduce){
    var pars=$$('[data-par]'),tk=false;
    addEventListener('scroll',function(){if(tk)return;tk=true;requestAnimationFrame(function(){tk=false;var y=scrollY;if(y>innerHeight*1.3)return;pars.forEach(function(p){p.style.transform='translate3d(0,'+(y*parseFloat(p.getAttribute('data-par')))+'px,0)'})})},{passive:true});
  }
  if('IntersectionObserver' in window&&!reduce){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:0,rootMargin:'0px 0px -6% 0px'});$$('.rv,.latest-box').forEach(function(x){io.observe(x)})}else{$$('.rv,.latest-box').forEach(function(x){x.classList.add('in')})}
}
function latest(){
  var box=$('#latestBox');if(!box)return;
  var pool=E.slice().sort(sortE),e=D.site.featuredId&&byId[D.site.featuredId]||pool[0];
  if(!e){box.innerHTML='<p class="muted">New posts will appear here.</p>';return}
  var m=main0(e);m.parent=e.id;var med=h('div',{class:'latest-media'});
  if(m.type==='video'){var v=h('video',{controls:'',playsinline:'',preload:'metadata',poster:B+m.poster});v.appendChild(h('source',{src:B+m.file,type:'video/mp4'}));med.appendChild(v)}
  else med.appendChild(h('img',{src:src(m,1280),alt:m.alt||e.title,width:m.w,height:m.h,loading:'lazy'}));
  var sb=cap('cap-fb','Share to Facebook',ICON.fb);sb.onclick=function(){sharePanel([e])};
  var sv=cap('cap-o','Save Media',ICON.dl);sv.onclick=function(){var k=m.type==='video'&&m.brandedVideo?'video':'landscape';blobOf(brandedUrl(m,k)).then(function(b){saveBlob(b,dlName(m,k))}).catch(function(){toast('Save failed')})};
  var t=h('div',{class:'latest-txt'},[h('p',{class:'arch'},[(e.historical?'Archival, ':'')+(CATS[e.category]||'Update')]),h('h3',{},[e.title]),
    h('p',{class:'meta'},['Published '+fmt(e.publishedAt)]),e.capturedLabel?h('p',{class:'meta'},[e.capturedLabel+(e.historical?' (archival, not a current listing)':'')]):document.createComment(''),h('p',{},[e.description||'']),
    h('div',{class:'btns'},[cap('cap-p','View Gallery',ICON.arrow,{href:B+'gallery/'}),sb,sv])]);
  box.innerHTML='';box.appendChild(med);box.appendChild(t);
}
function availability(){
  var av=E.filter(function(e){return e.category==='available-pig'&&e.status==='available'}),up=E.filter(function(e){return e.category==='upcoming-pig'});
  var sb=$('#pigsStatus');
  if(sb)sb.innerHTML=(av.length?'<strong>'+av.length+' available</strong>See the pigs listed now.':'<strong>Availability</strong>No pigs are listed as available right now. Contact us for upcoming availability.');
  var ab=$('#availBox');if(!ab)return;ab.innerHTML='';
  function sec(title,arr){ab.appendChild(h('h2',{class:'h-lg'},[title]));var g=h('div',{class:'masonry'});arr.forEach(function(e){g.appendChild(tile(e,function(){return arr}))});ab.appendChild(g);revealTiles(g)}
  if(av.length)sec('Available',av);if(up.length)sec('Upcoming',up);
  if(!av.length&&!up.length)ab.appendChild(h('div',{class:'status-box'},[h('strong',{},['No pigs are listed as available right now']),'The farm confirms availability before anything is listed here. Call John Seffrood at (608) 482-0912 for upcoming availability.',h('p',{},[cap('cap-p','Call Now',ICON.arrow,{href:'tel:+16084820912'})])]));
  var sold=E.filter(function(e){return e.status==='sold'});if(sold.length)sec('Sold',sold);
}
function pastGrid(){var g=$('#pastGrid');if(!g)return;var arr=E.filter(function(e){return e.category==='past-pig'}).sort(sortE);arr.forEach(function(e){g.appendChild(tile(e,function(){return arr}))});revealTiles(g)}
function showcase(){
  var tr=$('#showTrack');if(!tr)return;
  var arr=E.filter(function(e){return e.category==='show-result'}).sort(sortE);
  if(page==='Home'&&!reduce&&arr.length>2&&CSS.supports('transform-style','preserve-3d')){spiral(arr);return}
  arr.forEach(function(e){var m=main0(e);
    var it=h('button',{class:'sh-item',type:'button','aria-label':e.title},[h('div',{class:'sh-frame'},[h('img',{src:src(m,720),alt:m.alt||e.title,loading:'lazy',width:m.w,height:m.h})]),h('figcaption',{},[e.title,h('small',{},[e.capturedLabel||''])])]);
    it.onclick=function(){viewer(arr,arr.indexOf(e))};tr.appendChild(it)});
  var dots=$('#showDots'),its=$$('.sh-item',tr);its.forEach(function(){dots.appendChild(h('i'))});
  var cur=0,playing=!reduce,hold=false,timer=null,vis=true;
  function upd(){var c=tr.scrollLeft+tr.clientWidth/2,best=0,bd=1e9;its.forEach(function(x,i){var d=Math.abs(x.offsetLeft+x.offsetWidth/2-c);if(d<bd){bd=d;best=i}});cur=best;its.forEach(function(x,i){x.classList.toggle('cur',i===best)});$$('i',dots).forEach(function(x,i){x.classList.toggle('on',i===best)})}
  tr.addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});upd();
  function go(i){var n=its.length;if(!n)return;i=(i+n)%n;var x=its[i];tr.scrollTo({left:x.offsetLeft-(tr.clientWidth-x.offsetWidth)/2,behavior:reduce?'auto':'smooth'})}
  function step(o){go(cur+o)}
  function tick(){if(playing&&!hold&&vis&&!document.hidden)go(cur+1)}
  function run(){clearInterval(timer);timer=setInterval(tick,3600)}
  var pp=h('button',{class:'sh-pp',type:'button','aria-label':'Pause slideshow'});
  function ppUi(){pp.innerHTML=playing?'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 5v14M17 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.500v15l12-7.500z" fill="currentColor"/></svg>';pp.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  pp.onclick=function(){playing=!playing;ppUi()};ppUi();dots.parentNode.appendChild(pp);
  $('.sh-prev').onclick=function(){step(-1);hold=true;setTimeout(function(){hold=false},6000)};$('.sh-next').onclick=function(){step(1);hold=true;setTimeout(function(){hold=false},6000)};
  var box=tr.parentNode;['mouseenter','focusin'].forEach(function(ev){box.addEventListener(ev,function(){hold=true})});['mouseleave','focusout'].forEach(function(ev){box.addEventListener(ev,function(){hold=false})});
  ['touchstart','pointerdown'].forEach(function(ev){tr.addEventListener(ev,function(){hold=true;clearTimeout(run.t);run.t=setTimeout(function(){hold=false},6000)},{passive:true})});
  tr.addEventListener('keydown',function(ev){if(ev.key==='ArrowRight'){step(1);ev.preventDefault()}if(ev.key==='ArrowLeft'){step(-1);ev.preventDefault()}});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting}).observe(tr);
  run();
}
/* ---- the championship spiral: the real photos hang on a rising spiral rail, the scroll turns it. Plain page elements moved in 3D, so the photos stay sharp,
   every one is a real button, and it needs no graphics chip. All positions come from the scroll alone, so it runs backwards the same way ---- */
function spiral(arr){
  var sec=$('#legacy'),n=arr.length,wrap=$('.legacy-in',sec),A=50*Math.PI/180,W=0,H=0,D=1,R=0,ch=0,pitch=0,cx=0,cy=0,tall=false,P=1500,cur=-1,pos=0,vel=0,tgt=0,raf=0,last=0,vis=false,busy=false,moving=false;
  sec.classList.add('hx-on');sec.style.setProperty('--n',n);wrap.innerHTML='';
  var pin=h('div',{class:'hx-pin'}),cv=h('canvas',{class:'hx-rail','aria-hidden':'true'}),st=h('div',{class:'hx-stage',role:'group','aria-label':'Championship photos'}),g=cv.getContext('2d');
  var txt=h('div',{class:'hx-txt'},[h('h2',{class:'h-xl',html:'The Show Ring <em>Legacy</em>'}),h('div',{class:'hx-cap','aria-live':'polite'},[h('span',{class:'hx-rib','aria-hidden':'true'}),h('h3',{}),h('p',{class:'hx-d'}),h('p',{class:'hx-w'})])]);
  var ctl=h('div',{class:'hx-ctl'},[h('button',{class:'hx-b hx-p',type:'button','aria-label':'Previous championship',html:ICON.arrow}),h('div',{class:'hx-dots'}),h('button',{class:'hx-b',type:'button','aria-label':'Next championship',html:ICON.arrow}),h('a',{class:'hx-all',href:B+'results/'},['See all results'])]);
  pin.appendChild(h('div',{class:'hx-hall','aria-hidden':'true'}));pin.appendChild(cv);pin.appendChild(st);pin.appendChild(txt);pin.appendChild(ctl);wrap.appendChild(pin);
  var cards=arr.map(function(e,i){var m=main0(e),b=h('button',{class:'hx-card',type:'button','aria-label':e.title+(e.capturedLabel?', '+e.capturedLabel:'')},[h('img',{src:src(m,720),alt:m.alt||e.title,width:m.w,height:m.h,loading:'lazy',decoding:'async'}),h('i',{class:'hx-sh'})]);
    b.onclick=function(){if(moving)return;if(Math.abs(i-pos)<.45)enlarge(i);else to(i)};b.addEventListener('focus',function(){if(b.matches(':focus-visible')&&Math.abs(i-tgt)>.4)to(i)});st.appendChild(b);return{el:b,m:m,sharp:false,asp:m.w/m.h}});
  var dots=arr.map(function(e,i){var d=h('button',{type:'button','aria-label':'Go to '+e.title});d.onclick=function(){to(i)};$('.hx-dots',ctl).appendChild(d);return d});
  $('.hx-p',ctl).onclick=function(){to(Math.max(0,Math.round(tgt)-1))};$$('.hx-b',ctl)[1].onclick=function(){to(Math.min(n-1,Math.round(tgt)+1))};
  st.addEventListener('keydown',function(ev){if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();var k=Math.max(0,Math.min(n-1,Math.round(tgt)+(ev.key==='ArrowRight'?1:-1)));to(k);cards[k].el.focus({preventScroll:true})}});
  function span(){return Math.max(1,sec.offsetHeight-H)}
  /* the turn slows down at each photo, so it rests in front of the visitor instead of sliding past */
  function rest(q){var i=Math.floor(q),f=q-i,u=Math.max(0,Math.min(1,(f-.16)/.68));return i+u*u*(3-2*u)}
  function to(i){var y=scrollY+sec.getBoundingClientRect().top+span()*i/(n-1);scrollTo({top:y,behavior:'smooth'})}
  function build(){var r=pin.getBoundingClientRect();W=r.width;H=r.height;if(!W)return;tall=W<900||W/H<1.05;D=Math.min(devicePixelRatio||1,1.75);cv.width=Math.round(W*D);cv.height=Math.round(H*D);
    ch=tall?Math.min(H*.38,W*.70):Math.min(H*.56,W*.36);R=tall?W*.66:Math.min(W*.40,680);pitch=ch*(tall?.40:.42);P=tall?1100:1500;cx=tall?W/2:W*.655;cy=tall?H*.452:H*.505;
    cards.forEach(function(c){var w=Math.min(ch*c.asp,tall?W*.84:W*.47),hh=w/c.asp;c.w=w;c.h=hh;c.el.style.width=w.toFixed(1)+'px';c.el.style.height=hh.toFixed(1)+'px';c.el.style.margin=(-hh/2).toFixed(1)+'px 0 0 '+(-w/2).toFixed(1)+'px'});
    st.style.perspective=P+'px';st.style.perspectiveOrigin=cx+'px '+cy+'px';st.style.setProperty('--cx',cx+'px');st.style.setProperty('--cy',cy+'px');wake()}
  function read(){var r=sec.getBoundingClientRect();tgt=Math.max(0,Math.min(n-1,-r.top/span()*(n-1)))}
  function wake(){if(!raf&&vis){last=0;raf=requestAnimationFrame(loop)}}
  function loop(now){raf=0;var dt=last?Math.min(.05,(now-last)/1000):.016;last=now;read();var t=rest(tgt);if(Math.abs(t-pos)>2.5){pos=t;vel=0}
    var w=15,x=pos-t,q=(vel+w*x)*dt,e=Math.exp(-w*dt);vel=(vel-w*q)*e;pos=t+(x+q)*e;moving=Math.abs(vel)>.9;if(Math.abs(pos-t)<.0006&&Math.abs(vel)<.004){pos=t;vel=0;draw();return}draw();raf=requestAnimationFrame(loop)}
  function draw(){var i,k=Math.round(pos);
    cards.forEach(function(c,i){var d=i-pos,a=d*A,s=c.el.style;if(Math.abs(d)>3.6){if(c.on!==false){c.on=false;s.visibility='hidden'}return}c.on=true;s.visibility='visible';
      var near=Math.max(0,1-Math.abs(d)),up=near*near*(3-2*near),z=R*Math.cos(a)-R,rot=Math.max(-72,Math.min(72,a*57.3*.8));s.transform='translate3d('+(R*Math.sin(a)).toFixed(1)+'px,'+(d*pitch).toFixed(1)+'px,'+(z+up*70).toFixed(1)+'px) rotateY('+rot.toFixed(2)+'deg)';
      s.zIndex=1000+Math.round(z);s.opacity=Math.max(0,Math.min(1,(3.6-Math.abs(d))/.8)).toFixed(3);c.el.lastChild.style.opacity=Math.min(.86,(1-up)*.34+(1-Math.cos(a))*.42).toFixed(3);c.el.classList.toggle('far',!tall&&Math.abs(d)>1.5);
      if(Math.abs(d)<1.3&&!c.sharp){c.sharp=true;var im=new Image();im.onload=function(){c.el.firstChild.src=im.src};im.src=big(c.m)}});
    rail();
    if(k!==cur){cur=k;var e=arr[k],cap=$('.hx-cap',txt);cap.classList.remove('in');void cap.offsetWidth;$('h3',cap).textContent=e.title;$('.hx-d',cap).textContent=e.description;$('.hx-w',cap).textContent=e.capturedLabel||'';cap.classList.add('in');dots.forEach(function(d,i){d.setAttribute('aria-current',i===k?'true':'false')});cards.forEach(function(c,i){c.el.classList.toggle('cur',i===k);c.el.tabIndex=Math.abs(i-k)<2?0:-1})}}
  /* two steel tubes and a pink light run under the photos, one long spiral, dimmer the further back it goes */
  function rail(){g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.lineCap='round';var N=tall?150:210,sp=7.2,q=[],i,off=ch*.56;for(i=0;i<=N;i++){var d=-sp/2+sp*i/N,a=d*A,z=R*Math.cos(a)-R,s=P/(P-z);q.push([cx+R*1.02*Math.sin(a)*s,cy+(d*pitch+off)*s,s,Math.cos(a),1-Math.pow(Math.abs(d)/(sp/2),4)])}
    var o=[];for(i=0;i<N;i++)o.push(i);[0,1].forEach(function(front){var L=o.filter(function(i){return (q[i][3]>0)==!!front});
      function lay(dy,w,col){L.forEach(function(i){var a=q[i],b=q[i+1],li=.10+.55*Math.pow(Math.max(0,(a[3]+1)/2),1.6);if(a[1]<-60||a[1]>H+60)return;g.globalAlpha=a[4];g.strokeStyle=col(li);g.lineWidth=Math.max(.6,w*a[2]);g.beginPath();g.moveTo(a[0],a[1]+dy*a[2]);g.lineTo(b[0],b[1]+dy*b[2]);g.stroke()})}
      function gr(k,m){return function(li){var v=Math.round(k+li*m);return'rgb('+v+','+v+','+(v+6)+')'}}
      lay(20,16,function(li){return'rgba(255,31,142,'+(li*.10).toFixed(3)+')'});lay(20,3,function(li){return'rgb('+Math.round(120+li*200)+','+Math.round(20+li*90)+','+Math.round(70+li*150)+')'});lay(11,5,gr(26,70));lay(0,9,gr(28,70));lay(-1.6,4,gr(70,230))});g.globalAlpha=1}
  /* a photo grows from its place on the spiral into the full viewer, and goes back to the place of the photo that was last looked at */
  function fly(a,b,url,done){var f=h('div',{class:'hx-fly'},[h('img',{src:url,alt:''})]);(document.querySelector('dialog[open]')||document.body).appendChild(f);function bx(r){return{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'}}var an=f.animate([bx(a),bx(b)],{duration:520,easing:'cubic-bezier(.22,.8,.2,1)',fill:'both'}),end=false;function fin(){if(end)return;end=true;done();f.remove()}an.onfinish=fin;setTimeout(fin,800)}
  function enlarge(i){if(busy)return;busy=true;var y=scrollY,c=cards[i],a=c.el.getBoundingClientRect(),d=viewer(arr,i);d.classList.add('hx-v');var im=$('#vMedia img',d);
    (im.decode?im.decode().catch(function(){}):Promise.resolve()).then(function(){var b=im.getBoundingClientRect();im.style.visibility='hidden';c.el.classList.add('away');fly(a,b,im.src,function(){im.style.visibility='';busy=false})});
    var lastR=null,lastS='';function keep(){var x=$('#vMedia img',d);if(x){lastR=x.getBoundingClientRect();lastS=x.src}}['pointerdown','keydown','touchstart'].forEach(function(t){d.addEventListener(t,keep,true)});d.addEventListener('cancel',keep);
    d.addEventListener('close',function(){var j=d._cur;c.el.classList.remove('away');if(j!==i){scrollTo({top:scrollY+sec.getBoundingClientRect().top+span()*j/(n-1),behavior:'instant'});read();pos=rest(tgt);vel=0;draw()}else scrollTo({top:y,behavior:'instant'});
      var t=cards[j].el;if(lastR&&lastR.width&&!document.querySelector('dialog[open]')){t.classList.add('away');fly(lastR,t.getBoundingClientRect(),lastS,function(){t.classList.remove('away')})}try{t.focus({preventScroll:true})}catch(x){}})}
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[es.length-1].isIntersecting;if(vis)wake()},{rootMargin:'15% 0px'}).observe(sec);else vis=true;
  addEventListener('scroll',wake,{passive:true});var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){var r=pin.getBoundingClientRect();if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>70)build()},120)});build();read();pos=rest(tgt);draw();
}
function resultsPage(){
  var g=$('#resultsGrid');if(!g)return;var arr=E.filter(function(e){return e.category==='show-result'}).sort(sortE);
  arr.forEach(function(e){g.appendChild(tile(e,function(){return arr}))});revealTiles(g);
}
function galleryPage(){
  var grid=$('#grid');if(!grid)return;
  var cat=params().get('cat')||'all',year='',sort='new',q='',only=(params().get('items')||'').split(',').filter(Boolean);
  var TI={all:'<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>',available:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 12V4h8l10 10-8 8z" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="7.500" cy="8.500" r="1.500" fill="currentColor"/></svg>',past:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 12a9 9 0 1 0 3-6.700M3 4v5h5M12 7v5l3 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',results:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" stroke="currentColor" stroke-width="2" fill="none"/></svg>',videos:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 5v14l12-7z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>'};
  var tabs=[['all','All',TI.all],['available-pig','Available Pigs',TI.available],['past-pig','Past Pigs',TI.past],['show-result','Show Results',TI.results],['video','Videos',TI.videos]];
  var f=$('#filters');
  tabs.forEach(function(t){var b=h('button',{type:'button',role:'tab',class:'fchip','aria-selected':t[0]===cat?'true':'false'},[]);b.innerHTML=t[2]+'<span>'+t[1]+'</span>';b.onclick=function(){cat=t[0];only=[];$$('.fchip',f).forEach(function(x){x.setAttribute('aria-selected',x===b)});render()};f.appendChild(b)});
  var yrs={};E.forEach(function(e){var y=(e.capturedAt||e.publishedAt||'').slice(0,4);if(y)yrs[y]=1});
  Object.keys(yrs).sort().reverse().forEach(function(y){$('#yearSel').appendChild(h('option',{value:y},[y]))});
  $('#yearSel').onchange=function(){year=this.value;render()};$('#sortSel').onchange=function(){sort=this.value;render()};
  $('#q').addEventListener('input',function(){q=this.value.trim().toLowerCase();render()});
  $('#vGrid').onclick=function(){grid.classList.remove('list');this.setAttribute('aria-pressed',true);$('#vList').setAttribute('aria-pressed',false)};
  $('#vList').onclick=function(){grid.classList.add('list');this.setAttribute('aria-pressed',true);$('#vGrid').setAttribute('aria-pressed',false)};
  function list(){
    var a=only.length?only.map(function(id){return byId[id]}).filter(Boolean):E.filter(function(e){return cat==='all'||(cat==='video'?e.media.some(function(m){return m.type==='video'}):e.category===cat)});
    if(year)a=a.filter(function(e){return(e.capturedAt||e.publishedAt||'').slice(0,4)===year});
    if(q)a=a.filter(function(e){return(e.title+' '+(e.description||'')+' '+(CATS[e.category]||'')+' '+(e.capturedLabel||'')).toLowerCase().indexOf(q)>=0});
    if(!only.length)a=a.sort(sortE);if(sort==='old'&&!only.length)a.reverse();return a}
  function render(){
    var a=list();grid.style.opacity=0;
    setTimeout(function(){grid.innerHTML='';a.forEach(function(e){grid.appendChild(tile(e,list))});$('#emptyMsg').hidden=a.length>0;grid.style.transition='opacity .35s';grid.style.opacity=1;revealTiles(grid);
      var u=new URL(location.href);if(cat==='all')u.searchParams.delete('cat');else u.searchParams.set('cat',cat);history.replaceState(null,'',u)},reduce?0:160)}
  $('#selMode').onclick=function(){selMode=!selMode;syncSel()};
  window.SFP.getVisible=list;render();
  if(only.length)grid.insertAdjacentElement('beforebegin',h('p',{class:'note'},['Showing a shared selection. ',h('a',{href:B+'gallery/'},['View the full gallery'])]));
}
function collectionPage(){
  var c=$('.coll');if(!c)return;var id=c.getAttribute('data-collection'),g=$('#collGrid'),only=(params().get('items')||'').split(',').filter(Boolean);
  g.className='masonry';var a=E.filter(function(e){return e.collection===id}).sort(sortE);if(only.length)a=only.map(function(i){return byId[i]}).filter(Boolean);
  a.forEach(function(e){g.appendChild(tile(e,function(){return a}))});revealTiles(g);
  var bar=h('div',{class:'entry-acts'},[(function(){var b=cap('cap-fb','Share Collection',ICON.fb);b.onclick=function(){sharePanel(a.slice(0,12))};return b})(),(function(){var b=cap('cap-o','Copy Collection Link',ICON.link);b.onclick=function(){copy(collLink(a.map(function(e){return e.id}),id),'Link copied')};return b})()]);
  g.insertAdjacentElement('beforebegin',bar);
}
function entryPage(){
  var s=$('.entry');if(!s)return;var e=byId[s.getAttribute('data-entry')];if(!e)return;
  var t=$('#entryTxt');t.appendChild(h('p',{class:'meta'},['Published '+fmt(e.publishedAt)+(e.capturedLabel?'. '+e.capturedLabel:'')+(e.historical?' (archival)':'')]));
  var m=main0(e);m.parent=e.id;var acts=h('div',{class:'entry-acts'});
  var sb=cap('cap-fb','Share on Facebook',ICON.fb);sb.onclick=function(){sharePanel([e])};
  var cb=cap('cap-o','Copy Link',ICON.link);cb.onclick=function(){copy(permalink(e),'Link copied')};
  var db=cap('cap-o','Save Media',ICON.dl);db.onclick=function(){var k=m.type==='video'&&m.brandedVideo?'video':'landscape';blobOf(brandedUrl(m,k)).then(function(b){saveBlob(b,dlName(m,k))})};
  acts.appendChild(sb);acts.appendChild(cb);acts.appendChild(db);acts.appendChild(cap('cap-o','View Gallery',ICON.arrow,{href:B+'gallery/'}));t.appendChild(acts);
}
/* Entrance hero. Every device gets it: live 3D when the graphics chip can run it smoothly, otherwise the same scene
   pre-drawn as frames (img/hero, rendered from hero3d.js). The still hero is only for when neither can load. */
function framesHero(old){
  var cv=old.cloneNode(false);cv.removeAttribute('style');old.parentNode.replaceChild(cv,old);
  var g=cv.getContext('2d'),NI=72,NS=40,END=3.6,im={},t=0,S=0,run=false,last=0,stall=0,sk=innerWidth/innerHeight<.9?'t':'w';
  function url(k){return B+'img/hero/'+sk+'-'+k[0]+('00'+k.slice(1)).slice(-3)+'.webp'+(SFP.data.indexOf('?')>0?'?'+SFP.data.split('?')[1]:'')}
  function get(k){return im[k]||(im[k]=new Promise(function(ok,no){var i=new Image();i.onload=function(){im[k].img=i;ok(i)};i.onerror=function(){im[k].bad=true;no(new Error('frame'))};i.src=url(k)}))}
  function has(k){return im[k]&&im[k].img}
  function near(p,i){for(;i>=0;i--)if(has(p+i))return has(p+i);return null}
  function put(i,al){if(!i)return;var W=cv.width,H=cv.height,s=Math.max(W/i.width,H/i.height),w=i.width*s,h=i.height*s;g.globalAlpha=al;g.drawImage(i,(W-w)/2,(H-h)/2,w,h);g.globalAlpha=1}
  function draw(){var d=Math.min(devicePixelRatio||1,2),W=Math.round((cv.clientWidth||innerWidth)*d),H=Math.round((cv.clientHeight||innerHeight)*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}g.imageSmoothingQuality='high';
    var sc=S>.002&&t>=END,p=sc?'s':'i',f=sc?S*NS:Math.min(NI,t/END*NI),i=Math.floor(f),r=f-i;
    if(reduce){g.fillStyle='#040305';g.fillRect(0,0,W,H);put(has('i'+NI),Math.min(1,t/1.6));return}
    put(near(p,i)||near('i',NI),1);if(r>.02&&has(p+(i+1)))put(has(p+(i+1)),r)}
  function loop(now){if(!run)return;requestAnimationFrame(loop);var dt=last?Math.min(.05,(now-last)/1000):0;last=now;
    if(t<END+1){var nx=Math.min(NI,Math.floor(t/END*NI)+1);if(reduce||has('i'+nx)||im['i'+nx]&&im['i'+nx].bad||stall>4){t+=dt*(S>.01&&t<END?5:1);}else stall+=dt}draw()}
  var first=reduce?[NI]:[0,1,2,3,4,5,6,7,8,9,10,NI];
  return Promise.all(first.map(function(i){return get('i'+i)})).then(function(){
    if(!reduce){var q=[],n;for(n=11;n<NI;n++)q.push('i'+n);for(n=0;n<=NS;n++)q.push('s'+n);var go=function(){var k=q.shift();if(k)get(k).then(go,go)};for(n=0;n<6;n++)go()}
    draw();return{mode:'frames',get t(){return t},play:function(){if(run)return;run=true;last=0;requestAnimationFrame(loop)},pause:function(){run=false},setScroll:function(s){S=s;if(!run)draw()}}})
}
function initCine(){
  var c=$('#cine');if(!c)return;var cv=$('#cineCanvas'),cp=$('#cineCopy'),fd=$('#cineFade'),root=document.documentElement,gl=false,q=location.search;
  if(/[?&]hero=static/.test(q))return;
  try{var tc=document.createElement('canvas'),x3=tc.getContext('webgl2')||tc.getContext('webgl');if(x3){gl=true;
    var di=x3.getExtension('WEBGL_debug_renderer_info'),nm=di?String(x3.getParameter(di.UNMASKED_RENDERER_WEBGL)):'';if(/swiftshader|llvmpipe|softpipe|basic render|software/i.test(nm))gl=false;
    var lc=x3.getExtension('WEBGL_lose_context');if(lc)lc.loseContext()}}catch(x){gl=false}
  if(/[?&]hero=3d/.test(q))gl=true;if(/[?&]hero=frames/.test(q))gl=false;
  if(reduce)root.classList.add('cine-still');root.classList.add('cine-on');
  var api=null,ready=0;
  function sm(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
  function upd(){var r=c.getBoundingClientRect(),tot=Math.max(1,c.offsetHeight-innerHeight),s=reduce?0:Math.min(1,Math.max(0,-r.top/tot));if(api)api.setScroll(s);
    cp.style.setProperty('--c',ready*(1-sm(.02,.3,s)));cp.style.setProperty('--y',(s*-60)+'px');fd.style.opacity=sm(.84,1,s);root.classList.toggle('cine-top',r.top>-innerHeight*.5)}
  function copyOn(){if(ready)return;ready=1;cp.classList.add('on');upd()}
  function frames(){return framesHero($('#cineCanvas'))}
  function live(){return new Promise(function(ok,no){var late=false,tm=setTimeout(function(){late=true;no(new Error('slow'))},9000);
    import(B+'hero3d.js?'+(S.data.split('?')[1]||'')).then(function(m){if(late)return;return m.default({canvas:cv,base:B,calm:reduce,force:/[?&]hero=3d/.test(q)})}).then(function(a){clearTimeout(tm);if(a&&late)a.dispose();else if(a)ok(a)}).catch(function(e){clearTimeout(tm);no(e)})})}
  function begin(a){api=a;window.SFPHero=a;var vis=true;
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[es.length-1].isIntersecting;if(api===a)vis?a.play():a.pause()},{rootMargin:'100px'}).observe(c);else a.play();
    if(a.onLost)a.onLost(function(){a.pause();frames().then(begin).catch(giveUp)});
    var iv=setInterval(function(){if(api!==a||ready){clearInterval(iv);return}if(a.t>=(reduce?1.2:2.9)){clearInterval(iv);copyOn()}},60);upd()}
  function giveUp(){root.classList.remove('cine-on','cine-still','cine-top')}
  addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
  setTimeout(copyOn,14000);
  if(reduce){var pb=document.createElement('button');pb.type='button';pb.className='cine-play';pb.textContent='Play the entrance';pb.onclick=function(){try{localStorage.setItem('sfpMotion','1')}catch(x){}scrollTo(0,0);location.reload()};$('.cine-pin').appendChild(pb)}
  (gl?live().catch(frames):frames()).then(begin).catch(giveUp);
}
initCine();
initHeader();
fetch(S.data).then(function(r){return r.json()}).then(function(d){
  D=d;E=d.entries.filter(function(e){return !e.hidden&&new Date(e.publishedAt)<=new Date(Date.now()+864e5)});E.forEach(function(e){byId[e.id]=e});
  latest();availability();pastGrid();showcase();resultsPage();galleryPage();collectionPage();entryPage();
  window.SFP.ready=true;document.dispatchEvent(new Event('sfp-ready'));
}).catch(function(){var b=$('#latestBox');if(b)b.innerHTML='<p class="muted">Content could not be loaded. Refresh to try again.</p>'});
})();
