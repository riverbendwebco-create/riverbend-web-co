// Header, search, saved items and the bag, shared by every page. Ordering is off:
// the bag remembers choices in this browser and never creates an order.
import { CUT, HATS } from "./assets.js";
export const BASE = new URL('../', import.meta.url), STORE = document.documentElement.dataset.store;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const money = c => '$' + (c / 100).toFixed(2);
export const nice = s => /[a-z]/.test(s) ? s : s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k in e && k !== 'list' ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids); return e; };
const keep = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)) || []; localStorage.setItem(k, JSON.stringify(v)); } catch { return []; } };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let cat; export const catalog = () => cat ||= fetch(new URL('catalog.json', BASE)).then(r => r.json()).then(d => { d.by = new Map(d.products.map(p => [p.h, p])); return d; });
export const low = p => Math.min(...p.v.map(v => v[3])), high = p => Math.max(...p.v.map(v => v[3]));
export const priceOf = p => low(p) === high(p) ? money(low(p)) : 'From ' + money(low(p));
export const inStock = p => p.v.some(v => v[4]);
export const link = p => STORE + 'products/' + encodeURIComponent(p.h);
export function thumb(p, c = p.colors[0], side = p.lead) {
  if (c.views) return new URL(`${HATS}${c.views[0][1]}-s.webp`, BASE).href;
  if (c.f) return new URL(`${CUT}${c[side || "f"]}-s.webp`, BASE).href;
  return new URL('../media/products/' + c.img, BASE).href;
}

