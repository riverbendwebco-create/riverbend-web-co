// One shopping section: filters, the 3D view (clothing rack or hat wall), grid view and
// the product panel. Mounted on <div data-shop="rack|hats" data-in="m|w|c|h" data-limit="8">.
import { BASE, STORE, catalog, money, nice, el, $, $$, low, priceOf, inStock, link, thumb, toast, fly, saves, bag } from './shell.js';
import { sound } from './sound.js';

const I = { l: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>', r: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>', h: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/></svg>',
  s: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="w" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>' };
const PRICES = { rack: [['Under $25', 0, 2500], ['$25 to $45', 2500, 4500], ['$45 and up', 4500, 1e9]], hats: [] };
const CATS = [['m', "Men's"], ['w', "Women's"], ['c', 'Backwater Classics']];
let about; const words = () => about ||= fetch(new URL('about.json', BASE)).then(r => r.json()).catch(() => ({}));
const BLUE = /fuck|shit|titties|pull out|plan b/i, all = [];

export async function mount(root) { if (root.shop) return; root.shop = true; const s = new Shop(root, await catalog()); all.push(s); (window.bwShops ||= {})[s.kind] = s; await s.start(); }

class Shop {
  constructor(root, data) {
    this.root = root; this.kind = root.dataset.shop; this.hats = this.kind === 'hats'; this.home = root.dataset.in || ''; this.limit = +root.dataset.limit || 0;
    this.pool = data.products.filter(p => this.hats ? p.hat : p.lead);
    if (this.hats) { const k = p => p.in.includes('h') ? 0 : BLUE.test(p.t) ? 2 : 1; this.pool.sort((a, b) => k(a) - k(b)); }      // the store's Hats page first, the saltiest jokes last
    else if (this.home) this.pool = this.pool.filter(p => p.in.includes(this.home));
    this.first = data.start; this.sel = new Map(); this.f = { cat: '', type: '', size: '', color: '', price: '', stock: false, sort: '' };
    const u = new URLSearchParams(location.search); for (const k of ['type', 'size', 'color']) if (u.get(k) && !this.limit) this.f[k] = u.get(k);
    this.item = this.limit ? null : u.get('item');
    this.markup(); this.wire();
  }
  s(p) { let s = this.sel.get(p.h); if (!s) this.sel.set(p.h, s = { color: p.colors[0], size: p.sizes.length === 1 ? p.sizes[0] : null, qty: 1 }); return s; }
  get p() { return this.shown[this.cur]; }
  variant() { const p = this.p, s = this.s(p), c = p.colors.indexOf(s.color), z = p.sizes.indexOf(s.size); return p.v.find(v => v[1] === c && v[2] === z); }

  markup() {
    const n = this.hats ? 'hat' : 'garment', u = this.kind;
    this.root.classList.add('shop'); this.root.innerHTML = `
<div class="tools2"><button class="fbtn" type="button" aria-expanded="false">Filter</button><div class="filters2"></div>
<div class="seg views" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true">${this.hats ? 'Wall' : 'Rack'}</button><button type="button" data-view="grid" aria-pressed="false">Grid</button></div></div>
<div class="none" hidden><p>Nothing matches those filters.</p><button type="button" class="btn">Clear filters</button></div>
<div class="gridv" hidden></div>
<div class="show"><div class="stage" tabindex="0" role="group" aria-label="${this.hats ? 'Hat wall' : 'Clothing rack'}. Use the left and right arrow keys to browse and Enter to look closer."></div>
<div class="views2"><div class="seg faces" role="group" aria-label="View"></div><div class="seg" role="group" aria-label="Zoom"><button type="button" class="zout" aria-label="Zoom out" disabled>&minus;</button><button type="button" class="zin" aria-label="Zoom in">+</button></div></div>
<section class="bar" aria-label="Selected ${n}"><div class="who"><span class="count"></span><h3 data-name></h3><p data-price></p></div><div class="sws s1" role="group" aria-label="Color"></div>
<div class="go"><button type="button" class="prev" aria-label="Previous ${n}">${I.l}</button><button type="button" class="next" aria-label="Next ${n}">${I.r}</button>${this.hats ? '' : `<button type="button" class="snd" aria-pressed="false" aria-label="Turn rack sounds on">${I.s}</button>`}<button type="button" class="btn look">Look closer</button></div></section>
<section class="panel" inert aria-label="Product details"><button type="button" class="back">${I.l}${this.hats ? 'Return to wall' : 'Return to rack'}</button>
<h3 class="big" data-name></h3><p class="price" data-price></p>
<div class="cbox"><h4>Color <span class="cname"></span></h4><div class="sws s2" role="group" aria-label="Color"></div></div>
<div class="zbox"><h4>Size</h4><div class="sizes" role="group" aria-label="Size"></div><p class="need" role="alert" hidden>Pick a size first.</p></div><p class="stk"></p>
<div class="buy"><div class="qty2"><button type="button" class="less" aria-label="One less">&minus;</button><input class="qn" id="qty-${u}" inputmode="numeric" value="1" aria-label="Quantity"><button type="button" class="more" aria-label="One more">+</button></div><button type="button" class="btn add">Add to bag</button></div>
<button type="button" class="save" aria-pressed="false">${I.h}<span>Save</span></button>
<div class="about"></div><details class="specbox"><summary>Fabric and fit</summary><ul class="specs"></ul></details>
<details><summary>Shipping</summary><p>Allow 2-3 days to process your order before it ships. Taxes and shipping calculated at checkout.</p></details><a class="full">Open the full product page</a></section></div><p class="note" hidden></p>`;
    this.$ = q => $(q, this.root); this.$$ = q => $$(q, this.root);
    const pool = this.pool, uniq = a => [...new Set(a)], F = this.$('.filters2');
    const pick = (k, label, opts) => { if (opts.length < 2) return; const s = el('select', { onchange: () => { this.f[k] = s.value; this.apply(); } }, el('option', { value: '', textContent: k === 'sort' ? 'Featured' : 'All' }), ...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = this.f[k]; if (s.selectedIndex < 0) { s.value = ''; this.f[k] = ''; } F.append(el('label', { textContent: label }, s)); (this.selects ||= {})[k] = s; };
    if (!this.hats && !this.home) pick('cat', 'Collection', CATS);
    pick('type', 'Type', uniq(pool.map(p => p.type)).map(t => [t, t]));
    const z = ['0-3MOS', '3-6MOS', '6-12MOS', '12-18MOS', '18-24MOS', '2T', '4T', '5/6', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL']; if (!this.hats) pick('size', 'Size', uniq(pool.flatMap(p => p.sizes)).filter(x => z.includes(x)).sort((a, b) => z.indexOf(a) - z.indexOf(b)).map(t => [t, t]));
    pick('color', 'Color', uniq(pool.flatMap(p => p.colors.map(c => c.fam))).sort().map(t => [t, t]));
    pick('price', 'Price', PRICES[this.kind].map((x, i) => [String(i), x[0]]));
    if (pool.some(p => !inStock(p))) F.append(el('label', { className: 'chk' }, this.chk = el('input', { type: 'checkbox', onchange: e => { this.f.stock = e.target.checked; this.apply(); } }), 'In stock'));
    pick('sort', 'Sort', [['up', 'Price, low to high'], ['down', 'Price, high to low'], ['az', 'Name, A to Z']]);
  }

  // ---- filters change what is really on the rack
  match() {
    const f = this.f, r = f.price && PRICES[this.kind][+f.price];
    const L = this.pool.filter(p => (!f.cat || p.in.includes(f.cat)) && (!f.type || p.type === f.type) && (!f.color || p.colors.some(c => c.fam === f.color)) && (!r || (low(p) >= r[1] && low(p) < r[2]))
      && ((!f.size && !f.stock) || p.v.some(v => (!f.size || p.sizes[v[2]] === f.size) && (v[4] || !f.stock) && (!f.color || p.colors[v[1]].fam === f.color))));
    return f.sort === 'az' ? L.sort((a, b) => a.t.localeCompare(b.t)) : f.sort ? L.sort((a, b) => (low(a) - low(b)) * (f.sort === 'up' ? 1 : -1)) : L;
  }
  apply() {
    this.inspect(false); this.found = this.match(); const hang = this.hats ? this.found : this.found.filter(p => p.kind); this.shown = hang === this.found ? [...hang] : hang;
    if (this.f.color) for (const p of this.found) { const c = p.colors.find(c => c.fam === this.f.color); if (c && this.s(p).color.fam !== this.f.color) this.s(p).color = c; }
    if (this.f.size) for (const p of this.found) if (p.sizes.includes(this.f.size)) this.s(p).size = this.f.size;
    if (!this.hats && !this.f.sort && hang.length > 9) { const k = hang.findIndex(p => p.h === this.first), mv = Math.max(0, 6 - k); if (k >= 0) hang.unshift(...hang.splice(hang.length - mv, mv)); }      // open with shirts on both sides
    const at = hang.findIndex(p => p.h === (this.item || this.last || (this.hats ? '' : this.first))); this.cur = at < 0 ? (this.hats ? 0 : Math.min(4, Math.max(0, hang.length - 1))) : at;
    const on = Object.entries(this.f).some(([k, v]) => v && k !== 'sort'); this.$('.none').hidden = !!this.found.length; this.$('.fbtn').textContent = on ? 'Filter (on)' : 'Filter';
    const fold = this.found.length - hang.length, N = this.$('.note'); N.hidden = !fold || !this.found.length;
    N.replaceChildren(hang.length ? `${fold} more ${fold === 1 ? 'piece is' : 'pieces are'} folded, not hung. ` : 'These pieces are folded, not hung, so here they are in the grid.', ...(hang.length ? [el('button', { type: 'button', textContent: 'See them in the grid', onclick: () => this.view('grid', true) })] : []));
    if (this.stage && hang.length) { this.stage.setItems(hang, this.cur); }
    this.paintView(); if (hang.length) this.paint();
  }
  clear() { for (const k in this.f) this.f[k] = k === 'stock' ? false : ''; for (const s of Object.values(this.selects || {})) s.value = ''; if (this.chk) this.chk.checked = false; this.apply(); }

  // ---- rack or grid
  view(v, user) { this.mode = v; if (user) try { sessionStorage.setItem('bw-view', v); } catch { } if (v === 'grid') this.inspect(false); this.paintView(); if (v === '3d') this.stage?.resize(true); }
  paintView() {
    const grid = this.mode === 'grid' || !this.stage || !this.shown.length, G = this.$('.gridv');
    this.$('.show').hidden = grid || !this.found.length; G.hidden = !grid || !this.found.length; if (grid) this.$('.note').hidden = !!this.shown.length;
    for (const b of this.$$('[data-view]')) b.setAttribute('aria-pressed', (b.dataset.view === 'grid') === grid);
    if (!grid) return;
    const list = this.limit && !this.more ? this.found.slice(0, this.limit) : this.found;
    G.replaceChildren(...list.map(p => {
      const s = this.s(p), can = this.stage && this.shown.includes(p), b = el(can ? 'button' : 'a', can ? { type: 'button', onclick: () => { this.view('3d'); this.pick(this.shown.indexOf(p)); this.inspect(true); } } : { href: link(p) });
      b.append(el('img', { src: thumb(p, s.color), alt: '', loading: 'lazy', width: 448, height: 448 }), el('b', { textContent: p.t }), el('span', { textContent: priceOf(p) + (inStock(p) ? '' : ', sold out') }), el('span', { textContent: p.colors.length > 1 ? `${p.colors.length} colors` : '' })); return b;
    }));
    if (list.length < this.found.length) G.append(el('button', { type: 'button', className: 'btn line all', textContent: `Show all ${this.found.length}`, onclick: () => { this.more = true; this.paintView(); } }));
  }
  pick(i) { this.stage.jump(i); this.cur = i; this.paint(); }

  // ---- details
  sws(box) {
    const p = this.p, s = this.s(p); box.replaceChildren(...p.colors.map(c => { const b = el('button', { type: 'button', className: 'sw', title: nice(c.n), ariaLabel: nice(c.n), ariaPressed: String(c === s.color), onclick: () => { s.color = c; this.stage?.setColor(c); const v = this.variant(); if (s.size && p.sizes.length > 1 && !v?.[4]) s.size = null; sound.click(); this.paint(); box.children[p.colors.indexOf(c)]?.focus({ preventScroll: true }); } }); b.style.setProperty('--c', c.hex); return b; }));
    box.hidden = p.colors.length < 2;
  }
  paint() {
    const p = this.p; if (!p) return; const s = this.s(p), v = this.variant(), c = p.colors.indexOf(s.color); this.last = p.h; this.item = null;
    for (const e of this.$$('[data-name]')) e.textContent = p.t; for (const e of this.$$('[data-price]')) e.textContent = v ? money(v[3]) : priceOf(p);
    const N = this.shown.length, two = x => String(x).padStart(2, '0'); this.$('.count').textContent = `${two(this.cur + 1)} / ${two(N)}`;
    this.sws(this.$('.s1')); this.sws(this.$('.s2')); this.$('.cname').textContent = nice(s.color.n); this.$('.cbox').hidden = s.color.n === 'One color';
    this.$('.zbox').hidden = p.sizes.length < 2;
    this.$('.sizes').replaceChildren(...p.sizes.map((z, i) => { const w = p.v.find(x => x[1] === c && x[2] === i); return el('button', { type: 'button', className: 'sz', textContent: z, disabled: !w?.[4], ariaPressed: String(s.size === z), onclick: () => { s.size = z; this.$('.need').hidden = true; sound.click(); this.paint(); this.$$('.sz')[i].focus({ preventScroll: true }); } }); }));
    this.$('.stk').textContent = v ? (v[4] ? 'In stock' : 'Sold out') : 'Choose a size to see stock';
    this.$('.qn').value = s.qty; const add = this.$('.add'); add.textContent = v ? (v[4] ? 'Add to bag, ' + money(v[3] * s.qty) : 'Sold out') : 'Add to bag'; add.disabled = !!v && !v[4];
    const on = saves.has(p.h), sv = this.$('.save'); sv.setAttribute('aria-pressed', on); $('span', sv).textContent = on ? 'Saved' : 'Save'; this.$('.full').href = link(p);
    this.$('.prev').disabled = this.cur === 0; this.$('.next').disabled = this.cur === N - 1; this.faces();
    if (this.open) this.tell();
  }
  async tell() { const p = this.p, a = (await words())[p.h] || {}; if (p !== this.p) return; this.$('.about').replaceChildren(...(a.about || []).map(t => el('p', { textContent: t }))); this.$('.specs').replaceChildren(...(a.specs || []).map(t => el('li', { textContent: t }))); this.$('.specbox').hidden = !a.specs?.length; }
  faces(cur = this.stage ? this.stage.face : 0) {
    const L = this.hats ? this.s(this.p).color.views.map((v, i) => [i, v[0]]) : [['f', 'Front'], ['b', 'Back']], B = this.$('.faces'); B.hidden = L.length < 2;
    if (B.children.length !== L.length || B.dataset.k !== L.join()) { B.dataset.k = L.join(); B.replaceChildren(...L.map(([k, t]) => el('button', { type: 'button', textContent: t, onclick: () => { this.stage?.setFace(k); sound.cloth(); } }))); }
    [...B.children].forEach((b, i) => b.setAttribute('aria-pressed', L[i][0] === cur));
  }
  inspect(on) {
    on = !!on; if (!!this.open === on) return; this.open = on; if (on) for (const o of all) if (o !== this) o.inspect(false);
    this.root.classList.toggle('inspect', on); document.body.classList.toggle('looking', on); this.stage?.inspect(on); this.$('.panel').inert = !on; this.$('.bar').inert = on; this.$('.panel').scrollTop = 0;
    if (on) { sound.cloth(); this.tell(); this.faces(); this.$('.back').focus({ preventScroll: true }); const y = this.$('.show').getBoundingClientRect().top; if (y < 60 || y > 180 || innerWidth <= 860) scrollTo({ top: scrollY + y - 64, behavior: 'smooth' }); }
    else { this.$('.need').hidden = true; if (this.root.contains(document.activeElement)) this.$('.look').focus({ preventScroll: true }); }
  }
  add() {
    const p = this.p, s = this.s(p), v = this.variant(); if (!v) { this.$('.need').hidden = false; this.$('.sizes').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } if (!v[4]) return;
    bag.add(p.h, v[0], s.qty); sound.wood(); toast(`${p.t}${p.sizes.length > 1 ? ', ' + s.size : ''}, is in your bag`); fly(thumb(p, s.color, this.hats ? 0 : this.stage?.face), this.$('.stage'));
  }

  wire() {
    const on = (q, fn) => { const e = this.$(q); if (e) e.onclick = fn; }, step = d => { this.stage?.go(this.stage.index + d); sound.wood(); };
    on('.prev', () => step(-1)); on('.next', () => step(1)); on('.look', () => this.inspect(true)); on('.back', () => this.inspect(false)); on('.add', () => this.add());
    const q = d => { const s = this.s(this.p); s.qty = Math.max(1, Math.min(99, d | 0)); this.paint(); }; on('.less', () => q(this.s(this.p).qty - 1)); on('.more', () => q(this.s(this.p).qty + 1)); this.$('.qn').onchange = e => q(+e.target.value || 1);
    on('.save', () => { saves.toggle(this.p.h); this.paint(); }); document.addEventListener('saved', () => this.shown?.length && this.paint());
    on('.zin', () => this.stage.setZoom(this.stage.zoom * 1.5)); on('.zout', () => this.stage.setZoom(this.stage.zoom / 1.5)); on('.none .btn', () => this.clear());
    on('.snd', e => { const o = sound.toggle(), b = e.currentTarget; b.setAttribute('aria-pressed', o); b.setAttribute('aria-label', o ? 'Turn rack sounds off' : 'Turn rack sounds on'); });
    on('.fbtn', e => { const o = this.root.classList.toggle('filtering'); e.currentTarget.setAttribute('aria-expanded', o); });
    for (const b of this.$$('[data-view]')) b.onclick = () => this.view(b.dataset.view, true);
    this.root.addEventListener('keydown', e => {
      if (!this.stage || this.$('.show').hidden || e.target.matches('input,select')) return;
      if (e.key === 'Escape' && this.open) this.inspect(false);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; e.preventDefault(); if (!this.open) step(d); else if (this.hats) this.stage.setFace(Math.max(0, Math.min(this.s(this.p).color.views.length - 1, this.stage.face + d))); else this.stage.setFace(this.stage.face === 'f' ? 'b' : 'f'); }
      else if (e.key === 'Enter' && e.target === this.$('.stage') && !this.open) { e.preventDefault(); this.inspect(true); }
    });
  }
  async start() {
    this.found = this.shown = []; this.cur = 0; const hold = this.root.nextElementSibling; if (hold?.matches('.static')) hold.hidden = true;
    const flat = () => { this.stage = null; this.$('.views').hidden = true; this.view('grid'); this.root.classList.add('flat'); };
    try {
      if (new URLSearchParams(location.search).has('flat')) throw 0;
      const M = this.hats ? await import('./hatwall.js') : await import('./stage.js');
      this.stage = new (this.hats ? M.HatWallStage : M.RackStage)(this.$('.stage'), {
        color: p => this.s(p).color, change: i => { if (i === this.cur && this.last === this.shown[i]?.h) return; this.cur = i; this.paint(); }, want: () => this.inspect(true), tap: () => sound.click(), slide: v => sound.metal(v),
        face: f => this.faces(f), zoom: z => { this.$('.zout').disabled = z <= 1; this.$('.zin').disabled = z >= 3; }, lost: flat, rest: () => this.root.classList.add('ready'),
      });
    } catch (e) { if (e) console.error(e); flat(); }
    try { if (sessionStorage.getItem('bw-view') === 'grid') this.mode = 'grid'; } catch { }
    const item = this.item; this.apply(); this.root.classList.add('up'); if (item && this.stage && this.p?.h === item && this.mode !== 'grid') this.inspect(true);
  }
}
