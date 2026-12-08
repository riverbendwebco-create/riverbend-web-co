#!/usr/bin/env python3
"""One-time conversion of tools/homepage_source.html from Agreement 3.0 to Agreement 3.1 pricing
(new prices, no $0-down care rate, savings shown per year). Wording comes from tools/agreement_v31.json.
Refuses to run twice. Run: python3 tools/pricing_v31_page.py"""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
F = ROOT / 'tools' / 'homepage_source.html'
J = json.loads((ROOT / 'tools' / 'agreement_v31.json').read_text())
s = F.read_text()
if "'Agreement Version':'3.1'" in s: sys.exit('already converted to 3.1')
P = J['tiers']; u = lambda n: '${:,}'.format(n)
S, C, Pm = P['starter'], P['custom'], P['premium']
def R(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: sys.exit('expected %d, found %d: %s' % (n, c, a[:90]))
    s = s.replace(a, b)

# pricing cards (/signup/)
R('<span class="pz-z">$0 upfront · 12-month minimum, then a lower care rate</span>', '<span class="pz-z">$0 upfront · 12-month minimum, then month-to-month</span>')
for t, old in (('starter', (149, 109, 799, 79, 401)), ('custom', (249, 179, 1499, 119, 781)), ('premium', (379, 269, 2499, 179, 981))):
    T = P[t]; z, af, o, c, sv = old
    R('<div class="price"><span class="big">%s</span><span class="per">/month</span></div>\n        <p class="price-note">$0 down · 12-month minimum, then <strong>%s/month</strong> care rate</p>' % (u(z), u(af)),
      '<div class="price"><span class="big">%s</span><span class="per">/month</span></div>\n        <p class="price-note">$0 down · 12-month minimum, then month-to-month</p>' % u(T['zero']))
    R('<span class="big">%s</span><span class="per">one-time development fee</span>' % u(o), '<span class="big">%s</span><span class="per">one-time development fee</span>' % u(T['once']))
    R('<p class="price-note">+ <strong>%s/month</strong> · 6-month minimum, then month-to-month</p><span class="pr-save">Save %s over 2 years vs. $0 down</span>' % (u(c), u(sv)),
      '<p class="price-note">+ <strong>%s/month</strong> · 6-month minimum, then month-to-month</p><span class="pr-save">Save %s a year vs. $0 down</span>' % (u(T['care']), u(T['save'])))
R('After that, your monthly rate drops to a lower care rate, month-to-month.</p>', 'After that, service continues month-to-month at the same rate.</p>')
R('Savings compare 24 months of continuous service, including the $0-down care rate after month 12.</p>', 'Your monthly rate is lower for as long as service continues: %s, %s or %s a year less than $0 down.</p>' % (u(S['save']), u(C['save']), u(Pm['save'])))
# FAQ
R('(Starter $149, Custom $249 or Premium $379 a month). After those 12 payments your rate drops to a lower care rate (Starter $109, Custom $179 or Premium $269 a month), month-to-month. Pay Upfront &amp; Save: pay a one-time development fee at checkout ($799, $1,499 or $2,499) and get the lowest monthly rate ($79, $119 or $179) with a shorter 6-month minimum, then month-to-month. Paying upfront saves $401, $781 or $981 over 2 years of continuous service.',
  '(Starter %s, Custom %s or Premium %s a month), then month-to-month at the same rate. Pay Upfront &amp; Save: pay a one-time development fee at checkout (%s, %s or %s) and get a lower monthly rate (%s, %s or %s) with a shorter 6-month minimum, then month-to-month. Paying upfront saves %s, %s or %s a year, and costs less even in the first year.'
  % tuple(u(x) for x in (S['zero'], C['zero'], Pm['zero'], S['once'], C['once'], Pm['once'], S['care'], C['care'], Pm['care'], S['save'], C['save'], Pm['save'])))
# every 3.0 agreement sentence that changed in 3.1 (wherever it appears on the page)
J30 = json.loads((ROOT / 'tools' / 'agreement_v3.json').read_text())
for k, v in J.items():
    if k != 'tiers' and isinstance(v, str) and J30.get(k) != v and J30.get(k):
        s = s.replace(J30[k], v)
old_ex = 'Example: a Starter $0-down client whose website launches on November 16 pays $149 ÷ 30 × 15 = $74.50 on November 16, then $149 on December 1 and on the 1st of every month after through the 12th full payment.'
s = s.replace(old_ex, J['example'])
# agreement window
R('<small class="ag-ver">Version 3.0</small>', '<small class="ag-ver">Version 3.1</small>')
R('<span class="pr" id="prStarter">$0 down + $149/mo</span>', '<span class="pr" id="prStarter">$0 down + %s/mo</span>' % u(S['zero']))
R('<span class="pr" id="prCustom">$0 down + $249/mo</span>', '<span class="pr" id="prCustom">$0 down + %s/mo</span>' % u(C['zero']))
R('<span class="pr" id="prPremium">$0 down + $379/mo</span>', '<span class="pr" id="prPremium">$0 down + %s/mo</span>' % u(Pm['zero']))
R("'Agreement Version':'3.0'", "'Agreement Version':'3.1'")
# agreement window data
m = re.search(r'  const TIERS=(\{.*?\});\n', s); assert m
old = json.loads(m.group(1)); new = {}
for k, v in old.items():
    T = P[k]; new[k] = dict(v, once=T['once'], care=T['care'], zero=T['zero'], after=0, save=T['save'])
s = s.replace(m.group(0), '  const TIERS=' + json.dumps(new, ensure_ascii=False) + ';\n')
m = re.search(r'  const TXT=(\{.*?\});\n', s); assert m
old = json.loads(m.group(1)); new = {k: J.get(k, v) for k, v in old.items()}
s = s.replace(m.group(0), '  const TXT=' + json.dumps(new, ensure_ascii=False) + ';\n')
R("12-month minimum: 12 full payments, then '+usd(T.after)+'/mo care rate)'", "12-month minimum: 12 full payments, then month-to-month)'")
R("text:TXT.upCommit+' Paying upfront saves '+usd(T.save)+' over 24 months of continuous service, compared with $0 down (12 months at the monthly rate and 12 at the care rate).'",
  "text:TXT.upCommit+' Paying upfront lowers the monthly rate by '+usd(T.zero-T.care)+', saving '+usd(T.save)+' a year compared with $0 down.'")
R("then month-to-month at your <b>'+usd(T.after)+'</b> care rate from '", "then month-to-month at <b>'+usd(T.zero)+'</b> from '")
# chat assistant keyword lists (number triggers follow the new prices)
R('"low monthly","tell me about starter","799","$799","$79","79 a month","149","$149","109","$109","development fee","care rate"]',
  '"low monthly","tell me about starter","999","$999","149 a month","249","$249","development fee","monthly rate"]')
R('"growth","growth plan","tell me about growth","149","$149","most popular"', '"growth","growth plan","tell me about growth","399","$399","most popular"')
R('"1499","$1,499","$1499","$119","249","$249","179","$179","recommended"]', '"1499","$1,499","$1499","249 a month","recommended"]')
R('"24/7","2499","$2,499","$2499","$179 a month","379","$379","269","$269","3d","animations"]', '"24/7","1999","$1,999","$1999","299","$299","499","$499","3d","animations"]')
# chat assistant
R('<b>Starter</b>: $149/month with $0 down, then $109/month after 12 months. Or $799 upfront + $79/month (save $401 over 2 years).\\n<b>Custom</b>: $249/month with $0 down, then $179/month after 12 months. Or $1,499 upfront + $119/month (save $781). Recommended.\\n<b>Premium</b>: $379/month with $0 down, then $269/month after 12 months. Or $2,499 upfront + $179/month (save $981).',
  '<b>Starter</b>: %s/month with $0 down. Or %s upfront + %s/month (save %s a year).\\n<b>Custom</b>: %s/month with $0 down. Or %s upfront + %s/month (save %s a year). Recommended.\\n<b>Premium</b>: %s/month with $0 down. Or %s upfront + %s/month (save %s a year).'
  % tuple(u(x) for x in (S['zero'], S['once'], S['care'], S['save'], C['zero'], C['once'], C['care'], C['save'], Pm['zero'], Pm['once'], Pm['care'], Pm['save'])))
for t, (z, af, o, c) in (('Starter', (149, 109, 799, 79)), ('Custom', (249, 179, 1499, 119)), ('Premium', (379, 269, 2499, 179))):
    T = P[t.lower()]
    a = '%s/month with $0 down (12-month minimum), then a %s/month care rate. Or a %s one-time development fee + %s/month (6-month minimum).' % (u(z), u(af), u(o), u(c))
    R(a, '%s/month with $0 down (12-month minimum). Or a %s one-time development fee + %s/month (6-month minimum), saving %s a year.' % (u(T['zero']), u(T['once']), u(T['care']), u(T['save'])))
R('then 12 full monthly payments starting on the next 1st (a launch on the 1st counts as the first), then month-to-month at a lower care rate.', 'then 12 full monthly payments starting on the next 1st (a launch on the 1st counts as the first), then month-to-month at the same rate.')
R('Starter $149, Custom $249 or Premium $379 a month for 12 months, then it drops to a care rate of $109, $179 or $269.', 'Starter %s, Custom %s or Premium %s a month, with a 12-month minimum, then month-to-month.' % (u(S['zero']), u(C['zero']), u(Pm['zero'])))
R('Example: Starter at $149 launching November 16 pays $74.50 that day, then $149 on December 1 and every 1st after.', 'Example: Starter at %s launching November 16 pays $%.2f that day, then %s on December 1 and every 1st after.' % (u(S['zero']), S['zero'] / 30 * 15, u(S['zero'])))
R(' On $0 down, the monthly rate drops to your care rate after the 12th full payment.', '')
for bad in ('care rate', '$109', '$401', '$781', '$981', '$2,499', '$799', 'Version 3.0', "'3.0'"):
    if bad in s: sys.exit('3.0 term left: ' + bad + ' ... ' + s[s.index(bad)-120:s.index(bad)+60])
F.write_text(s)
print('converted', F.relative_to(ROOT), 'to Agreement 3.1 pricing')
