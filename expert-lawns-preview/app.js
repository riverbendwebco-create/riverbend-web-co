/* Expert Lawns preview: page logic. The 3D scene (scene.js) loads lazily; everything here works without it. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const k in (attrs || {})) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); } kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const PHONE = '(563) 580-1130', DIGITS = '5635801130', NAME = 'Expert Lawns';

const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const seasonOf = m => m === 11 || m < 2 ? 'win' : m < 5 ? 'spr' : m < 8 ? 'sum' : 'fal';
const SN = { win: 'Winter', spr: 'Spring', sum: 'Summer', fal: 'Fall' };
const SEASON_MONTH = { spr: 4, sum: 6, fal: 9, win: 0 };
const SAY = {
  win: 'Snow and ice management. Parking lots and sidewalks stay clear and safe so business keeps moving.',
  spr: 'The lawn wakes up. Fertilizing, weed control and the first mows of the year.',
  sum: 'Mowing, weed control and tree work keep the property looking sharp.',
  fal: 'Fertilizing and pruning get lawns and trees ready, with snow season close behind.',
};
const POSTER = { win: 'img/hero-win.webp', spr: 'img/hero-spr.webp', sum: 'img/hero-sum.webp', fal: 'img/hero-fal.webp' };

/* ---------- services (same set as the original demo) ---------- */
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const SV = [
  { id: 'fert', cls: 's-fert', t: 'Fertilizing', d: 'Feeding the lawn so it grows thick and green.', m: [3, 4, 8, 9], s: 'Spring and fall', img: 'img/svc-fert.webp' },
  { id: 'weed', cls: 's-weed', t: 'Weed control', d: 'Treatments that keep weeds from taking over the turf.', m: [3, 4, 5, 6, 7, 8, 9], s: 'Spring to fall', img: 'img/svc-weed.webp' },
  { id: 'mow', cls: 's-mow', t: 'Mowing', d: 'Regular mowing keeps the property clean, sharp and professionally striped.', m: [3, 4, 5, 6, 7, 8, 9], s: 'Spring to fall', img: 'img/svc-mow.webp' },
  { id: 'prune', cls: 's-prune', t: 'Tree pruning', d: 'Trimming for trees that are healthy, safe and good looking.', m: [1, 2, 9, 10], s: 'Late fall to early spring', img: 'img/svc-prune.webp' },
  { id: 'tree', cls: 's-tree', t: 'Tree care and removal', d: 'Advice on caring for your trees, and removal when one has to go.', m: ALL, s: 'When needed', img: 'img/svc-tree.webp' },
  { id: 'snow', cls: 's-snow', t: 'Snow removal', d: 'Parking lots and sidewalks cleared with the company’s own equipment.', m: [10, 11, 0, 1, 2], s: 'Winter', img: 'img/svc-snow.webp' },
  { id: 'ice', cls: 's-ice', t: 'Ice management', d: 'Keeping lots and walkways safe when the temperature drops, so customers and staff can get in and out.', m: [10, 11, 0, 1, 2], s: 'Winter', img: 'img/svc-ice.webp' },
];
const svById = Object.fromEntries(SV.map(v => [v.id, v]));

/* ---------- state ---------- */
const now = new Date();
let month = now.getMonth(), playing = false, timer = 0, scene = null;
const state = { prop: '', svc: new Set(), term: '', size: '', note: '' };

/* ---------- 3D scene loader ---------- */
const stage = $('#top'), pin = $('.pin'), gl = $('#gl'), poster = $('#poster');
async function loadScene() {
  if (scene || loadScene.tried) return; loadScene.tried = true;
  try {
    if (!('WebGLRenderingContext' in window)) throw new Error('no webgl');
    const mod = await import('./scene.js');
    scene = await mod.createScene(gl, { month: month + (now.getDate() - 1) / 31, onFirstFrame: () => requestAnimationFrame(() => gl.classList.add('on')) });
    scene.setMonth(month, true);
    onScroll(); watchVisibility(); scene.start();
  } catch (e) { scene = null; console.info('3D scene unavailable, showing poster images instead.', e && e.message); }
}
function watchVisibility() {
  const io = new IntersectionObserver(es => { es.forEach(en => { if (!scene) return; en.isIntersecting && !document.hidden ? scene.start() : scene.stop(); }); }, { rootMargin: '120px' });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { if (!scene) return; document.hidden ? scene.stop() : scene.start(); });
  addEventListener('resize', () => scene && scene.resize());
}
/* start the 3D scene after the headline has animated in, so first paint and text are never blocked */
const idle = f => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : f()), 1100);
if (document.readyState === 'complete') idle(loadScene); else addEventListener('load', () => idle(loadScene));

