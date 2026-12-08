#!/usr/bin/env python3
"""Client Service Agreement, Version 3.1 (Dec 2026 pricing). Built from Version 3.0 (tools/agreement_v3.py) with
only the price and care-rate changes:
  - new prices (must match BILL_BOOKS.v4 in apps-script/backend.js)
  - $0 down has no lower care rate: after the 12-month minimum it continues month-to-month at the same rate
  - the savings column compares one year of monthly payments
Writes apps-script/agreement-3.1.html and tools/agreement_v31.json. Version 3.0 files are never changed.
Run:  python3 tools/agreement_v31.py
"""
import json, pathlib, sys, importlib.util

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Load the 3.0 builder. Its leftover-price check guards 3.0 against 2.1 prices ($999 etc.), which are valid 3.1 prices,
# so that check is replaced by the 3.1 check below.
import types
_src = (ROOT / 'tools' / 'agreement_v3.py').read_text()
_chk = "    for bad in ('$349', '$499 ', '$999', '$35', 'per month, completed', 'roll over', 'No 12-month commitment', 'setup fee', '$139', '$229', '$329', '$699'):"
assert _chk in _src
v3 = types.ModuleType('v3'); v3.__file__ = str(ROOT / 'tools' / 'agreement_v3.py')
exec(compile(_src.replace(_chk, "    for bad in ():").replace("if __name__ == '__main__':", "if False:"), 'agreement_v3.py', 'exec'), v3.__dict__)
OUT = ROOT / 'apps-script' / 'agreement-3.1.html'
JS = ROOT / 'tools' / 'agreement_v31.json'

P = {
    'starter': {'n': 'Starter', 'zero': 249, 'care': 149, 'once': 999},
    'custom': {'n': 'Custom', 'zero': 399, 'care': 249, 'once': 1499},
    'premium': {'n': 'Premium', 'zero': 499, 'care': 299, 'once': 1999},
}
for t in P.values():
    t['after'] = 0
    t['save'] = (t['zero'] - t['care']) * 12          # lower monthly rate, per year
    t['year1'] = t['zero'] * 12 - (t['once'] + t['care'] * 12)
assert [P[k]['save'] for k in P] == [1200, 1800, 2400], [P[k]['save'] for k in P]
assert all(P[k]['year1'] > 0 for k in P), 'upfront must also cost less in the first year'
usd = v3.usd
s = P['starter']
T = dict(v3.T)
T['example'] = ('Example: a Starter $0-down client whose website launches on November 16 pays %s ÷ 30 × 15 = $%.2f on November 16, then %s on December 1 and on the 1st of every month after through the 12th full payment.'
                % (usd(s['zero']), s['zero'] / 30 * 15, usd(s['zero'])))
old = v3.T['zeroCommit']
a = old.index('After the 12th full payment, service continues automatically month-to-month at the lower care rate')
T['zeroCommit'] = old[:a] + 'After the 12th full payment, service continues automatically month-to-month at the same rate until Client cancels with 30 days’ written notice.'
T['savingsNote'] = ('Savings compare 12 months of monthly payments: paying upfront lowers the monthly rate for as long as service continues. '
                    'Including the development fee, paying upfront also costs less over the first 12 months of full payments (Starter %s, Custom %s, Premium %s less). Rates as listed, unchanged.'
                    % tuple(usd(P[k]['year1']) for k in P))
T['checkbox'] = v3.T['checkbox'].replace('(Version 3.0)', '(Version 3.1)')
assert '(Version 3.1)' in T['checkbox']


def html():
    v3.P.clear(); v3.P.update(P); v3.T.clear(); v3.T.update(T)
    v3.OUT, v3.JS = OUT, JS
    v3.html()
    out = v3.OUT.read_text()
    rows_old = ''.join('<tr><td><b>%s</b></td><td>%s/month for 12 months, then %s/month care rate</td><td>%s development fee + %s/month</td><td>%s</td></tr>'
                       % (t['n'], usd(t['zero']), usd(t.get('after', 0)), usd(t['once']), usd(t['care']), usd(t['save'])) for t in P.values())
    rows = ''.join('<tr><td><b>%s</b></td><td>%s/month</td><td>%s development fee + %s/month</td><td>%s a year</td></tr>'
                   % (t['n'], usd(t['zero']), usd(t['once']), usd(t['care']), usd(t['save'])) for t in P.values())
    assert rows_old in out
    out = out.replace(rows_old, rows).replace('Paying upfront saves (first 24 months)', 'Paying upfront saves').replace('Version 3.0', 'Version 3.1')
    for bad in ('setup fee', 'roll over', 'care rate', '$149/month for 12', '$109', '$379', '$799', '$2,499', 'first 24 months'):
        if bad in out: sys.exit('old 3.0 term left in agreement-3.1.html: ' + bad)
    OUT.write_text(out)
    js = json.loads(v3.JS.read_text()); JS.write_text(json.dumps(js, ensure_ascii=False, indent=1))
    print('wrote', OUT.relative_to(ROOT), 'and', JS.relative_to(ROOT))


if __name__ == '__main__':
    html()
