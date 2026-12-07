#!/usr/bin/env python3
"""Client Service Agreement, Version 3.0 (new pricing). DRAFT until the owner approves it.

One source for the Version 3.0 wording:
  - writes apps-script/agreement-3.0.html (the signed-PDF template) from apps-script/agreement.html (2.1)
  - writes tools/agreement_v3.json (the same sentences, used by the website's agreement window)
Version 2.1 (apps-script/agreement.html) is never changed: existing signed agreements keep it.
Run:  python3 tools/agreement_v3.py
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'apps-script' / 'agreement.html'
OUT = ROOT / 'apps-script' / 'agreement-3.0.html'
JS = ROOT / 'tools' / 'agreement_v3.json'

# Prices (must match BILL_BOOKS.v3 in apps-script/backend.js; checked by tools/billing_tests/pricing_v3_test.js)
# zero = $0-down monthly for the 12-month minimum; after = $0-down care rate from the 13th monthly billing period
# once = one-time development fee (pay upfront & save); care = upfront monthly rate
P = {
    'starter': {'n': 'Starter', 'zero': 149, 'after': 109, 'care': 79, 'once': 799},
    'custom': {'n': 'Custom', 'zero': 249, 'after': 179, 'care': 119, 'once': 1499},
    'premium': {'n': 'Premium', 'zero': 379, 'after': 269, 'care': 179, 'once': 2499},
}
for t in P.values():
    t['save'] = (t['zero'] * 12 + t['after'] * 12) - (t['once'] + t['care'] * 24)
assert [P[k]['save'] for k in P] == [401, 781, 981], 'savings changed: ' + str([P[k]['save'] for k in P])
usd = lambda n: '${:,}'.format(n)

T = {}
T['billing'] = ('All recurring monthly payments are billed on the 1st of each month. When the website goes live, Riverbend charges a prorated amount for the rest of that calendar month, counting the launch day: monthly price ÷ days in that month × days remaining (including launch day), rounded to the nearest cent. Regular full monthly payments begin on the 1st of the following month. If the website launches on the 1st, the full monthly amount is charged that day instead, and there is no separate prorated charge.')
T['example'] = ('Example: a Starter $0-down client whose website launches on November 16 pays $149 ÷ 30 × 15 = $74.50 on November 16, then $149 on December 1 and on the 1st of every month after through the 12th full payment.')
T['zeroCommit'] = ('$0 down: Nothing is charged at signing or at checkout; Client saves a card at checkout for future payments. The 12-month minimum commitment is 12 full monthly payments. If the website launches on any day other than the 1st, the prorated launch charge covers only the rest of that month and is not one of the 12; the 12 full monthly payments are charged on the 1st of each month beginning the 1st after launch. If the website launches on the 1st, the full monthly payment charged that day is the first of the 12. After the 12th full payment, service continues automatically month-to-month at the lower care rate for the package (Starter $109, Custom $179 or Premium $269 a month), starting with the next monthly billing date, until Client cancels with 30 days’ written notice. The care rate includes the same package features and support.')
T['upCommit'] = ('Pay upfront & save: The one-time development fee is charged at checkout, when Client saves a card on Square’s secure payment page immediately after signing. Development does not begin until it is paid. At launch, Riverbend charges the prorated monthly service fee (or the full monthly fee if the website launches on the 1st), and regular monthly billing begins on the following 1st. The 6-month minimum commitment is 6 full monthly payments, counted the same way: if the website launches on any day other than the 1st, the prorated launch charge is not one of the 6; if it launches on the 1st, the full monthly payment charged that day is the first of the 6. After the 6th full payment, service continues automatically month-to-month at the same rate until Client cancels with 30 days’ written notice.')
T['partial'] = ('How a partial launch month affects the minimum commitment: the prorated launch charge is in addition to the full monthly payments, so after a mid-month launch the minimum commitment runs through the 12th (or 6th) 1st after launch. For example, a website that launches on March 10 pays a prorated charge for March 10 to 31, then 12 full payments from April 1 through March 1 of the next year ($0 down) or 6 full payments from April 1 through September 1 (pay upfront & save).')
T['savingsNote'] = 'Savings compare 24 months of continuous service: $0 down at the monthly rate for 12 months and the care rate for 12 months, against the development fee plus 24 months at the upfront rate. Rates as listed, unchanged.'
T['included'] = ('Every package includes: fully custom website design and development, with pages based on the agreed business requirements (no per-page pricing); desktop and mobile optimization; secure managed hosting and SSL; unlimited routine website updates; ongoing maintenance; website security monitoring; foundational SEO setup; and Google Business Profile setup assistance.')
T['onboarding'] = ('Setup and onboarding: discovery call and planning; custom design built around Client’s brand; writing help and photo editing; mobile, speed and SEO setup; Google Business Profile setup; domain, hosting and SSL setup; testing, launch and a walkthrough.')
T['customTech'] = ('Custom mobile apps, customer or owner portals, dashboards and other custom software are not part of these website packages. They are quoted separately in a personalized written proposal and are covered only by an agreement Client signs for that project.')
TIERS = {
    'starter': {
        'upd': 'Unlimited routine website updates, completed within 3 business days, with standard business-hours support.',
        'features': 'A professionally designed custom website.',
        'big': 'New features, redesigns and larger work are quoted in writing at $65 per hour, and nothing is charged for them unless Client approves the quote before work begins.',
        'extra': 'Starter includes unlimited routine updates, standard business-hours support, foundational SEO setup and Google Business Profile setup assistance.'},
    'custom': {
        'upd': 'Unlimited routine website updates, completed within 2 business days, with priority business-hours support.',
        'features': 'Everything in Starter, plus enhanced custom design, expanded website functionality and more personalized user experiences.',
        'big': 'Custom includes select new features such as forms, galleries, booking, menus and integrations. Major redesigns and other new functionality are quoted in writing, and nothing is charged for them unless Client approves the quote before work begins.',
        'extra': 'Custom adds ongoing SEO and local search optimization, Google Business Profile assistance, analytics and a quarterly performance review.'},
    'premium': {
        'upd': 'Unlimited routine website updates, completed within 1 business day. 24/7 priority support for critical website emergencies: emergencies (site down, security problems, broken forms or booking) receive priority attention around the clock; routine changes and non-emergency requests follow the normal update schedule. Response times are targets, not guaranteed instant fixes.',
        'features': 'Everything in Custom, plus premium custom website development, advanced interactive design, 3D animations and visual effects where appropriate, and advanced website functionality.',
        'big': 'Premium includes major redesigns, custom features and new functionality within the agreed package and project scope, planned and scheduled with Client.',
        'extra': 'Premium adds advanced ongoing SEO management, monthly performance reports, a monthly strategy consultation and a dedicated account contact.'},
}
T['routine'] = ('Routine updates are changes to existing website content, such as business hours, photos, text, contact information, menus, existing services, events and other existing content. Every package includes unlimited routine updates: there is no monthly limit and no per-update charge. Significant expansions, entirely new software systems, substantial redevelopment, or functionality outside the agreed package and project scope are discussed with Client and quoted in writing first, and nothing is charged for them unless Client approves the quote.')
T['ownUp'] = 'Pay upfront & save: Client owns the custom website deliverables once the development fee is paid in full.'
T['ownZero'] = '$0 down: Client owns the custom website deliverables once all 12 required full monthly payments and any prorated launch charge have been paid.'
T['canZero'] = ('$0 down: Client commits to 12 full monthly payments. If Client cancels before they are complete, the full monthly payments remaining in the commitment become due as an early-cancellation balance. Riverbend sends Client a written statement and an invoice for that balance; it is not charged to the saved card automatically. The custom website deliverables transfer once it is paid. After the 12th full payment, Client may cancel anytime with 30 days’ written notice.')
T['canUp'] = ('Pay upfront & save: Client commits to 6 full monthly payments. If Client cancels before they are complete, the full monthly payments remaining in the commitment become due as an early-cancellation balance. Riverbend sends Client a written statement and an invoice for that balance; it is not charged to the saved card automatically. After the 6th full payment, Client may cancel anytime with 30 days’ written notice.')
T['canAfter'] = ('After the minimum commitment (either option): Billing continues only through the 30-day notice period: the final monthly charge, prorated through the date the cancellation takes effect, is charged automatically on the 1st of that month, and nothing is charged for any period after that. If a monthly payment already collected covers days after the date the cancellation takes effect (for example, because the notice was recorded late), Riverbend refunds the part of that payment covering those days, calculated by the day, to the card within 5 business days.')
T['pay1'] = ('Immediately after signing, Client is taken to Square’s secure checkout to save a credit or debit card for automatic payments (and, for pay-upfront clients, to pay the development fee). Development does not begin until this is complete. Riverbend never sees or stores full card numbers. Before saving the card, Client is shown the amounts, the payment schedule, the minimum commitment, the automatic renewal terms and the cancellation process, and must check a separate payment authorization.')
T['pay2'] = ('Charged automatically to the saved card: (a) for pay-upfront clients, the development fee at checkout; (b) the prorated launch charge, or the full monthly fee for a launch on the 1st, when Riverbend activates billing at launch; (c) the monthly fee on the 1st of each month, collected through Square’s recurring billing; (d) after a cancellation notice, the final prorated month; and (e) if a charge in (b) or (d) fails, up to two automatic retries of the same amount within 5 days of its due date, as described below. Not charged automatically: a missed monthly payment (Client pays it on the secure invoice link Square sends), work quoted in writing, and any early-cancellation balance. Riverbend sends an invoice for these, and Client pays them by invoice.')
T['refunds'] = ('Development fee refunds (pay upfront & save): full refund if Client cancels before Riverbend begins design work; 50% refund if Client cancels after design work begins but before the first preview is delivered; after the first preview is delivered, the development fee is non-refundable because the custom work has been completed. If Riverbend cannot deliver the website, the development fee is refunded in full. Monthly service fees are not charged for periods after cancellation takes effect; if one was already collected, the part covering days after that date is refunded to the card within 5 business days, as described in Section 6.')
T['checkbox'] = ('I’m authorized to sign for this business. I have read and agree to this agreement (Version 3.0), including the package, payment schedule, minimum commitment and automatic monthly billing on the 1st, and I confirm the project details I entered (Riverbend will confirm the full project scope with me in writing before development begins). I agree to sign and receive this agreement electronically. On the next screen I will save a card with Square and authorize the automatic payments listed there; if I save a card in person instead, I authorize the same automatic payments described in Section 7.')
T['termRow30'] = ('Riverbend may begin termination after written notice and an opportunity to resolve the balance, consistent with this agreement and applicable law. Any remaining balance on a minimum commitment is handled under the cancellation terms.')


def html():
    s = SRC.read_text()
    if 'Version 2.1' not in s:
        sys.exit('agreement.html is not Version 2.1')
    lines = s.split('\n')
    def sec(n):
        for i, l in enumerate(lines):
            if l.startswith('<h2>%d. ' % n) or l.startswith('<div style="break-inside:avoid"><h2>%d. ' % n):
                return i
        sys.exit('section %d not found' % n)
    p = lambda x: '<p>' + x + '</p>'
    rows = ''.join('<tr><td><b>%s</b></td><td>%s/month for 12 months, then %s/month care rate</td><td>%s development fee + %s/month</td><td>%s</td></tr>' % (t['n'], usd(t['zero']), usd(t['after']), usd(t['once']), usd(t['care']), usd(t['save'])) for t in P.values())
    lines[sec(1)] = ('<h2>1. Package and Payment Option</h2><table><tr><th>Package</th><th>$0 Down (12-month minimum)</th><th>Pay Upfront &amp; Save (6-month minimum)</th><th>Paying upfront saves (first 24 months)</th></tr>' + rows + '</table><p style="font-size:8.5pt;color:#475569;margin:0">' + T['savingsNote'] + '</p>')
    i1 = sec(1) + 1
    assert lines[i1].startswith('<p>All recurring monthly payments'), lines[i1][:60]
    lines[i1] = p(T['billing']) + p(T['example']) + p(T['zeroCommit']) + p(T['upCommit']) + p(T['partial'])
    lines[sec(2)] = '<h2>2. What’s Included</h2>' + p(T['included'])
    i2 = sec(2) + 1
    assert lines[i2].startswith('<p>Setup and onboarding'), lines[i2][:60]
    lines[i2] = p(T['onboarding']) + p(T['customTech'])
    tr = ''.join('<tr><td><b>%s</b></td><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (P[k]['n'], TIERS[k]['upd'], TIERS[k]['features'], TIERS[k]['big'], TIERS[k]['extra']) for k in P)
    lines[sec(3)] = ('<h2>3. Package Details</h2><table><tr><th style="width:10%">Package</th><th>Updates and support</th><th>Package features</th><th>Larger work</th><th>Extras</th></tr>' + tr + '</table>' + p(T['routine']))
    lines[sec(5)] = lines[sec(5)].replace('<p>Pay upfront: Client owns the custom website deliverables once the setup fee is paid in full.</p>', p(T['ownUp']))
    assert T['ownUp'] in lines[sec(5)] and T['ownZero'] in lines[sec(5)]
    lines[sec(6)] = '<h2>6. Term and Cancellation</h2>' + p(T['canZero']) + p(T['canUp']) + p(T['canAfter']) + '<p>Client’s domain remains Client’s property in every case.</p>'
    s7 = lines[sec(7)]
    a, b = s7.index('<p>Immediately after signing'), s7.index('<p>All monthly payments are due')
    s7 = s7[:a] + p(T['pay1']) + p(T['pay2']) + s7[b:]
    old30 = 'Riverbend may begin termination after written notice and an opportunity to resolve the balance, consistent with this agreement and applicable law. Any remaining balance on a $0-down commitment is handled under the cancellation terms.'
    assert old30 in s7
    lines[sec(7)] = s7.replace(old30, T['termRow30'])
    lines[sec(9)] = '<h2>9. Refunds</h2>' + p(T['refunds'])
    s12 = lines[sec(12)]
    a = s12.index('<b>Client checked before signing:</b> ') + len('<b>Client checked before signing:</b> ')
    b = s12.index('</p>', a)
    lines[sec(12)] = s12[:a] + T['checkbox'] + s12[b:]
    out = '\n'.join(lines).replace('Version 2.1', 'Version 3.0')
    for bad in ('$349', '$499 ', '$999', '$35', 'per month, completed', 'roll over', 'No 12-month commitment', 'setup fee', '$139', '$229', '$329', '$699'):
        if bad in out:
            sys.exit('old term left in agreement-3.0.html: ' + bad)
    OUT.write_text(out)
    js = dict(T); js['tiers'] = {k: dict(P[k], **TIERS[k]) for k in P}
    JS.write_text(json.dumps(js, ensure_ascii=False, indent=1))
    print('wrote', OUT.relative_to(ROOT), 'and', JS.relative_to(ROOT))


if __name__ == '__main__':
    html()