/* ---------- scroll choreography ---------- */
const hero = $('#hero'), explore = $('#explore');
function onScroll() {
  const r = stage.getBoundingClientRect(), span = stage.offsetHeight - innerHeight;
  const p = clamp(-r.top / Math.max(1, span));
  const ho = 1 - clamp((p - .08) / .22), eo = clamp((p - .38) / .2) * (1 - clamp((p - .92) / .08));
  pin.style.setProperty('--ho', ho.toFixed(3)); pin.style.setProperty('--eo', eo.toFixed(3));
  hero.setAttribute('aria-hidden', ho < .3 ? 'true' : 'false'); explore.classList.toggle('on', eo > .5);
  if (scene) scene.setScroll(p);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();
if (!coarse) stage.addEventListener('pointermove', e => { if (!scene) return; const r = stage.getBoundingClientRect(); scene.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / innerHeight) * 2 - 1); });

/* ---------- season dock ---------- */
const range = $('#mRange'), mName = $('#mName'), seasonBtns = $$('#seasonBtns button'), exTitle = $('#exTitle'), exSay = $('#exSay'), exList = $('#exList');
function setMonth(m, opts = {}) {
  month = ((m % 12) + 12) % 12; const s = seasonOf(month);
  range.value = String(month); range.setAttribute('aria-valuetext', MN[month]); range.style.setProperty('--pos', (month / 11 * 100).toFixed(1) + '%');
  mName.textContent = MN[month] + (month === now.getMonth() ? ' (now)' : '');
  seasonBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.s === s)));
  exTitle.textContent = 'In ' + MN[month] + ': ' + SN[s]; exSay.textContent = SAY[s];
  exList.replaceChildren(...SV.filter(v => v.m.includes(month)).map(v => h('li', null, v.t)));
  if (scene) scene.setMonth(month); else if (poster.getAttribute('src') !== POSTER[s]) poster.setAttribute('src', POSTER[s]);
  $$('.svc').forEach((el, i) => el.classList.toggle('live', svById[el.dataset.id].m.includes(month) && el.dataset.id !== 'tree'));
  if (!opts.keepPlay && !opts.fromPlay) stopPlay();
}
function stopPlay() { playing = false; clearInterval(timer); const b = $('#play'); b.textContent = 'Play the year'; b.setAttribute('aria-pressed', 'false'); }
$('#play').addEventListener('click', () => {
  if (playing) { stopPlay(); return; }
  playing = true; $('#play').textContent = 'Pause'; $('#play').setAttribute('aria-pressed', 'true');
  timer = setInterval(() => setMonth(month + 1, { fromPlay: true }), 1500);
});
range.addEventListener('input', () => setMonth(+range.value));
seasonBtns.forEach(b => b.addEventListener('click', () => setMonth(SEASON_MONTH[b.dataset.s])));

