// One shopping section: filters, the 3D view (clothing rack or hat wall), grid view and
// the product panel. Mounted on <div data-shop="rack|hats|all" data-in="m|w|c|h">.
// Clothing is grid only since Dec 29, 2026 (Ray); the 3D rack (stage.js) is kept but not loaded: set RACK to true to bring it back.
// "all" is the whole catalog as a grid. The homepage puts these behind tabs (showroom.js).
import { BASE, STORE, catalog, money, nice, el, $, $$, low, priceOf, inStock, link, thumb, toast, fly, saves, bag } from './shell.js';
import { sound } from './sound.js';

const I = { l: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>', r: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>', h: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/></svg>',
  s: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="w" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>' };
const RACK = false;
const PRICES = { rack: [['Under $25', 0, 2500], ['$25 to $45', 2500, 4500], ['$45 and up', 4500, 1e9]], hats: [] };
const CATS = [['m', "Men's"], ['w', "Women's"], ['c', 'Backwater Classics']];
// the Hats page: the order, tabs and short names of the design. The full name stays on the product.
const HATS1 = { 'black-rope-cap-blue-script-hat': 'Blue Script Rope Cap', 'black-camo-mini-cow-hat': 'Black Camo Mini Cow', 'royal-blue-mini-cow-two-tone-trucker-hat': 'Royal Blue Mini Cow', 'mini-cow-two-tone-hat': 'Two Tone Mini Cow', 'compass-hat': 'Compass Hat', 'two-tone-circle-patch-hat': 'Two Tone Circle Patch', 'backwater-hat-co-rope-cap-vintage-snapback-hat': 'Black Rope Cap', 'sunwashed-rope-cap': 'Vintage Rope Cap', 'backwater-hat-co-snapback-trucker-cap-black': 'Snapback Trucker', 'backwater-hat-co-trucker-cap': 'Classic Trucker', 'tennessee-nashville-skyline-with-smokey-mountains-rope-cap': 'Tennessee Skyline', 'wisconsin-skyline-rope-hat-sunwashed-state-pride-cap-est-1848': 'Wisconsin Skyline', 'maryland-skyline-rope-hat': 'Maryland Skyline', 'all-black-two-tone': 'All Black Two Tone' }, ORDER = Object.keys(HATS1);
const short = p => HATS1[p.h] || p.t.replace(/ (Classic Snapback|(Hat )?Snapback( Hat)?)$/i, '');
const HT = [['', 'All Hats'], ['Rope hats', 'Rope Caps'], ['Truckers', 'Truckers'], ['Snapbacks', 'Snapbacks']], SORT = [['up', 'Price, low to high'], ['down', 'Price, high to low'], ['az', 'Name, A to Z']];
// the clothing pages: the order and short names of Ray's design. The full name stays on the product.
const TEES1 = { 'camo-collection': 'Earth Camo Tee', 'pink-camo': 'Pink Camo Tee', 'backwater-motorcycle-club': 'Motorcycle Club Tee', 'backwater-outlaw': 'Outlaw Tee', 'backwater-buck': 'Buck Tee', 'backwater-garage': 'Milwaukee Garage Tee', 'ben-drinkin': 'Ben Drinkin Tee', 'backwater-fishing-club-dark': 'Fishing Club Dark Tee' }, TORDER = Object.keys(TEES1);
const shortC = p => TEES1[p.h] || p.t.replace(/^Backwater (Hat Co )?(?=\S+ \S)/, '').replace(/^b(?=aby)/, 'B');
const V = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, IC = { f: V('<path d="M2 7h11M19 7h3M2 17h4M12 17h10"/><circle cx="16" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>'), g: V('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'), w: V('<path d="M2.500 5h19v14h-19zM12.500 5v14M17 8.500v4"/>'), d: V('<path d="M5 9l7 7 7-7"/>'), h: V('<path d="M9.4 6.600a2.600 2.600 0 1 1 3.800 2.300c-.8.4-1.200.9-1.200 1.900l9.300 5.200c1.300.8.8 2.500-.7 2.500H3.400c-1.500 0-2-1.700-.7-2.500l9.300-5.200"/>') };
let about; const words = () => about ||= fetch(new URL('about.json', BASE)).then(r => r.json()).catch(() => ({}));
const BLUE = /fuck|shit|titties|pull out|plan b/i, all = [];

export async function mount(root, opts = {}) { if (root.shop) return root.shop; let ok; root.shop = new Promise(r => ok = r); const s = new Shop(root, await catalog(), opts); all.push(s); (window.bwShops ||= {})[s.kind] = s; await s.start(); ok(s); return s; }

class Shop {
  constructor(root, data, opts) { this.data = data; this.opts = opts; const whole = root.dataset.shop === 'all'; this.flatAll = whole || (root.dataset.shop !== 'hats' && !RACK);
    this.root = root; this.kind = root.dataset.shop; this.hats = this.kind === 'hats'; this.home = root.dataset.in || ''; this.home1 = !!opts.tabs;
    this.pool = data.products.filter(p => whole || (this.hats ? p.hat : p.lead)); if (whole) this.pool = [...this.pool].sort((a, b) => !!b.kind - !!a.kind);
    if (this.hats) { const k = p => p.in.includes('h') ? 0 : BLUE.test(p.t) ? 2 : 1; this.pool.sort((a, b) => k(a) - k(b)); this.pool = [...ORDER.map(h => this.pool.find(p => p.h === h)).filter(Boolean), ...this.pool.filter(p => !HATS1[p.h])]; }      // the store's Hats page first, the saltiest jokes last
    else if (this.home) this.pool = this.pool.filter(p => p.in.includes(this.home));
    if (!this.hats && !whole) this.pool = [...TORDER.map(h => this.pool.find(p => p.h === h)).filter(Boolean), ...this.pool.filter(p => !TEES1[p.h])];
    this.look = !this.hats && !whole;
    this.full = this.pool; if (opts.scope) this.pool = this.full.filter(opts.scope); this.first = data.start; this.sel = new Map(); this.f = { cat: '', type: '', size: '', color: '', price: '', stock: false, sort: '' };
    const u = new URLSearchParams(location.search); for (const k of ['type', 'size', 'color']) if (u.get(k) && !this.home1) this.f[k] = u.get(k);
    this.item = this.home1 ? null : u.get('item');
    this.markup(); this.wire();
  }
  s(p) { let s = this.sel.get(p.h); if (!s) this.sel.set(p.h, s = { color: (p.colors.find(c => !c.as) || p.colors[0]), size: p.sizes.length === 1 ? p.sizes[0] : null, qty: 1 }); return s; }
  get p() { return this.shown[this.cur]; }
  variant() { const p = this.p, s = this.s(p), c = p.colors.indexOf(s.color), z = p.sizes.indexOf(s.size); return p.v.find(v => v[1] === c && v[2] === z); }

  markup() {
    const n = this.hats ? 'hat' : 'garment', u = this.kind;
    this.root.classList.add('shop', 'k-' + u); this.root.innerHTML = `
${this.hats ? `<div class="tools2 hathead"><div class="lead"></div><div class="hrow"><div class="htabs" role="group" aria-label="Kind of hat">${HT.map(([v, t]) => `<button type="button" data-type="${v}">${t}</button>`).join('')}</div>
<div class="htools"><button class="fbtn" type="button" aria-expanded="false">${IC.f}<span>Filters</span></button><label class="hsort"><span>Sort by</span>${IC.d}<select aria-label="Sort by"><option value="">Featured</option>${SORT.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
<div class="seg views" role="group" aria-label="View"><button type="button" data-view="grid" aria-pressed="true">${IC.g}Grid</button><button type="button" data-view="3d" aria-pressed="false">${IC.w}Hat Wall</button></div></div></div><div class="filters2"></div></div>` : this.look ? `<div class="tools2 clohead"><div class="lead"></div><div class="ctools"><button class="fbtn" type="button" aria-expanded="false">${IC.f}<span>Filters</span></button><span class="cgrid">${IC.g}Grid</span>${this.home ? `<a href="${STORE}collections/all/">${IC.h}Shop the Rack</a>` : ''}</div><div class="filters2"></div></div>` : `<div class="tools2"><div class="lead"></div><button class="fbtn" type="button" aria-expanded="false">Filters</button>${this.flatAll ? '' : `
<div class="seg views" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true"><span class="long">Interactive</span><span class="short">${this.hats ? 'Wall' : 'Rack'}</span></button><button type="button" data-view="grid" aria-pressed="false">Grid</button></div>`}
<div class="filters2"></div></div>`}
<div class="none" hidden><p>Nothing matches those filters.</p><button type="button" class="btn">Clear filters</button></div>
<div class="gridv" hidden></div>
<div class="show"><div class="stage" tabindex="0" role="group" aria-label="${this.hats ? 'Hat wall' : 'Clothing rack'}. Use the left and right arrow keys to browse and Enter to look closer."><div class="fell" hidden><p>This picture did not load.</p><button type="button" class="btn">Try again</button></div><p class="wait">Setting up the ${this.hats ? 'hat wall' : 'rack'}</p></div>
<div class="views2"><div class="seg faces" role="group" aria-label="Side"></div><div class="seg zoomer" role="group" aria-label="Zoom"><button type="button" class="zout" aria-label="Zoom out" disabled>&minus;</button><button type="button" class="zin" aria-label="Zoom in">+</button></div></div>
<section class="bar" aria-label="Selected ${n}"><div class="who"><h3 data-name></h3><p><span data-price></span><span class="count"></span></p></div><div class="sws s1" role="group" aria-label="Color"></div>
<div class="go"><button type="button" class="prev" aria-label="Previous ${n}">${I.l}</button><button type="button" class="btn look">View ${n === 'hat' ? 'hat' : 'details'}</button><button type="button" class="next" aria-label="Next ${n}">${I.r}</button>${this.hats ? '' : `<button type="button" class="snd" aria-pressed="false" aria-label="Turn rack sounds on">${I.s}</button>`}</div></section>
<section class="panel" inert aria-label="Product details"><div class="ph"><button type="button" class="back">${I.l}${this.hats ? 'Return to hats' : 'Return to rack'}</button><button type="button" class="save" aria-pressed="false">${I.h}<span>Save</span></button></div>
<div class="pb"><div class="pt"><h3 class="big" data-name></h3><p class="price" data-price></p></div>
<div class="cbox"><h4>Color <span class="cname"></span></h4><div class="sws s2" role="group" aria-label="Color"></div></div>
<div class="zbox"><h4>Size <span class="stk"></span></h4><div class="sizes" role="group" aria-label="Size"></div><p class="need" role="alert" hidden>Pick a size first.</p></div>
<div class="buy"><div class="qty2"><button type="button" class="less" aria-label="One less">&minus;</button><input class="qn" id="qty-${u}" inputmode="numeric" value="1" aria-label="Quantity"><button type="button" class="more" aria-label="One more">+</button></div><button type="button" class="btn add">Add to bag</button></div>
<div class="extra"><div class="about"></div><details class="specbox"><summary>Fabric and fit</summary><ul class="specs"></ul></details>
${this.hats ? '' : `<details><summary>Size guide</summary><p>Measurements for this item have not been published yet. <a href="${STORE}pages/contact">Ask us about sizing</a> before you order.</p></details>`}
<details><summary>Shipping</summary><p>Allow 2-3 days to process your order before it ships. Taxes and shipping calculated at checkout.</p></details><a class="full">Open the full product page</a></div></div></section></div><p class="note" hidden></p>`;
    this.$ = q => $(q, this.root); this.$$ = q => $$(q, this.root);
    if (this.opts.head) this.$('.lead').append(...[].concat(this.opts.head)); this.options();
  }
  options() {
    const pool = this.pool, uniq = a => [...new Set(a)], F = this.$('.filters2'); F.replaceChildren(); this.selects = {}; this.chk = null;
    const pick = (k, label, opts) => { if (opts.length < 2) return; const s = el('select', { onchange: () => { this.f[k] = s.value; this.apply(); } }, el('option', { value: '', textContent: k === 'sort' ? 'Featured' : 'All' }), ...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = this.f[k]; if (s.selectedIndex < 0) { s.value = ''; this.f[k] = ''; } F.append(el('label', { textContent: label }, s)); (this.selects ||= {})[k] = s; };
    if (!this.hats && !this.home && !this.home1) pick('cat', 'Collection', CATS);
    if (!this.hats) pick('type', 'Type', uniq(pool.map(p => p.type)).map(t => [t, t]));
    const z = ['0-3MOS', '3-6MOS', '6-12MOS', '12-18MOS', '18-24MOS', '2T', '4T', '5/6', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL']; if (!this.hats) pick('size', 'Size', uniq(pool.flatMap(p => p.sizes)).filter(x => z.includes(x)).sort((a, b) => z.indexOf(a) - z.indexOf(b)).map(t => [t, t]));
    pick('color', 'Color', uniq(pool.flatMap(p => p.colors.map(c => c.fam))).sort().map(t => [t, t]));
    pick('price', 'Price', (PRICES[this.kind] || PRICES.rack).map((x, i) => [String(i), x[0]]));
    if (pool.some(p => !inStock(p))) F.append(el('label', { className: 'chk' }, this.chk = el('input', { type: 'checkbox', onchange: e => { this.f.stock = e.target.checked; this.apply(); } }), 'In stock'));
    if (!this.hats) pick('sort', 'Sort', SORT);
    F.append(el('button', { type: 'button', className: 'clr', textContent: 'Clear', onclick: () => this.clear() }));
  }

  // ---- another part of the store on the same rack (homepage tabs)
  scope(fn) { this.pool = this.full.filter(fn); for (const k in this.f) this.f[k] = k === 'stock' ? false : ''; this.first = this.pool.find(p => p.h === this.data.start) ? this.data.start : ''; this.options(); this.apply(); }

  // ---- filters change what is really on the rack
  match() {
    const f = this.f, r = f.price && (PRICES[this.kind] || PRICES.rack)[+f.price];
    const L = this.pool.filter(p => (!f.cat || p.in.includes(f.cat)) && (!f.type || p.type === f.type) && (!f.color || p.colors.some(c => c.fam === f.color)) && (!r || (low(p) >= r[1] && low(p) < r[2]))
      && ((!f.size && !f.stock) || p.v.some(v => (!f.size || p.sizes[v[2]] === f.size) && (v[4] || !f.stock) && (!f.color || p.colors[v[1]].fam === f.color))));
    return f.sort === 'az' ? L.sort((a, b) => a.t.localeCompare(b.t)) : f.sort ? L.sort((a, b) => (low(a) - low(b)) * (f.sort === 'up' ? 1 : -1)) : L;
  }
  apply() {
    this.inspect(false); this.found = this.match(); const hang = this.hats ? this.found : this.found.filter(p => p.kind && !p.colors.some(c => this.data.photo?.includes(c.f))); this.shown = hang === this.found ? [...hang] : hang; if (this.flatAll) this.shown = [];
    if (this.f.color) for (const p of this.found) { const c = p.colors.find(c => c.fam === this.f.color); if (c && this.s(p).color.fam !== this.f.color) this.s(p).color = c; }
    if (this.f.size) for (const p of this.found) if (p.sizes.includes(this.f.size)) this.s(p).size = this.f.size;
    if (RACK && !this.hats && !this.f.sort && hang.length > 9) { const k = hang.findIndex(p => p.h === this.first), mv = Math.max(0, 6 - k); if (k >= 0) hang.unshift(...hang.splice(hang.length - mv, mv)); }      // open with shirts on both sides
    const at = hang.findIndex(p => p.h === (this.item || this.last || (this.hats ? '' : this.first))); this.cur = at < 0 ? (this.hats ? 0 : Math.min(4, Math.max(0, hang.length - 1))) : at;
    const on = Object.entries(this.f).some(([k, v]) => v && k !== 'sort'); this.$('.none').hidden = !!this.found.length; (this.$('.fbtn span') || this.$('.fbtn')).textContent = (this.hats ? this.f.color || this.f.stock : on) ? 'Filters (on)' : 'Filters';
    if (this.hats) { for (const b of this.$$('[data-type]')) b.setAttribute('aria-pressed', b.dataset.type === this.f.type); this.$('.hsort select').value = this.f.sort; }
    const fold = this.flatAll ? 0 : this.found.length - hang.length, N = this.$('.note'); N.hidden = !fold || !this.found.length;
    N.replaceChildren(hang.length ? `${fold} more ${fold === 1 ? 'piece is' : 'pieces are'} folded, not hung. ` : 'These pieces are folded, not hung, so here they are in the grid.', ...(hang.length ? [el('button', { type: 'button', textContent: 'See them in the grid', onclick: () => this.view('grid', true) })] : []));
    if (this.stage && hang.length) { this.stage.setItems(hang, this.cur); }
    this.paintView(); if (hang.length) this.paint();
  }
  clear() { for (const k in this.f) this.f[k] = k === 'stock' ? false : ''; for (const s of Object.values(this.selects || {})) s.value = ''; if (this.chk) this.chk.checked = false; this.apply(); }

  // ---- rack or grid
  get vkey() { return this.hats ? 'bw-hats' : 'bw-view'; }
  view(v, user) { this.mode = v; if (user && !this.home1) try { sessionStorage.setItem(this.vkey, v); } catch { } if (v === 'grid') this.inspect(false); this.paintView(); if (v === '3d') this.stage?.resize(true); this.opts.view?.(v); }
  paintView() {
    const grid = this.flatAll || this.mode === 'grid' || !this.stage || !this.shown.length, G = this.$('.gridv');
    this.root.classList.toggle('gridon', grid); this.$('.show').hidden = grid || !this.found.length; G.hidden = !grid || !this.found.length; if (grid) this.$('.note').hidden = this.flatAll || !!this.shown.length;
    for (const b of this.$$('[data-view]')) b.setAttribute('aria-pressed', (b.dataset.view === 'grid') === grid);
    if (!grid) return;
    const page = this.home1 ? 12 : 48, list = this.found.slice(0, (this.more || 1) * page);
    G.replaceChildren(...list.map(p => {
      if (this.hats) return this.card(p); if (this.look) return this.tile(p);
      const s = this.s(p), can = this.opts.open ? !!(p.kind || p.hat) : this.stage && this.shown.includes(p), b = el(can ? 'button' : 'a', can ? { type: 'button', onclick: () => { if (this.opts.open && this.flatAll) return this.opts.open(p, s.color); this.view('3d'); this.pick(this.shown.indexOf(p)); this.inspect(true); } } : { href: link(p) });
      b.append(el('img', { src: thumb(p, s.color), alt: '', loading: 'lazy', width: 448, height: 448 }), el('b', { textContent: p.t }), el('span', { textContent: priceOf(p) + (inStock(p) ? '' : ', sold out') }), el('span', { textContent: p.colors.length > 1 ? `${p.colors.length} colors` : '' })); return b;
    }));
    if (list.length < this.found.length) G.append(el('button', { type: 'button', className: 'btn line all', textContent: `Show ${Math.min(page * 2, this.found.length - list.length)} more`, onclick: () => { this.more = (this.more || 1) + 2; this.paintView(); } }));
  }
  // hats open on their full-size photo: fetched as the card comes into view, and waited for (briefly) on the click
  near(e, p) { this.eye ||= new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { this.eye.unobserve(x.target); (window.requestIdleCallback || setTimeout)(() => this.stage?.sharp?.(x.target.hat)); } }); e.hat = p; this.eye.observe(e); }
  ready(p, go, e) {
    const w = this.stage?.sharp?.(p), n = this.turn = (this.turn || 0) + 1; if (!w) return go(); e?.setAttribute('aria-busy', 'true');
    Promise.race([w, new Promise(r => setTimeout(r, 2500))]).then(() => { e?.removeAttribute('aria-busy'); if (n === this.turn && this.stage) go(); });
  }
  // a hat on the tan backdrop, with its heart, name and price
  card(p) {
    const s = this.s(p), can = this.stage && this.shown.includes(p), n = short(p), f = s.color.views[0][1], k = q => new URL(`h/v2/${f}${q}.webp`, BASE).href, d = el('div', { className: 'hcard' });
    const open = el(can ? 'button' : 'a', { className: 'hopen', ...(can ? { type: 'button', onclick: () => this.ready(p, () => { this.back = scrollY; this.view('3d'); this.pick(this.shown.indexOf(p)); this.inspect(true); }, open) } : { href: link(p) }) });
    if (can) { for (const e of ['pointerenter', 'pointerdown', 'focus']) open.addEventListener(e, () => this.stage?.sharp?.(p)); if (!navigator.connection?.saveData) this.near(open, p); }
    open.append(el('span', { className: 'hpic' }, el('img', { src: k('-s'), alt: '', loading: 'lazy' })), el('span', { className: 'hname', textContent: n, title: p.t }), el('span', { className: 'hprice', textContent: priceOf(p) + (inStock(p) ? '' : ', sold out') })); $('img', open).srcset = `${k('-s')} 1x, ${k('')} 2x`; open.dataset.h = p.h;
    const heart = el('button', { type: 'button', className: 'heart', ariaLabel: `Save ${n}`, ariaPressed: String(saves.has(p.h)), onclick: () => { heart.setAttribute('aria-pressed', saves.toggle(p.h)); document.dispatchEvent(new Event('saved')); } }); heart.innerHTML = I.h; heart.dataset.h = p.h; d.append(open, heart); return d;
  }
  // a piece of clothing on the slate: heart, name, price and its real colors, which change the picture
  tile(p) {
    const s = this.s(p), n = shortC(p), d = el('div', { className: 'ccard' }), tee = p.kind === 'tee', im = el('img', { alt: '', loading: 'lazy', width: 400, height: 400 });
    const show = () => { const c = s.color, f = c[p.lead], k = q => new URL(`${tee ? 't/v1' : 'cut/v2'}/${f}${q}.webp`, BASE).href; if (f) { im.srcset = `${k('-s')} 400w, ${k('')} 800w`; im.sizes = '(max-width:680px) 50vw, (max-width:1080px) 33vw, 25vw'; im.src = k('-s'); } else im.src = thumb(p, c); };
    const open = el('a', { className: 'copen', href: link(p), title: p.t }); open.append(el('span', { className: 'cpic' + (tee ? ' tee' : '') }, im), el('span', { className: 'cname2', textContent: n }), el('span', { className: 'cprice', textContent: priceOf(p) + (inStock(p) ? '' : ', sold out') })); open.firstChild.dataset.type = p.type;
    const heart = el('button', { type: 'button', className: 'heart', ariaLabel: `Save ${n}`, ariaPressed: String(saves.has(p.h)), onclick: () => { heart.setAttribute('aria-pressed', saves.toggle(p.h)); document.dispatchEvent(new Event('saved')); } }); heart.innerHTML = I.h; heart.dataset.h = p.h;
    const dots = el('div', { className: 'cdots', role: 'group', ariaLabel: `Colors of ${n}` }); if (p.colors.length > 1 || p.colors[0].n !== 'One color') for (const c of p.colors) { const b = el('button', { type: 'button', title: nice(c.n), ariaLabel: nice(c.n), ariaPressed: String(c === s.color), onclick: () => { s.color = c; show(); for (const o of dots.children) o.setAttribute('aria-pressed', o === b); } }); b.style.setProperty('--c', c.sw || c.hex); dots.append(b); }
    show(); d.append(open, heart, dots); return d;
  }
  pick(i) { this.stage.jump(i); this.cur = i; this.paint(); }
  show(p, color) { if (color) this.s(p).color = color; const i = this.shown.indexOf(p); if (i < 0) return; this.view('3d'); if (color) this.stage.setItems(this.shown, i); this.pick(i); this.inspect(true); }

  // ---- details
  sws(box) {
    const p = this.p, s = this.s(p); box.replaceChildren(...p.colors.map(c => { const b = el('button', { type: 'button', className: 'sw', title: nice(c.n), ariaLabel: nice(c.n), ariaPressed: String(c === s.color), onclick: () => { s.color = c; this.stage?.setColor(c); const v = this.variant(); if (s.size && p.sizes.length > 1 && !v?.[4]) s.size = null; sound.click(); this.paint(); box.children[p.colors.indexOf(c)]?.focus({ preventScroll: true }); } }); b.style.setProperty('--c', c.sw || c.hex); return b; }));
    box.hidden = p.colors.length < 2;
  }
  paint() {
    const p = this.p; if (!p) return; const s = this.s(p), v = this.variant(), c = p.colors.indexOf(s.color); this.last = p.h; this.item = null;
    for (const e of this.$$('[data-name]')) e.textContent = p.t; for (const e of this.$$('[data-price]')) e.textContent = v ? money(v[3]) : priceOf(p);
    const N = this.shown.length; this.$('.count').textContent = `${this.cur + 1} of ${N}`;
    this.sws(this.$('.s1')); this.sws(this.$('.s2')); this.$('.cname').textContent = nice(s.color.n) + (s.color.as ? `, shown in ${nice(s.color.as)}` : ''); const F = this.$('.fell'), out = !!this.fell?.has(p); F.hidden = !out; this.$('.cbox').hidden = s.color.n === 'One color';
    this.$('.zbox').hidden = p.sizes.length < 2;
    this.$('.sizes').replaceChildren(...p.sizes.map((z, i) => { const w = p.v.find(x => x[1] === c && x[2] === i); return el('button', { type: 'button', className: 'sz', textContent: z, disabled: !w?.[4], ariaPressed: String(s.size === z), onclick: () => { s.size = z; this.$('.need').hidden = true; sound.click(); this.paint(); this.$$('.sz')[i].focus({ preventScroll: true }); } }); }));
    this.$('.stk').textContent = v ? (v[4] ? 'In stock' : 'Sold out') : '';
    this.$('.qn').value = s.qty; const add = this.$('.add'); add.replaceChildren(v && !v[4] ? 'Sold out' : 'Add to bag', ...(v?.[4] ? [el('span', { className: 'amt', textContent: ', ' + money(v[3] * s.qty) })] : [])); add.disabled = !!v && !v[4];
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
    this.root.classList.toggle('inspect', on); document.body.classList.toggle('looking', on); this.stage?.inspect(on); this.$('.panel').inert = !on; this.$('.bar').inert = on;
    // the opened hat sits fully in view, a hair below the header (exactly flush, some browsers leave the picture unpainted)
    if (on && this.hats) for (const ms of [0, 60]) setTimeout(() => this.open && scrollTo({ top: Math.max(0, this.root.getBoundingClientRect().top + scrollY - (document.querySelector('header.top')?.offsetHeight || 0) - 1), behavior: 'instant' }), ms);
    this.$('.pb').scrollTop = 0;
    if (on) { if (this.stage?.sharp) { const c = this.s(this.p).color; c.views.forEach((_, v) => this.stage.sharp(this.p, v)); for (const o of this.p.colors) this.stage.sharp(this.p, 0, o); } sound.cloth(); this.tell(); this.faces(); this.$('.back').focus({ preventScroll: true }); const q = this.root.getBoundingClientRect(), H = $('header.top').getBoundingClientRect().height; if (Math.abs(q.top - H) > 12) scrollTo({ top: scrollY + q.top - H, behavior: 'smooth' }); }
    else if (this.back != null && this.hats) { const y = this.back, h = this.p?.h; this.back = null; this.$('.need').hidden = true; this.view('grid'); scrollTo({ top: y, behavior: 'instant' }); this.$(`.hopen[data-h="${h}"]`)?.focus({ preventScroll: true }); }
    else { this.$('.need').hidden = true; if (this.root.contains(document.activeElement)) this.$('.look').focus({ preventScroll: true }); }
  }
  add() {
    const p = this.p, s = this.s(p), v = this.variant(); if (!v) { this.$('.need').hidden = false; this.$('.sizes').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } if (!v[4]) return;
    bag.add(p.h, v[0], s.qty); sound.wood(); toast(`${p.t}${p.sizes.length > 1 ? ', ' + s.size : ''}, is in your bag`); fly(thumb(p, s.color, this.hats ? 0 : this.stage?.face), this.$('.stage'));
  }

  wire() {
    const on = (q, fn) => { const e = this.$(q); if (e) e.onclick = fn; }, step = d => { this.stage?.go(this.stage.index + d); sound.wood(); };
    on('.prev', () => step(-1)); on('.next', () => step(1)); on('.look', () => this.ready(this.p, () => this.inspect(true))); on('.back', () => this.inspect(false)); on('.add', () => this.add());
    const q = d => { const s = this.s(this.p); s.qty = Math.max(1, Math.min(99, d | 0)); this.paint(); }; on('.less', () => q(this.s(this.p).qty - 1)); on('.more', () => q(this.s(this.p).qty + 1)); this.$('.qn').onchange = e => q(+e.target.value || 1);
    on('.save', () => { saves.toggle(this.p.h); this.paint(); }); document.addEventListener('saved', () => { if (this.shown?.length) this.paint(); for (const b of this.$$('.heart')) b.setAttribute('aria-pressed', saves.has(b.dataset.h)); });
    if (this.hats) { for (const b of this.$$('[data-type]')) b.onclick = () => { this.f.type = b.dataset.type; this.apply(); }; this.$('.hsort select').onchange = e => { this.f.sort = e.target.value; this.apply(); }; }
    on('.zin', () => this.stage.setZoom(this.stage.zoom * 1.5)); on('.zout', () => this.stage.setZoom(this.stage.zoom / 1.5)); on('.none .btn', () => this.clear());
    on('.snd', e => { const o = sound.toggle(), b = e.currentTarget; b.setAttribute('aria-pressed', o); b.setAttribute('aria-label', o ? 'Turn rack sounds off' : 'Turn rack sounds on'); });
    on('.fell button', () => { this.fell.delete(this.p); this.stage?.again(); this.paint(); }); document.addEventListener('pointerdown', e => { if (this.root.classList.contains('filtering') && !e.target.closest('.filters2,.fbtn')) { this.root.classList.remove('filtering'); this.$('.fbtn').setAttribute('aria-expanded', false); } });
    on('.fbtn', e => { const o = this.root.classList.toggle('filtering'); e.currentTarget.setAttribute('aria-expanded', o); });
    for (const b of this.$$('[data-view]')) b.onclick = () => this.view(b.dataset.view, true);
    this.root.addEventListener('keydown', e => {
      if (!this.stage || this.$('.show').hidden || e.target.matches('input,select')) return;
      if (e.key === 'Escape' && this.open) { e.preventDefault(); this.inspect(false); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const d = e.key === 'ArrowLeft' ? -1 : 1; e.preventDefault(); if (!this.open) step(d); else if (this.hats) this.stage.setFace(Math.max(0, Math.min(this.s(this.p).color.views.length - 1, this.stage.face + d))); else this.stage.setFace(this.stage.face === 'f' ? 'b' : 'f'); }
      else if (e.key === 'Enter' && e.target === this.$('.stage') && !this.open) { e.preventDefault(); this.inspect(true); }
    });
  }
  // how much of the picture is covered by the bar or, on a phone, by the open product
  pad() { if (!this.open) return this.$('.bar').offsetHeight; return this.low ? this.$('.panel').offsetHeight : this.$('.views2').offsetHeight + 28; }
  get low() { return getComputedStyle(this.$('.panel')).getPropertyValue('--sheet').trim() === '1'; }
  async start() {
    this.found = this.shown = []; this.cur = 0; const hold = this.root.nextElementSibling; if (hold?.matches('.static')) hold.hidden = true;
    if (this.hats) { this.mode = 'grid'; try { if (sessionStorage.getItem('bw-hats') === '3d') this.mode = '3d'; } catch { } if (this.item) { this.mode = '3d'; this.back = 0; } else if (this.mode === 'grid') this.apply(); }
    const flat = () => { this.stage = null; if (this.$('.views')) this.$('.views').hidden = true; this.view('grid'); this.root.classList.add('flat'); };
    try {
      if (this.flatAll || new URLSearchParams(location.search).has('flat')) throw 0;
      const M = this.hats ? await import('./hatwall.js') : await import('./stage.js');
      this.stage = new (this.hats ? M.HatWallStage : M.RackStage)(this.$('.stage'), {
        color: p => this.s(p).color, pad: () => this.pad(), side: () => this.low ? 0 : this.$('.panel').getBoundingClientRect().width / this.root.getBoundingClientRect().width, wood: k => this.data.shapes[k] ?? 1, box: k => this.data.box[k] || [-.42, -1, .42, 0], miss: p => { (this.fell ||= new Set()).add(p); this.root.classList.add('seen'); this.paint(); }, change: i => { if (i === this.cur && this.last === this.shown[i]?.h) return; this.cur = i; this.paint(); }, want: () => this.ready(this.p, () => this.inspect(true)), tap: () => sound.click(), slide: v => sound.metal(v),
        face: f => this.faces(f), zoom: (z, most = 3) => { this.$('.zout').disabled = z <= 1; this.$('.zin').disabled = z >= most; }, lost: flat, rest: () => this.root.classList.add('ready'), first: () => this.root.classList.add('seen'),
      });
    } catch (e) { if (e) console.error(e); flat(); }
    if (!this.home1) try { if (sessionStorage.getItem(this.vkey) === 'grid') this.mode = 'grid'; } catch { }
    const item = this.item; this.apply(); this.root.classList.add('up'); if (this.stage) { const RO = new ResizeObserver(() => { if (this.hats && !this.open) this.stage?.layout(); else this.stage?.frame(); this.stage?.wake(); }); RO.observe(this.$('.bar')); RO.observe(this.$('.panel')); } if (item && this.stage && this.p?.h === item && this.mode !== 'grid') this.inspect(true);
  }
}
