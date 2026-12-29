// The homepage showroom: one place for the whole store. Hats sit on the wall, clothes hang
// on the rack, and All is every product in a grid. Each part loads the first time it is used.
import { $, $$, el } from './shell.js';
import { mount } from './shop.js';

const TABS = {
  hats: ['hats', null], tees: ['rack', p => p.type === 'Tees'], hoodies: ['rack', p => p.type === 'Hoodies'],
  womens: ['rack', p => p.in.includes('w')], all: ['all', null],
};

export async function start(root) {
  const host = k => $(`[data-shop=${k}]`, root), bar = $('.tabs', root); let now, job = 0;
  const mark = k => { for (const b of $$('button', bar)) { const on = b.dataset.tab === k; b.setAttribute('aria-pressed', on); if (on && now) bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; } };
  const put = (k, tab) => { for (const h of $$('[data-shop]', root)) h.hidden = h.dataset.shop !== k; const L = $('.lead', host(k)); if (L && bar.parentNode !== L) { const f = bar.contains(document.activeElement) ? document.activeElement : null; L.append(bar); f?.focus({ preventScroll: true }); } mark(tab); };
  const get = (k, scope) => mount(host(k), { tabs: true, scope, open: (p, c) => openIn(p, c) });
  async function show(tab) {
    if (tab === now) return; const me = ++job, [k, scope] = TABS[tab]; mark(tab);
    for (const s of Object.values(window.bwShops || {})) if (s.open) s.inspect(false);
    const had = !!host(k).shop; if (!had) { host(k).hidden = false; }
    const s = await get(k, scope); if (me !== job) return; now = tab;
    put(k, tab); if (scope && (had || s.scoped !== tab)) { if (s.scoped !== tab) s.scope(scope); } s.scoped = tab; s.stage?.resize(true);
  }
  // a product picked in the All grid opens on the rack or the wall
  async function openIn(p, c) {
    const t = p.hat ? 'hats' : ['tees', 'hoodies'].find(t => TABS[t][1](p)) || 'all', me = ++job, k = p.hat ? 'hats' : 'rack', s = await get(k); if (me !== job) return; now = '';
    put(k, t); if (!p.hat) { const n = t === 'all' ? '' : t; if (s.scoped !== n) s.scope(n ? TABS[t][1] : () => true); s.scoped = n; } s.stage?.resize(true); s.show(p, c); now = t === 'all' ? '' : t;
  }
  bar.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
  const real = k => { k = k.replace('#', ''); return k === 'rack' ? 'tees' : k; }, jump = k => { const t = real(k); if (TABS[t]) { show(t); root.scrollIntoView(); } };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"],a[data-pick]'); if (!a) return; const t = real(a.getAttribute('href')); if (TABS[t] || a.dataset.pick) { e.preventDefault(); a.dataset.pick ? pick(a.dataset.pick, a.dataset.color) : jump(t); } });
  async function pick(h, n) { const { catalog } = await import('./shell.js'), d = await catalog(), p = d.by.get(h); root.scrollIntoView({ behavior: 'smooth' }); await openIn(p, p.colors.find(c => c.n === n)); }
  root.dataset.on = 1; await show(TABS[real(location.hash)] ? real(location.hash) : 'tees'); if (TABS[real(location.hash)]) root.scrollIntoView();
}