// ---- small message
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); }
export function fly(src, from) {
  if (calm) return; const b = $('#bagbtn').getBoundingClientRect(), a = from.getBoundingClientRect(), s = 170, x = a.left + a.width / 2 - s / 2, y = Math.max(80, Math.min(innerHeight - s, a.top + a.height * .4 - s / 2));
  const im = el('img', { src, className: 'fly', alt: '' }); im.style.left = x + 'px'; im.style.top = y + 'px'; document.body.append(im);
  im.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - x - s / 2}px,${b.top + b.height / 2 - y - s / 2}px) scale(.12)`, opacity: .5 }], { duration: 620, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => im.remove();
}

// ---- saved items
let saved = keep('bw-saved');
export const saves = {
  has: h => saved.includes(h),
  toggle(h) { saved = saved.includes(h) ? saved.filter(x => x !== h) : [...saved, h]; keep('bw-saved', saved); count(); return saved.includes(h); },
};
// ---- bag: [{h, id, q}]
let lines = keep('bw-bag');
export const bag = {
  add(h, id, q) { const l = lines.find(x => x.id === id && x.h === h); l ? l.q = Math.min(99, l.q + q) : lines.push({ h, id, q }); keep('bw-bag', lines); count(); },
};
function count() {
  const n = lines.reduce((a, l) => a + l.q, 0), s = saved.length, set = (b, i, v, w) => { $(i).textContent = v; $(i).hidden = !v; $(b).setAttribute('aria-label', `${w}, ${v} item${v === 1 ? '' : 's'}`); };
  set('#bagbtn', '#bagn', n, 'Bag'); set('#savebtn', '#saven', s, 'Saved items');
}
async function paintBag() {
  const { by } = await catalog(), ul = $('#lines'); lines = lines.filter(l => by.get(l.h)?.v.some(v => v[0] === l.id));
  ul.replaceChildren(...lines.map((l, i) => {
    const p = by.get(l.h), v = p.v.find(x => x[0] === l.id), c = p.colors[v[1]], set = q => { q < 1 ? lines.splice(i, 1) : l.q = Math.min(99, q); keep('bw-bag', lines); count(); paintBag(); };
    const what = [c.n !== 'One color' && nice(c.n), p.sizes[v[2]] !== 'One size' && p.sizes[v[2]]].filter(Boolean).join(', ');
    return el('li', {}, el('img', { src: thumb(p, c), alt: '', width: 84, height: 84 }),
      el('div', {}, el('a', { href: link(p), textContent: p.t }), el('span', { textContent: what }), el('div', { className: 'q' },
        el('button', { type: 'button', textContent: '−', ariaLabel: `One less ${p.t}`, onclick: () => set(l.q - 1) }), el('i', { textContent: l.q }), el('button', { type: 'button', textContent: '+', ariaLabel: `One more ${p.t}`, onclick: () => set(l.q + 1) }),
        el('button', { type: 'button', className: 'rm', textContent: 'Remove', ariaLabel: `Remove ${p.t}`, onclick: () => set(0) }))),
      el('em', { textContent: money(v[3] * l.q) }));
  }));
  $('#empty').hidden = !!lines.length; $('#tot').hidden = !lines.length;
  $('#sub').textContent = money(lines.reduce((a, l) => a + by.get(l.h).v.find(v => v[0] === l.id)[3] * l.q, 0));
  // more from the same kind of thing, never made up "customers also bought" claims
  const last = lines.length && by.get(lines[lines.length - 1].h), more = last ? [...by.values()].filter(p => p.type === last.type && !lines.some(l => l.h === p.h)).slice(0, 3) : [];
  $('#more').hidden = !more.length; if (more.length) { $('#more h3').textContent = 'More ' + last.type.toLowerCase(); $('#more div').replaceChildren(...more.map(p => el('a', { href: link(p) }, el('img', { src: thumb(p), alt: '', width: 96, height: 96, loading: 'lazy' }), el('span', { textContent: p.t })))); }
}
const row = (p, extra) => el('li', {}, el('img', { src: thumb(p), alt: '', width: 72, height: 72, loading: 'lazy' }), el('div', {}, el('a', { href: link(p), textContent: p.t }), el('span', { textContent: `${p.type}, ${priceOf(p)}${inStock(p) ? '' : ', sold out'}` })), ...(extra ? [extra] : []));
async function paintSaved() {
  const { by } = await catalog(), list = saved.map(h => by.get(h)).filter(Boolean);
  $('#savedlist').replaceChildren(...list.map(p => row(p, el('button', { type: 'button', className: 'rm', textContent: 'Remove', ariaLabel: `Remove ${p.t}`, onclick: () => { saves.toggle(p.h); paintSaved(); document.dispatchEvent(new Event('saved')); } })))); $('#nosaved').hidden = !!list.length;
}

// ---- search: every word has to match something about the product
const IN = { m: "men's mens", w: "women's womens ladies", c: 'classics', h: 'hats' }; let words;
export async function find(q) {
  const { products } = await catalog();
  words ||= products.map(p => ({ p, t: ' ' + p.t.toLowerCase(), all: ' ' + [p.t, p.type, p.hat ? 'hat hats cap caps' : '', { Tees: 'shirt shirts t-shirt tshirt tee', Hoodies: 'hoodie sweatshirt', Jackets: 'jacket coat' }[p.type] || '', ...[...p.in].map(k => IN[k]), ...p.colors.flatMap(c => [c.n, c.fam || ''])].join(' ').toLowerCase().replace(/[’']/g, '') }));
  const ws = q.toLowerCase().replace(/[’']/g, '').split(/\s+/).filter(Boolean); if (!ws.length) return [];
  return words.filter(x => ws.every(w => x.all.includes(' ' + w) || (w.length > 3 && x.all.includes(w)))).sort((a, b) => ws.every(w => b.t.includes(' ' + w)) - ws.every(w => a.t.includes(' ' + w))).map(x => x.p);
}

function open(id) { const d = $(id); if (!d.open) d.showModal(); return d; }
export function start() {
  const H = $('header.top'), hero = document.body.classList.contains('home'); const solid = () => H.classList.toggle('solid', !hero || scrollY > 40); solid(); addEventListener('scroll', solid, { passive: true });
  count();
  $('#bagbtn').onclick = () => { open('#bag'); paintBag(); }; $('#savebtn').onclick = () => { open('#saved'); paintSaved(); }; $('#acctbtn').onclick = () => open('#account'); $('#menubtn').onclick = () => open('#menu');
  $('#searchbtn').onclick = () => { open('#search'); catalog(); $('#q').focus(); };
  for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  let n = 0; const go = async () => { const me = ++n, q = $('#q').value.trim(), r = q ? await find(q) : []; if (me !== n) return; $('#hits').replaceChildren(...r.slice(0, 24).map(p => row(p))); $('#nohits').textContent = !q ? 'Try a design, a color or a type, like "pink tee" or "rope hat".' : r.length ? `${r.length} result${r.length === 1 ? '' : 's'}` : `Nothing matches "${q}".`; };
  $('#q').addEventListener('input', go); $('#search form').addEventListener('submit', e => { e.preventDefault(); $('#hits a')?.click(); });
  // wide menus: close with Escape
  for (const li of $$('.top nav li')) li.addEventListener('keydown', e => { if (e.key === 'Escape') { li.classList.add('shut'); $('a', li).focus(); } }), li.addEventListener('mouseenter', () => li.classList.remove('shut')), li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) li.classList.remove('shut'); });
  // one announcement at a time
  const A = $$('.news p'); let i = 0, stop = calm; const show = k => { A[i].hidden = true; i = (k + A.length) % A.length; A[i].hidden = false; };
  const tick = () => { if (!stop && !document.hidden && !$('.news:hover,.news:focus-within')) show(i + 1); }; if (A.length > 1) setInterval(tick, 6000);
  $('.news button').onclick = e => { stop = !stop; const b = e.currentTarget; b.setAttribute('aria-label', stop ? 'Play announcements' : 'Pause announcements'); b.classList.toggle('off', stop); };
  if (stop) $('.news button').click(), stop = true;
  // product pages: the store's own picker chooses the variant, the bag keeps it
  const f = $('#addform');
  document.addEventListener('submit', async e => {
    if (e.target.method === 'dialog' || e.target.closest('#search')) return; e.preventDefault();
    if (e.target === f) {
      const { by } = await catalog(), h = decodeURIComponent(location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop()), p = by.get(h), id = +$('#variant_id').value, v = p?.v.find(x => x[0] === id); if (!v) { toast('This color is not available right now'); return; }
      bag.add(p.h, id, Math.max(1, Math.min(99, +f.qty.value || 1))); fly(thumb(p, p.colors[v[1]]), $('.gallery-main') || f); toast(`${p.t} is in your bag`); return;
    }
    let m = $('.demo-note', e.target); if (!m) e.target.append(m = el('p', { className: 'demo-note', role: 'status' })); m.textContent = 'This is a preview, so forms are turned off here. Nothing was sent.';
  }, true);
  const sv = $('#pdsave'); if (sv) { const p = sv.dataset.h, paint = on => { sv.setAttribute('aria-pressed', on); $('span', sv).textContent = on ? 'Saved' : 'Save'; }; paint(saves.has(p)); sv.onclick = () => paint(saves.toggle(p)); document.addEventListener('saved', () => paint(saves.has(p))); }
  // hero: one display at a time, changing slowly. Later pictures load after the page is ready
  const shots = $$('.hero .shot'); if (shots.length > 1) {
    const B = $$('.hold button:not(.stop)'), S = $('.hold .stop'); let at = 0, halt = calm, t = 0; const load = k => { for (const m of $$('img[data-src]', shots[k])) if (m.offsetParent || getComputedStyle(m.parentNode).display !== 'none') { m.src = m.dataset.src; m.removeAttribute('data-src'); } return Promise.all($$('img', shots[k]).filter(m => m.src).map(m => m.decode().catch(() => { }))); };
    const turn = async k => { k = (k + shots.length) % shots.length; const me = turn.n = (turn.n || 0) + 1; await load(k); if (me !== turn.n) return; shots[at].classList.remove('on'); shots[at = k].classList.add('on'); B.forEach((b, i) => b.setAttribute('aria-current', i === at)); t = performance.now(); };
    const face = () => { S.classList.toggle('off', halt); S.setAttribute('aria-label', halt ? 'Play the displays' : 'Pause the displays'); }; face(); S.onclick = () => { halt = !halt; face(); }; B.forEach((b, i) => b.onclick = () => { halt = true; face(); turn(i); });
    t = performance.now(); setInterval(() => { if (!halt && !document.hidden && scrollY < innerHeight * .6 && performance.now() - t > 8000 && !$('.hero .shots:hover,.hero .shots:focus-within')) turn(at + 1); }, 1000);
    addEventListener('resize', () => load(at));
  }
  // 3D parts start only when they are close to the screen
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); e.target.matches('[data-showroom]') ? import('./showroom.js').then(m => m.start(e.target)) : import('./shop.js').then(m => m.mount(e.target, { head: $('.shophead') || [] })); } }, { rootMargin: '500px 0px' });
  for (const s of $$('[data-shop]:not([data-showroom] *),[data-showroom]')) io.observe(s);
}
start();
