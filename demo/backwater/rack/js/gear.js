// Brand Your Gear: the estimate. Hat prices and discounts are the ones from the store's own
// calculator. Shirts, sweatshirts and jackets have no published price, so they are quoted by email.
const TIERS = [[1000, .28], [500, .22], [150, .15], [50, .08]], BASE = 29.99, MIN = 12;
const F = document.getElementById('gear'), $ = q => document.querySelector(q), money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const NOUN = { hats: 'hats', shirts: 'shirts', sweatshirts: 'sweatshirts', jackets: 'jackets' }, FIN = { leather: 'leather patch', acrylic: 'acrylic patch', embroidery: 'embroidered', dtf: 'DTF print' };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let lines = [{ p: 'hats', f: 'embroidery', q: 20 }], at = 0;
const off = l => l.p === 'hats' ? (TIERS.find(t => l.q >= t[0]) || [0, 0])[1] : 0, each = l => Math.round(BASE * (1 - off(l)) * 100) / 100;
const name = l => `${l.q.toLocaleString('en-US')} ${FIN[l.f]} ${NOUN[l.p]}`, total = l => Math.round(each(l) * l.q * 100) / 100;
const row = (a, b, c = '') => { const d = el('div', 'gr ' + c); d.append(el('dt', '', a), el('dd', '', b)); return d; };

function paint(typing) {
  const l = lines[at], hat = l.p === 'hats', hats = lines.filter(x => x.p === 'hats'), rest = lines.length - hats.length;
  for (const r of F.elements.product) r.checked = r.value === l.p;
  for (const r of F.elements.finish) { r.closest('label').hidden = !hat && /leather|acrylic/.test(r.value); r.checked = r.value === l.f; }
  if (!typing) $('#gq').value = l.q; $('#gless').disabled = l.q <= (hat ? MIN : 1);
  $('#grule').textContent = hat ? '12 hat minimum \u2022 Volume discounts start at 50 hats' : 'We confirm the minimum and price in your quote';
  const L = $('#glines'); L.replaceChildren();
  lines.forEach((x, i) => {
    const b = el('div', 'gline'), h = el('div', 'gh'); h.append(el('h3', '', name(x)));
    if (lines.length > 1) { const act = el('span', 'gact'); if (i !== at) { const e = el('button', '', 'Edit'); e.type = 'button'; e.setAttribute('aria-label', 'Edit ' + name(x)); e.onclick = () => { at = i; paint(); $('#build').scrollIntoView({ block: 'start' }); }; act.append(e); } else act.append(el('i', '', 'Editing'));
      const r = el('button', '', 'Remove'); r.type = 'button'; r.setAttribute('aria-label', 'Remove ' + name(x)); r.onclick = () => { lines.splice(i, 1); at = i < at ? at - 1 : Math.min(at, lines.length - 1); paint(); }; act.append(r); h.append(act); }
    const d = el('dl'); if (x.p === 'hats') { d.append(row('Price per hat', money(each(x))), row('Volume discount', Math.round(off(x) * 100) + '%')); } else d.append(row('Price', 'Quoted by email')); b.append(h, d); L.append(b);
  });
  $('#gtl').textContent = hats.length && rest ? 'Estimated total, hats only' : 'Estimated total'; const sum = hats.reduce((a, x) => a + total(x), 0); $('#gt').textContent = hats.length ? money(sum) : 'By email'; $('#gt').classList.toggle('long', !hats.length || sum >= 1e5);
  $('#gsum').textContent = lines.map(name).join(', '); $('#gprod').value = lines.map(x => name(x) + (x.p === 'hats' ? ` at ${money(each(x))} each` : '')).join('; ');
  $('#hatrow').hidden = !hats.length; $('#puff').hidden = !hats.some(x => x.f === 'embroidery');
}
const set = (n, typing) => { const l = lines[at]; l.q = Math.max(l.p === 'hats' ? MIN : 1, Math.min(99999, Math.round(n) || 0)); paint(typing); };
F.addEventListener('change', e => { const l = lines[at], t = e.target; if (t.name === 'product') { l.p = t.value; if (l.p !== 'hats' && /leather|acrylic/.test(l.f)) l.f = 'embroidery'; set(l.q); } else if (t.name === 'finish') { l.f = t.value; paint(); } else if (t.id === 'gq') set(+t.value); });
F.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); });
$('#gq').addEventListener('input', e => { if (+e.target.value >= (lines[at].p === 'hats' ? MIN : 1)) set(+e.target.value, true); });
$('#gless').onclick = () => set(lines[at].q - 1); $('#gmore').onclick = () => set(lines[at].q + 1);
$('#gadd').onclick = () => { const left = Object.keys(NOUN).find(p => !lines.some(x => x.p === p)) || 'hats'; lines.push({ p: left, f: 'embroidery', q: 20 }); at = lines.length - 1; paint(); $('#build').scrollIntoView({ block: 'start' }); F.elements.product[Object.keys(NOUN).indexOf(left)].focus({ preventScroll: true }); };
$('#ggo').onclick = () => { $('#details').hidden = false; $('#details').scrollIntoView({ block: 'start' }); $('#details input[name=name]').focus({ preventScroll: true }); };
paint(); F.classList.add('up');
