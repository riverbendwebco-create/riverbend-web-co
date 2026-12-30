(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + (Math.round(n * 100) / 100).toFixed(2); }
  function drink(id) { return EV.drinks.filter(function (d) { return d.id === id; })[0]; }
  function cat(id) { return EV.cats.filter(function (c) { return c.id === id; })[0]; }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) document.documentElement.classList.add("flat");
  function toastRef() {}
/* ---------- overlays ---------- */
  var scrim = $("#scrim"), openEl = null, lastFocus = null;
  function openSheet(el) { if (openEl && openEl !== el) closeSheet(true); lastFocus = document.activeElement; openEl = el; el.classList.add("on"); el.setAttribute("aria-hidden", "false"); scrim.classList.add("on"); document.body.style.overflow = "hidden"; var f = $("input,button:not(.x),select,textarea", el); setTimeout(function () { (f || $(".x", el)).focus({ preventScroll: true }); }, 60); }
  function closeSheet(keep) { if (!openEl) return; openEl.classList.remove("on"); openEl.setAttribute("aria-hidden", "true"); openEl = null; if (!keep) { scrim.classList.remove("on"); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus({ preventScroll: true }); } }
  scrim.addEventListener("click", function () { closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  $$("[data-close]").forEach(function (b) { b.addEventListener("click", function () { closeSheet(); }); });
  function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 2200); }

  /* ---------- menu ---------- */
  var cats = EV.cats, curCat = "teas", alt = false;
  var menuEl = $("#menu");
  function mtn(col) { return "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 300' preserveAspectRatio='none'><path d='M0 300V190l140-70 120 80 170-130 150 110 130-60 170 120 130-80 190 90V300z' fill='" + col + "' fill-opacity='.35'/></svg>") + "\") bottom/100% 38% no-repeat"; }
  function bgFor(c) { return mtn("#000") + ",radial-gradient(900px 520px at 72% 0%," + c.bg[2] + "66,transparent 65%),linear-gradient(180deg," + c.bg[0] + "," + c.bg[1] + ")"; }
  function setTheme(c, first) { menuEl.style.setProperty("--a", c.a); menuEl.style.setProperty("--b", c.b); var layer = $(alt ? ".bgA" : ".bgB", menuEl); layer.style.background = bgFor(c); if (!first) { alt = !alt; menuEl.classList.toggle("alt", alt); } else { $(".bgA", menuEl).style.background = bgFor(c); } }
  function list(id) { var a = EV.drinks.filter(function (d) { return d.cat === id; }); return a; }
  function renderCats() { var el = $("#cats"); el.innerHTML = ""; cats.forEach(function (c) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = '<span class="lg">' + esc(c.name) + '</span><span class="sh">' + esc(c.short) + '</span>'; b.setAttribute("aria-pressed", c.id === curCat); b.addEventListener("click", function () { if (curCat === c.id) return; var pc = cat(curCat); curCat = c.id; $$("button", el).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); setTheme(c); flowGrid(pc, c); }); el.appendChild(b); }); }
  function cardEl(d, i, opt) {
    var s = EVS.settings(), out = !!s.soldOut[d.id], el = document.createElement("article"), cc = cat(d.cat);
    el.className = "card" + (out ? " out" : ""); el.style.setProperty("--a", cc.a);
    el.innerHTML = '<div class="media"><img src="' + d.img + '" alt="' + esc(d.name) + ', concept render" loading="lazy" width="450" height="562"><span class="tag">' + (d.src === "seasonal" ? "Seasonal" : "Sample") + '</span>' + (out ? '<span class="sold">Sold out</span>' : '') + '</div><div class="body"><h3>' + esc(d.name) + '</h3><p class="fl">' + esc(d.flavors) + '</p><div class="foot"><span class="price">' + money(d.price) + '</span></div><div class="btns"><button class="add" type="button"' + (out ? " disabled" : "") + '>' + (out ? "Sold out" : "Customize") + '</button>' + (out ? "" : '<button class="qa" type="button" aria-label="Quick add ' + esc(d.name) + ' to your order">Add</button>') + '</div></div>';
    $(".add", el).addEventListener("click", function () { openBuild(d); });
    var q = $(".qa", el); if (q) q.addEventListener("click", function () { quickAdd(d); });
    return el;
  }
  function renderGrid() {
    var c = cat(curCat) || cats[0], g = $("#grid"); $("#catline").textContent = c.line; g.innerHTML = "";
    list(curCat).forEach(function (d, i) { g.appendChild(cardEl(d, i)); });
  }
  /* moving to another kind of drink: the liquid runs down the part of the menu on screen. The new drinks are already there and can be tapped, the old ones leave with the sheet */
  function catTone(c) { return [c.a, deep(c.b, 3)]; }
  function flowGrid(pc, c) {
    var g = $("#grid"), W = g.parentNode; $$(".gwas,.gliq", W).forEach(function (x) { x.remove(); }); EVLiquid.stop(); flavor(c.a, c.b);
    if (reduce) { renderGrid(); return; }
    var r0 = g.getBoundingClientRect(), old = g.cloneNode(true); renderGrid(); $$("img", g).forEach(function (i) { i.loading = "eager"; });
    var vh = window.innerHeight, top = Math.max(0, -r0.top), h = Math.min(Math.max(r0.height, g.offsetHeight), top + vh - Math.max(0, r0.top)) - top; if (h < 80) return;
    old.removeAttribute("id"); old.className = "grid gwas"; old.setAttribute("aria-hidden", "true"); $$("button", old).forEach(function (b) { b.tabIndex = -1; }); $$("img", old).forEach(function (i) { i.loading = "eager"; });
    var host = document.createElement("div"); host.className = "gliq"; host.setAttribute("aria-hidden", "true"); var x = g.offsetLeft, y = g.offsetTop, bleed = Math.max(0, r0.left);
    old.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + r0.width + "px"; host.style.cssText = "left:" + (x - bleed) + "px;top:" + (y + top) + "px;width:" + Math.min(document.documentElement.clientWidth, r0.width + 2 * bleed) + "px;height:" + h + "px"; W.appendChild(old); W.appendChild(host);
    EVLiquid.play(host, { ca: catTone(pc), cb: catTone(c), dur: 950, at: function (k) { old.style.clipPath = "inset(" + (top + Math.max(0, k) * h) + "px -20px -20px -20px)"; g.style.clipPath = k > 1 ? "" : "inset(-20px -20px " + (g.offsetHeight - top - Math.max(0, k) * h) + "px -20px)"; if (k > 1) old.style.visibility = "hidden"; }, done: function () { old.remove(); host.remove(); g.style.clipPath = ""; } });
  }
  function renderFeatured() {
    var f = $("#fgrid"), s = $("#strip"), FE = ["tulip-twist", "reeses", "spring-splash", "caramel-nut-roll"]; f.innerHTML = ""; s.innerHTML = "";
    FE.forEach(function (id, i) { f.appendChild(cardEl(drink(id), i)); });
    EV.drinks.filter(function (d) { return d.src === "seasonal" && FE.indexOf(d.id) < 0; }).forEach(function (d, i) { s.appendChild(cardEl(d, i)); });
  }
  function renderWait() { var s = EVS.settings(), w = $("#wait"); w.className = "wait" + (s.paused ? " paused" : ""); w.textContent = s.paused ? "Online ordering is paused right now. Please call 608-426-6743." : "Current wait: about " + s.waitMin + " minutes"; }

  /* ---------- cart ---------- */
  var CK = "ev_cart_v1", cart = [], mode = "cart";
  try { cart = JSON.parse(localStorage.getItem(CK)) || []; } catch (e) { cart = []; }
  function saveCart() { try { localStorage.setItem(CK, JSON.stringify(cart)); } catch (e) {} $("#cartN").textContent = cart.reduce(function (a, l) { return a + l.qty; }, 0); }
  function szName(id) { return (EV.sizes.filter(function (x) { return x.id === id; })[0] || {}).name; }
  function lineDesc(l) { return [szName(l.size), l.ice, (l.shots || []).map(function (a) { return EV.shots.filter(function (x) { return x.id === a; })[0].name.toLowerCase() + " shot"; }).join(", "), (l.addons || []).map(function (a) { return EV.addons.filter(function (x) { return x.id === a; })[0].name.toLowerCase(); }).join(", ")].filter(Boolean).join(", ") + (l.note ? ". Note: " + l.note : ""); }
  function cartTotal() { return cart.reduce(function (a, l) { return a + EVS.price(l) * l.qty; }, 0); }
  function renderCart() {
    saveCart(); var L = $("#lines"), F = $("#cartFoot"), s = EVS.settings(); L.innerHTML = ""; F.innerHTML = "";
    if (mode === "done") return;
    if (!cart.length) { L.innerHTML = '<p style="padding:30px 0;color:var(--mute)">Your order is empty. Pick a drink from the menu to start.</p>'; F.innerHTML = '<a class="btn pri" href="#menu" id="goMenu">Browse the menu</a>'; $("#goMenu").addEventListener("click", function () { closeSheet(); }); return; }
    if (mode === "cart") cart.forEach(function (l, i) {
      var d = drink(l.id), el = document.createElement("div"); el.className = "line"; el.innerHTML = '<img src="' + d.img + '" alt="">' + '<div><b>' + esc(l.name) + '</b><small>' + esc(lineDesc(l)) + '</small><div class="qty"><button type="button" aria-label="Fewer">&minus;</button><b>' + l.qty + '</b><button type="button" aria-label="More">+</button></div></div><div style="text-align:right"><b>' + money(EVS.price(l) * l.qty) + '</b><br><button class="ed" type="button">Edit</button> <button class="rm" type="button">Remove</button></div>';
      var q = $$(".qty button", el); q[0].addEventListener("click", function () { l.qty--; if (l.qty < 1) cart.splice(i, 1); renderCart(); }); q[1].addEventListener("click", function () { l.qty++; renderCart(); }); $(".rm", el).addEventListener("click", function () { cart.splice(i, 1); renderCart(); }); $(".ed", el).addEventListener("click", function () { closeSheet(); openBuild(d, l, l.key); }); L.appendChild(el);
    });
    if (mode === "cart") { F.innerHTML = '<div class="sum"><span>Total</span><span>' + money(cartTotal()) + '</span></div><button class="btn pri" type="button" id="toCo" style="width:100%"' + (s.paused ? " disabled" : "") + '>' + (s.paused ? "Ordering is paused" : "Check out") + '</button><p style="margin-top:10px;font-size:13px;color:var(--mute)">Pay at pickup. Total is a demo estimate.</p>'; $("#toCo").addEventListener("click", function () { mode = "co"; renderCart(); }); return; }
    /* checkout */
    var slots = pickupSlots(), saved = {}; try { saved = JSON.parse(localStorage.getItem("ev_cust_v1")) || {}; } catch (e) {}
    L.innerHTML = '<button class="rm" type="button" id="backCart" style="margin:10px 0">&larr; Back to your order</button>';
    F.innerHTML = '<form id="co" novalidate style="display:flex;flex-direction:column;gap:14px"><div class="fld"><label class="l" for="cn">Name</label><input id="cn" type="text" autocomplete="name" value="' + esc(saved.name || "") + '"></div><div class="fld"><label class="l" for="cp">Phone</label><input id="cp" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(saved.phone || "") + '"></div><fieldset class="fld"><legend>Pickup time</legend><div class="opts"><label><input type="radio" name="pk" value="asap" checked><span>As soon as possible</span></label><label><input type="radio" name="pk" value="later"><span>Pick a time</span></label></div><select id="cw" style="margin-top:8px" disabled>' + slots.map(function (x) { return '<option value="' + x.v + '">' + x.t + '</option>'; }).join("") + '</select></fieldset><div class="fld"><label class="l" for="cm">Note for the shop</label><textarea id="cm"></textarea></div><div class="fld"><b>Payment</b><p style="color:var(--mute);font-size:14px">Pay at pickup. Online card payment would be added later and is not part of this demo.</p></div><div class="err" id="cerr" role="alert"></div><div class="sum" style="padding:0"><span>Total</span><span>' + money(cartTotal()) + '</span></div><button class="btn pri" type="submit">Place demo order</button><p style="font-size:13px;color:var(--mute)">Demo only. This order stays in this browser and is not sent to the shop.</p></form>';
    $("#backCart").addEventListener("click", function () { mode = "cart"; renderCart(); });
    $$('input[name=pk]').forEach(function (r) { r.addEventListener("change", function () { $("#cw").disabled = r.value !== "later" || !r.checked; }); });
    $("#co").addEventListener("submit", function (e) {
      e.preventDefault(); var n = $("#cn").value.trim(), ph = $("#cp").value.replace(/\D/g, ""), er = $("#cerr");
      if (n.length < 2) { er.textContent = "Please enter your name."; $("#cn").focus(); return; } if (ph.length < 10) { er.textContent = "Please enter a 10 digit phone number."; $("#cp").focus(); return; }
      var later = $$('input[name=pk]').filter(function (r) { return r.checked; })[0].value === "later", when = later ? $("#cw").selectedOptions[0].textContent : "As soon as possible";
      var res = EVS.place({ name: n, phone: ph, note: $("#cm").value.trim() }, cart.map(function (l) { return { id: l.id, name: l.name, size: l.size, ice: l.ice, shots: l.shots || [], addons: l.addons, note: l.note, qty: l.qty }; }), when);
      if (res.error) { er.textContent = res.error; return; }
      try { localStorage.setItem("ev_cust_v1", JSON.stringify({ name: n, phone: ph })); } catch (x) {}
      cart = []; saveCart(); mode = "done"; var o = res.order; $("#lines").innerHTML = "";
      $("#cartFoot").innerHTML = '<div style="padding:20px 0"><h3 style="font-size:30px;margin-bottom:8px">Order ' + o.id + ' sent</h3><p style="color:var(--mute);margin-bottom:16px">The shop has it. You will see the pickup time here as soon as they accept it. Total ' + money(o.total) + ', pay at pickup.</p><button class="btn pri" type="button" id="goTrk" style="width:100%">Track this order</button></div>';
      $("#goTrk").addEventListener("click", function () { mode = "cart"; openTrk(o.id); });
    });
  }
  function pickupSlots() { var out = [], t = new Date(Date.now() + 20 * 60000); t.setMinutes(Math.ceil(t.getMinutes() / 15) * 15, 0, 0); for (var i = 0; i < 12; i++) { out.push({ v: t.getTime(), t: t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }); t = new Date(t.getTime() + 15 * 60000); } return out; }
  function openCart() { if (mode === "done") mode = "cart"; renderCart(); openSheet($("#cart")); }
  $("#cartBtn").addEventListener("click", openCart); $$("[data-open-cart]").forEach(function (b) { b.addEventListener("click", openCart); });

    /* ---------- quick add ---------- */
  function lineKey(l) { return JSON.stringify([l.id, l.size, l.ice, l.shots || [], l.addons || [], l.note || ""]); }
  function pushLine(l) { l.key = lineKey(l); var ex = cart.filter(function (x) { return x.key === l.key; })[0]; if (ex) ex.qty += l.qty; else cart.push(l); saveCart(); var cb = $("#cartBtn"); cb.classList.remove("bump"); void cb.offsetWidth; cb.classList.add("bump"); }
  function quickAdd(d) { if (EVS.settings().soldOut[d.id]) { toast(d.name + " just sold out."); return; } pushLine({ id: d.id, name: d.name, size: "s", ice: EV.ice[0], shots: [], addons: [], note: "", qty: 1 }); toast("Added " + d.name + " to your order"); }

  /* ---------- Build Your Drink ---------- */
  var STEPS = ["Drink", "Size", "Flavor", "Ice", "Extras", "Finish"], SC = { s: .9, m: .95, l: 1 };
  var B = { d: null, size: "s", shots: [], ice: EV.ice[0], addons: [], qty: 1, note: "", step: 0, edit: null, cat: "teas" };
  var el = {}, fx = { items: [], raf: 0, t: 0 }, numNow = 0, numTw = 0;
  function bLine() { return { id: B.d.id, name: B.d.name, size: B.size, ice: B.ice, shots: B.shots.slice(), addons: B.addons.slice(), note: B.note, qty: B.qty }; }
  function unit() { var l = bLine(); l.qty = 1; return EVS.price(l); }
  function rows() {
    var r = [[B.d.name, B.d.price]], z = EV.sizes.filter(function (x) { return x.id === B.size; })[0];
    if (z.add) r.push([z.name + " size", z.add]);
    B.shots.forEach(function (id) { var o = EV.shots.filter(function (x) { return x.id === id; })[0]; r.push([o.name + " shot", o.price]); });
    B.addons.forEach(function (id) { var o = EV.addons.filter(function (x) { return x.id === id; })[0]; r.push([o.name.replace("Add ", "").replace(/^./, function (c) { return c.toUpperCase(); }), o.price]); });
    return r;
  }
  function descLine() { var l = bLine(); return lineDesc(l); }
  function animNum(to) {
    var from = numNow; numTw = to; if (reduce || from === to) { numNow = to; el.num.textContent = money(to); return; }
    var t0 = performance.now(), my = ++animNum.id;
    (function step(n) { if (my !== animNum.id) return; var k = Math.min(1, (n - t0) / 380), e = 1 - Math.pow(1 - k, 3); numNow = from + (to - from) * e; el.num.textContent = money(numNow); if (k < 1) requestAnimationFrame(step); else numNow = to; })(t0);
  }
  animNum.id = 0;
  function total() { return unit() * B.qty; }
  function paintSum() {
    var h = rows().map(function (x, i) { return '<div class="r"><span>' + esc(x[0]) + '</span><b>' + (i ? "+" : "") + money(x[1]) + '</b></div>'; }).join("");
    if (B.qty > 1) h += '<div class="r"><span>Quantity</span><b>x ' + B.qty + '</b></div>';
    h += '<div class="t r"><span>Total</span><b>' + money(total()) + '</b></div>'; el.sum.innerHTML = h; el.sum.classList.toggle("s0", B.step === 0); animNum(total());
  }
  /* box of the cup inside the picture */
  function setBox() { var b = B.d.box; var t = el.tint; t.style.left = b[0] * 100 + "%"; t.style.top = b[1] * 100 + "%"; t.style.width = (b[2] - b[0]) * 100 + "%"; t.style.height = (b[3] - b[1]) * 100 + "%"; var rg = $(".ring", el.cw); rg.style.left = (b[0] - .02) * 100 + "%"; rg.style.top = (b[1] - .06) * 100 + "%"; rg.style.width = (b[2] - b[0] + .04) * 100 + "%"; rg.style.height = "9%"; sizeCv(); }
  function bx() { var b = B.d.box, W = el.cv.clientWidth, H = el.cv.clientHeight; return { l: b[0] * W + W * .02, t: b[1] * H, w: (b[2] - b[0]) * W - W * .04, h: (b[3] - b[1]) * H, W: W, H: H }; }
  function sizeCv() { var dpr = Math.min(2, window.devicePixelRatio || 1); el.cv.width = el.cv.clientWidth * dpr; el.cv.height = el.cv.clientHeight * dpr; el.cx.setTransform(dpr, 0, 0, dpr, 0, 0); drawFx(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function restY(p, g) { return p.k === "ice" ? g.t + p.ry * g.h : g.t + g.h - (p.row + .7) * 1.82 * p.r * g.w - g.h * .03 + p.jy * p.r * g.w; }
  function restX(p, g) { return p.k === "ice" ? g.l + p.rx * g.w : g.l + g.w * (.2 + .6 * ((p.col + .5 + (p.row % 2 ? .5 : 0)) / (p.per + .5))) + p.jx * p.r * g.w; }
  function addP(k, i, n) {
    var g = bx(), p = { k: k, a: 1, rot: rnd(-.8, .8), delay: reduce ? 0 : (i % 8) * .07 + rnd(0, .1), vy: 0, settled: false };
    if (k === "ice") { p.s = rnd(.085, .12); p.rx = rnd(.2, .8); p.ry = rnd(.06, .42); p.r = p.s; }
    else { p.r = .042 * rnd(.92, 1.08); p.per = 7; p.row = Math.floor(i / p.per); p.col = i % p.per; p.jx = rnd(-.5, .5); p.jy = rnd(-.35, .35); }
    p.x = restX(p, g); p.y = reduce ? restY(p, g) : g.t - g.h * rnd(.25, .5) - rnd(0, 60); if (reduce) p.settled = true; fx.items.push(p); return p;
  }
  function syncParts(k, n) {
    var cur = fx.items.filter(function (p) { return p.k === k && !p.die; });
    for (var i = cur.length; i < n; i++) addP(k, i, n);
    for (i = n; i < cur.length; i++) { cur[i].die = true; if (reduce) cur[i].a = 0; }
    loopFx();
  }
  function sparkle() {
    var g = bx(); for (var i = 0; i < (reduce ? 0 : 16); i++) fx.items.push({ k: "spark", x: g.l + rnd(.1, .9) * g.w, y: g.t + rnd(.3, .95) * g.h, vy: -rnd(30, 90), a: 1, r: rnd(2, 5), delay: rnd(0, .35) });
    loopFx();
  }
  function iceCount() { return 0; } /* ice is part of the photo; the choice is saved for the order only */
  function bobaCount() { return B.addons.indexOf("boba") < 0 ? 0 : { s: 14, m: 20, l: 26 }[B.size]; }
  function loopFx() { if (!fx.raf) { fx.t = performance.now(); fx.raf = requestAnimationFrame(tickFx); } }
  function tickFx(n) {
    var dt = Math.min(.05, (n - fx.t) / 1000); fx.t = n; var g = bx(), busy = false, G = g.h * 7;
    fx.items = fx.items.filter(function (p) {
      if (p.k === "spark") { if (p.delay > 0) { p.delay -= dt; busy = true; return true; } p.y += p.vy * dt; p.a -= dt * 1.1; if (p.a > 0) busy = true; return p.a > 0; }
      if (p.die) { p.a -= dt * 3.5; p.y += g.h * .2 * dt; if (p.a > 0) busy = true; return p.a > 0; }
      if (p.settled) { p.x = restX(p, g); p.y = restY(p, g); return true; }
      busy = true; if (p.delay > 0) { p.delay -= dt; return true; }
      p.vy += G * dt; p.y += p.vy * dt; p.x = restX(p, g); var ry = restY(p, g);
      if (p.y >= ry) { p.y = ry; if (!p.bounced && p.vy > G * .2) { p.vy *= -.25; p.bounced = true; } else { p.vy = 0; p.settled = true; } }
      return true;
    });
    drawFx(); fx.raf = busy ? requestAnimationFrame(tickFx) : 0;
  }
  function drawFx() {
    var c = el.cx, g = bx(); c.clearRect(0, 0, g.W, g.H); c.save(); c.beginPath(); c.rect(g.l - g.w * .02, g.t - g.h * .55, g.w * 1.04, g.h * 1.55); c.clip();
    fx.items.forEach(function (p) {
      if (p.delay > 0) return; c.save(); c.globalAlpha = Math.max(0, p.a);
      if (p.k === "ice") { var s = p.s * g.w; c.translate(p.x, p.y); c.rotate(p.rot); var gr = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2); gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(190,225,255,.14)"); c.fillStyle = gr; c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.2; rr(c, -s / 2, -s / 2, s, s, s * .18); c.fill(); c.stroke(); c.strokeStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.moveTo(-s * .3, -s * .28); c.lineTo(s * .1, -s * .3); c.stroke(); }
      else if (p.k === "boba") { var r = p.r * g.w; c.translate(p.x, p.y); var rg = c.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); rg.addColorStop(0, "#5a3a28"); rg.addColorStop(.55, "#22120a"); rg.addColorStop(1, "#0b0502"); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.fill(); c.fillStyle = "rgba(255,255,255,.65)"; c.beginPath(); c.ellipse(-r * .35, -r * .4, r * .22, r * .12, -.6, 0, 6.3); c.fill(); }
      else { c.translate(p.x, p.y); c.fillStyle = "#fff6c9"; c.shadowColor = "#ffe27a"; c.shadowBlur = 10; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, rr2 = i % 2 ? p.r * .35 : p.r; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath(); c.fill(); }
      c.restore();
    });
    c.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function paintTint() {
    var fills = B.shots.map(function (id) { return EV.shots.filter(function (x) { return x.id === id; })[0]; }), col = fills.filter(function (o) { return !o.cream; }), cream = fills.some(function (o) { return o.cream; });
    var f1 = $(".f1", el.tint), f2 = $(".f2", el.tint), sw = $(".swirl", el.tint);
    if (col.length) f1.style.background = col.length > 1 ? "linear-gradient(180deg," + col[0].c + " 0%," + col[0].c + " 35%," + col[1].c + " 100%)" : col[0].c;
    f1.classList.toggle("on", col.length > 0); f2.classList.remove("on"); sw.classList.toggle("on", cream);
  }
  function paintCup() { el.cw.style.setProperty("--sc", "scale(" + SC[B.size] + ")"); el.cw.style.transform = "scale(" + SC[B.size] + ")"; }
  function paintAll(full) {
    paintCup(); paintTint(); paintSum(); syncParts("ice", iceCount()); syncParts("boba", bobaCount());
    el.reveal.classList.toggle("on", B.step === 5); if (B.step === 5) paintReveal();
  }
  function paintReveal() { el.reveal.innerHTML = '<b>' + esc(B.d.name) + '</b><span>' + esc(descLine()) + '</span><span><strong>' + (B.qty > 1 ? B.qty + " x " : "") + money(unit()) + '</strong>' + (B.qty > 1 ? " each, " + money(total()) + " total" : "") + '</span>'; }
  /* the color of the drink picked last, for the liquid and for the buttons. The deep pair is darkened until white words on it are easy to read */
  function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function lum(v) { return v.map(function (x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }).reduce(function (a, x, i) { return a + x * [.2126, .7152, .0722][i]; }, 0); }
  function css(v) { return "#" + v.map(function (x) { return ("0" + Math.round(Math.max(0, Math.min(255, x))).toString(16)).slice(-2); }).join(""); }
  function deep(c, want) { var v = rgb(c), n = 0; while (1.05 / (lum(v) + .05) < want && n++ < 60) v = v.map(function (x) { return x * .95; }); return css(v); }
  function bright(c) { var v = rgb(c), n = 0; while (lum(v) < .30 && n++ < 40) v = v.map(function (x) { return x + (255 - x) * .08; }); return css(v); }
  function tone(d) { var c = d.c || ["#ff4fa3", "#7a2cff"]; return [c[0], c[1] || c[0]]; }
  /* bright drinks (mango, lime) keep their real color and get dark words, darker drinks get white words. Either way the words stay easy to read */
  function light(c, want) { var v = rgb(c), n = 0; while ((lum(v) + .05) / .056 < want && n++ < 60) v = v.map(function (x) { return x + (255 - x) * .06; }); return css(v); }
  function flavor(c0, c1) { var R = document.documentElement.style, l = lum(rgb(c0)) > .27; c1 = c1 || c0; R.setProperty("--fl1", l ? light(c0, 9) : bright(c0)); R.setProperty("--fl2", l ? light(c0, 6) : deep(c0, 5)); R.setProperty("--fl3", l ? light(c1, 5) : deep(c1, 7)); R.setProperty("--flt", l ? "#0b0a24" : "#fff"); }
  var pics = {}; function pic(u) { return pics[u] || (pics[u] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = u; })); }
  var pour = 0;
  /* the old picture stays on top until the liquid is ready to carry it away. The name, options and price have already changed by then */
  function swap(from, d, old) {
    var my = ++pour; EVLiquid.stop(); $$(".was", el.cw).forEach(function (x) { x.remove(); }); var hold = new Image(); hold.src = from; hold.alt = ""; hold.className = "was"; el.cw.insertBefore(hold, el.tint);
    function off() { hold.remove(); el.cw.classList.remove("pouring"); }
    var late = setTimeout(function () { if (my === pour) { my = -1; off(); } }, 1400); el.cw.classList.add("pouring");
    Promise.all([pic(from), pic(d.img)]).then(function (im) { if (my !== pour) { clearTimeout(late); hold.remove(); return; } clearTimeout(late); EVLiquid.play(el.cw, { a: im[0], b: im[1], ca: tone(old), cb: tone(d), w: el.cw.offsetWidth, h: el.cw.offsetHeight, done: off }); requestAnimationFrame(function () { hold.remove(); }); }, function () { clearTimeout(late); off(); });
  }
  function snap() {
    if (reduce) return; var cw = el.cw; cw.classList.remove("snap"); void cw.offsetWidth; cw.classList.add("snap");
    ["ring", "shine"].forEach(function (c) { var e = $("." + c, el.cw); e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); });
  }
  function setDrink(d, instant) {
    var changed = !B.d || B.d.id !== d.id, old = B.d, was = el.img.getAttribute("src"); B.d = d; B.cat = d.cat; var cc = cat(d.cat), bs = $("#build"); bs.style.setProperty("--a", cc.a); bs.style.setProperty("--b", cc.b);
    if (d.boba) B.addons = B.addons.filter(function (a) { return a !== "boba"; });
    if (changed) {
      if (!first) flavor(tone(d)[0], tone(d)[1]); first = false; fx.items = [];
      if (!instant && !reduce && old && was !== d.img) swap(was, d, old); else { ++pour; EVLiquid.stop(); }
      el.img.src = d.img; el.img.alt = d.name + ", preview"; setBox(); paintAll();
    }
  }
  var first = true;
  /* panels */
  function chips() { return '<div class="mini" role="group" aria-label="Category">' + EV.cats.map(function (c) { return '<button type="button" data-cat="' + c.id + '" aria-pressed="' + (c.id === B.cat) + '"><span class="lg">' + esc(c.name) + '</span><span class="sh">' + esc(c.short) + '</span></button>'; }).join("") + '</div>'; }
  function panel() {
    var p = el.panel, s = B.step, h = "", out = !!EVS.settings().soldOut[B.d.id];
    if (s === 0) h = '<h3 class="t0">Pick your drink</h3><p class="hint t0">Start with a category, then choose a drink.</p>' + chips() + '<div class="pick">' + EV.drinks.filter(function (d) { return d.cat === B.cat; }).map(function (d) { return '<button type="button" data-d="' + d.id + '" aria-pressed="' + (d.id === B.d.id) + '"><img src="' + d.img + '" alt="" loading="lazy" width="120" height="150"><span>' + esc(d.name) + '</span></button>'; }).join("") + '</div>';
    if (s === 1) h = '<h3>Choose a size</h3><p class="hint">The cup grows as you go up.</p><div class="sw-opts">' + EV.sizes.map(function (z) { return '<label><input type="radio" name="sz" value="' + z.id + '"' + (B.size === z.id ? " checked" : "") + '><span>' + z.name + ' <small>' + (z.add ? "+" + money(z.add) : "included") + '</small></span></label>'; }).join("") + '</div>';
    if (s === 2) h = '<h3>Add flavor shots</h3><p class="hint">Up to two. Watch the color pour into the cup.</p><div class="sw-opts">' + EV.shots.map(function (o) { var on = B.shots.indexOf(o.id) > -1; return '<label><input type="checkbox" name="sh" value="' + o.id + '"' + (on ? " checked" : "") + (!on && B.shots.length >= 2 ? " disabled" : "") + '><span><i style="background:' + o.c + '"></i>' + o.name + ' <small>+' + money(o.price) + '</small></span></label>'; }).join("") + '</div>';
    if (s === 3) h = '<h3>How much ice?</h3><p class="hint">Tell the shop how you want it. This goes on your order.</p><div class="sw-opts">' + EV.ice.map(function (z) { return '<label><input type="radio" name="ic" value="' + z + '"' + (B.ice === z ? " checked" : "") + '><span>' + z + '</span></label>'; }).join("") + '</div>';
    if (s === 4) h = '<h3>Extras</h3><p class="hint">' + (B.d.boba ? "This drink already comes with pearls. " : "") + 'Optional.</p><div class="sw-opts">' + EV.addons.filter(function (a) { return !(a.id === "boba" && B.d.boba); }).map(function (a) { return '<label><input type="checkbox" name="ad" value="' + a.id + '"' + (B.addons.indexOf(a.id) > -1 ? " checked" : "") + '><span>' + a.name + ' <small>+' + money(a.price) + '</small></span></label>'; }).join("") + '</div><p class="hint" style="margin-top:12px">Boba pearls fall in. Collagen mixes in with no change to the look.</p>';
    if (s === 5) h = '<div class="fin"><h3>' + (B.edit ? "Update your drink" : "Your drink is ready") + '</h3><p class="hint">' + esc(B.d.name) + ': ' + esc(descLine()) + '</p><div class="qty"><button type="button" id="fq-" aria-label="Fewer">&minus;</button><b id="fqv">' + B.qty + '</b><button type="button" id="fq+" aria-label="More">+</button></div><label class="l" for="fnote" style="font-weight:700;font-size:15px;display:block;margin:8px 0 6px">Special instructions</label><textarea id="fnote" maxlength="140">' + esc(B.note) + '</textarea>' + (out ? '<p class="hint" style="color:#ffb3b3;margin-top:8px">This drink is sold out right now.</p>' : '') + '</div>';
    p.innerHTML = h; var ac = $("[data-d].on"); 
    $$("#bsteps button").forEach(function (b, i) { b.setAttribute("aria-selected", i === B.step); b.classList.toggle("done", i < B.step); b.tabIndex = i === B.step ? 0 : -1; });
    el.back.disabled = B.step === 0; el.back.style.visibility = B.step === 0 ? "hidden" : "visible";
    el.next.textContent = s === 5 ? (B.edit ? "Save changes" : "Add to order") : "Next: " + STEPS[s + 1]; el.next.disabled = s === 5 && out;
    el.skip.style.display = s === 5 ? "none" : "";
  }
  function go(n, quiet) { B.step = Math.max(0, Math.min(5, n)); panel(); paintAll(); paintSum(); if (B.step === 5 && !quiet) snap(); }
  function finish() {
    if (EVS.settings().soldOut[B.d.id]) { toast(B.d.name + " just sold out."); return; }
    var l = bLine(); l.note = B.note.trim();
    if (B.edit) { var i = -1; cart.forEach(function (x, k) { if (x.key === B.edit) i = k; }); if (i > -1) { l.key = lineKey(l); cart[i] = l; cart = cart.filter(function (x, k) { if (k !== i && x.key === l.key) { l.qty += x.qty; return false; } return true; }); saveCart(); } else pushLine(l); toast("Updated " + l.name); }
    else { pushLine(l); toast("Added " + l.name + " to your order"); }
    var d = B.d; B.edit = null; B.size = "s"; B.shots = []; B.ice = EV.ice[0]; B.addons = []; B.qty = 1; B.note = ""; fx.items = []; go(0, true);
  }
  function openBuild(d, line, editKey) {
    B.edit = editKey || null;
    if (line) { B.size = line.size; B.shots = (line.shots || []).slice(); B.ice = line.ice; B.addons = (line.addons || []).slice(); B.qty = line.qty; B.note = line.note || ""; }
    else { B.size = "s"; B.shots = []; B.ice = EV.ice[0]; B.addons = []; B.qty = 1; B.note = ""; }
    B.d = null; fx.items = []; setDrink(d, true); go(line ? 5 : 1, true); fx.items = []; paintAll();
    var t = $("#build"); t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function buildRefresh() { if (B.d) { panel(); } }
  function initBuild() {
    el = { cw: $("#bcw"), img: $("#bimg"), tint: $("#btint"), cv: $("#bfx"), num: $("#bnum"), sum: $("#bsum"), panel: $("#bpanel"), reveal: $("#breveal"), back: $("#bback"), next: $("#bnext"), skip: $("#bskip") }; el.cx = el.cv.getContext("2d");
    $("#bsteps").innerHTML = STEPS.map(function (n, i) { return '<button type="button" role="tab" aria-selected="false" data-s="' + i + '"><span class="nm">' + (i + 1) + ". </span>" + n + '</button>'; }).join("");
    $("#bsteps").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go(+b.dataset.s); });
    el.back.addEventListener("click", function () { go(B.step - 1); }); el.next.addEventListener("click", function () { if (B.step === 5) finish(); else go(B.step + 1); }); el.skip.addEventListener("click", function () { go(5); });
    el.panel.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.cat) { B.cat = t.dataset.cat; panel(); }
      else if (t.dataset.d) { setDrink(drink(t.dataset.d)); panel(); paintSum(); }
      else if (t.id === "fq-") { B.qty = Math.max(1, B.qty - 1); $("#fqv").textContent = B.qty; paintSum(); paintReveal(); }
      else if (t.id === "fq+") { B.qty = Math.min(20, B.qty + 1); $("#fqv").textContent = B.qty; paintSum(); paintReveal(); }
    });
    el.panel.addEventListener("input", function (e) { if (e.target.id === "fnote") B.note = e.target.value; });
    el.panel.addEventListener("change", function (e) {
      var t = e.target, was = B.addons.slice();
      if (t.name === "sz") { B.size = t.value; paintAll(); }
      if (t.name === "ic") { B.ice = t.value; syncParts("ice", iceCount()); paintSum(); }
      if (t.name === "sh") { B.shots = $$("input[name=sh]:checked", el.panel).map(function (x) { return x.value; }); paintTint(); if (t.checked && !reduce) { var so = EV.shots.filter(function (x) { return x.id === t.value; })[0]; flavor(so.c, tone(B.d)[1]); if (!EVLiquid.busy()) EVLiquid.play(el.tint, { ca: tone(B.d), cb: [so.c, deep(so.c, 2)], dur: 900 }); } paintSum(); panel(); var f = $("input[value=" + t.value + "]", el.panel); if (f) f.focus(); }
      if (t.name === "ad") { B.addons = $$("input[name=ad]:checked", el.panel).map(function (x) { return x.value; }); syncParts("boba", bobaCount()); if (B.addons.indexOf("collagen") > -1 && was.indexOf("collagen") < 0) sparkle(); paintSum(); }
    });
    if ("ResizeObserver" in window) new ResizeObserver(function () { sizeCv(); }).observe($("#bst")); else window.addEventListener("resize", sizeCv);
    setDrink(drink("tulip-twist"), true); go(0, true); numNow = total(); el.num.textContent = money(numNow);
    $("#bimg").addEventListener("load", sizeCv);
  }
  function initReviews() {
    var t = $("#rvtrack"), cards = EV.proof.map(function (p) { return '<div class="rv"><b>' + esc(p.big) + '</b><span>' + esc(p.small) + '</span><small>' + esc(p.src) + '</small></div>'; }).concat(EV.quotes.map(function (q) { return '<div class="rv q"><span>&ldquo;' + esc(q.text) + '&rdquo;</span><small>' + esc(q.name) + '</small></div>'; })), pics = ["tulip-twist", "reeses", "spring-splash", "caramel-nut-roll", "citrus-bloom"].map(function (id) { return '<div class="rv ph"><img src="' + drink(id).img + '" alt="" loading="lazy" width="200" height="250"></div>'; }), all = [];
    cards.forEach(function (c, i) { all.push(c); if (pics[i]) all.push(pics[i]); });
    var h = all.join(""); t.innerHTML = h + h.replace(/<img /g, '<img aria-hidden="true" ');
    var pb = $("#rvpause"), paused = false, hover = false, x = 0, last = 0, wrap = t.parentNode;
    pb.addEventListener("click", function () { paused = !paused; pb.textContent = paused ? "Play" : "Pause"; pb.setAttribute("aria-pressed", paused); });
    wrap.addEventListener("mouseenter", function () { hover = true; }); wrap.addEventListener("mouseleave", function () { hover = false; });
    function tick(n) { var dt = Math.min(.05, (n - (last || n)) / 1000); last = n; if (!paused && !hover) { var half = t.scrollWidth / 2; x += 40 * dt; if (x >= half) x -= half; t.style.transform = "translate3d(" + (-x) + "px,0,0)"; } requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }
  function initReveal() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .08 });
    $$("#featured .wrap, #menu .wrap, #build .bd, #seasonal .wrap, #about .wrap, #reviews .wrap, #visit .wrap").forEach(function (n) { n.classList.add("in-v"); io.observe(n); });
  }

