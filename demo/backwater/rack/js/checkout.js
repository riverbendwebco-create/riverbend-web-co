// Checkout. The browser sends which variants and how many; the server (shop_* in apps-script/backend.js)
// decides every price, shipping, tax and the total. The card form is Square's own.
import { $, el, money, catalog, bag, describe, link, thumb } from './shell.js';
import { call, token, me, paint } from './account.js';
const F = $('#pay'), btn = $('#paybtn'), SAY = {
  closed: 'Checkout is not open yet. Your bag is saved in this browser.', network: 'We lost the connection before getting an answer. Press the button to check your order. You will not be charged twice.', busy: 'Too many tries. Please wait a few minutes.',
  declined: 'Your card was declined and was not charged. Check the details or try another card.', card: 'Check your card details.', name: 'Add your full name.', email: 'Check your email address.', phone: 'Check your phone number, or leave it empty.', address: 'Check your shipping address.',
  soldout: 'is sold out. Remove it to continue.', notonline: 'cannot be bought at checkout yet. Remove it to continue.', gone: 'Something in your bag is no longer sold. Remove it to continue.', changed: 'The store was just updated. Reload this page and try again.' };
let Q = null, card = null, busy = false, turn = 0;
// The order we sent and have no answer for yet. Kept through a reload, so it is never paid twice.
let sent = null; try { sent = JSON.parse(sessionStorage.getItem('bw-sent')); } catch {}
const wait = x => { sent = x; try { x ? sessionStorage.setItem('bw-sent', JSON.stringify(x)) : sessionStorage.removeItem('bw-sent'); } catch {} };
const say = t => { const e = $('#coerr'); e.textContent = t || ''; e.hidden = !t; };
const paintBtn = () => { for (const x of F.elements) x.disabled = busy || !!sent; btn.disabled = busy || !sent && !(Q && card); btn.textContent = busy ? 'Working' : sent ? 'Check my order' : Q ? 'Pay ' + money(Q.total) : 'Pay'; };
const items = () => bag.all().map(l => ({ h: l.h, id: l.id, q: l.q }));

