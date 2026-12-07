#!/usr/bin/env python3
"""Turn tools/homepage_source.html (Agreement 2.1 pricing) into tools/homepage_source.next.html (Agreement 3.0
pricing, DRAFT until the owner approves). Run once; after approval the .next file replaces the source.

Every agreement sentence comes from tools/agreement_v3.json (written by tools/agreement_v3.py), so the website
agreement window and the signed PDF stay word-for-word the same.
Usage: python3 tools/agreement_v3.py && python3 tools/pricing_v3_page.py
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'homepage_source.html'
OUT = ROOT / 'tools' / 'homepage_source.next.html'
J = json.loads((ROOT / 'tools' / 'agreement_v3.json').read_text())
P = J['tiers']
usd = lambda n: '${:,}'.format(n)
s = SRC.read_text()
if 'Version 3.0' in s:
    sys.exit('pricing_v3_page: tools/homepage_source.html is already on Agreement 3.0 (live since Dec 7, 2026). Nothing to do.')


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'pricing_v3_page: expected {count} of {old[:70]!r}, found {n}')
    s = s.replace(old, new)


def block(start_marker, tag='div'):
    """(start, end) of the element that begins at start_marker, matching nested tags."""
    a = s.find(start_marker)
    if a < 0:
        sys.exit('pricing_v3_page: not found ' + start_marker)
    d = 0
    for m in re.finditer(r'<(/?)%s\b[^>]*>' % tag, s[a:]):
        d += -1 if m.group(1) else 1
        if d == 0:
            return a, a + m.end()
    sys.exit('pricing_v3_page: unbalanced ' + start_marker)


CHECK = '<li><svg width="18" height="18"><use href="#check"/></svg>'
CHECK16 = '<li><svg width="16" height="16"><use href="#check"/></svg>'

# ---------------------------------------------------------------- pricing section
rep('<p>Every business deserves a website designed specifically for them. No templates forced on you. No per-page pricing.</p>',
    '<p>Get your business online with $0 down, or pay upfront and enjoy lower monthly costs. Every website is custom-built around your business and backed by unlimited updates, secure hosting and ongoing support.</p>')
a, b = block('<div class="pr-incl reveal">')
INCL = ['Fully custom website design and development', 'Pages based on agreed business requirements', 'Desktop and mobile optimization', 'Secure managed hosting and SSL',
        'Unlimited routine website updates', 'Ongoing maintenance', 'Website security monitoring', 'Foundational SEO setup', 'Google Business Profile setup assistance']
s = s[:a] + '<div class="pr-incl reveal"><b>Every package includes</b><ul>' + ''.join(CHECK16 + x + '</li>' for x in INCL) + '</ul></div>' + s[b:]
rep('<button type="button" data-pay="once" aria-pressed="false">Pay Upfront</button>', '<button type="button" data-pay="once" aria-pressed="false">Pay Upfront &amp; Save</button>')
rep('<p class="pz-sub"><span class="pz-z">$0 upfront · 12-month agreement</span><span class="pz-o">Pay the build upfront · lower monthly · month-to-month</span></p>',
    '<p class="pz-sub"><span class="pz-z">$0 upfront · 12-month minimum, then a lower care rate</span><span class="pz-o">Pay the build upfront · lower monthly · 6-month minimum, then month-to-month</span></p>')

CARDS = {
    'starter': dict(sub='A professional website for businesses looking to establish a reliable online presence.',
                    feats=['Professionally designed custom website', 'Unlimited routine website updates', 'Secure hosting and maintenance', 'Standard business-hours support']),
    'custom': dict(sub='A more personalized digital experience for growing businesses looking to stand out.',
                   feats=['Everything included in Starter', 'Enhanced custom design', 'Expanded website functionality', 'More personalized user experiences', 'Priority business-hours support']),
    'premium': dict(sub='Our highest-level website experience, combining advanced design, functionality and around-the-clock support.',
                    feats=['Everything included in Custom', 'Premium custom website development', 'Advanced interactive design', '3D animations and visual effects where appropriate', 'Advanced website functionality']),
}
for k, c in CARDS.items():
    a, b = block('<div class="plan' if k == 'starter' else ('<div class="plan featured' if k == 'custom' else '<div class="plan pr-prem'))
    old = s[a:b]
    assert 'data-tier="%s"' % k in old, k
    T = P[k]
    new = re.sub(r'<p class="sub">.*?</p>', '<p class="sub">' + c['sub'] + '</p>', old, count=1, flags=re.S)
    new = re.sub(r'<div class="pz-z">.*?</div>\s*<p class="price-note">.*?</p></div>',
                 '<div class="pz-z"><div class="price"><span class="big">%s</span><span class="per">/month</span></div>\n        <p class="price-note">$0 down · 12-month minimum, then <strong>%s/month</strong> care rate</p></div>' % (usd(T['zero']), usd(T['after'])), new, count=1, flags=re.S)
    new = re.sub(r'<div class="pz-o">.*?<span class="pr-save">.*?</span></div>',
                 '<div class="pz-o"><div class="price"><span class="big">%s</span><span class="per">one-time development fee</span></div>\n        <p class="price-note">+ <strong>%s/month</strong> · 6-month minimum, then month-to-month</p><span class="pr-save">Save %s over 2 years vs. $0 down</span></div>' % (usd(T['once']), usd(T['care']), usd(T['save'])), new, count=1, flags=re.S)
    new = re.sub(r'<ul>.*?</ul>', '<ul>\n          ' + ''.join(CHECK + f + '</li>' for f in c['feats']) + '\n        </ul>', new, count=1, flags=re.S)
    if k == 'custom':
        new = new.replace('<span class="ribbon pr-rib">Most popular</span>', '<span class="ribbon pr-rib">Recommended</span>')
    if k == 'premium':
        new = re.sub(r'<div class="pr-hot">.*?</small></div></div>',
                     '<div class="pr-hot"><span class="pr-hot-i"><svg width="20" height="20"><use href="#chat"/></svg></span><div><b>24/7 priority support for critical website emergencies</b><small>Site down, security problems or broken forms get priority attention around the clock. Routine changes follow the normal update schedule during business hours.</small></div></div>', new, count=1, flags=re.S)
    for bad in ('$349', '$499', '$999', 'per month', 'Save $209', 'Save $249', 'Save $489'):
        assert bad not in new, (k, bad)
    s = s[:a] + new + s[b:]

a, b = block('<div class="pr-terms reveal">')
s = s[:a] + ('<div class="pr-terms reveal">\n      <div><h4>$0 Down</h4><p>Start with no upfront development fee. You save a card at checkout and nothing is charged until your website launches: then a prorated payment for the rest of that month, followed by 12 full monthly payments on the 1st (a launch on the 1st counts as the first). After that, your monthly rate drops to a lower care rate, month-to-month.</p></div>\n'
             '      <div><h4>Pay Upfront &amp; Save</h4><p>Pay a one-time development fee at checkout and get a lower monthly rate with a shorter minimum: 6 full monthly payments, then month-to-month. Savings compare 24 months of continuous service, including the $0-down care rate after month 12.</p></div>\n    </div>') + s[b:]

# folded explanations under the cards
rep('<p>Your setup fee (or the first year of a $0-down plan) pays for real onboarding work, not a page count:</p>',
    '<p>Your development fee (or the first year of a $0-down plan) pays for real onboarding work, not a page count:</p>')
a, b = block('<details><summary>What counts as an update?</summary>', 'details')
s = s[:a] + ('<details><summary>What counts as a routine update?</summary><p>' + J['routine'] + '</p><p>Bigger projects: Premium includes major redesigns, custom features and new functionality within the agreed package and project scope, planned and scheduled with you. Custom includes select new features such as forms, galleries, booking, menus and integrations. Anything else is quoted in writing, and nothing is charged unless you approve the quote first.</p></details>') + s[b:]
a, b = block('<details><summary>How Premium 24/7 support works</summary>', 'details')
s = s[:a] + '<details><summary>How Premium 24/7 support works</summary><p>Premium includes 24/7 priority support for critical website emergencies, wherever your business is. Emergencies, such as the site being down, a security problem or broken forms or booking, get priority attention around the clock from a real person on our team. Routine changes and non-emergency requests follow the normal update schedule during business hours. Response times are targets, not guaranteed instant fixes, but we start on emergencies as quickly as we can.</p></details>' + s[b:]
a, b = block('<details><summary>How billing works</summary>', 'details')
s = s[:a] + '<details><summary>How billing works</summary>' + ''.join('<p>' + J[k] + '</p>' for k in ('billing', 'example', 'zeroCommit', 'upCommit', 'partial')) + '</details>' + s[b:]
rep('<details><summary>Who owns the website?</summary><p>Pay upfront: Client owns the custom website deliverables once the setup fee is paid in full. $0 down:',
    '<details><summary>Who owns the website?</summary><p>' + J['ownUp'] + ' $0 down:')
a, b = block('<details><summary>Cancellations and refunds</summary>', 'details')
s = s[:a] + '<details><summary>Cancellations and refunds</summary>' + ''.join('<p>' + J[k] + '</p>' for k in ('canZero', 'canUp', 'canAfter', 'refunds')) + '</details>' + s[b:]

# ---------------------------------------------------------------- custom technology section (below the 3 cards)
SERV = ['Custom business websites', 'iOS and Android mobile applications', 'Secure customer accounts and portals', 'Owner and administrative dashboards',
        'Employee and dispatch management systems', 'Payment processing integrations', 'Subscription management systems', 'Business automation',
        'Automated text and email notifications', 'GPS and location-based functionality', 'Custom API integrations', 'Secure database and server infrastructure',
        'Ongoing maintenance and technical support', '24/7 priority technical support']
CUSTOM = '''<div class="ct reveal" id="custom-tech" aria-labelledby="ctTitle">
      <div class="ct-head"><h3 id="ctTitle">Need More Than a Website?</h3><p>From custom mobile applications to complete business management platforms, Riverbend builds technology around the way your business operates.</p></div>
      <ul class="ct-list">''' + ''.join(CHECK16 + x + '</li>' for x in SERV) + '''</ul>
      <p class="ct-note">These are capabilities we build, not a fixed bundle: every project includes only what your business needs.</p>
      <div class="ct-price"><h4>Personalized Pricing. Flexible Payment Options.</h4><p>Every business has different requirements, so we prepare a personalized proposal based on the scope, complexity, functionality and infrastructure your project needs. You can choose either way to pay:</p>
        <div class="ct-opts"><div><b>$0 down</b><span>A personalized monthly payment and agreement term, subject to project approval.</span></div><div><b>Upfront development</b><span>A one-time development payment, with personalized ongoing service costs.</span></div></div>
        <p class="ct-small">Nothing is agreed or charged until you approve a written proposal.</p></div>
      <div class="ct-cta"><button type="button" class="btn btn-amber" data-ct-open="consult">Book Your Free Consultation</button><button type="button" class="btn btn-outline" data-ct-open="quote">Request a Custom Quote</button></div>
      <form class="ct-form" id="ctForm" hidden novalidate>
        <p class="ct-form-h" id="ctFormH">Book your free consultation</p>
        <div class="ct-grid">
          <label>Business name<input name="Business Name" required maxlength="120" autocomplete="organization"></label>
          <label>Your name<input name="Contact Name" required maxlength="120" autocomplete="name"></label>
          <label>Phone<input name="Phone" type="tel" maxlength="40" autocomplete="tel"></label>
          <label>Email<input name="Email" type="email" maxlength="160" autocomplete="email"></label>
          <label>Type of business<input name="Business Type" maxlength="120" placeholder="Towing, restaurant, clinic..."></label>
          <label>Preferred payment option<select name="Preferred Payment Option"><option value="">Not sure yet</option><option>$0 down</option><option>Pay upfront</option></select></label>
        </div>
        <fieldset class="ct-need"><legend>What do you need? (pick any)</legend>
          <label><input type="checkbox" value="Website">Website</label><label><input type="checkbox" value="Mobile app">Mobile app</label><label><input type="checkbox" value="Customer portal">Customer portal</label><label><input type="checkbox" value="Owner portal or dashboard">Owner portal or dashboard</label><label><input type="checkbox" value="Not sure">Not sure yet</label>
        </fieldset>
        <label class="ct-wide">Tell us about your project<textarea name="Project Details" rows="3" maxlength="2000" placeholder="What should it do? Plain English is perfect."></textarea></label>
        <details class="ct-more"><summary>Add more details (optional)</summary>
          <div class="ct-grid">
            <label class="ct-wide">Desired features<textarea name="Desired Features" rows="2" maxlength="1000"></textarea></label>
            <label>Payment processing<select name="Payment Processing"><option value="">Not sure</option><option>Yes, take payments</option><option>No</option></select></label>
            <label>Subscriptions or memberships<select name="Subscriptions"><option value="">Not sure</option><option>Yes</option><option>No</option></select></label>
            <label class="ct-wide">Automation and integrations<textarea name="Automation and Integrations" rows="2" maxlength="1000" placeholder="Texts, emails, scheduling, accounting, GPS, other software..."></textarea></label>
          </div>
        </details>
        <p class="ct-err" id="ctErr" role="alert"></p>
        <button type="submit" class="btn btn-amber" id="ctSend">Send</button>
        <p class="ct-small">We reply within one business day. Sending this does not create an agreement or a charge.</p>
      </form>
      <div class="ct-done" id="ctDone" hidden role="status"><b>Thanks, we got it.</b><span>We’ll reach out within one business day to set up your free consultation.</span></div>
    </div>
    '''
rep('<div class="pr-terms reveal">', CUSTOM + '<div class="pr-terms reveal">')

CSS = '''
/* Custom technology (Agreement 3.0 pricing) */
.ct{max-width:1100px;margin:44px auto 10px;padding:34px 34px 30px;border:1px solid rgba(255,255,255,.16);border-radius:3px;background:linear-gradient(160deg,rgba(0,82,204,.30),rgba(8,12,22,.72) 55%);color:#f1f5f9}
.ct-head h3{font-size:clamp(1.7rem,3vw,2.4rem);margin:0 0 8px;letter-spacing:-.02em}.ct-head p{max-width:720px;color:#cbd5e1;margin:0 0 22px;font-size:1.02rem}
.ct-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:9px 22px}.ct-list li{display:flex;gap:8px;align-items:flex-start;font-size:.95rem}.ct-list svg{color:#60a5fa;flex:none;margin-top:4px}
.ct-note{margin:14px 0 0;font-size:.86rem;color:#94a3b8}
.ct-price{margin-top:26px;padding-top:22px;border-top:1px solid rgba(255,255,255,.14)}.ct-price h4{font-size:1.25rem;margin:0 0 6px}.ct-price>p{color:#cbd5e1;margin:0 0 14px;max-width:780px}
.ct-opts{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ct-opts>div{border:1px solid rgba(255,255,255,.16);border-radius:3px;padding:14px 16px;background:rgba(8,12,22,.5)}.ct-opts b{display:block;margin-bottom:4px;color:#fbbf24}.ct-opts span{font-size:.93rem;color:#e2e8f0}
.ct-small{font-size:.84rem;color:#94a3b8;margin:10px 0 0}
.ct-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
html:not(.rv-off) #pricing .ct-cta .btn-outline{background:transparent!important;border-color:rgba(255,255,255,.6)!important;color:#fff!important}html:not(.rv-off) #pricing .ct-cta .btn-outline:hover{background:rgba(255,255,255,.1)!important}
.ct-form{margin-top:22px;padding-top:20px;border-top:1px solid rgba(255,255,255,.14)}.ct-form-h{font-weight:700;font-size:1.1rem;margin:0 0 12px}
.ct-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}.ct-form label{display:flex;flex-direction:column;gap:5px;font-size:.88rem;font-weight:600;color:#e2e8f0}.ct-wide{grid-column:1/-1}
.ct-form input,.ct-form select,.ct-form textarea{font:inherit;font-weight:400;font-size:.95rem;padding:10px 12px;border-radius:3px;border:1px solid rgba(255,255,255,.22);background:rgba(8,12,22,.75);color:#f8fafc}
.ct-form input:focus,.ct-form select:focus,.ct-form textarea:focus{outline:2px solid #60a5fa;outline-offset:1px}
.ct-form label.ct-wide{margin-top:12px}.ct-need{border:0;padding:0;margin:14px 0 0;display:flex;flex-wrap:wrap;gap:8px 16px}.ct-need legend{font-size:.88rem;font-weight:600;margin-bottom:6px;color:#e2e8f0}.ct-need label{flex-direction:row;align-items:center;gap:7px;font-weight:500}
.ct-more{margin-top:12px}.ct-more summary{cursor:pointer;font-weight:600;color:#93c5fd}.ct-more .ct-grid{margin-top:10px}
.ct-err{color:#fca5a5;min-height:1.2em;margin:10px 0 6px;font-size:.9rem}.ct-done{margin-top:22px;padding:16px 18px;border:1px solid rgba(74,222,128,.45);border-radius:3px;background:rgba(22,101,52,.25)}.ct-done b{display:block;margin-bottom:4px}
@media (max-width:900px){.ct-list{grid-template-columns:1fr 1fr}}
@media (max-width:620px){.ct{padding:24px 18px}.ct-list,.ct-grid,.ct-opts{grid-template-columns:1fr}}
'''
rep('</style>\n</head>', CSS + '</style>\n</head>') if s.count('</style>\n</head>') == 1 else None
if '.ct-list{' not in s:
    i = s.find('</head>'); j = s.rfind('</style>', 0, i)
    s = s[:j] + CSS + s[j:]

CTJS = '''
  /* Custom technology inquiry: notification only, never an agreement or a charge */
  (function(){ const f=$('#ctForm'); if(!f) return;
    $$('[data-ct-open]').forEach(b=>b.addEventListener('click',()=>{ $('#ctFormH').textContent=b.dataset.ctOpen==='quote'?'Request a custom quote':'Book your free consultation'; f.dataset.kind=b.dataset.ctOpen; f.hidden=false; $('#ctDone').hidden=true; f.querySelector('input').focus(); }));
    f.addEventListener('submit',e=>{ e.preventDefault(); const err=$('#ctErr'); err.textContent='';
      const v=n=>(f.elements[n]&&f.elements[n].value||'').trim();
      if(!v('Business Name')||!v('Contact Name')){ err.textContent='Please add your business name and your name.'; return; }
      if(!v('Phone').replace(/\\D/g,'')&&!v('Email')){ err.textContent='Please add a phone number or an email so we can reach you.'; return; }
      if(v('Email')&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v('Email'))){ err.textContent='That email address does not look right.'; return; }
      const need=$$('.ct-need input:checked',f).map(x=>x.value).join(', ');
      const fields={'Business Name':v('Business Name'),'Contact Name':v('Contact Name'),'Phone':v('Phone'),'Email':v('Email'),'Business Type':v('Business Type'),'What They Need':need,
        'Desired Features':v('Desired Features'),'Payment Processing':v('Payment Processing'),'Subscriptions':v('Subscriptions'),'Automation and Integrations':v('Automation and Integrations'),
        'Preferred Payment Option':v('Preferred Payment Option'),'Project Details':(f.dataset.kind==='quote'?'[Custom quote request] ':'[Free consultation request] ')+v('Project Details')};
      const btn=$('#ctSend'); btn.disabled=true; btn.textContent='Sending...';
      rbSend('custom',fields).then(()=>{ f.hidden=true; f.reset(); $('#ctDone').hidden=false; $('#ctDone').focus&&$('#ctDone').setAttribute('tabindex','-1'); $('#ctDone').focus(); })
        .catch(()=>{ err.textContent='That did not go through. Please call or text (608) 306-0135, or try again.'; })
        .finally(()=>{ btn.disabled=false; btn.textContent='Send'; });
    });
  })();
'''
rep("  /* ---------- Service Agreement modal ---------- */", CTJS + "  /* ---------- Service Agreement modal ---------- */")

# ---------------------------------------------------------------- FAQ
def faq(q, ans):
    global s
    m = re.search(r'(<span class="fq-q">' + re.escape(q) + r'</span>.*?<div class="fq-a">)(.*?)(</div></details>)', s, flags=re.S)
    if not m:
        sys.exit('faq not found: ' + q)
    s = s[:m.start(2)] + ans + s[m.end(2):]
faq('What’s the difference between $0 down and paying upfront?',
    '<p>$0 Down: start with no upfront development fee. You save a card at checkout and nothing is charged until your website launches: then a prorated payment for the rest of that month, followed by 12 full monthly payments on the 1st, with a launch on the 1st counting as the first (Starter $149, Custom $249 or Premium $379 a month). After those 12 payments your rate drops to a lower care rate (Starter $109, Custom $179 or Premium $269 a month), month-to-month. Pay Upfront &amp; Save: pay a one-time development fee at checkout ($799, $1,499 or $2,499) and get the lowest monthly rate ($79, $119 or $179) with a shorter 6-month minimum, then month-to-month. Paying upfront saves $401, $781 or $981 over 2 years of continuous service. Both options include the same features and support for your package.</p>')
faq('What happens if I need help with my website?',
    '<p>All packages include support and unlimited routine website updates. Starter includes standard business-hours support, Custom includes priority business-hours support, and Premium includes 24/7 priority support for critical website emergencies with a real person on our team. Emergencies on Premium get priority attention around the clock, while routine changes follow the normal update schedule. ' + J['routine'] + '</p>')
faq('Will I own my website?',
    '<p>Pay upfront &amp; save: you own the custom website deliverables once the development fee is paid in full. $0 down: you own the custom website deliverables once all 12 required full monthly payments and any prorated launch charge have been paid. Ownership includes the original website designs, custom code, written content and other original deliverables created specifically for you, subject to any separately disclosed exclusions. You own your domain from day one. Some websites use third-party software, licensed fonts, themes, plugins, stock photography, integrations or other services. Those items remain subject to their own licenses. Ownership of the custom website does not transfer ownership of third-party software or of Riverbend’s pre-existing proprietary tools. Hosting, ongoing maintenance, support and third-party subscriptions are separate services. When you are eligible for ownership and decide to leave Riverbend, Riverbend provides the transferable website files and reasonable domain-transfer help within 10 business days after all outstanding obligations are resolved, subject to third-party restrictions.</p>')
faq('What if I need to cancel?',
    '<p>$0 down: you commit to 12 full monthly payments. If you cancel before they are complete, the full monthly payments remaining in the commitment become due as an early-cancellation balance. We send you a written statement and an invoice for that balance; it is not charged to your saved card automatically. The custom website deliverables transfer to you once it is paid. Pay upfront &amp; save: you commit to 6 full monthly payments, and the same early-cancellation balance applies to any of the 6 that remain. After your minimum commitment, you may cancel anytime with 30 days’ written notice. Billing continues only through the 30-day notice period: the final monthly charge, prorated through the date the cancellation takes effect, is charged automatically on the 1st of that month, and nothing is charged for any period after that. If a monthly payment already collected covers days after the date the cancellation takes effect, we refund the part covering those days, calculated by the day, to your card within 5 business days. Development fee refunds (pay upfront &amp; save): full refund if you cancel before we begin design work; 50% refund if you cancel after design work begins but before the first preview is delivered; after the first preview is delivered, the development fee is non-refundable because the custom work has been completed. If we cannot deliver the website, the development fee is refunded in full.</p>')
faq('When am I billed?', '<p>' + J['billing'] + ' ' + J['example'] + ' ' + J['partial'] + '</p>')

# ---------------------------------------------------------------- agreement window
rep('<small class="ag-ver">Version 2.1</small>', '<small class="ag-ver">Version 3.0</small>')
for t in ('starter', 'custom', 'premium'):
    T = P[t]
    s = re.sub(r'(<span class="pr" id="pr%s">)[^<]*(</span>)' % T['n'], r'\g<1>$0 down + %s/mo\g<2>' % usd(T['zero']), s, count=1)
rep('<small>1 update a month, standard email support.</small>', '<small>Unlimited routine updates, standard business-hours support.</small>')
rep('<small>3 updates a month, priority business-hours support. Most popular.</small>', '<small>Enhanced design and functionality, priority business-hours support. Recommended.</small>')
rep('<small>Unlimited updates and 24/7 support availability.</small>', '<small>Advanced design and functionality, 24/7 priority support for emergencies.</small>')
rep('''        <label id="pkOnce"><input type="radio" name="agPay" value="once" checked><span class="pc">
          <b>Pay upfront</b><small>Setup fee at checkout, then a lower month-to-month rate. 30 days’ notice to cancel.</small></span></label>
        <label id="pkZero"><input type="radio" name="agPay" value="zero"><span class="pc">
          <b>$0 down</b><small>Nothing at signing. Prorated payment at launch, then 12 full monthly payments.</small></span></label>''',
    '''        <label id="pkZero"><input type="radio" name="agPay" value="zero" checked><span class="pc">
          <b>$0 down</b><small>Nothing at signing. Prorated payment at launch, then 12 full monthly payments (12-month minimum).</small></span></label>
        <label id="pkOnce"><input type="radio" name="agPay" value="once"><span class="pc">
          <b>Pay upfront &amp; save</b><small>Development fee at checkout, then a lower monthly rate. 6-month minimum.</small></span></label>''')
rep('<div><small>Due at checkout</small><b id="sumDue">$499</b></div>', '<div><small>Due at checkout</small><b id="sumDue">$0</b></div>')
rep('<p style="margin-top:6px">Example: a Starter $0-down client whose website launches on November 16 pays $109 ÷ 30 × 15 = $54.50 on November 16, then $109 on December 1 and on the 1st of every month after.</p>',
    '<p style="margin-top:6px">' + J['example'] + '</p><p style="margin-top:6px">' + J['partial'] + '</p>')
rep('''<li>Fully custom website design and development, with pages based on the agreed business requirements (no per-page pricing)</li>
            <li>Mobile-friendly design, hosting &amp; SSL, SEO foundation, and website security &amp; maintenance</li>''',
    '<li>' + J['included'] + '</li>\n            <li>' + J['onboarding'] + '</li>\n            <li>' + J['customTech'] + '</li>')
rep('<p style="margin-top:8px">An update is one change request that takes up to 30 minutes of work, such as changing business hours, updating pictures, changing text, updating contact information, or adding to or modifying existing content. Unused updates do not roll over to the next month.</p>',
    '<p style="margin-top:8px" id="agFeat"></p><p style="margin-top:8px">' + J['routine'] + '</p>')
rep('<p id="ownStarter"><strong>Pay upfront:</strong> Client owns the custom website deliverables once the setup fee is paid in full.</p>',
    '<p id="ownStarter"><strong>Pay upfront &amp; save:</strong> Client owns the custom website deliverables once the development fee is paid in full.</p>')
# Section 7 and 9 text in the window
rep('to save a credit or debit card for automatic payments (and, for pay-upfront clients, to pay the setup fee). Development does not begin until this is complete. Riverbend never sees or stores full card numbers. Before saving the card, Client is shown the amounts, the payment schedule, the automatic renewal terms and the cancellation process, and must check a separate payment authorization.</p>',
    J['pay1'].split('Immediately after signing, Client is taken to Square’s secure checkout ', 1)[1].replace('to save', 'to save', 1) + '</p>')
m = re.search(r'<p style="margin-top:6px">Charged automatically to the saved card:.*?</p>', s, flags=re.S)
s = s[:m.start()] + '<p style="margin-top:6px">' + J['pay2'] + '</p>' + s[m.end():]
rep('Any remaining balance on a $0-down commitment is handled under the cancellation terms.', 'Any remaining balance on a minimum commitment is handled under the cancellation terms.')
m = re.search(r'<h3><i>9</i>Refunds</h3>\s*<p>.*?</p>', s, flags=re.S)
s = s[:m.start()] + '<h3><i>9</i>Refunds</h3>\n          <p>' + J['refunds'] + '</p>' + s[m.end():]
m = re.search(r'I have read and agree to this agreement \(Version 2\.1\)[^<]*', s)
if not m:
    sys.exit('signing checkbox text not found')
s = s[:m.start()] + J['checkbox'].split('I’m authorized to sign for this business. ', 1)[1] + s[m.end():]

# window script: prices, terms, $0 down first
TJS = 'const TIERS=' + json.dumps({k: {'n': P[k]['n'], 'once': P[k]['once'], 'care': P[k]['care'], 'zero': P[k]['zero'], 'after': P[k]['after'], 'save': P[k]['save'], 'upd': P[k]['upd'], 'feat': P[k]['features'], 'big': P[k]['big'], 'extra': P[k]['extra']} for k in P}, ensure_ascii=False) + ';'
m = re.search(r'const TIERS=\{\n.*?\n  \};', s, flags=re.S)
s = s[:m.start()] + TJS + s[m.end():]
m = re.search(r'const TXT=\{.*?\};', s, flags=re.S)
s = s[:m.start()] + 'const TXT=' + json.dumps({'zeroCommit': J['zeroCommit'], 'upCommit': J['upCommit'], 'canZero': J['canZero'] + ' ' + J['canAfter'], 'canUp': J['canUp'] + ' ' + J['canAfter']}, ensure_ascii=False) + ';' + s[m.end():]
rep("""    return {name:T.n+' ('+usd(T.once)+' setup + '+usd(T.care)+'/mo on the 1st, month-to-month)',due:usd(T.once),mo:usd(T.care)+'/mo',moLbl:'Monthly on the 1st',term:'Month-to-month',text:TXT.upCommit+' Paying upfront saves '+usd(T.save)+' over the first 12 months compared with $0 down.',cancel:TXT.canUp,price:T.care}; }""",
    """    return {name:T.n+' ('+usd(T.once)+' development fee + '+usd(T.care)+'/mo on the 1st, 6-month minimum: 6 full payments)',due:usd(T.once),mo:usd(T.care)+'/mo',moLbl:'Monthly on the 1st',term:'6 full payments',text:TXT.upCommit+' Paying upfront saves '+usd(T.save)+' over 24 months of continuous service, compared with $0 down (12 months at the monthly rate and 12 at the care rate).',cancel:TXT.canUp,price:T.care}; }""")
rep("""if(pay==='zero') return {name:T.n+' ($0 Down + '+usd(T.zero)+'/mo on the 1st, 12 full payments)'""", """if(pay==='zero') return {name:T.n+' ($0 Down + '+usd(T.zero)+'/mo on the 1st, 12-month minimum: 12 full payments, then '+usd(T.after)+'/mo care rate)'""")
rep("""    if(pay==='once') rows.push('<li>At checkout, right after signing: <b>'+usd(T.once)+'</b> setup fee</li>');""", """    if(pay==='once') rows.push('<li>At checkout, right after signing: <b>'+usd(T.once)+'</b> development fee</li>');""")
rep("""(pay==='zero'?', and it counts as payment 1 of 12':'')""", """', and it counts as payment 1 of '+(pay==='zero'?12:6)""")
rep("""    else rows.push('<li>Then <b>'+usd(price)+'</b> on the 1st of every month starting '+fmtD(b.full?new Date(L.getFullYear(),L.getMonth()+1,1):b.next)+', month-to-month, cancel with 30 days’ written notice</li>');""",
    """    else { const firstFull=b.full?L:b.next; const lastFull=new Date(firstFull.getFullYear(),firstFull.getMonth()+5,1);
      rows.push('<li>6 full payments of <b>'+usd(price)+'</b>: '+fmtD(firstFull)+' through '+fmtD(lastFull)+' (6-month minimum)</li>');
      rows.push('<li>Then month-to-month at '+usd(price)+' until you cancel with 30 days’ written notice</li>'); }""")
rep("""    $('#growthExtras').textContent=T.extra; $('#agUpd').textContent=T.upd;""", """    $('#growthExtras').textContent=T.extra; $('#agUpd').textContent=T.upd; $('#agFeat').textContent=T.feat;""")
rep("""    Object.keys(TIERS).forEach(x=>{ const X=TIERS[x]; $('#pr'+X.n).textContent=pay==='zero'?'$0 down + '+usd(X.zero)+'/mo':usd(X.once)+' + '+usd(X.care)+'/mo';""",
    """    Object.keys(TIERS).forEach(x=>{ const X=TIERS[x]; $('#pr'+X.n).textContent=pay==='zero'?'$0 down + '+usd(X.zero)+'/mo':usd(X.once)+' + '+usd(X.care)+'/mo';""")
rep("""k=LEGACY[k]||k||'starter-once'; let [t,pay]=k.split('-'); if(!TIERS[t]) t='starter'; if(pay!=='zero') pay='once';""",
    """k=LEGACY[k]||k||'starter-zero'; let [t,pay]=k.split('-'); if(!TIERS[t]) t='starter'; if(pay!=='once') pay='zero';""")
rep("""function curKey(){ const t=($('input[name="agPlan"]:checked')||{}).value||'starter', pay=($('input[name="agPay"]:checked')||{}).value||'once'; return t+'-'+pay; }""",
    """function curKey(){ const t=($('input[name="agPlan"]:checked')||{}).value||'starter', pay=($('input[name="agPay"]:checked')||{}).value||'zero'; return t+'-'+pay; }""")
rep("  setPlan('starter');", "  setPlan('starter-zero');")
rep("rows.push('<li>Website ownership after '+fmtD(lastFull)+' payment, then month-to-month at '+usd(price)+' until you cancel with 30 days’ written notice</li>'); }",
    "rows.push('<li>Website ownership after '+fmtD(lastFull)+' payment, then month-to-month at your <b>'+usd(T.after)+'</b> care rate from '+fmtD(new Date(lastFull.getFullYear(),lastFull.getMonth()+1,1))+' until you cancel with 30 days’ written notice</li>'); }")
rep("'Agreement Version':'2.1'", "'Agreement Version':'3.0'")

# ---------------------------------------------------------------- chat assistant
m = re.search(r'const DATA=Object\.freeze\((\{.*?\})\);\n', s)
D = json.loads(m.group(1))
KB = {e['id']: e for e in D['kb']}
def ans(i, a):
    if i not in KB:
        sys.exit('kb missing ' + i)
    KB[i]['a'] = a
ans('price', 'Every website is 100% custom with no per-page pricing, and every package includes unlimited routine updates, secure hosting and ongoing support. Three packages, two ways to pay:\n\n<b>Starter</b>: $149/month with $0 down, then $109/month after 12 months. Or $799 upfront + $79/month (save $401 over 2 years).\n<b>Custom</b>: $249/month with $0 down, then $179/month after 12 months. Or $1,499 upfront + $119/month (save $781). Recommended.\n<b>Premium</b>: $379/month with $0 down, then $269/month after 12 months. Or $2,499 upfront + $179/month (save $981). Includes 24/7 priority support for critical website emergencies.\n\n$0 down has a 12-month minimum; paying upfront has a 6-month minimum. Both go month-to-month after that.')
ans('ess', '<b>Starter</b> is $149/month with $0 down (12-month minimum), then a $109/month care rate. Or a $799 one-time development fee + $79/month (6-month minimum). It includes a professionally designed custom website, unlimited routine website updates, secure hosting and maintenance, and standard business-hours support.')
ans('gro', '<b>Custom</b> is our recommended package: $249/month with $0 down (12-month minimum), then a $179/month care rate. Or a $1,499 one-time development fee + $119/month (6-month minimum). It includes everything in Starter plus enhanced custom design, expanded website functionality, more personalized user experiences and priority business-hours support.')
ans('par', '<b>Premium</b> is $379/month with $0 down (12-month minimum), then a $269/month care rate. Or a $2,499 one-time development fee + $179/month (6-month minimum). It includes everything in Custom plus premium custom development, advanced interactive design, 3D animations and visual effects where appropriate, advanced functionality, and 24/7 priority support for critical website emergencies (routine changes follow the normal business-hours schedule).')
ans('which', 'A quick guide:\n\n• Need a great, reliable site? <b>Starter</b>.\n• Want a more personalized site that stands out? <b>Custom</b>, our recommended package.\n• Want advanced design, interactive features and 24/7 emergency support? <b>Premium</b>.\n\nEvery package is fully custom with unlimited routine updates. If you’re unsure, request a free web preview and we’ll help you decide.')
ans('first', 'All monthly payments are billed on the 1st. On <b>$0 down</b>, nothing is charged at signing or checkout (you save a card); when your website goes live you pay a prorated amount for the rest of that month, then 12 full monthly payments start on the next 1st (a launch on the 1st counts as the first). <b>Paying upfront</b>, the development fee is charged at checkout right after signing, the prorated monthly fee is charged at launch, then 6 full monthly payments start on the next 1st.')
ans('hidden', 'There are no hidden fees. Your plan price covers your website, hosting, SSL security and unlimited routine updates. Optional add-ons and larger custom projects are always quoted in writing, and nothing is charged unless you approve the quote first.')
ans('annual', 'Paying upfront means a one-time development fee, a lower monthly rate and a 6-month minimum; $0-down packages are billed monthly with a 12-month minimum. Both go month-to-month after the minimum. If you’d prefer a different arrangement, please contact us and we’ll discuss what’s possible.')
ans('contract', '<b>$0 down</b>: a prorated launch payment, then 12 full monthly payments starting on the next 1st (a launch on the 1st counts as the first), then month-to-month at a lower care rate.\n<b>Pay upfront &amp; save</b>: a one-time development fee, then 6 full monthly payments, then month-to-month.\n\nAfter the minimum, cancel anytime with 30 days’ written notice. Every term is in plain English in the service agreement on this site.')
ans('cancel', '<b>$0 down</b>: you commit to 12 full monthly payments. <b>Pay upfront &amp; save</b>: you commit to 6. If you cancel before your minimum is complete, the remaining full monthly payments become due as an early-cancellation balance; we send a written statement and an invoice, and it is never charged to your card automatically. After the minimum, you may cancel anytime with 30 days’ written notice; the final month is prorated through the date the cancellation takes effect, and nothing is charged after that.')
ans('own', '<b>Pay upfront &amp; save</b>: you own the custom website deliverables once the development fee is paid in full. <b>$0 down</b>: you own the custom website deliverables once all 12 required full monthly payments and any prorated launch charge have been paid. Ownership includes the original website designs, custom code, written content and other original deliverables created specifically for you, subject to any separately disclosed exclusions. You own your domain from day one. Third-party items like licensed fonts, plugins and stock photos stay under their own licenses.')
ans('updates', 'Just text or email us what you’d like changed. Every package includes <b>unlimited routine updates</b>, with no monthly limit and no per-update charge:\n\n• <b>Starter</b>: within 3 business days\n• <b>Custom</b>: within 2 business days\n• <b>Premium</b>: within 1 business day\n\nRoutine updates are changes to existing content, such as business hours, photos, text, contact info, menus, existing services and events. Bigger projects like new systems or redesigns outside your package are quoted in writing first.')
ans('redesign', 'Premium includes major redesigns, custom features and new functionality within the agreed package and project scope, planned and scheduled with you. Custom includes select new features like forms, galleries, booking, menus and integrations. On Starter, bigger work is quoted in writing at $65 an hour, and nothing is charged unless you approve the quote first.')
ans('google', 'Every website includes foundational SEO setup and Google Business Profile setup assistance. Custom adds local search optimization, and Premium adds advanced ongoing SEO management. Google profile management on its own is available for $99 per month.')
ans('zerodown', 'Every package can start for <b>$0 down</b>: Starter $149, Custom $249 or Premium $379 a month for 12 months, then it drops to a care rate of $109, $179 or $269. Nothing is charged at signing. When your website launches you pay a prorated amount for the rest of that month, then 12 full monthly payments begin on the next 1st (a launch on the 1st counts as the first). Your custom website is yours after all 12 full payments and any prorated launch charge.')
ans('support', 'Starter includes standard business-hours support, Custom includes priority business-hours support, and <b>Premium</b> includes 24/7 priority support for critical website emergencies, with a real person on our team, wherever you are. Emergencies like the site being down or forms not working get priority attention around the clock. Routine changes follow the normal update schedule.')
ans('billing', 'All recurring payments are billed on the <b>1st of each month</b>. When your website launches mid-month, your first payment is prorated: monthly price ÷ days in the month × days left (counting launch day). Example: Starter at $149 launching November 16 pays $74.50 that day, then $149 on December 1 and every 1st after. The prorated payment is in addition to your 12 (or 6) full monthly payments. On $0 down, the monthly rate drops to your care rate after the 12th full payment.')
ans('refund', 'Development fee refunds: full refund if you cancel before we begin design work, 50% if design work has started but you haven’t received your first preview, and non-refundable after the first preview is delivered, since the custom work is done. If we can’t deliver your website, you get a full refund.')
ans('hours', 'You can text or email anytime. We respond within one business day, and routine updates are handled within your package’s turnaround time.')
KB['ess']['p'] = [x for x in KB['ess']['p'] if x not in ('499', '$499', '$50', '50 a month', '109', '$109', '79', '$79')] + ['799', '$799', '$79', '79 a month', '149', '$149', '109', '$109', 'development fee', 'care rate']
KB['gro']['p'] = [x for x in KB['gro']['p'] if x not in ('999', '$999', '$75', '179', '$179', 'unlimited updates')] + ['1499', '$1,499', '$1499', '$119', '249', '$249', '179', '$179', 'recommended']
KB['par']['p'] = [x for x in KB['par']['p'] if x not in ('2499', '$2,499', '$2499', '349', '$349', '299', '$299', '2 hours', 'two hours', '$179')] + ['2499', '$2,499', '$2499', '$179 a month', '379', '$379', '269', '$269', '3d', 'animations']
D['kb'].append({'id': 'customtech', 'p': ['app', 'mobile app', 'build an app', 'iphone app', 'android app', 'ios app', 'portal', 'customer portal', 'owner portal', 'dashboard', 'admin dashboard', 'software', 'custom software', 'dispatch', 'dispatch system', 'employee app', 'booking system', 'subscription system', 'automation', 'api', 'integration', 'more than a website', 'custom quote', 'consultation'],
                'a': 'Yes. Beyond websites, we build <b>custom technology</b>: iOS and Android apps, secure customer accounts and portals, owner dashboards, employee and dispatch systems, payment and subscription systems, automation, text and email notifications, GPS features and custom API integrations.\n\nPricing is personalized to each project, with $0-down or upfront payment options. Tap <b>Book Your Free Consultation</b> in the pricing section and we’ll put together a proposal. Nothing is agreed or charged until you approve it.',
                'l': ['pricing']})
newdata = json.dumps(D, ensure_ascii=False, separators=(',', ':'))
s = s[:m.start(1)] + newdata + s[m.end(1):]

# ---------------------------------------------------------------- final audit
left = []
for pat in (r'\$349\b', r'\$499\b', r'\$999\b', r'\$139\b', r'\$229\b', r'\$329\b', r'\$699\b', r'\$50/m', r'\$75/m', r'\$100/m', r'updates? (?:per|a) month', r'roll over', r'Additional updates are \$35', r'\$54\.50', r'No 12-month commitment', r'no annual service commitment', r'Save \$209', r'save \$209', r'Version 2\.1'):
    for mm in re.finditer(pat, s):
        left.append((pat, s[max(0, mm.start() - 60):mm.end() + 40].replace('\n', ' ')))
OUT.write_text(s)
print('wrote', OUT.relative_to(ROOT))
for l in left:
    print('LEFT', l)
