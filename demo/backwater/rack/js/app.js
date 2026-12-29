// Page around the rack: product details, sizes, saved items and the bag.
import { sound } from './sound.js';
const $ = s => document.querySelector(s), money = c => '$' + (c / 100).toFixed(2);
const nice = s => /[a-z]/.test(s) ? s : s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const STORE = document.body.dataset.store;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || []; localStorage.setItem(k, JSON.stringify(v)); } catch { return []; } };

const [data, geo] = await Promise.all(['rack.json', 'geo.json'].map(f => fetch(f).then(r => r.json())));
const P = data.products, state = P.map(p => ({ color: p.colors[0], size: null, qty: 1 }));
let stage = null, cur = Math.max(0, P.findIndex(p => p.h === data.start)), bag = store('bw-rack-bag'), saved = store('bw-rack-saved');

const variant = () => P[cur].v.find(v => v.c === state[cur].color.n && v.s === state[cur].size);
const ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const sizes = p => [...new Set(p.v.map(v => v.s))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
const low = p => Math.min(...p.v.map(v => v.p)), high = p => Math.max(...p.v.map(v => v.p));

function swatches(el, label) {
  const p = P[cur];
  el.innerHTML = ''; el.setAttribute('aria-label', 'Color');
  for (const c of p.colors) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.style.setProperty('--c', c.hex);
    b.setAttribute('aria-label', nice(c.n)); b.setAttribute('aria-pressed', c === state[cur].color); b.title = nice(c.n);
    b.onclick = () => { state[cur].color = c; stage?.setColor(c); const v = variant(); if (state[cur].size && !v?.a) state[cur].size = null; sound.click(); paint(); };
    el.append(b);
  }
  if (label) label.textContent = nice(state[cur].color.n);
}
function paint() {
  const p = P[cur], s = state[cur], v = variant();
  const price = v ? money(v.p) : low(p) === high(p) ? money(low(p)) : 'From ' + money(low(p));
  for (const e of document.querySelectorAll('[data-name]')) e.textContent = p.t;
  for (const e of document.querySelectorAll('[data-price]')) e.textContent = price;
  $('#count').textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(P.length).padStart(2, '0');
  swatches($('#sw1')); swatches($('#sw2'), $('#cname'));
  $('#sizes').innerHTML = '';
  for (const z of sizes(p)) {
    const w = p.v.find(x => x.c === s.color.n && x.s === z), b = document.createElement('button');
    b.type = 'button'; b.className = 'sz'; b.textContent = z; b.disabled = !w || !w.a; b.setAttribute('aria-pressed', s.size === z);
    b.onclick = () => { s.size = z; $('#need').hidden = true; sound.click(); paint(); }; $('#sizes').append(b);
  }
  $('#stock').textContent = v ? (v.a ? 'In stock' : 'Sold out') : 'Choose a size to see stock';
  $('#qty').value = s.qty; $('#add').textContent = v ? 'Add to bag, ' + money(v.p * s.qty) : 'Add to bag';
  $('#about').replaceChildren(...p.about.map(t => Object.assign(document.createElement('p'), { textContent: t })));
  $('#specs').replaceChildren(...p.specs.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('#specbox').hidden = !p.specs.length; $('#full').href = STORE + 'products/' + p.h;
  const on = saved.includes(p.h); $('#save').setAttribute('aria-pressed', on); $('#save span').textContent = on ? 'Saved' : 'Save';
  $('#prev').disabled = cur === 0; $('#next').disabled = cur === P.length - 1;
}
const face = f => { for (const b of document.querySelectorAll('[data-face]')) b.setAttribute('aria-pressed', b.dataset.face === f); };

function inspect(on) {
  document.body.classList.toggle('inspect', on); stage?.inspect(on); $('#panel').inert = !on; $('#bar').inert = on;
  if (on) { sound.cloth(); face(stage ? stage.face : 'f'); $('#back').focus({ preventScroll: true }); if (innerWidth <= 860) scrollTo({ top: 0, behavior: 'smooth' }); }
  else { $('#need').hidden = true; $('#look').focus({ preventScroll: true }); }
}

// ---- bag. It holds choices only: ordering stays off in this preview.
function paintBag() {
  const n = bag.reduce((a, b) => a + b.q, 0); $('#bagn').textContent = n; $('#bagn').hidden = !n; $('#bagbtn').setAttribute('aria-label', `Bag, ${n} item${n === 1 ? '' : 's'}`);
  $('#lines').replaceChildren(...bag.map((l, i) => {
    const li = document.createElement('li'), p = P.find(x => x.h === l.h); if (!p) return li;
    const v = p.v.find(x => x.id === l.id), c = p.colors.find(x => x.n === v.c);
    li.innerHTML = `<img alt="" width="84" height="84"><div><b></b><span></span><div class="q"><button aria-label="One less">&minus;</button><i>${l.q}</i><button aria-label="One more">+</button><button class="rm">Remove</button></div></div><em>${money(v.p * l.q)}</em>`;
    li.querySelector('img').src = `g/${c[p.lead]}-s.webp`; li.querySelector('b').textContent = p.t; li.querySelector('span').textContent = nice(v.c) + ', ' + v.s;
    const [a, b, r] = li.querySelectorAll('button'), set = q => { if (q < 1) bag.splice(i, 1); else l.q = Math.min(99, q); store('bw-rack-bag', bag); paintBag(); };
    a.onclick = () => set(l.q - 1); b.onclick = () => set(l.q + 1); r.onclick = () => set(0); return li;
  }));
  $('#empty').hidden = !!bag.length; $('#tot').hidden = !bag.length;
  $('#sub').textContent = money(bag.reduce((a, l) => a + (P.find(x => x.h === l.h)?.v.find(x => x.id === l.id)?.p || 0) * l.q, 0));
}
function addToBag() {
  const v = variant(); if (!v) { $('#need').hidden = false; $('#sizes').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (!v.a) return;
  const p = P[cur], q = state[cur].qty, l = bag.find(x => x.id === v.id); l ? l.q = Math.min(99, l.q + q) : bag.push({ h: p.h, id: v.id, q });
  store('bw-rack-bag', bag); paintBag(); sound.wood();
  $('#toast').textContent = `${p.t}, ${v.s}, is in your bag`; $('#toast').classList.add('on'); clearTimeout(addToBag.t); addToBag.t = setTimeout(() => $('#toast').classList.remove('on'), 2600);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const im = new Image(), a = $('#stage').getBoundingClientRect(), b = $('#bagbtn').getBoundingClientRect(); im.src = `g/${state[cur].color[stage ? stage.face : p.lead]}-s.webp`; im.className = 'fly'; im.alt = '';
  const x = a.left + a.width * (innerWidth > 860 ? .3 : .5) - 90, y = Math.max(80, a.top + a.height * .4 - 90); im.style.left = x + 'px'; im.style.top = y + 'px'; document.body.append(im);
  im.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - x - 90}px,${b.top + b.height / 2 - y - 90}px) scale(.12)`, opacity: .5 }], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => im.remove();
}

// ---- grid view, also what people get when 3D is not available
function grid() {
  $('#grid').replaceChildren(...P.map((p, i) => {
    const a = document.createElement(stage ? 'button' : 'a'); if (!stage) a.href = STORE + 'products/' + p.h;
    a.innerHTML = '<img loading="lazy" width="448" height="448" alt=""><b></b><span></span>'; a.querySelector('img').src = `g/${p.colors[0][p.lead]}-s.webp`;
    a.querySelector('b').textContent = p.t; a.querySelector('span').textContent = low(p) === high(p) ? money(low(p)) : 'From ' + money(low(p));
    if (stage) a.onclick = () => { view('rack'); stage.jump(i); inspect(true); }; return a;
  }));
}
function view(v) {
  if (v === 'grid') { inspect(false); grid(); } document.body.classList.toggle('grid', v === 'grid');
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === v);
  try { sessionStorage.setItem('bw-view', v); } catch { }
}
function flat() { stage = null; view('grid'); $('#views').hidden = true; $('#no3d').hidden = false; }

// ---- wire up
$('#prev').onclick = () => { stage?.go(cur - 1); sound.wood(); }; $('#next').onclick = () => { stage?.go(cur + 1); sound.wood(); };
$('#look').onclick = () => inspect(true); $('#back').onclick = () => inspect(false); $('#add').onclick = addToBag;
$('#less').onclick = () => { state[cur].qty = Math.max(1, state[cur].qty - 1); paint(); }; $('#more').onclick = () => { state[cur].qty = Math.min(99, state[cur].qty + 1); paint(); };
$('#qty').onchange = e => { state[cur].qty = Math.max(1, Math.min(99, +e.target.value | 0)); paint(); };
$('#save').onclick = () => { const h = P[cur].h; saved = saved.includes(h) ? saved.filter(x => x !== h) : [...saved, h]; store('bw-rack-saved', saved); paint(); };
$('#snd').onclick = e => { const on = sound.toggle(), b = e.currentTarget; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Turn rack sounds off' : 'Turn rack sounds on'); };
$('#zin').onclick = () => stage.setZoom(stage.zoom * 1.5); $('#zout').onclick = () => stage.setZoom(stage.zoom / 1.5);
for (const b of document.querySelectorAll('[data-face]')) b.onclick = () => { stage?.setFace(b.dataset.face); sound.cloth(); };
for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => view(b.dataset.view);
const D = $('#bag'); $('#bagbtn').onclick = () => D.showModal(); D.onclick = e => { if (e.target === D || e.target.closest('[data-close]')) D.close(); };
addEventListener('keydown', e => {
  if (!stage || D.open || e.target.matches('input') || document.body.classList.contains('grid')) return;
  const open = document.body.classList.contains('inspect');
  if (e.key === 'Escape' && open) inspect(false);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; e.preventDefault(); if (open) stage.setFace(stage.face === 'f' ? 'b' : 'f'); else { stage.go(stage.index + d); sound.wood(); } }
  else if (e.key === 'Enter' && e.target === $('#stage') && !open) { e.preventDefault(); inspect(true); }
});

paintBag(); paint();
try {
  if (new URLSearchParams(location.search).has('flat')) throw 0;
  const { RackStage } = await import('./stage.js');
  stage = new RackStage($('#stage'), P, geo, {
    change(i) { if (i === cur && stage) return; cur = i; paint(); if (stage) sound.wood(); }, want: () => inspect(true), tap: () => sound.click(),
    slide: v => sound.metal(v), face, zoom: z => { $('#zout').disabled = z <= 1; $('#zin').disabled = z >= 3; }, lost: flat, rest() { document.body.classList.add('ready'); },
  });
  window.rack = stage; const first = cur; stage.jump(first); cur = first; paint();
  if (sessionStorage.getItem('bw-view') === 'grid') view('grid');
} catch (e) { if (e) console.error(e); flat(); }
