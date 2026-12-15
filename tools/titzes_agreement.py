"""Builds the Titze's e-sign page (sign/titzes/index.html) and the signed-PDF template
(apps-script/agreement-titzes.html) from ONE agreement body (tools/titzes_agreement_body.html),
so the page the client signs and the PDF they receive always say the same thing.
Run: python3 tools/titzes_agreement.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
body = (root / 'tools' / 'titzes_agreement_body.html').read_text()
hp = (root / 'tools' / 'homepage_source.html').read_text()
logos = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    re.search(r'<symbol id="%s".*?</symbol>' % k, hp, re.S).group(0) for k in ('rw-dark', 'rw-light')) + '</svg>'
VERSION = '2026-12-15 / Rev. 3'

PAGE = r'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Service agreement for Titze's | Riverbend Web Co.</title>
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@500;600&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--ink:#0F172A;--blue:#0052CC;--line:#E2E8F0;--mut:#64748B;--red:#B91C1C;--green:#15803D;--hd:'Lora',Georgia,serif;--bd:'Manrope',sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{font-family:var(--bd);color:var(--ink);background:#F8FAFC;line-height:1.6;-webkit-font-smoothing:antialiased}
button,input,select,textarea{font:inherit;color:inherit}
.top{background:var(--ink);color:#fff}
.top-in{max-width:860px;margin:0 auto;padding:0 20px;height:64px;display:flex;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:1rem;white-space:nowrap}
.brand svg{height:32px;width:64px;flex:none}
.wrap{max-width:860px;margin:0 auto;padding:28px 20px 80px}
h1{font-family:var(--hd);font-weight:500;font-size:2.2rem;line-height:1.1;letter-spacing:-.01em}
.sub{color:#334155;margin-top:8px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:22px 0 8px}
.tile{background:#fff;border:1px solid var(--line);border-radius:4px;padding:14px 16px}
.tile b{display:block;font-size:1.6rem;font-weight:800;letter-spacing:-.02em}
.tile span{font-size:.84rem;color:var(--mut)}
.total{font-size:.92rem;color:#334155;margin-bottom:18px}
.card{background:#fff;border:1px solid var(--line);border-radius:4px;padding:26px 28px;margin-top:18px}
.ag h2{font-family:var(--hd);font-weight:500;font-size:1.3rem;margin:26px 0 8px}
.ag h2:first-child{margin-top:0}
.ag p{margin:0 0 10px;font-size:.96rem;color:#1E293B}
.hint{font-size:.88rem;color:var(--mut);margin-bottom:14px}
.dl{display:inline-block;margin-top:14px;font-weight:700;font-size:.9rem;color:var(--blue)}
.card h2.f{font-family:var(--hd);font-weight:500;font-size:1.5rem;margin-bottom:4px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px}
.grid .full{grid-column:1/-1}
label.l{display:block;font-weight:700;font-size:.86rem;margin-bottom:5px}
input[type=text],input[type=email],input[type=tel]{width:100%;height:48px;border:1px solid #94A3B8;border-radius:4px;padding:0 12px;background:#fff;font-size:1rem}
input:focus-visible,button:focus-visible{outline:3px solid rgba(0,82,204,.35);outline-offset:1px;border-color:var(--blue)}
.choice{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}
.opt{display:flex;gap:12px;align-items:flex-start;border:1px solid #94A3B8;border-radius:4px;padding:14px;cursor:pointer;background:#fff}
.opt input{margin-top:4px;width:20px;height:20px;accent-color:var(--blue);flex:none}
.opt b{display:block}
.opt span{font-size:.86rem;color:var(--mut)}
.opt:has(input:checked){border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue);background:#F5F9FF}
.sig{margin-top:22px}
.modes{display:flex;gap:8px;margin-bottom:8px}
.modes button{height:40px;padding:0 16px;border:1px solid #94A3B8;border-radius:4px;background:#fff;font-weight:700;cursor:pointer}
.modes button[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}
.pad{position:relative;border:1px solid #94A3B8;border-radius:4px;background:#fff;height:170px;touch-action:none}
.pad canvas{width:100%;height:100%;display:block;touch-action:none}
.pad .ph{position:absolute;left:14px;top:12px;font-size:.86rem;color:#94A3B8;pointer-events:none}
.pad .line{position:absolute;left:14px;right:14px;bottom:34px;border-bottom:1px solid #CBD5E1;pointer-events:none}
.clr{margin-top:8px;border:0;background:none;color:var(--blue);font-weight:700;cursor:pointer;height:40px;padding:0}
.rb{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:22px;padding-top:18px;border-top:1px solid var(--line)}
.rb b{display:block;font-size:.86rem;margin-bottom:4px}
.rb .s{font-family:var(--hd);font-style:italic;font-size:1.5rem;border-bottom:1px solid #CBD5E1;padding-bottom:4px}
.rb small{display:block;color:var(--mut);margin-top:4px}
.consent{display:flex;gap:12px;margin-top:20px;font-size:.9rem;align-items:flex-start}
.consent input{width:22px;height:22px;margin-top:2px;accent-color:var(--blue);flex:none}
.go{margin-top:20px;width:100%;height:56px;border:0;border-radius:4px;background:var(--blue);color:#fff;font-weight:800;font-size:1.05rem;cursor:pointer}
.go:hover:not(:disabled){background:#0047B3}
.go:disabled{opacity:.6;cursor:default}
.err{color:var(--red);font-weight:700;margin-top:12px;font-size:.92rem}
.err:empty{display:none}
.done{text-align:center;padding:34px 20px}
.done h2{font-family:var(--hd);font-weight:500;font-size:2rem;margin-bottom:10px}
.done .btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px}
.done a.b{display:inline-flex;align-items:center;height:50px;padding:0 24px;border-radius:4px;background:var(--blue);color:#fff;font-weight:800;text-decoration:none}
.hidden{display:none!important}
@media (max-width:640px){h1{font-size:1.7rem}.tiles{grid-template-columns:1fr}.grid,.choice,.rb{grid-template-columns:1fr}.card{padding:20px 16px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<!--RW_LOGOS-->
<header class="top"><div class="top-in"><div class="brand"><svg><use href="#rw-dark"/></svg>Riverbend Web Co.</div></div></header>
<main class="wrap">
  <div id="signView">
    <h1>Service agreement for Titze's</h1>
    <p class="sub">Custom website and optional marketing services. Read the agreement, fill in your details, choose marketing yes or no, and sign below.</p>
    <div class="tiles">
      <div class="tile"><b>$200</b><span>Design fee at signing</span></div>
      <div class="tile"><b>$99/mo</b><span>January to June 2027</span></div>
      <div class="tile"><b>$89/mo</b><span>Optional renewal from July</span></div>
    </div>
    <p class="total">Initial website commitment: $794 total (excluding optional marketing and applicable tax).</p>
    <div class="card"><div class="ag">__BODY__</div>
      <a class="dl" href="/sign/titzes/Titzes-Service-Agreement.pdf" target="_blank" rel="noopener">Download the unsigned PDF</a>
    </div>

    <form class="card" id="f" novalidate>
      <h2 class="f">12. Client information and marketing election</h2>
      <p class="hint">All fields are required.</p>
      <div class="grid">
        <div class="full"><label class="l" for="biz">Client legal business name (doing business as Titze's)</label><input type="text" id="biz" autocomplete="organization" maxlength="120"></div>
        <div class="full"><label class="l" for="addr">Business address</label><input type="text" id="addr" autocomplete="street-address" maxlength="200"></div>
        <div><label class="l" for="email">Email for notices and invoices</label><input type="email" id="email" autocomplete="email" inputmode="email" maxlength="120"></div>
        <div><label class="l" for="phone">Phone</label><input type="tel" id="phone" autocomplete="tel" inputmode="tel" maxlength="30"></div>
      </div>
      <div class="sig"><label class="l">Social media marketing, select one before signing</label>
        <div class="choice" role="radiogroup" aria-label="Marketing election">
          <label class="opt"><input type="radio" name="mk" value="YES"><div><b>YES, add marketing ($49/month)</b><span>TikTok, Facebook and Instagram posts. Every post is sent to you for approval first.</span></div></label>
          <label class="opt"><input type="radio" name="mk" value="NO"><div><b>NO, website service only</b><span>You can add marketing later in writing.</span></div></label>
        </div>
      </div>
      <div class="grid">
        <div><label class="l" for="signer">Client signer, printed name</label><input type="text" id="signer" autocomplete="name" maxlength="80"></div>
        <div><label class="l" for="title">Title</label><input type="text" id="title" autocomplete="organization-title" maxlength="60"></div>
      </div>
      <div class="sig">
        <label class="l" id="sigl">Client signature</label>
        <div class="modes"><button type="button" id="mDraw" aria-pressed="true">Draw</button><button type="button" id="mType" aria-pressed="false">Type</button></div>
        <div class="pad" id="pad"><canvas id="cv" aria-labelledby="sigl"></canvas><span class="ph" id="ph">Sign here with your finger or mouse</span><span class="line"></span></div>
        <input type="text" id="typed" class="hidden" placeholder="Type your full name" maxlength="80" aria-label="Typed signature">
        <button type="button" class="clr" id="clr">Clear signature</button>
      </div>
      <p class="hint" style="margin-top:6px">Today's date is added automatically when you sign.</p>
      <div class="rb"><div><b>Riverbend Web Co. / Outlaw Nightfall LLC</b><div class="s">Kruz Kitelinger</div><small>Kruz Kitelinger, Owner</small></div><div><b>Riverbend signature date</b><div class="s" style="font-style:normal;font-family:var(--bd);font-size:1.05rem;padding-top:8px">December 15, 2026</div><small>Already signed</small></div></div>
      <label class="consent"><input type="checkbox" id="ok"><span>By signing, I confirm I am authorized to bind the business I represent, have reviewed all of this agreement, accept the fees, initial commitment and marketing choice above, and consent to electronic signing. I understand that recurring card authorization is separate.</span></label>
      <div class="err" id="err" role="alert"></div>
      <button type="submit" class="go" id="go">Sign agreement</button>
    </form>
  </div>

  <div id="doneView" class="card done hidden">
    <h2>Agreement signed</h2>
    <p id="doneMsg">Thank you. A signed copy has been saved and emailed.</p>
    <div class="btns"><a class="b" id="dlSigned" href="#" download>Download signed copy</a></div>
  </div>
</main>
<script>
(function(){
'use strict';
var API='https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
var ID='titzes-2026-12-15';
var $=function(s){return document.querySelector(s);};
var cv=$('#cv'), ctx, ink=false, drawn=false, mode='draw', last=null;
function size(){ var r=cv.getBoundingClientRect(), d=window.devicePixelRatio||1; var keep=drawn?cv.toDataURL():null; cv.width=Math.round(r.width*d); cv.height=Math.round(r.height*d); ctx=cv.getContext('2d'); ctx.scale(d,d); ctx.lineWidth=2.4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.strokeStyle='#0F172A'; if(keep){ var im=new Image(); im.onload=function(){ ctx.drawImage(im,0,0,r.width,r.height); }; im.src=keep; } }
function pt(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
cv.addEventListener('pointerdown',function(e){ if(mode!=='draw') return; ink=true; last=pt(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(last.x+.1,last.y+.1); ctx.stroke(); drawn=true; $('#ph').classList.add('hidden'); e.preventDefault(); });
cv.addEventListener('pointermove',function(e){ if(!ink) return; var p=pt(e); ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(p.x,p.y); ctx.stroke(); last=p; e.preventDefault(); });
['pointerup','pointercancel','pointerleave'].forEach(function(n){ cv.addEventListener(n,function(){ ink=false; }); });
function clear(){ var r=cv.getBoundingClientRect(); ctx.clearRect(0,0,r.width,r.height); drawn=false; $('#ph').classList.toggle('hidden',mode!=='draw'); $('#typed').value=''; }
$('#clr').addEventListener('click',clear);
function setMode(m){ mode=m; $('#mDraw').setAttribute('aria-pressed',m==='draw'); $('#mType').setAttribute('aria-pressed',m==='type'); $('#typed').classList.toggle('hidden',m!=='type'); $('#pad').classList.toggle('hidden',m!=='draw'); if(m==='draw') setTimeout(size,0); if(m==='type') $('#typed').focus(); }
$('#mDraw').addEventListener('click',function(){ setMode('draw'); });
$('#mType').addEventListener('click',function(){ setMode('type'); });
window.addEventListener('resize',function(){ if(mode==='draw'&&!drawn) size(); });
size();
function typedPng(name){ var c=document.createElement('canvas'); c.width=700; c.height=200; var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,700,200); x.fillStyle='#0F172A'; x.font='italic 500 64px Lora, Georgia, serif'; x.textBaseline='middle'; var s=64; while(x.measureText(name).width>660&&s>20){ s-=4; x.font='italic 500 '+s+'px Lora, Georgia, serif'; } x.fillText(name,20,100); return c.toDataURL('image/png'); }
function sigData(){ if(mode==='type'){ var n=$('#typed').value.trim(); return n?typedPng(n):''; } if(!drawn) return ''; var out=document.createElement('canvas'), r=cv.getBoundingClientRect(); out.width=Math.min(900,cv.width); out.height=Math.round(out.width*cv.height/cv.width); var x=out.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,out.width,out.height); x.drawImage(cv,0,0,out.width,out.height); return out.toDataURL('image/png'); }
function fail(m){ $('#err').textContent=m; $('#err').scrollIntoView({block:'center',behavior:'smooth'}); }
$('#f').addEventListener('submit',function(e){
  e.preventDefault(); $('#err').textContent='';
  var v={biz:$('#biz').value.trim(),addr:$('#addr').value.trim(),email:$('#email').value.trim(),phone:$('#phone').value.trim(),signer:$('#signer').value.trim(),title:$('#title').value.trim()};
  var mk=document.querySelector('input[name=mk]:checked');
  if(!v.biz) return fail('Enter the legal business name.'); if(!v.addr) return fail('Enter the business address.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return fail('Enter a valid email address for the signed copy.');
  if(v.phone.replace(/\D/g,'').length<10) return fail('Enter a phone number with area code.');
  if(!mk) return fail('Choose YES or NO for marketing.');
  if(!v.signer) return fail('Enter the signer\'s printed name.'); if(!v.title) return fail('Enter the signer\'s title.');
  var sig=sigData(); if(!sig) return fail(mode==='type'?'Type your name to sign.':'Sign in the box with your finger or mouse.');
  if(!$('#ok').checked) return fail('Check the box to confirm and consent to electronic signing.');
  var b=$('#go'); if(b.disabled) return; b.disabled=true; b.textContent='Signing...';
  var body={kind:'custom_agreement',id:ID,fields:{business:v.biz,address:v.addr,email:v.email,phone:v.phone,marketing:mk.value,signer:v.signer,title:v.title,clientTime:new Date().toString()},signature:sig,sigMode:mode};
  fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}).then(function(r){return r.json();}).then(function(r){
    if(r&&r.ok){ $('#signView').classList.add('hidden'); $('#doneView').classList.remove('hidden'); var a=$('#dlSigned'); if(r.pdf){ a.href='data:application/pdf;base64,'+r.pdf; a.download=r.name||'Signed-Agreement.pdf'; } else a.classList.add('hidden'); $('#doneMsg').textContent='Thank you. A signed copy was saved and emailed to '+v.email+'.'; window.scrollTo(0,0); return; }
    b.disabled=false; b.textContent='Sign agreement';
    fail(r&&r.error==='signed'?'This agreement has already been signed. Contact Riverbend Web Co. at (608) 306-0135 if you need a copy.':r&&r.error==='busy'?'Too many tries. Wait a minute and try again.':'The agreement could not be saved. Nothing was signed. Check your connection and try again.');
  }).catch(function(){ b.disabled=false; b.textContent='Sign agreement'; fail('The agreement could not be saved. Nothing was signed. Check your connection and try again.'); });
});
})();
</script>
</body>
</html>
'''

TEMPLATE = r'''<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Service agreement for Titze's</title>
<style>
body{font-family:Arial,Helvetica,sans-serif;color:#0F172A;font-size:10.5pt;line-height:1.45;margin:0;padding:0}
h1{font-size:19pt;margin:0 0 2pt}h2{font-size:12pt;margin:14pt 0 4pt}p{margin:0 0 6pt}
.hd{border-bottom:2px solid #0F172A;padding-bottom:8pt;margin-bottom:10pt}.mut{color:#475569;font-size:9.5pt}
table.kv{border-collapse:collapse;width:100%;margin:6pt 0}table.kv td{border:1px solid #CBD5E1;padding:5pt 7pt;vertical-align:top;font-size:10pt}table.kv td:first-child{width:32%;font-weight:bold;background:#F1F5F9}
.sig img{max-height:70pt;max-width:240pt}.pr td{font-size:11pt}
</style></head><body>
<div class="hd"><h1>Client Service Agreement</h1><div class="mut">Service agreement for Titze's. Custom website and optional marketing services. Agreement version __VERSION__.</div></div>
<p>This Client Service Agreement is between Outlaw Nightfall LLC, an Iowa limited liability company doing business as Riverbend Web Co. ("Riverbend") and the legal business identified in Section 12 ("Client"), operating as Titze's. Riverbend is based in Dubuque, Iowa. Contact: (608) 306-0135 | riverbendwebco@gmail.com. This agreement is effective on the date both parties sign it. It is intended for business services, not personal or household use.</p>
<table class="kv pr"><tr><td>Design fee at signing</td><td>$200</td></tr><tr><td>Initial Term, January to June 2027</td><td>$99/month</td></tr><tr><td>Optional renewal from July 2027</td><td>$89/month</td></tr><tr><td>Initial website commitment</td><td>$794 total (excluding optional marketing and applicable tax)</td></tr></table>
__BODY__
<h2>12. Client information and marketing election</h2>
{{CLIENT}}
<p>By signing, the Client signer confirms they are authorized to bind the business they represent, have reviewed all of this agreement, accept the fees, initial commitment and marketing choice, and consent to electronic signing. Recurring card authorization is separate.</p>
{{SIGNATURES}}
<p class="mut">Titze's | Agreement version: __VERSION__</p>
</body></html>
'''
page = PAGE.replace('<!--RW_LOGOS-->', logos).replace('__BODY__', body)
(root / 'sign' / 'titzes').mkdir(parents=True, exist_ok=True)
(root / 'sign' / 'titzes' / 'index.html').write_text(page)
tpl = TEMPLATE.replace('__BODY__', body).replace('__VERSION__', VERSION)
(root / 'apps-script' / 'agreement-titzes.html').write_text(tpl)
assert '—' not in page and '—' not in tpl
print('built sign/titzes/index.html', len(page)//1024, 'KB; template', len(tpl)//1024, 'KB')
