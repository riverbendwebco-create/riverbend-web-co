"""Builds a client's private e-sign agreement page (sign/<slug>/index.html) and the signed-PDF
template (apps-script/agreement-<slug>.html) from ONE agreement body, so the page the client signs and
the PDF they receive always say the same thing. Same look and signing flow as the Titze's page.

Website-only agreement with two payment options (the wording follows Agreement 3.1, Starter package):
  $0 down  : `z` a month, 12-month minimum
  Upfront  : `up` development fee at signing, then `then` a month, 6-month minimum

To change a client's prices: edit that client in CLIENTS below, run  python3 tools/custom_agreement.py
and also update the same numbers in the CUSTOM_AGREEMENTS entry in apps-script/backend.js (the server never
takes prices or wording from the page). Version must change when the wording or prices change.
Run: python3 tools/custom_agreement.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent

CLIENTS = [
    dict(slug='bigbills', id='bigbills-2026-12-16', version='2026-12-16 / BB Rev. 1',
         short="Big Bill's", dba="Big Bill's Sandwich Shop and Coffee Bar",
         z=139, up=250, then=109, riverbend_date='December 16, 2026'),
    dict(slug='psychic-chakra-center', id='psychic-chakra-2026-12-18', version='2026-12-18 / PC Rev. 1',
         short='Psychic Chakra Center', dba='Psychic Chakra Center',
         z=169, up=200, then=140, riverbend_date='December 18, 2026'),
]

src = (root / 'tools' / 'titzes_agreement.py').read_text()
PAGE0 = re.search(r"PAGE = r'''(.*?)\n'''", src, re.S).group(1)
TPL0 = re.search(r"TEMPLATE = r'''(.*?)\n'''", src, re.S).group(1)
hp = (root / 'tools' / 'homepage_source.html').read_text()
logos = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    re.search(r'<symbol id="%s".*?</symbol>' % k, hp, re.S).group(0) for k in ('rw-dark', 'rw-light')) + '</svg>'

def M(n): return '${:,}'.format(n)

def body(c):
    z, up, th = c['z'], c['up'], c['then']
    save12 = (z - th) * 12
    first_z, first_up = z * 12, up + th * 12
    less = first_z - first_up
    ex = z / 30 * 15
    exs = '${:,.2f}'.format(ex)
    return f'''<h2>1. Package and payment option</h2>
<table class="kv pr"><tr><td></td><td><b>$0 Down (12-month minimum)</b></td><td><b>Pay Upfront &amp; Save (6-month minimum)</b></td></tr>
<tr><td>Starter website</td><td>{M(z)}/month</td><td>{M(up)} development fee + {M(th)}/month</td></tr>
<tr><td>Paying upfront saves</td><td colspan="2">{M(save12)} a year in monthly fees. Including the development fee, paying upfront also costs {M(less)} less over the first 12 months of full payments.</td></tr></table>
<p>All recurring monthly payments are billed on the 1st of each month. When the website goes live, Riverbend charges a prorated amount for the rest of that calendar month, counting the launch day: monthly price divided by days in that month times days remaining (including launch day), rounded to the nearest cent. Regular full monthly payments begin on the 1st of the following month. If the website launches on the 1st, the full monthly amount is charged that day instead, and there is no separate prorated charge.</p>
<p>Example: a $0-down client whose website launches on November 16 pays {M(z)} / 30 x 15 = {exs} on November 16, then {M(z)} on December 1 and on the 1st of every month after through the 12th full payment.</p>
<p><b>$0 down:</b> Nothing is charged at signing; Client saves a card for future payments. The 12-month minimum commitment is 12 full monthly payments of {M(z)}. If the website launches on any day other than the 1st, the prorated launch charge covers only the rest of that month and is not one of the 12; the 12 full monthly payments are charged on the 1st of each month beginning the 1st after launch. After the 12th full payment, service continues automatically month-to-month at the same rate until Client cancels with 30 days' written notice.</p>
<p><b>Pay upfront and save:</b> The one-time development fee of {M(up)} is paid at signing through Square's secure payment process, when Client also saves a card. Development does not begin until it is paid. At launch, Riverbend charges the prorated monthly service fee (or the full {M(th)} if the website launches on the 1st), and regular monthly billing of {M(th)} begins on the following 1st. The 6-month minimum commitment is 6 full monthly payments, counted the same way. After the 6th full payment, service continues automatically month-to-month at the same rate until Client cancels with 30 days' written notice.</p>
<p>The payment option Client selects is recorded in Section 10. Prices exclude any legally required taxes, which will be disclosed on invoices. No other fees or separately quoted work are charged without Client's prior written approval.</p>

<h2>2. Website services included</h2>
<p>Included: a fully custom website design and development based on the agreed business requirements (no per-page pricing); desktop and mobile optimization; secure managed hosting and SSL; unlimited routine website updates, completed within 3 business days with standard business-hours support; ongoing maintenance; website security monitoring; foundational SEO setup; and Google Business Profile setup assistance. Setup includes a discovery call and planning, writing help and photo editing, domain, hosting and SSL setup, testing, launch and a walkthrough.</p>
<p>Routine updates are changes to existing website content, such as business hours, photos, text, contact information, menus, existing services, events and other existing content. There is no monthly limit and no per-update charge. New features, redesigns and larger work, custom mobile apps, customer or owner portals, dashboards and other custom software are not included. They are quoted in writing at $65 per hour or as a project, and nothing is charged for them unless Client approves the quote before work begins. Social media marketing is not part of this agreement and can be added only by a separate written agreement.</p>

<h2>3. Launch</h2>
<p>Riverbend's target is to launch within 7 business days. Client provides logo, hours, menu or services and other materials within 5 days of signing, and Riverbend delivers a live preview within 3 to 5 business days. Late or missing materials, slow approvals, or changes to the project scope may extend the timeline.</p>

<h2>4. Website ownership</h2>
<p><b>Pay upfront and save:</b> Client owns the custom website deliverables once the development fee is paid in full.</p>
<p><b>$0 down:</b> Client owns the custom website deliverables once all 12 required full monthly payments and any prorated launch charge have been paid.</p>
<p>Ownership includes the original website designs, custom code, written content and other original deliverables created specifically for Client, subject to any separately disclosed exclusions. Client owns their domain from day one. Some websites use third-party software, licensed fonts, themes, plugins, stock photography, integrations or other services. Those items remain subject to their own licenses. Ownership of the custom website does not transfer ownership of third-party software or of Riverbend's pre-existing proprietary tools. Hosting, ongoing maintenance, support and third-party subscriptions are separate services. When Client is eligible for ownership and decides to leave Riverbend, Riverbend provides the transferable website files and reasonable domain-transfer help within 10 business days after all outstanding obligations are resolved, subject to third-party restrictions.</p>

<h2>5. Term and cancellation</h2>
<p><b>$0 down:</b> Client commits to 12 full monthly payments. If Client cancels before they are complete, the full monthly payments remaining in the commitment become due as an early-cancellation balance. Riverbend sends Client a written statement and an invoice for that balance; it is not charged to the saved card automatically. The custom website deliverables transfer once it is paid. After the 12th full payment, Client may cancel anytime with 30 days' written notice.</p>
<p><b>Pay upfront and save:</b> Client commits to 6 full monthly payments. If Client cancels before they are complete, the full monthly payments remaining in the commitment become due as an early-cancellation balance, invoiced the same way and never automatically charged. After the 6th full payment, Client may cancel anytime with 30 days' written notice.</p>
<p><b>After the minimum commitment (either option):</b> billing continues only through the 30-day notice period: the final monthly charge, prorated through the date the cancellation takes effect, is charged automatically on the 1st of that month, and nothing is charged for any period after that. If a monthly payment already collected covers days after the date the cancellation takes effect, Riverbend refunds the part covering those days, calculated by the day, to the card within 5 business days. Client's domain remains Client's property in every case.</p>

<h2>6. Payments</h2>
<p>After signing, Riverbend sends Client a secure Square link to save a credit or debit card for automatic payments (and, for pay-upfront clients, to pay the development fee). Development does not begin until this is complete. Riverbend never sees or stores full card numbers, and recurring card charges require the cardholder's separate, affirmative authorization through Square before the card is saved.</p>
<p>Charged automatically to the saved card: (a) for pay-upfront clients, the development fee at checkout; (b) the prorated launch charge, or the full monthly fee for a launch on the 1st, when billing starts at launch; (c) the monthly fee on the 1st of each month; and (d) after a cancellation notice, the final prorated month. Not charged automatically: a missed monthly payment (Client pays it on the secure invoice link Square sends), work quoted in writing, and any early-cancellation balance. Riverbend sends an invoice for these.</p>
<p><b>If a monthly payment fails:</b> On the 1st, Square emails Client an invoice with a secure payment link and Riverbend emails Client a link to update the saved card. On the 3rd, Riverbend sends a reminder if unpaid. The grace period ends the 5th; on the 6th, a past-due notice is sent. On the 10th, a final warning may be issued that maintenance, routine updates and non-emergency support may be suspended. From the 15th, Riverbend may suspend those non-essential ongoing services until payment is received. No late fee is added. The website is not taken offline automatically and the domain is never withheld; interrupting hosting requires a separate notice, a reasonable chance to resolve the balance and approval by a Riverbend owner. At 30 days past due, Riverbend may begin termination after written notice and an opportunity to resolve the balance. Once the overdue balance is paid, suspended services are restored within one business day where technically possible, with no reinstatement fee. Reasonable payment arrangements can be approved by a Riverbend owner.</p>

<h2>7. Refunds</h2>
<p>Development fee (pay upfront and save): full refund if Client cancels before Riverbend begins design work; 50% refund if Client cancels after design work begins but before the first preview is delivered; after the first preview is delivered, the development fee is non-refundable because the custom work has been completed. If Riverbend cannot deliver the website, the development fee is refunded in full. Monthly service fees are not charged for periods after cancellation takes effect; if one was already collected, the part covering days after that date is refunded to the card within 5 business days.</p>

<h2>8. Client-provided materials and confidentiality</h2>
<p>Client is responsible for the materials they provide (logos, photos, text, prices and business information): Client confirms they have the right to use them and that they are accurate. Riverbend may decline content it believes is unlawful or infringes someone else's rights. Each party will protect the other's nonpublic business information and use reasonable safeguards for shared access.</p>

<h2>9. Electronic records, notices and agreement terms</h2>
<p>Written notices may be sent to Riverbend at riverbendwebco@gmail.com and to Client at the email below. Both parties consent to electronic records and signatures and intend them to be binding. When Client signs, Riverbend records the signer's name and drawn or typed signature, the business name, address, phone and email entered, the selected payment option, the date and time of signing and the agreement version. A PDF copy of the signed agreement is emailed to Client and kept by Riverbend. This agreement is the entire agreement for these services. Changes must be agreed in writing by both parties. Iowa law applies, subject to mandatory applicable law. If a provision is unenforceable, the remainder continues to apply.</p>'''

def build(c):
    z, up, th = c['z'], c['up'], c['then']
    page = PAGE0.replace('<!--RW_LOGOS-->', logos)
    def rep(a, b, n=1):
        nonlocal page
        assert page.count(a) >= 1, a[:60]
        page = page.replace(a, b)
    rep("Titze's | Riverbend Web Co.", c['short'] + " | Riverbend Web Co.")
    rep("<h1>Service agreement for Titze's</h1>", "<h1>Service agreement for %s</h1>" % c['short'])
    rep('<p class="sub">Custom website and optional marketing services. Read the agreement, fill in your details, choose marketing yes or no, and sign below.</p>',
        '<p class="sub">Custom website service. Read the agreement, fill in your details, choose your payment option, and sign below.</p>')
    t0 = page.index('<div class="tiles">'); t1 = page.index('</p>', page.index('class="total"')) + 4
    page = page[:t0] + ('<div class="tiles" style="grid-template-columns:repeat(2,1fr)">\n'
        '      <div class="tile"><b>%s down</b><span>%s a month, 12-month minimum</span></div>\n'
        '      <div class="tile"><b>%s down</b><span>Then %s a month, 6-month minimum</span></div>\n    </div>\n'
        '    <p class="total">Choose one option when you sign. Prices exclude applicable tax.</p>') % ('$0', M(z), M(up), M(th)) + page[t1:]
    page = re.sub(r'\n\s*<a class="dl" href="/sign/titzes/[^"]*"[^>]*>Download the unsigned PDF</a>', '', page)
    rep('<div class="ag">__BODY__</div>', '<div class="ag">' + body(c) + '</div>')
    rep('12. Client information and marketing election', '10. Client information and payment option')
    rep("(doing business as Titze's)", '(doing business as %s)' % c['dba'].replace("'", "'"))
    a0 = page.index('<div class="sig"><label class="l">Social media marketing')
    a1 = page.index('</div>\n      </div>', a0) + len('</div>\n      </div>')
    opt = ('<div class="sig"><label class="l">Payment option, select one before signing</label>\n'
        '        <div class="choice" role="radiogroup" aria-label="Payment option">\n'
        '          <label class="opt"><input type="radio" name="mk" value="zero"><div><b>$0 down, %s/month</b><span>Nothing charged at signing. 12-month minimum, then month-to-month.</span></div></label>\n'
        '          <label class="opt"><input type="radio" name="mk" value="upfront"><div><b>%s down, then %s/month</b><span>Development fee paid at signing. 6-month minimum, then month-to-month.</span></div></label>\n'
        '        </div>\n      </div>') % (M(z), M(up), M(th))
    page = page[:a0] + opt + page[a1:]
    rep('December 15, 2026', c['riverbend_date'])
    rep('accept the fees, initial commitment and marketing choice above', 'accept the fees, minimum commitment and payment option above')
    rep("var ID='titzes-2026-12-15';", "var ID='%s';" % c['id'])
    rep("return fail('Choose YES or NO for marketing.');", "return fail('Choose a payment option.');")
    rep('marketing:mk.value,', 'plan:mk.value,')
    assert 'itze' not in page, 'leftover Titze reference'
    tpl = TPL0.replace('__BODY__', body(c)).replace('__VERSION__', c['version'])
    tpl = tpl.replace("Service agreement for Titze's", 'Service agreement for ' + c['short'])
    tpl = tpl.replace(". Custom website and optional marketing services.", ". Custom website service.")
    tpl = tpl.replace("operating as Titze's.", "operating as %s." % c['dba'])
    r0 = tpl.index('<table class="kv pr">'); r1 = tpl.index('</table>', r0) + 8
    tpl = tpl[:r0] + ('<table class="kv pr"><tr><td>$0 Down</td><td>%s/month, 12-month minimum</td></tr><tr><td>Pay Upfront &amp; Save</td><td>%s development fee, then %s/month, 6-month minimum</td></tr></table>' % (M(z), M(up), M(th))) + tpl[r1:]
    tpl = tpl.replace('identified in Section 12', 'identified in Section 10')
    tpl = tpl.replace('12. Client information and marketing election', '10. Client information and payment option')
    tpl = tpl.replace('accept the fees, initial commitment and marketing choice,', 'accept the fees, minimum commitment and payment option,')
    tpl = tpl.replace("<p class=\"mut\">Titze's | Agreement version", '<p class="mut">%s | Agreement version' % c['short'])
    assert 'itze' not in tpl, 'leftover Titze reference in template'
    assert '\u2014' not in page and '\u2014' not in tpl
    d = root / 'sign' / c['slug']; d.mkdir(parents=True, exist_ok=True)
    (d / 'index.html').write_text(page)
    (root / 'apps-script' / ('agreement-%s.html' % c['slug'])).write_text(tpl)
    print('built sign/%s/index.html %d KB; template %d KB' % (c['slug'], len(page) // 1024, len(tpl) // 1024))

for c in CLIENTS: build(c)