/* ---------- weather (National Weather Service, Dubuque) ---------- */
const ICON = {
  sun: '<g class="sun-r"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></g>',
  part: '<g class="sun-r" style="transform-origin:8px 8px"><circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1"/></g><g class="drift"><path d="M8 20a3.6 3.6 0 010-7 4.6 4.6 0 018.8 1A3.2 3.2 0 0117 20z"/></g>',
  cloud: '<g class="drift"><path d="M7 18a4 4 0 010-8 5 5 0 019.6 1.2A3.5 3.5 0 0117 18z"/></g>',
  rain: '<path d="M7 14a4 4 0 010-7 5 5 0 019.6 1A3.5 3.5 0 0117 14z"/><path class="fall" d="M8 17v2"/><path class="fall d2" d="M12 17v3"/><path class="fall d3" d="M16 17v2"/>',
  snow: '<path d="M7 13a4 4 0 010-7 5 5 0 019.6 1A3.5 3.5 0 0117 13z"/><circle class="fall" cx="8" cy="17" r=".9"/><circle class="fall d2" cx="12" cy="19" r=".9"/><circle class="fall d3" cx="16" cy="17" r=".9"/>',
  storm: '<path d="M7 13a4 4 0 010-7 5 5 0 019.6 1A3.5 3.5 0 0117 13z"/><path d="M12 14l-2 4h3l-1 4"/>',
};
const wxCond = t => { t = (t || '').toLowerCase(); if (/snow|flurr|blizzard|wintry|sleet|freezing|ice pellet/.test(t)) return 'snow'; if (/thunder/.test(t)) return 'storm'; if (/rain|shower|drizzle/.test(t)) return 'rain'; if (/partly|mostly sunny|mostly clear/.test(t)) return 'part'; if (/cloud|overcast|fog/.test(t)) return 'cloud'; return 'sun'; };
const wxIcon = (c, sz = 24) => { const d = document.createElement('div'); d.innerHTML = '<svg class="wxi" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[c] || ICON.sun) + '</svg>'; return d.firstChild; };
const wxBoxes = [$('#wxHero'), $('#wxSec')];
/* hero box is a compact chip that expands; the box under the hero (phones) is always open */
function wxShell(sumKids, moreKids) {
  wxBoxes.forEach((b, i) => {
    b.replaceChildren(); b.classList.toggle('compact', i === 0);
    const more = h('div', { class: 'wx-more', id: 'wxm' + i }, moreKids());
    if (i === 0) {
      const btn = h('button', { type: 'button', class: 'wx-sum', 'aria-expanded': String(b.classList.contains('open')), 'aria-controls': 'wxm0' }, sumKids(), h('span', { class: 'car', 'aria-hidden': 'true' }));
      btn.addEventListener('click', () => { const o = b.classList.toggle('open'); btn.setAttribute('aria-expanded', String(o)); });
      b.append(btn, more);
    } else b.append(h('div', { class: 'wx-h' }, h('b', null, 'Dubuque weather'), h('small', null, 'National Weather Service')), more);
  });
}
wxShell(() => [h('span', { class: 's' }, 'Dubuque weather: loading...')], () => [h('p', { class: 'wx-skel' }, 'Loading the National Weather Service forecast...')]);
function wxFail() {
  wxShell(() => [h('span', { class: 's' }, 'Dubuque forecast unavailable')], () => [h('div', { class: 'wx-note' }, h('b', null, 'Forecast unavailable right now'), 'We could not reach the National Weather Service. See the ', h('a', { href: 'https://forecast.weather.gov/MapClick.php?lat=42.5006&lon=-90.6646', target: '_blank', rel: 'noopener' }, 'live Dubuque forecast'), ', or call ' + PHONE + '.')]);
}
async function wxLoad() {
  if (typeof fetch !== 'function') return wxFail();
  try {
    const pt = await (await fetch('https://api.weather.gov/points/42.5006,-90.6646')).json();
    const [fj, hj] = await Promise.all([fetch(pt.properties.forecast).then(r => r.ok ? r.json() : Promise.reject()), fetch(pt.properties.forecastHourly).then(r => r.ok ? r.json() : null).catch(() => null)]);
    const per = fj.properties.periods || [], days = [], idx = {};
    per.forEach(p => { const k = String(p.startTime).slice(0, 10); let d = idx[k]; if (!d) { if (days.length >= 7) return; d = idx[k] = { k, hi: null, lo: null, text: '', cond: '' }; days.push(d); }
      if (p.isDaytime) { d.hi = p.temperature; d.text = p.shortForecast; d.cond = wxCond(p.shortForecast); } else { d.lo = p.temperature; if (!d.text) { d.text = p.shortForecast; d.cond = wxCond(p.shortForecast); } } });
    if (!days.length) throw new Error('empty');
    const cur = hj && hj.properties && hj.properties.periods && hj.properties.periods[0];
    const dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], full = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const lab = (d, i) => i === 0 ? 'Today' : dn[new Date(d.k + 'T12:00:00').getDay()];
    const snowIdx = days.findIndex(d => d.cond === 'snow'), rainy = days.some(d => d.cond === 'rain' || d.cond === 'storm'), cold = days.some(d => d.lo != null && d.lo <= 32);
    const mo = new Date().getMonth(), grow = mo >= 3 && mo <= 9;
    let title, text, svc;
    if (snowIdx >= 0) { const w = snowIdx === 0 ? 'today' : snowIdx === 1 ? 'tomorrow' : 'on ' + full[new Date(days[snowIdx].k + 'T12:00:00').getDay()]; title = 'Snow or ice in the forecast ' + w; text = 'Parking lots and sidewalks need to be ready. Ask about snow removal and ice management.'; svc = ['snow', 'ice']; }
    else if (cold && !grow) { title = 'Freezing nights this week'; text = 'Ice can form on lots and walkways. Ask about ice management.'; svc = ['ice']; }
    else if (grow && rainy) { title = 'Rain in the forecast'; text = 'Rain helps fertilizer settle in. Ask about scheduling fertilizing and weed control.'; svc = ['fert', 'weed']; }
    else if (grow) { title = 'A good week for the lawn'; text = 'Growth is steady. Line up mowing and weed control for the property.'; svc = ['mow', 'weed']; }
    else { title = 'No snow in the forecast this week'; text = 'A good time to line up service before the next storm.'; svc = ['snow']; }
    const when = new Date(); const stamp = 'Updated ' + when.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const nowCond = cur ? wxCond(cur.shortForecast) : days[0].cond;
    wxShell(() => [wxIcon(nowCond, 22), cur ? h('b', { class: 't' }, cur.temperature + '°') : null, h('span', { class: 's' }, title)], () => [
      cur ? h('div', { class: 'wx-now' }, wxIcon(nowCond, 34), h('span', { class: 't' }, cur.temperature + '°'), h('span', { class: 'c' }, cur.shortForecast, h('br'), 'Forecast for this hour')) : null,
      h('div', { class: 'wx-days' }, days.map((d, i) => h('div', { class: 'wx-d', title: d.text }, h('b', null, lab(d, i)), wxIcon(d.cond, 22), h('span', null, d.hi != null ? d.hi + '°' : '--', h('i', null, d.lo != null ? ' / ' + d.lo + '°' : ''))))),
      h('div', { class: 'wx-note' }, h('b', null, title), text + ' ', h('a', { href: '#bid', onclick: () => { svc.forEach(id => state.svc.add(id)); renderBid(); } }, 'Request a bid')),
      h('p', { class: 'fine', style: 'margin-top:8px' }, 'National Weather Service · ' + stamp + ' · refreshes when you reload')]);
  } catch (e) { wxFail(); }
}
wxLoad();