/* ---------- tracker ---------- */
  var trkId = null, tt;
  function openTrk(id) { trkId = id || EVS.last(); renderTrk(); openSheet($("#trk")); clearInterval(tt); tt = setInterval(function () { if (openEl === $("#trk")) renderTrk(); }, 15000); }
  function renderTrk() {
    var b = $("#trkBody"), o = trkId && EVS.get(trkId);
    if (!o) { b.innerHTML = '<h3 style="font-size:30px;margin-bottom:10px">Track your order</h3><p style="color:var(--mute);margin-bottom:14px">Enter your order number, like EV-101. Orders from this demo only show up in the same browser.</p><form id="tf" style="display:flex;gap:8px"><input id="tn" type="text" placeholder="EV-101" aria-label="Order number"><button class="btn pri" type="submit">Find</button></form><p class="err" id="te"></p>'; $("#tf").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#tn").value.trim().toUpperCase(); if (EVS.get(v)) { trkId = v; renderTrk(); } else $("#te").textContent = "No demo order with that number in this browser."; }); return; }
    var order = EVS.STATUS, idx = order.indexOf(o.status), canc = o.status === "cancelled", mins = o.eta ? Math.max(0, Math.ceil((o.eta - Date.now()) / 60000)) : null, s = EVS.settings();
    var eta = canc ? "" : o.status === "received" ? "Waiting for the shop to give you a time. Current wait is about " + s.waitMin + " minutes." : o.status === "ready" ? "" : "Estimated pickup " + new Date(o.eta).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (mins ? " (about " + mins + " min)" : " (any minute now)");
    var sms = { received: "We got your order " + o.id + ".", accepted: "Order " + o.id + " will be ready in about " + o.prep + " min.", ready: "Order " + o.id + " is done and ready for pickup!", cancelled: "Sorry, the shop could not take order " + o.id + "." }[o.status];
    b.innerHTML = '<h3 style="font-size:32px">Order ' + o.id + '</h3><p style="color:var(--mute)">For ' + esc(o.name) + '. Pickup: ' + esc(o.when) + '. ' + money(o.total) + ', pay at pickup.</p>' +
      (canc ? '<div class="readybox" style="background:#ff5a7a;color:#fff">The shop could not take this order. Please call 608-426-6743.</div>' : '<div class="stepsrow">' + order.map(function (k, i) { return '<div class="' + (i < idx || o.status === "ready" ? "d" : i === idx ? "n" : "") + '"><i></i>' + EVS.LABEL[k] + '</div>'; }).join("") + '</div>') +
      (o.status === "ready" ? '<div class="readybox">Ready for pickup. Show order ' + o.id + ' at the counter.</div>' : '') + (eta ? '<p style="font-weight:700;font-size:19px;margin:8px 0">' + eta + '</p>' : '') +
      '<ul style="margin:12px 0 14px 18px;color:var(--mute)">' + o.items.map(function (i) { return '<li>' + i.qty + ' x ' + esc(i.name) + ((i.shots || []).length ? ' (' + i.shots.length + ' flavor shot' + (i.shots.length > 1 ? 's' : '') + ')' : '') + (i.note ? ' (' + esc(i.note) + ')' : '') + '</li>'; }).join("") + '</ul><div class="sms">Demo only: a text to ***-***-' + esc(o.phone.slice(-4)) + ' would say "' + esc(sms) + '". Nothing is really sent.</div>';
  }
  $("#trackBtn").addEventListener("click", function () { openTrk(); });
  var prevStatus = {};
  EVS.on(function () { renderWait(); renderGrid_keep(); if (openEl === $("#trk")) renderTrk(); if (openEl === $("#cart") && mode === "cart") renderCart(); EVS.orders().forEach(function (o) { if (prevStatus[o.id] && prevStatus[o.id] !== o.status && o.id === EVS.last()) toast(o.id + ": " + EVS.LABEL[o.status]); prevStatus[o.id] = o.status; }); });
  EVS.orders().forEach(function (o) { prevStatus[o.id] = o.status; });
  var soldSig = ""; function renderGrid_keep() { var s = JSON.stringify(EVS.settings().soldOut); if (s !== soldSig) { soldSig = s; renderGrid(); renderFeatured(); buildRefresh(); } }

  /* header: sits under the demo bar, then locks to the very top once you scroll */
  (function () { var nv = $("#nav"); function st() { nv.classList.toggle("stuck", window.scrollY > 30); } window.addEventListener("scroll", st, { passive: true }); st(); })();
  /* deep link: #track=EV-101 */
  renderCats(); setTheme(cat(curCat), true); soldSig = JSON.stringify(EVS.settings().soldOut); renderGrid(); renderFeatured(); renderWait(); saveCart(); initBuild(); initReviews(); initReveal();
  if (/track=/.test(location.hash)) openTrk(location.hash.split("=")[1]);
})();