async function lines(flag) {
  const { by } = await catalog(), L = bag.all().filter(l => by.get(l.h)?.v.some(v => v[0] === l.id));
  $('#coempty').hidden = !!L.length; $('.cog').hidden = !L.length;
  $('#colines').replaceChildren(...L.map(l => { const p = by.get(l.h), v = p.v.find(x => x[0] === l.id);
    return el('li', l.id === flag ? { className: 'bad' } : {}, el('img', { src: thumb(p, p.colors[v[1]]), alt: '', width: 72, height: 72 }), el('div', {}, el('a', { href: link(p), textContent: p.t }), el('span', { textContent: [describe(p, v), 'Quantity ' + l.q].filter(Boolean).join(', ') }),
      ...(l.id === flag ? [el('button', { type: 'button', className: 'rm', textContent: 'Remove', ariaLabel: `Remove ${p.t}`, onclick: () => { bag.drop(l.id); refresh(); } })] : [])), el('em', { textContent: money(v[3] * l.q) })); }));
  $('#s-sub').textContent = money(L.reduce((a, l) => a + by.get(l.h).v.find(v => v[0] === l.id)[3] * l.q, 0));
  return L.length;
}
function fail(r) {
  const own = r.error === 'few' ? `Only ${r.left} left of ${r.name}. Lower the number in your bag to continue.` : r.name && SAY[r.error] ? `${r.name} ${SAY[r.error]}` : SAY[r.error];
  say(own || 'Something went wrong and your card was not charged. Please try again.'); if (r.item) lines(r.item);
}
async function refresh() {
  if (sent) { await lines(); paintBtn(); return say(SAY.network); }
  const me = ++turn; Q = null; paintBtn(); say(''); if (!await lines()) return;
  const st = F.state.value; for (const k of ['ship', 'tax', 'total']) $('#s-' + k).textContent = '...';
  const r = await call({ action: 'shop_quote', items: items(), state: st }); if (me !== turn) return;
  if (!r.ok) { for (const k of ['ship', 'tax', 'total']) $('#s-' + k).textContent = ''; $('#cardwait').hidden = r.error === 'closed'; return fail(r); }
  show(r); await cardForm(r); paintBtn();
}
function show(r) {
  Q = r; $('#s-sub').textContent = money(r.sub); $('#s-ship').textContent = !r.shipSet ? 'Not set yet' : r.ship ? money(r.ship) : 'Free';
  $('#s-tax').textContent = !r.taxSet ? 'Not set yet' : !r.state ? 'Choose a state' : money(r.tax); $('#s-total').textContent = money(r.total);
  const t = $('#cotest'); t.hidden = !r.test; t.textContent = r.test ? 'Test checkout. No real card is charged and nothing ships. Use card 4111 1111 1111 1111, any future date, CVV 111 and any ZIP code.' : ''; paintBtn();
}
async function cardForm(r) {
  if (card) return;
  try {
    if (!window.Square) await new Promise((ok, no) => document.head.append(el('script', { src: `https://${r.test ? 'sandbox.' : ''}web.squarecdn.com/v1/square.js`, onload: ok, onerror: no })));
    const c = await window.Square.payments(r.appId, r.loc).card({ style: { '.input-container': { borderColor: '#4f5258', borderRadius: '2px' }, '.input-container.is-focus': { borderColor: '#c9ced5' }, '.input-container.is-error': { borderColor: '#ff8a80' }, input: { backgroundColor: '#242424', color: '#ffffff', fontSize: '16px' }, 'input::placeholder': { color: '#b1b4ba' }, 'input.is-error': { color: '#ff8a80' }, '.message-text': { color: '#b1b4ba' }, '.message-icon': { color: '#b1b4ba' }, '.message-text.is-error': { color: '#ff8a80' }, '.message-icon.is-error': { color: '#ff8a80' } } });
    if (card) return; card = c; await c.attach('#card'); $('#cardwait').hidden = true;
  } catch (e) { card = null; $('#cardwait').textContent = 'The card form could not load. Turn off any ad blocker and reload this page.'; }
}
const v = k => F[k].value.trim();
async function pay() {
  // An order whose answer was lost is sent again exactly as it was, so Square can tell it is the same one.
  if (!sent) {
    const [first, ...rest] = v('name').split(/\s+/), who = { givenName: first, familyName: rest.join(' ') || first, email: v('email'), addressLines: [v('line1'), v('line2')].filter(Boolean), city: v('city'), state: v('state'), countryCode: 'US', postalCode: v('zip').slice(0, 5) };
    const t = await card.tokenize({ amount: (Q.total / 100).toFixed(2), currencyCode: 'USD', intent: 'CHARGE', customerInitiated: true, sellerKeyedIn: false, billingContact: who }).catch(() => null);
    if (!t || t.status !== 'OK') return say(SAY.card);
    wait({ action: 'shop_order', env: Q.env, idem: crypto.randomUUID(), source: t.token, items: items(), expect: Q.total, email: v('email'), phone: v('phone'), cust: token(), to: { name: v('name'), line1: v('line1'), line2: v('line2'), city: v('city'), state: v('state'), zip: v('zip') } });
  }
  const r = await call(sent);
  if (r.error === 'network' || r.error === 'server') return say(SAY.network);
  const was = sent; wait(null);
  if (r.ok) return done(r);
  if (r.error === 'total') { if (!Q) await refresh(); show({ ...Q, tax: Q.tax + r.total - was.expect, total: r.total }); return say(`The total is now ${money(r.total)}. You have not been charged. Press Pay again if that is right.`); }
  await refresh(); fail(r);
}
function done(r) {
  bag.clear(); $('#co').hidden = true; const d = $('#codone'); d.hidden = false; $('#donetest').hidden = !r.test;
  $('#donemsg').textContent = `Order ${r.order.no}, ${money(r.order.total)}.` + (r.test ? '' : ` We sent the details to ${r.order.email}.`);
  if (/^https:\/\/([a-z0-9-]+\.)*(squareup|squareupsandbox)\.com\//.test(r.order.receipt)) { $('#donercpt').href = r.order.receipt; $('#donercpt').hidden = false; }
  scrollTo(0, 0); d.focus();
}
F.addEventListener('submit', async e => {
  e.preventDefault(); if (busy || !sent && !(Q && card)) return;
  const go = pay(); busy = true; say(''); paintBtn();
  try { await go; } catch (x) { console.error(x); say(sent ? SAY.network : 'Something went wrong and your card was not charged. Please try again.'); }
  busy = false; paintBtn();
});
// Logged in: use the account's email and fill what is still empty with the last address.
async function known() {
  const r = await me(), a = r?.me, in_ = !!a; $('#cologin').hidden = in_; $('#coas').hidden = !in_; F.email.readOnly = in_; if (!in_ || sent) return;
  $('#coas').textContent = `Logged in as ${a.email}. This order will be saved to your account.`; F.email.value = a.email;
  const had = F.state.value; if (a.phone && !F.phone.value) F.phone.value = a.phone; if (a.to && !F.line1.value) for (const k in a.to) if (F[k]) F[k].value = a.to[k];
  if (F.state.value !== had) refresh();
}
$('#cologin').onclick = () => { $('#account').showModal(); paint(); }; document.addEventListener('login', known); known();
F.state.addEventListener('change', refresh); document.addEventListener('bag', refresh); refresh();