/* ---------- services grid ---------- */
const MON1 = 'JFMAMJJASOND';
const grid = $('#svcGrid');
SV.forEach((v, i) => {
  const c = h('button', { type: 'button', class: 'svc rv ' + v.cls, 'data-id': v.id, style: '--d:' + (i % 3) * .08 + 's', 'aria-label': v.t + '. Request a bid for this service.' },
    h('img', { src: v.img, alt: '', loading: 'lazy', decoding: 'async', width: 1200, height: 800 }),
    h('span', { class: 'live-tag' }, 'In season now'),
    h('span', { class: 'in' }, h('h3', null, v.t), h('p', null, v.d),
      h('span', { class: 'bar', 'aria-hidden': 'true' }, [...MON1].map((_, mi) => h('i', { class: v.m.includes(mi) ? 'on' : '' }))),
      h('span', { class: 'meta' }, h('span', { class: 'when' }, v.s), h('span', { class: 'go' }, 'Request a bid →'))));
  c.addEventListener('click', () => { state.svc.add(v.id); renderBid(); location.hash = '#bid'; $('#bid').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  if (!coarse && !reduce) {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateZ(0)'; });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  }
  grid.append(c);
});

/* ---------- before / after ---------- */
const BA = [
  { id: 'lawn', label: 'Overgrown to maintained', a: 'img/ba-lawn-a.webp', b: 'img/ba-lawn-b.webp', alt: 'A tall, overgrown lawn compared with the same lawn mowed and striped' },
  { id: 'weed', label: 'Weedy to healthy turf', a: 'img/ba-weed-a.webp', b: 'img/ba-weed-b.webp', alt: 'Weedy, patchy turf compared with thick healthy grass' },
  { id: 'snow', label: 'Snowed in to cleared', a: 'img/ba-snow-a.webp', b: 'img/ba-snow-b.webp', alt: 'A snow-covered parking lot compared with the same lot plowed and cleared' },
];
const ba = $('#ba'), baR = $('#baRange'), tabs = $('#baTabs');
function setBA(i) { const x = BA[i]; $('#baBefore').src = x.a; $('#baAfter').src = x.b; $('#baBefore').alt = 'Before: ' + x.alt; $('#baAfter').alt = 'After: ' + x.alt; $$('button', tabs).forEach((b, k) => b.setAttribute('aria-selected', String(k === i))); setP(50); baR.value = 50; }
function setP(v) { ba.style.setProperty('--p', v + '%'); }
BA.forEach((x, i) => tabs.append(h('button', { type: 'button', role: 'tab', onclick: () => setBA(i) }, x.label)));
baR.addEventListener('input', () => setP(baR.value));
setBA(0);

/* ---------- bid builder ---------- */
const PROPS = [['A business', 'Office, retail or commercial site'], ['An HOA or community', 'Common areas and entrances'], ['A home', 'A residential property']];
const SIZES = ['Small', 'Medium', 'Large', 'Not sure'], TERMS = [['Season contract', 'Regular service all season'], ['One-time job', 'A single visit or project']];
function opt(label, sub, on, click, img) { return h('button', { type: 'button', class: 'opt' + (img ? '' : ' plain'), 'aria-pressed': String(on), onclick: click }, img ? h('span', { class: 'im', style: "background-image:url('" + img + "')" }) : null, h('span', { class: 'tx' }, h('b', null, label), sub ? h('small', null, sub) : null)); }
const digits = DIGITS;
const smsHref = body => 'sms:+1' + digits + (/iPhone|iPad|iPod/i.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(body);
function message() {
  const l = SV.filter(v => state.svc.has(v.id)).map(v => v.t);
  const what = l.length ? (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]) : 'lawn care and snow removal';
  const bits = [state.term ? state.term.toLowerCase() : '', state.size && state.size !== 'Not sure' ? state.size.toLowerCase() + ' property' : ''].filter(Boolean);
  const n = state.note.trim();
  return 'Hi ' + NAME + ', I manage ' + (state.prop ? state.prop.toLowerCase() : 'a property') + ' in Dubuque and would like a bid for ' + what + (bits.length ? ' (' + bits.join(', ') + ')' : '') + '.' + (n ? ' ' + n + '.' : '') + ' Thank you!';
}
function renderBid() {
  const set = (el, k, arr) => el.replaceChildren(...arr.map(([lab, sub, img]) => opt(lab, sub, state[k] === lab, () => { state[k] = state[k] === lab ? '' : lab; renderBid(); })));
  set($('#cProp'), 'prop', PROPS); set($('#cTerm'), 'term', TERMS); set($('#cSize'), 'size', SIZES.map(s => [s]));
  $('#cSvc').replaceChildren(...SV.map(v => opt(v.t, v.s, state.svc.has(v.id), () => { state.svc.has(v.id) ? state.svc.delete(v.id) : state.svc.add(v.id); renderBid(); }, v.img)));
  const rows = [['Property', state.prop || 'Not chosen'], ['Services', [...state.svc].map(id => svById[id].t).join(', ') || 'Not chosen'], ['Service type', state.term || 'Not chosen'], ['Size', state.size || 'Not chosen']];
  $('#sumList').replaceChildren(...rows.map(([a, b]) => h('li', null, h('span', null, a), h('span', null, b))));
  const msg = message(); $('#sms').textContent = msg; $('#smsBtn').href = smsHref(msg);
}
$('#cNote').addEventListener('input', e => { state.note = e.target.value; const msg = message(); $('#sms').textContent = msg; $('#smsBtn').href = smsHref(msg); });
renderBid();

/* ---------- init + polish ---------- */
setMonth(month, { keepPlay: true });
{ const io = new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }), { threshold: .12 });
  $$('.head').forEach(el => el.classList.add('rv')); $$('.rv').forEach(el => io.observe(el)); }
if (!coarse && !reduce) {
  $$('[data-mag]').forEach(el => { el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px)'; }); el.addEventListener('pointerleave', () => { el.style.transform = ''; }); });
  $$('.glass-card').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));
}
