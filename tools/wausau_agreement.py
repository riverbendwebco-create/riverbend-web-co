"""Builds the Wausau Homes e-sign page (sign/wausau-homes/index.html) and the signed-PDF template
(apps-script/agreement-wausau-homes.html) from ONE agreement body, so the page the client signs and the
PDF they receive always say the same thing. Same look and signing flow as the Titze's page, plus a
Riverbend sales representative signature (Owen) so the owner knows who made the pitch.

Terms: $749 design fee at signing, then $99/month (hosting, security, unlimited custom updates, each
live within one hour), optional marketing (videos and social posts) $79/month on top.

To change prices or wording: edit the constants / body below, bump VERSION, run  python3 tools/wausau_agreement.py
and update the same numbers and version in the CUSTOM_AGREEMENTS entry in apps-script/backend.js (the server
never takes prices or wording from the page). Any wording change needs owner approval and a new version.
Run: python3 tools/wausau_agreement.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent

SLUG = 'wausau-homes'
ID = 'wausau-homes-2026-12-28'
VERSION = '2026-12-28 / WH Rev. 2'
RIVERBEND_DATE = 'December 28, 2026'
DESIGN, MONTHLY, MARKETING = 749, 99, 79
R_MONTHLY, R_MARKETING = 89, 69   # renewal rates: each drops $10 for the second six months

src = (root / 'tools' / 'titzes_agreement.py').read_text()
PAGE0 = re.search(r"PAGE = r'''(.*?)\n'''", src, re.S).group(1)
TPL0 = re.search(r"TEMPLATE = r'''(.*?)\n'''", src, re.S).group(1)
hp = (root / 'tools' / 'homepage_source.html').read_text()
logos = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    re.search(r'<symbol id="%s".*?</symbol>' % k, hp, re.S).group(0) for k in ('rw-dark', 'rw-light')) + '</svg>'

def M(n): return '${:,}'.format(n)

both = MONTHLY + MARKETING
r_both = R_MONTHLY + R_MARKETING

BODY = f'''<section class="ag" id="ag">
<h2>1. Price and payment schedule</h2>
<p><b>One-time website design fee: {M(DESIGN)}</b>, due at signing. Development does not begin until it is paid. The fee is separate from the monthly service and is subject to Section 9.</p>
<p><b>Monthly website service: {M(MONTHLY)}/month</b>, covering hosting, security and unlimited custom updates as described in Sections 2 and 3. <b>No monthly payment is due before January 1, 2027.</b> Client's first monthly payment is due January 1, 2027, so the time between signing and that date is included at no charge.</p>
<p><b>Initial Term:</b> January 1 through June 30, 2027. Six monthly website payments of {M(MONTHLY)} are due January 1, February 1, March 1, April 1, May 1 and June 1, 2027, totaling {M(MONTHLY*6)}, in addition to the {M(DESIGN)} design fee. If Client elects marketing under Section 4, six monthly marketing payments of {M(MARKETING)} are due on the same dates.</p>
<p>Billing begins January 1, 2027 even if launch is delayed by Client materials, approvals or access. If launch is delayed solely by Riverbend, the parties will agree in writing on an appropriate billing adjustment or service credit; Client will not pay twice for the same period.</p>
<p><b>Renewal at a lower price:</b> If Client renews for the next six months, July 1 through December 31, 2027, the monthly website service drops by $10 to <b>{M(R_MONTHLY)}/month</b>, and marketing (if Client has it) drops by $10 to <b>{M(R_MARKETING)}/month</b>. Client must elect renewal in writing (email is acceptable) by June 1, 2027; renewal is not automatic, and Riverbend will send a reminder in April 2027. Without that election, service ends June 30, 2027. After the renewal term, service continues month-to-month at the renewal rates until canceled under Section 7.</p>
<p>Prices exclude any legally required taxes, which will be disclosed on invoices. No other fees or separately quoted work are charged without Client's prior written approval.</p>

<h2>2. Website services included</h2>
<p>Included: a fully custom website design and development based on the agreed business requirements (no per-page pricing); desktop and mobile optimization; secure managed hosting and SSL; website security monitoring; ongoing maintenance; foundational SEO setup; Google Business Profile setup assistance; domain, hosting and SSL setup; testing, launch and a launch walkthrough.</p>
<p>Custom mobile apps, owner or customer portals, dashboards, new software systems and separately licensed third-party products are outside the included scope. Riverbend will provide a written quote for such work, and Client must approve it before any charge is incurred.</p>

<h2>3. Unlimited custom updates, live within one hour</h2>
<p>Client may request any update or change to the website, including text, photos, pages, sections, layout and design changes, new content and other custom changes to the existing website. There is no monthly limit and no per-change fee.</p>
<p><b>One-hour turnaround:</b> Riverbend will complete each requested change and publish it to the live website within one hour after Riverbend receives the request. A request is received when Client sends it by email to riverbendwebco@gmail.com or by call or text to (608) 306-0135 and it includes the content, photos and details needed to make the change. If a change cannot be completed within one hour because it depends on a third party or on information Client has not yet provided, Riverbend will say so promptly and give an estimated time. Work that falls outside Section 2, such as a new software system, is quoted in writing as described there.</p>

<h2>4. Optional marketing: videos and social media posts, {M(MARKETING)}/month</h2>
<p>If elected in Section 12, Riverbend will create and publish videos and social media posts for Client's social media accounts, such as Facebook, Instagram and TikTok. Before marketing begins, the parties will confirm in writing the posting schedule, content formats, account access and materials needed. Every video and post requires Client approval before publication; Client may request revisions or reject any item. No paid advertising budget is included; advertising spend needs separate written approval. Results, followers, views, leads, sales and search rankings are not guaranteed.</p>
<p>If elected at signing, the first marketing payment is due January 1, 2027, together with the first website payment, for a combined initial monthly charge of {M(both)}. No marketing payment is due before January 1, 2027. If Client renews, marketing drops to {M(R_MARKETING)}/month for July through December 2027, for a combined renewal charge of {M(r_both)}/month. If marketing is added later with written approval, it begins on the first of the next month at the rate then in effect. Marketing can be canceled separately with 30 days' written notice, and it ends when the website service ends unless separately agreed in writing. Client provides timely access and accurate content, photos and other materials, and confirms authorization to use them.</p>

<h2>5. Launch and acceptance</h2>
<p>Riverbend will target launch within seven business days after signing, receipt of the design fee, needed materials and account access, and written approval of the final website. Client-caused delays and third-party issues may extend this target. Riverbend will communicate delays and work to resolve them promptly; Client may report defects for correction.</p>

<h2>6. Website ownership and transfer</h2>
<p>After the {M(DESIGN)} design fee is paid in full, Riverbend assigns to Client its transferable rights in the original custom website designs, custom code, content and deliverables created specifically for Client. Client retains ownership of its pre-existing materials and domain at all times.</p>
<p>Third-party fonts, themes, plugins, stock media, integrations and other licensed items remain subject to their licenses and cannot be assigned beyond those rights. Riverbend retains its pre-existing reusable tools, libraries and methods, but grants Client a perpetual, nonexclusive license to use any embedded Riverbend-owned components necessary to operate the delivered website, to the extent Riverbend has the right to grant it. Hosting, maintenance, updates, support and marketing are separate ongoing services and do not transfer automatically.</p>
<p>Once entitled to transfer, Client may request transferable website files and reasonable domain-transfer help. Riverbend will provide them within 10 business days of the request and resolution of amounts properly due, subject to disclosed third-party restrictions. Client's domain and access to it will not be withheld to collect payment.</p>

<h2>7. Term and cancellation</h2>
<p>Client commits to the six website payments of the Initial Term. If Client cancels for convenience before completing the Initial Term, the remaining Initial Term website payments become due as an early-cancellation balance, invoiced separately and never automatically charged to a saved card. This balance does not apply if Client terminates for an uncured material breach by Riverbend.</p>
<p>After renewal, and after the renewal term while service continues month-to-month, either party may cancel with 30 days' written notice. Marketing may also be canceled separately with 30 days' written notice. Charges continue only through the applicable notice period; the final month is prorated by calendar day. If a payment already collected covers days after the date the cancellation takes effect, Riverbend refunds that part to the original payment method within five business days. No automatic charges apply after the effective cancellation date.</p>
<p>Either party may terminate for material breach if the other fails to cure within 15 days after written notice (or a longer period expressly agreed in writing), subject to Section 8 for nonpayment and applicable law. Client owes properly accrued charges; unearned prepaid fees are refunded when Riverbend terminates without Client breach or Client terminates for Riverbend's uncured breach.</p>
<p>If Client does not renew, service ends June 30, 2027. If the website remains live afterward, Riverbend may discontinue hosting after giving at least 14 days' written notice, and Client is responsible for arranging replacement hosting. Section 6 applies to the transfer of files and the domain. No renewal fee is charged without Client's affirmative renewal.</p>

<h2>8. Payment authorization and overdue accounts</h2>
<p>Client pays the {M(DESIGN)} design fee through Square's secure payment process after signing. Recurring automatic card charges require separate, affirmative authorization from the cardholder through Square or an approved secure process. Riverbend does not collect full card numbers or security codes in this agreement.</p>
<p>Authorized charges are limited to the {M(DESIGN)} design fee, the {M(MONTHLY)} monthly website payments beginning January 1, 2027, the {M(MARKETING)} marketing payments only if elected, the {M(R_MONTHLY)} and {M(R_MARKETING)} renewal payments only if Client affirmatively renews, and applicable prorated final charges. Any applicable tax must be disclosed. Missed payments and separately approved work are invoiced separately; they are not automatically retried or charged by Riverbend. Payments are applied once only.</p>
<p>Client may revoke permission for future automatic charges by emailing Riverbend and, where available, updating payment preferences through Square. Revocation does not cancel the service agreement or amounts otherwise due; Riverbend may invoice Client for those amounts. Client must keep contact and payment information current.</p>
<p><b>If a monthly payment fails:</b> On the 1st, Riverbend sends a secure invoice or payment link and card-update instructions as appropriate. On the 3rd, Riverbend sends a reminder if unpaid. The grace period ends the 5th; on the 6th, a past-due notice is sent. On the 10th, a final warning may be issued. From the 15th, Riverbend may suspend nonessential maintenance, updates, marketing or nonemergency support after notice. There is no late or reinstatement fee.</p>
<p>Hosting is never automatically suspended; any interruption requires separate written notice, a reasonable opportunity to resolve the balance and approval by a Riverbend owner. Client's domain is never withheld. At 30 days past due, Riverbend may begin termination after written notice and an opportunity to cure. After payment, suspended services will be restored within one business day where technically possible.</p>

<h2>9. Design fee and refunds</h2>
<p>The {M(DESIGN)} design fee is refunded in full if Client cancels before Riverbend begins design work. If Client cancels after design work begins but before the first preview is delivered, 50% is refunded. After the first preview is delivered, the design fee is nonrefundable because the custom work has been completed, except if Riverbend materially breaches and does not cure, or a refund is required by law. If Riverbend cannot deliver the agreed website, the design fee is refunded in full. Monthly fees after effective cancellation are not charged, subject to Section 7.</p>

<h2>10. Materials, brand authorization, security and confidentiality</h2>
<p>Client warrants that provided materials are accurate and authorized for use. This includes the Wausau Homes name, logos, photographs and other brand materials: Client confirms it is authorized to use them on its website and is responsible for obtaining any approval its brand owner or franchisor requires for the website. Riverbend may decline unlawful or infringing content. Each party will protect the other's nonpublic business information and use reasonable safeguards for shared access; Client should provide delegated account access instead of sharing passwords where possible. Riverbend will not use Client account access for unrelated purposes.</p>

<h2>11. Notices, electronic records and agreement terms</h2>
<p>Written notices may be sent to Riverbend at riverbendwebco@gmail.com and to Client at the email below; each party must keep its address current. Both parties consent to electronic records and signatures, may retain or print copies, and intend electronic signatures to be binding. Either party may request paper copies or withdraw consent for future electronic transactions. A completed signed copy will be provided to both parties. Riverbend will retain the signed agreement, version, marketing selection, the name and signature of the Riverbend sales representative, available signing audit records and separate payment consent; no full card number or security code will be retained in the contract.</p>
<p>This agreement is the entire agreement for these services. Changes must be agreed in writing by both parties. Iowa law applies, subject to mandatory applicable law. If a provision is unenforceable, the remainder continues to apply. The parties will first attempt to resolve disputes in good faith.</p>
</section>'''

# ---- the page: Titze's head and styles, new body and a shared signature-pad script ----
head = PAGE0[:PAGE0.index('<body>')].replace("Service agreement for Titze's | Riverbend Web Co.", 'Service agreement for Wausau Homes | Riverbend Web Co.')
head = head.replace('</style>', '.rep{margin-top:26px;padding-top:20px;border-top:1px solid var(--line)}.rep h3{font-family:var(--hd);font-weight:500;font-size:1.2rem;margin-bottom:4px}</style>')

def pad(p, label, hint):
    return f'''<div class="sig">
        <label class="l" id="{p}l">{label}</label>
        <div class="modes"><button type="button" id="{p}Draw" aria-pressed="true">Draw</button><button type="button" id="{p}Type" aria-pressed="false">Type</button></div>
        <div class="pad" id="{p}pad"><canvas id="{p}cv" aria-labelledby="{p}l"></canvas><span class="ph" id="{p}ph">{hint}</span><span class="line"></span></div>
        <input type="text" id="{p}typed" class="hidden" placeholder="Type your full name" maxlength="80" aria-label="Typed signature">
        <button type="button" class="clr" id="{p}clr">Clear signature</button>
      </div>'''

PAGE_BODY = f'''<body>
<!--RW_LOGOS-->
<header class="top"><div class="top-in"><div class="brand"><svg><use href="#rw-dark"/></svg>Riverbend Web Co.</div></div></header>
<main class="wrap">
  <div id="signView">
    <h1>Service agreement for Wausau Homes</h1>
    <p class="sub">Custom website, hosting, security and unlimited custom updates, with optional marketing. Read the agreement, fill in your details, choose marketing yes or no, and sign below.</p>
    <div class="tiles">
      <div class="tile"><b>{M(DESIGN)}</b><span>Website design fee at signing</span></div>
      <div class="tile"><b>{M(MONTHLY)}/mo</b><span>Hosting, security and unlimited custom updates, starting January 1, 2027</span></div>
      <div class="tile"><b>{M(MARKETING)}/mo</b><span>Optional: videos and social media posts, starting January 1, 2027</span></div>
    </div>
    <p class="total">Due at signing: {M(DESIGN)}. No monthly payment is due until January 1, 2027. Then {M(MONTHLY)}/month for six months, or {M(both)}/month with marketing. If you renew, each price drops $10 for the next six months ({M(R_MONTHLY)}/month, or {M(r_both)}/month with marketing). Every website change is live within one hour of your request. Prices exclude applicable tax.</p>
    <div class="card"><div class="ag">__BODY__</div></div>

    <form class="card" id="f" novalidate>
      <h2 class="f">12. Client information and marketing election</h2>
      <p class="hint">All fields are required.</p>
      <div class="rep">
        <h3>Riverbend sales representative</h3>
        <p class="hint">The Riverbend representative signs here first, then hands the screen to the client.</p>
        <div class="grid">
          <div class="full"><label class="l" for="repname">Sales representative, printed name</label><input type="text" id="repname" value="Owen Seffrood" autocomplete="off" maxlength="80"></div>
        </div>
        {pad('r', 'Sales representative signature', 'Sales representative signs here')}
      </div>
      <div class="rep">
      <h3>Client</h3>
      <div class="grid">
        <div class="full"><label class="l" for="biz">Client legal business name (doing business as Wausau Homes)</label><input type="text" id="biz" autocomplete="organization" maxlength="120"></div>
        <div class="full"><label class="l" for="addr">Business address</label><input type="text" id="addr" autocomplete="street-address" maxlength="200"></div>
        <div><label class="l" for="email">Email for notices and invoices</label><input type="email" id="email" autocomplete="email" inputmode="email" maxlength="120"></div>
        <div><label class="l" for="phone">Phone</label><input type="tel" id="phone" autocomplete="tel" inputmode="tel" maxlength="30"></div>
      </div>
      <div class="sig"><label class="l">Marketing (videos and social media posts), select one before signing</label>
        <div class="choice" role="radiogroup" aria-label="Marketing election">
          <label class="opt"><input type="radio" name="mk" value="YES"><div><b>YES, add marketing ({M(MARKETING)}/month)</b><span>Videos and social media posts. Every item is sent to you for approval first.</span></div></label>
          <label class="opt"><input type="radio" name="mk" value="NO"><div><b>NO, website service only</b><span>You can add marketing later in writing.</span></div></label>
        </div>
      </div>
      <div class="grid">
        <div><label class="l" for="signer">Client signer, printed name</label><input type="text" id="signer" autocomplete="name" maxlength="80"></div>
        <div><label class="l" for="title">Title</label><input type="text" id="title" autocomplete="organization-title" maxlength="60"></div>
      </div>
      {pad('c', 'Client signature', 'Sign here with your finger or mouse')}
      </div>
      <p class="hint" style="margin-top:6px">Today's date is added automatically when you sign.</p>
      <div class="rb"><div><b>Riverbend Web Co. / Outlaw Nightfall LLC</b><div class="s">Kruz Kitelinger</div><small>Kruz Kitelinger, Owner</small></div><div><b>Riverbend signature date</b><div class="s" style="font-style:normal;font-family:var(--bd);font-size:1.05rem;padding-top:8px">{RIVERBEND_DATE}</div><small>Already signed</small></div></div>
      <label class="consent"><input type="checkbox" id="ok"><span>By signing, I confirm I am authorized to bind the business I represent, have reviewed all of this agreement, accept the fees and marketing choice above, and consent to electronic signing. I understand that recurring card authorization is separate.</span></label>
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
(function(){{
'use strict';
var API='https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
var ID='{ID}';
var $=function(s){{return document.querySelector(s);}};
function Pad(p){{
  var cv=$('#'+p+'cv'), ctx, ink=false, last=null, o={{drawn:false,mode:'draw'}};
  function size(){{ var r=cv.getBoundingClientRect(), d=window.devicePixelRatio||1; if(!r.width) return; var keep=o.drawn?cv.toDataURL():null; cv.width=Math.round(r.width*d); cv.height=Math.round(r.height*d); ctx=cv.getContext('2d'); ctx.scale(d,d); ctx.lineWidth=2.4; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.strokeStyle='#0F172A'; if(keep){{ var im=new Image(); im.onload=function(){{ ctx.drawImage(im,0,0,r.width,r.height); }}; im.src=keep; }} }}
  function pt(e){{ var r=cv.getBoundingClientRect(); return {{x:e.clientX-r.left,y:e.clientY-r.top}}; }}
  cv.addEventListener('pointerdown',function(e){{ if(o.mode!=='draw') return; ink=true; last=pt(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(last.x+.1,last.y+.1); ctx.stroke(); o.drawn=true; $('#'+p+'ph').classList.add('hidden'); e.preventDefault(); }});
  cv.addEventListener('pointermove',function(e){{ if(!ink) return; var q=pt(e); ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(q.x,q.y); ctx.stroke(); last=q; e.preventDefault(); }});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){{ cv.addEventListener(n,function(){{ ink=false; }}); }});
  function clear(){{ var r=cv.getBoundingClientRect(); ctx.clearRect(0,0,r.width,r.height); o.drawn=false; $('#'+p+'ph').classList.toggle('hidden',o.mode!=='draw'); $('#'+p+'typed').value=''; }}
  $('#'+p+'clr').addEventListener('click',clear);
  function setMode(m){{ o.mode=m; $('#'+p+'Draw').setAttribute('aria-pressed',m==='draw'); $('#'+p+'Type').setAttribute('aria-pressed',m==='type'); $('#'+p+'typed').classList.toggle('hidden',m!=='type'); $('#'+p+'pad').classList.toggle('hidden',m!=='draw'); if(m==='draw') setTimeout(size,0); if(m==='type') $('#'+p+'typed').focus(); }}
  $('#'+p+'Draw').addEventListener('click',function(){{ setMode('draw'); }});
  $('#'+p+'Type').addEventListener('click',function(){{ setMode('type'); }});
  window.addEventListener('resize',function(){{ if(o.mode==='draw'&&!o.drawn) size(); }});
  size();
  function typedPng(name){{ var c=document.createElement('canvas'); c.width=700; c.height=200; var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,700,200); x.fillStyle='#0F172A'; x.font='italic 500 64px Lora, Georgia, serif'; x.textBaseline='middle'; var s=64; while(x.measureText(name).width>660&&s>20){{ s-=4; x.font='italic 500 '+s+'px Lora, Georgia, serif'; }} x.fillText(name,20,100); return c.toDataURL('image/png'); }}
  o.data=function(){{ if(o.mode==='type'){{ var n=$('#'+p+'typed').value.trim(); return n?typedPng(n):''; }} if(!o.drawn) return ''; var out=document.createElement('canvas'); out.width=Math.min(900,cv.width); out.height=Math.round(out.width*cv.height/cv.width); var x=out.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,out.width,out.height); x.drawImage(cv,0,0,out.width,out.height); return out.toDataURL('image/png'); }};
  return o;
}}
var rp=Pad('r'), cp=Pad('c');
function fail(m){{ $('#err').textContent=m; $('#err').scrollIntoView({{block:'center',behavior:'smooth'}}); }}
$('#f').addEventListener('submit',function(e){{
  e.preventDefault(); $('#err').textContent='';
  var v={{biz:$('#biz').value.trim(),addr:$('#addr').value.trim(),email:$('#email').value.trim(),phone:$('#phone').value.trim(),signer:$('#signer').value.trim(),title:$('#title').value.trim(),rep:$('#repname').value.trim()}};
  var mk=document.querySelector('input[name=mk]:checked');
  if(!v.rep) return fail('Enter the sales representative\\'s printed name.');
  var rsig=rp.data(); if(!rsig) return fail(rp.mode==='type'?'The sales representative must type their name to sign.':'The sales representative must sign in the first signature box.');
  if(!v.biz) return fail('Enter the legal business name.'); if(!v.addr) return fail('Enter the business address.');
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{{2,}}$/.test(v.email)) return fail('Enter a valid email address for the signed copy.');
  if(v.phone.replace(/\\D/g,'').length<10) return fail('Enter a phone number with area code.');
  if(!mk) return fail('Choose YES or NO for marketing.');
  if(!v.signer) return fail('Enter the signer\\'s printed name.'); if(!v.title) return fail('Enter the signer\\'s title.');
  var sig=cp.data(); if(!sig) return fail(cp.mode==='type'?'Type your name to sign.':'Sign in the client signature box with your finger or mouse.');
  if(!$('#ok').checked) return fail('Check the box to confirm and consent to electronic signing.');
  var b=$('#go'); if(b.disabled) return; b.disabled=true; b.textContent='Signing...';
  var body={{kind:'custom_agreement',id:ID,fields:{{business:v.biz,address:v.addr,email:v.email,phone:v.phone,marketing:mk.value,signer:v.signer,title:v.title,repName:v.rep,clientTime:new Date().toString()}},signature:sig,sigMode:cp.mode,repSignature:rsig,repSigMode:rp.mode}};
  fetch(API,{{method:'POST',headers:{{'Content-Type':'text/plain;charset=utf-8'}},body:JSON.stringify(body)}}).then(function(r){{return r.json();}}).then(function(r){{
    if(r&&r.ok){{ $('#signView').classList.add('hidden'); $('#doneView').classList.remove('hidden'); var a=$('#dlSigned'); if(r.pdf){{ a.href='data:application/pdf;base64,'+r.pdf; a.download=r.name||'Signed-Agreement.pdf'; }} else a.classList.add('hidden'); $('#doneMsg').textContent='Thank you. A signed copy was saved and emailed to '+v.email+'.'; window.scrollTo(0,0); return; }}
    b.disabled=false; b.textContent='Sign agreement';
    fail(r&&r.error==='signed'?'This agreement has already been signed. Contact Riverbend Web Co. at (608) 306-0135 if you need a copy.':r&&r.error==='busy'?'Too many tries. Wait a minute and try again.':'The agreement could not be saved. Nothing was signed. Check your connection and try again.');
  }}).catch(function(){{ b.disabled=false; b.textContent='Sign agreement'; fail('The agreement could not be saved. Nothing was signed. Check your connection and try again.'); }});
}});
}})();
</script>
</body>
</html>
'''

page = head + PAGE_BODY.replace('__BODY__', BODY).replace('<!--RW_LOGOS-->', logos)
assert 'itze' not in page, 'leftover Titze reference'

# ---- the signed-PDF template ----
tpl = TPL0.replace('__BODY__', BODY).replace('__VERSION__', VERSION)
tpl = tpl.replace("Service agreement for Titze's", 'Service agreement for Wausau Homes')
tpl = tpl.replace('Custom website and optional marketing services.', 'Custom website, hosting, security, unlimited custom updates and optional marketing services.')
tpl = tpl.replace("operating as Titze's.", 'operating as Wausau Homes.')
r0 = tpl.index('<table class="kv pr">'); r1 = tpl.index('</table>', r0) + 8
tpl = tpl[:r0] + (f'<table class="kv pr"><tr><td>Website design fee at signing</td><td>{M(DESIGN)}</td></tr><tr><td>Monthly website service</td><td>{M(MONTHLY)}/month (hosting, security, unlimited custom updates live within one hour) for six months</td></tr><tr><td>First monthly payment</td><td>January 1, 2027 (nothing monthly is due before then)</td></tr><tr><td>Optional marketing</td><td>{M(MARKETING)}/month, in addition to the website service</td></tr><tr><td>Optional renewal, July to December 2027</td><td>{M(R_MONTHLY)}/month website, {M(R_MARKETING)}/month marketing (each $10 lower)</td></tr></table>') + tpl[r1:]
tpl = tpl.replace('accept the fees, initial commitment and marketing choice,', 'accept the fees and marketing choice,')
tpl = tpl.replace("<p class=\"mut\">Titze's | Agreement version", '<p class="mut">Wausau Homes | Agreement version')
assert 'itze' not in tpl, 'leftover Titze reference in template'
assert '\u2014' not in page and '\u2014' not in tpl, 'em dash'

d = root / 'sign' / SLUG; d.mkdir(parents=True, exist_ok=True)
(d / 'index.html').write_text(page)
(root / 'apps-script' / ('agreement-%s.html' % SLUG)).write_text(tpl)
print('built sign/%s/index.html %d KB; template %d KB' % (SLUG, len(page) // 1024, len(tpl) // 1024))
