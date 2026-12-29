// Customer login: email and a one-time code. Loaded when the account panel opens or at checkout.
import { $, el, money } from './shell.js';
const API = 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec', KEY = 'bw-cust';
export const call = b => fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(r => r.json()).catch(() => ({ ok: false, error: 'network' }));
export const token = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
const keep = t => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch {} };
const SAY = { email: 'Check your email address.', busy: 'Too many codes for now. Please wait a few minutes.', mail: 'We cannot send codes right now. You can still check out without logging in.', code: 'That code is not right.', expired: 'That code has expired. Ask for a new one.', tries: 'Too many tries. Wait 10 minutes, then ask for a new code.', network: 'No connection. Try again.' };
const P = $('#acmail'), C = $('#accode'), say = (t, bad) => { const m = $('#acmsg'); m.replaceChildren(t || ''); m.hidden = !t; m.classList.toggle('fine', !bad); };
let who = null, asked = null, mail = '';
// Who is logged in, asked once per page. An ended session is forgotten; a lost connection is not.
export const me = () => who ? Promise.resolve(who) : !token() ? Promise.resolve(null) : asked ||= call({ action: 'shop_me', cust: token() }).then(r => { asked = null; if (r.ok) return who = r; if (r.error === 'signin') keep(''); return null; });
const step = two => { P.hidden = two; C.hidden = !two; $('#achi').hidden = two; };
export async function paint() {
  if (token() && !who) say('Loading your account'); const r = await me(); if (token() && !r) say(SAY.network, true); else if (r) say('');
  $('#acout').hidden = !!r; $('#acin').hidden = !r; if (!r) return;
  $('#acwho').textContent = `Logged in as ${r.me.email}`;
  $('#acorders').replaceChildren(...(r.orders.length ? r.orders.map(o => el('li', {}, el('b', { textContent: `${o.no}, ${money(o.total)}` }), el('span', { textContent: `${new Date(o.at).toLocaleDateString([], { month: 'long', day: 'numeric' })}. ${o.status === 'Shipped' ? ['Shipped', o.carrier, o.tracking].filter(Boolean).join(' ') : 'Getting ready'}` }), ...o.items.map(t => el('span', { textContent: t })), ...(o.to ? [el('span', { textContent: 'To ' + o.to })] : []))) : [el('li', { textContent: 'No orders yet.' })]));
}
async function send(form, body) { const b = $('.btn', form), t = b.textContent; b.disabled = true; b.textContent = 'Working'; say(''); const r = await call(body); b.disabled = false; b.textContent = t; if (!r.ok) say(SAY[r.error] || 'That did not work. Try again.', true); return r; }
P.addEventListener('submit', async e => {
  e.preventDefault(); mail = P.email.value.trim(); const r = await send(P, { action: 'shop_code', email: mail }); if (!r.ok) return;
  step(true); C.code.value = ''; C.code.focus(); say(`We emailed a code to ${mail}. It works for 10 minutes. If you do not see it, check your spam folder.`);
});
C.addEventListener('submit', async e => {
  e.preventDefault(); const r = await send(C, { action: 'shop_login', email: mail, code: C.code.value }); if (r.error === 'expired') step(false); if (!r.ok) return;
  keep(r.cust); who = r; step(false); P.reset(); await paint(); document.dispatchEvent(new Event('login'));
});
$('#acback').onclick = () => { step(false); say(''); };
$('#acbye').onclick = async () => { const t = token(); keep(''); who = null; step(false); say(''); paint(); document.dispatchEvent(new Event('login')); await call({ action: 'shop_logout', cust: t }); };
