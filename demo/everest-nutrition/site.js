(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + (Math.round(n * 100) / 100).toFixed(2); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return cl((t - a) / (b - a)); }
  function drink(id) { return EV.drinks.filter(function (d) { return d.id === id; })[0]; }
  function cat(id) { return EV.cats.filter(function (c) { return c.id === id; })[0]; }
  function mm(a, b, k) { return Math.round(a + (b - a) * k); }
  function hexMix(a, b, k) { var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return "rgb(" + mm(x >> 16, y >> 16, k) + "," + mm(x >> 8 & 255, y >> 8 & 255, k) + "," + mm(x & 255, y & 255, k) + ")"; }

  /* ---------- hero film ---------- */
  var T = 7.4, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = $("#stage"), cv = $("#film"), cx = cv.getContext("2d"), W = 0, H = 0, dpr = 1;
  var HERO = { id: "hero", c: ["#ff7ac0", "#b25cff"], cream: true, boba: true, fruit: ["strawberry", "orange", "lime"] };
  var FL = [{ d: drink("tulip-twist"), x: .15, y: .66, s: .36, z: .9 }, { d: drink("cadbury-egg"), x: .86, y: .72, s: .32, z: .7 }, { d: drink("spring-splash"), x: .74, y: .27, s: .17, z: .35 }];
  var PART = [], pr = 12345; function rnd() { pr = (pr * 16807) % 2147483647; return pr / 2147483647; }
  ["ice", "strawberry", "lime", "orange", "boba", "raspberry", "kiwi", "ice", "pineapple", "watermelon"].forEach(function (k, i) { for (var j = 0; j < 3; j++) PART.push({ k: k, x: rnd(), y: rnd(), s: 8 + rnd() * 16, z: .2 + rnd() * .8, r: rnd() * 6, sp: (rnd() - .5) * 2 }); });
  var PAL = [["#1a0b3d", "#ff4fa3"], ["#071f2e", "#2ec5ff"], ["#220a3a", "#d98bff"], ["#2a0d1c", "#ff8a1f"], ["#220a3a", "#ff6fb1"], ["#0a1038", "#2ec5ff"], ["#1a0b3d", "#b6ff3b"]];
  var CAPS = [
    [.85, 1.9, "A clean cup", "Every drink starts the same way."],
    [1.9, 2.8, "Ice goes in first", "Cold and clear, before anything else."],
    [2.8, 3.8, "Then the flavor", "The tea, soda or shake base is poured in layers."],
    [3.8, 4.7, "Fruit on top", "Fresh-looking fruit lands where it belongs."],
    [4.7, 5.5, "Boba on the bottom", "Tapioca pearls drop in last."],
    [5.5, 6.5, "Lid and straw", "Snapped on and ready to go."],
    [6.5, 7.4, "Your drink is ready", "Pick one from the menu and order ahead."]
  ];
  var cur = 0, tgt = 0, capI = -1, last = -1, vis = true;
  function size() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!reduce) stage.style.height = (T * innerHeight * .5 + innerHeight) + "px"; last = -1;
  }
  function frame(now) {
    if (vis) {
      var r = stage.getBoundingClientRect(); tgt = reduce ? 0 : cl(-r.top / (T * innerHeight * .5)) * T;
      cur += (tgt - cur) * .14; if (Math.abs(tgt - cur) < .002) cur = tgt;
      draw(cur, now / 1000);
    }
    requestAnimationFrame(frame);
  }
  function draw(t, time) {
    var c = cx, i, pa = PAL[Math.min(PAL.length - 2, Math.floor(t / T * (PAL.length - 1)))], k = t / T * (PAL.length - 1) % 1, pb = PAL[Math.min(PAL.length - 1, Math.floor(t / T * (PAL.length - 1)) + 1)];
    var c0 = hexMix(pa[0], pb[0], k), c1 = hexMix(pa[1], pb[1], k);
    c.clearRect(0, 0, W, H); var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c0); g.addColorStop(1, "#0b0a24"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    var rg = c.createRadialGradient(W * .5, H * .62, 10, W * .5, H * .62, Math.max(W, H) * .7); rg.addColorStop(0, c1 + ""); rg.addColorStop(1, "rgba(0,0,0,0)"); c.globalAlpha = .42; c.fillStyle = rg; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    /* mountain ridge, a nod to the logo */
    c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .8); [[.12, .7], [.24, .78], [.38, .6], [.5, .76], [.64, .64], [.78, .77], [.9, .68], [1, .76]].forEach(function (p) { c.lineTo(W * p[0], H * p[1] - t * 3); }); c.lineTo(W, H); c.fill();
    /* drifting fruit and ice */
    for (i = 0; i < PART.length; i++) { var p = PART[i]; c.save(); c.globalAlpha = .22 * p.z; c.translate(((p.x + time * .004 * p.sp * p.z) % 1 + 1) % 1 * W, ((p.y - t * .03 * p.z - time * .006 * p.z) % 1 + 1) % 1 * H); c.rotate(p.r + time * p.sp * .3); EVCup.shape(c, p.k, p.s * (W < 700 ? .8 : 1.2) * p.z, "#fff"); c.restore(); }
    var wide = W > 900, fl = 1 - seg(t, .45, 1.3);
    /* floating signature drinks at different depths */
    if (fl > 0.01) FL.forEach(function (f, n) { var mob = W < 700, ch = f.s * H * (mob ? .8 : 1), fx = mob ? [.12, .88, .8][n] : f.x, fy = mob ? [.96, .98, .2][n] : f.y; c.save(); c.globalAlpha = fl * (.55 + .45 * f.z); EVCup.render(c, fx * W, fy * H + Math.sin(time * .9 + n * 2) * 8 * f.z - t * 40 * f.z, ch, f.d, { cup: 1, ice: 1, pour: 1, fruit: 1, boba: 1, lid: 1, straw: 1, bob: 0 }, { glow: true }); c.restore(); });
    /* the build */
    var ch = wide ? Math.min(H * .56, W * .5) : Math.min(H * .44, W * 1.0), bx = W * (wide ? .64 : .5), by = H * (wide ? .84 : .68);
    var P = { cup: seg(t, .8, 1.7), ice: seg(t, 1.7, 2.7), pour: seg(t, 2.7, 3.7), fruit: seg(t, 3.7, 4.7), boba: seg(t, 4.6, 5.4), lid: seg(t, 5.4, 6), straw: seg(t, 5.9, 6.5), sweep: seg(t, 6.5, 7.4), bob: (time * .15) % 1 };
    if (t > .8) { var fin = seg(t, 6.5, 7.4), sc = 1 + fin * .06; c.save(); c.translate(bx, by); c.scale(sc, sc); c.rotate(Math.sin(time * .6) * .015 * fin); c.translate(-bx, -by); EVCup.render(c, bx, by, ch, HERO, P, { glow: true }); c.restore(); }
    /* copy */
    var c0el = $("#c0"); c0el.style.opacity = 1 - seg(t, .1, .7); c0el.style.visibility = t > .8 ? "hidden" : "visible"; c0el.style.transform = "translateY(" + (-t * 40) + "px)";
    var idx = -1; for (i = 0; i < CAPS.length; i++) if (t >= CAPS[i][0] && t < CAPS[i][1] + (i === CAPS.length - 1 ? 1 : 0)) idx = i;
    var capEl = $("#cap"); if (idx !== capI) { capI = idx; if (idx >= 0) { $("#capH").textContent = CAPS[idx][2]; $("#capP").textContent = CAPS[idx][3]; } }
    if (idx >= 0) { var a = CAPS[idx][0], b = CAPS[idx][1]; capEl.style.opacity = Math.min(seg(t, a, a + .25), idx === CAPS.length - 1 ? 1 : 1 - seg(t, b - .25, b)); }
    else capEl.style.opacity = 0;
    $("#ctaEnd").style.opacity = seg(t, 6.9, 7.3); $("#ctaEnd").style.pointerEvents = t > 7 ? "auto" : "none";
    $("#hint").style.opacity = 1 - seg(t, .05, .3);
    var sp = $$("#steps span"), th = [.8, 1.7, 2.7, 3.7, 4.6, 5.4, 6.5]; sp.forEach(function (s, n) { var on = t >= th[n] && (n === sp.length - 1 || t < th[n + 1]); s.className = on ? "on" : (t >= th[n] ? "done" : ""); });
  }
  if (reduce) document.documentElement.classList.add("flat");
  window.addEventListener("resize", size); size();
  new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { rootMargin: "100px" }).observe(stage);
  requestAnimationFrame(frame);

  /* ---------- overlays ---------- */
  var scrim = $("#scrim"), openEl = null, lastFocus = null;
  function openSheet(el) { if (openEl && openEl !== el) closeSheet(true); lastFocus = document.activeElement; openEl = el; el.classList.add("on"); el.setAttribute("aria-hidden", "false"); scrim.classList.add("on"); document.body.style.overflow = "hidden"; var f = $("input,button:not(.x),select,textarea", el); setTimeout(function () { (f || $(".x", el)).focus({ preventScroll: true }); }, 60); }
  function closeSheet(keep) { if (!openEl) return; openEl.classList.remove("on"); openEl.setAttribute("aria-hidden", "true"); openEl = null; if (!keep) { scrim.classList.remove("on"); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus({ preventScroll: true }); } }
  scrim.addEventListener("click", function () { closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  $$("[data-close]").forEach(function (b) { b.addEventListener("click", function () { closeSheet(); }); });
  function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 2200); }

  /* ---------- menu ---------- */
  var cats = [{ id: "all", name: "All Drinks", a: "#ff4fa3", b: "#7a2cff", bg: ["#1a0b3d", "#3a1170", "#ff4fa3"], line: "Everything on the board." }].concat(EV.cats), curCat = "all", alt = false;
  var menuEl = $("#menu");
  function mtn(col) { return "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 300' preserveAspectRatio='none'><path d='M0 300V190l140-70 120 80 170-130 150 110 130-60 170 120 130-80 190 90V300z' fill='" + col + "' fill-opacity='.35'/></svg>") + "\") bottom/100% 38% no-repeat"; }
  function bgFor(c) { return mtn("#000") + ",radial-gradient(900px 520px at 72% 0%," + c.bg[2] + "66,transparent 65%),linear-gradient(180deg," + c.bg[0] + "," + c.bg[1] + ")"; }
  function setTheme(c, first) { menuEl.style.setProperty("--a", c.a); menuEl.style.setProperty("--b", c.b); var layer = $(alt ? ".bgA" : ".bgB", menuEl); layer.style.background = bgFor(c); if (!first) { alt = !alt; menuEl.classList.toggle("alt", alt); } else { $(".bgA", menuEl).style.background = bgFor(c); } }
  function list(id) { var a = EV.drinks.filter(function (d) { return id === "all" || d.cat === id; }); if (id === "all") a = a.slice().sort(function (x, y) { return (y.look === "photo") - (x.look === "photo"); }); return a; }
  function renderCats() { var el = $("#cats"); el.innerHTML = ""; cats.forEach(function (c) { var b = document.createElement("button"); b.type = "button"; b.textContent = c.name; b.setAttribute("aria-pressed", c.id === curCat); b.addEventListener("click", function () { if (curCat === c.id) return; curCat = c.id; $$("button", el).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); setTheme(c); renderGrid(); }); el.appendChild(b); }); }
  var stills = [];
  function renderGrid() {
    var c = cat(curCat) || cats[0], g = $("#grid"), s = EVS.settings(); $("#catline").textContent = c.line; g.innerHTML = ""; stills = [];
    list(curCat).forEach(function (d, i) {
      var out = !!s.soldOut[d.id], el = document.createElement("article"); el.className = "card" + (i === 0 ? " feat" : "") + (out ? " out" : ""); el.style.setProperty("--i", i); var cc = cat(d.cat); el.style.setProperty("--a", cc.a);
      el.innerHTML = '<div class="media">' + (d.look === "photo" ? '<img src="' + d.img + '" alt="' + esc(d.name) + ', concept render" loading="lazy" width="512" height="512">' : '<canvas aria-label="' + esc(d.name) + ', concept drawing"></canvas>') + '<span class="tag">' + (d.src === "seasonal" ? "Seasonal" : "Sample") + '</span>' + (out ? '<span class="sold">Sold out</span>' : '') + '</div><div class="body"><h3>' + esc(d.name) + '</h3><p class="fl">' + esc(d.flavors) + '</p><div class="foot"><span class="price">' + money(d.price) + '</span><button class="add" type="button"' + (out ? " disabled" : "") + '>' + (out ? "Sold out" : "Customize") + '</button></div></div>';
      $(".add", el).addEventListener("click", function () { openCz(d); }); g.appendChild(el); var cvs = $("canvas", el); if (cvs) stills.push([cvs, d]);
    });
    requestAnimationFrame(drawStills);
  }
  function drawStills() { stills.forEach(function (x) { EVCup.still(x[0], x[1]); }); }
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(drawStills, 200); });
  function renderWait() { var s = EVS.settings(), w = $("#wait"); w.className = "wait" + (s.paused ? " paused" : ""); w.textContent = s.paused ? "Online ordering is paused right now. Please call 608-426-6743." : "Current wait: about " + s.waitMin + " minutes"; }

  /* ---------- cart ---------- */
  var CK = "ev_cart_v1", cart = [], mode = "cart";
  try { cart = JSON.parse(localStorage.getItem(CK)) || []; } catch (e) { cart = []; }
  function saveCart() { try { localStorage.setItem(CK, JSON.stringify(cart)); } catch (e) {} $("#cartN").textContent = cart.reduce(function (a, l) { return a + l.qty; }, 0); }
  function szName(id) { return (EV.sizes.filter(function (x) { return x.id === id; })[0] || {}).name; }
  function lineDesc(l) { return [szName(l.size), l.ice, (l.addons || []).map(function (a) { return EV.addons.filter(function (x) { return x.id === a; })[0].name.toLowerCase(); }).join(", ")].filter(Boolean).join(", ") + (l.note ? ". Note: " + l.note : ""); }
  function cartTotal() { return cart.reduce(function (a, l) { return a + EVS.price(l) * l.qty; }, 0); }
  function renderCart() {
    saveCart(); var L = $("#lines"), F = $("#cartFoot"), s = EVS.settings(); L.innerHTML = ""; F.innerHTML = "";
    if (mode === "done") return;
    if (!cart.length) { L.innerHTML = '<p style="padding:30px 0;color:var(--mute)">Your order is empty. Pick a drink from the menu to start.</p>'; F.innerHTML = '<a class="btn pri" href="#menu" id="goMenu">Browse the menu</a>'; $("#goMenu").addEventListener("click", function () { closeSheet(); }); return; }
    if (mode === "cart") cart.forEach(function (l, i) {
      var d = drink(l.id), el = document.createElement("div"); el.className = "line"; el.innerHTML = (d.look === "photo" ? '<img src="' + d.img + '" alt="">' : '<canvas></canvas>') + '<div><b>' + esc(l.name) + '</b><small>' + esc(lineDesc(l)) + '</small><div class="qty"><button type="button" aria-label="Fewer">&minus;</button><b>' + l.qty + '</b><button type="button" aria-label="More">+</button></div></div><div style="text-align:right"><b>' + money(EVS.price(l) * l.qty) + '</b><br><button class="rm" type="button">Remove</button></div>';
      var q = $$(".qty button", el); q[0].addEventListener("click", function () { l.qty--; if (l.qty < 1) cart.splice(i, 1); renderCart(); }); q[1].addEventListener("click", function () { l.qty++; renderCart(); }); $(".rm", el).addEventListener("click", function () { cart.splice(i, 1); renderCart(); }); L.appendChild(el); var c2 = $("canvas", el); if (c2) EVCup.still(c2, d);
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
      var res = EVS.place({ name: n, phone: ph, note: $("#cm").value.trim() }, cart.map(function (l) { return { id: l.id, name: l.name, size: l.size, ice: l.ice, addons: l.addons, note: l.note, qty: l.qty }; }), when);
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

  /* ---------- customizer ---------- */
  function openCz(d) {
    var cz = $("#cz"), cc = cat(d.cat), st = { size: "s", ice: EV.ice[0], addons: [], qty: 1 }; cz.style.setProperty("--a", cc.a); cz.style.setProperty("--b", cc.b);
    var pic = $("#czPic"); pic.innerHTML = d.look === "photo" ? '<img src="' + d.img + '" alt="' + esc(d.name) + '">' : '<canvas></canvas>';
    var f = $("#czForm"); f.innerHTML = '<div><h3>' + esc(d.name) + '</h3><p style="color:var(--mute)">' + esc(d.flavors) + '</p></div><fieldset class="fld"><legend>Size</legend><div class="opts">' + EV.sizes.map(function (z, i) { return '<label><input type="radio" name="sz" value="' + z.id + '"' + (i ? "" : " checked") + '><span>' + z.name + (z.add ? " +" + money(z.add) : "") + '</span></label>'; }).join("") + '</div></fieldset><fieldset class="fld"><legend>Ice</legend><div class="opts">' + EV.ice.map(function (z, i) { return '<label><input type="radio" name="ic" value="' + z + '"' + (i ? "" : " checked") + '><span>' + z + '</span></label>'; }).join("") + '</div></fieldset><fieldset class="fld"><legend>Add-ons</legend><div class="opts">' + EV.addons.filter(function (a) { return !(a.id === "boba" && d.boba); }).map(function (a) { return '<label><input type="checkbox" name="ad" value="' + a.id + '"><span>' + a.name + ' +' + money(a.price) + '</span></label>'; }).join("") + '</div></fieldset><div class="fld"><label class="l" for="sn">Special instructions</label><textarea id="sn" maxlength="140"></textarea></div><div class="tot"><div class="qty"><button type="button" id="qm" aria-label="Fewer">&minus;</button><b id="qv">1</b><button type="button" id="qp" aria-label="More">+</button></div><span class="price" id="tv"></span></div><button class="btn pri addbtn" type="submit">Add to order</button><p style="font-size:12px;color:var(--mute)">Sizes and add-ons are sample options until the owner confirms them.</p>';
    function line() { return { id: d.id, name: d.name, size: st.size, ice: st.ice, addons: st.addons, note: $("#sn").value.trim(), qty: st.qty }; }
    function upd() { st.size = $("input[name=sz]:checked", f).value; st.ice = $("input[name=ic]:checked", f).value; st.addons = $$("input[name=ad]:checked", f).map(function (x) { return x.value; }); $("#qv").textContent = st.qty; $("#tv").textContent = money(EVS.price(line()) * st.qty); }
    f.addEventListener("change", upd); $("#qm").onclick = function () { st.qty = Math.max(1, st.qty - 1); upd(); }; $("#qp").onclick = function () { st.qty = Math.min(20, st.qty + 1); upd(); }; upd();
    f.onsubmit = function (e) {
      e.preventDefault(); if (EVS.settings().soldOut[d.id]) { toast(d.name + " just sold out."); return; } var l = line(), key = JSON.stringify([l.id, l.size, l.ice, l.addons, l.note]), ex = cart.filter(function (x) { return x.key === key; })[0];
      if (ex) ex.qty += l.qty; else { l.key = key; cart.push(l); } saveCart(); var b = $(".addbtn", f); b.classList.add("pop"); var cb = $("#cartBtn"); cb.classList.remove("bump"); void cb.offsetWidth; cb.classList.add("bump");
      setTimeout(function () { closeSheet(); toast("Added " + d.name + " to your order"); }, 380);
    };
    openSheet(cz); if (d.look !== "photo") requestAnimationFrame(function () { EVCup.still($("canvas", pic), d); });
  }

  /* ---------- tracker ---------- */
  var trkId = null, tt;
  function openTrk(id) { trkId = id || EVS.last(); renderTrk(); openSheet($("#trk")); clearInterval(tt); tt = setInterval(function () { if (openEl === $("#trk")) renderTrk(); }, 15000); }
  function renderTrk() {
    var b = $("#trkBody"), o = trkId && EVS.get(trkId);
    if (!o) { b.innerHTML = '<h3 style="font-size:30px;margin-bottom:10px">Track your order</h3><p style="color:var(--mute);margin-bottom:14px">Enter your order number, like EV-101. Orders from this demo only show up in the same browser.</p><form id="tf" style="display:flex;gap:8px"><input id="tn" type="text" placeholder="EV-101" aria-label="Order number"><button class="btn pri" type="submit">Find</button></form><p class="err" id="te"></p>'; $("#tf").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#tn").value.trim().toUpperCase(); if (EVS.get(v)) { trkId = v; renderTrk(); } else $("#te").textContent = "No demo order with that number in this browser."; }); return; }
    var order = EVS.STATUS, idx = order.indexOf(o.status), canc = o.status === "cancelled", mins = o.eta ? Math.max(0, Math.ceil((o.eta - Date.now()) / 60000)) : null, s = EVS.settings();
    var eta = canc ? "" : o.status === "received" ? "Waiting for the shop to accept. Current wait is about " + s.waitMin + " minutes." : (o.status === "ready" || o.status === "completed") ? "" : "Estimated pickup " + new Date(o.eta).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (mins ? " (about " + mins + " min)" : " (any minute now)");
    var sms = { received: "We got your order " + o.id + ".", accepted: "Order " + o.id + " is accepted. Pickup in about " + o.prep + " min.", preparing: "Order " + o.id + " is being made now.", ready: "Order " + o.id + " is ready for pickup!", completed: "Thanks for stopping in!", cancelled: "Sorry, the shop could not take order " + o.id + "." }[o.status];
    b.innerHTML = '<h3 style="font-size:32px">Order ' + o.id + '</h3><p style="color:var(--mute)">For ' + esc(o.name) + '. Pickup: ' + esc(o.when) + '. ' + money(o.total) + ', pay at pickup.</p>' +
      (canc ? '<div class="readybox" style="background:#ff5a7a;color:#fff">The shop could not take this order. Please call 608-426-6743.</div>' : '<div class="stepsrow">' + order.map(function (k, i) { return '<div class="' + (i < idx || o.status === "completed" ? "d" : i === idx ? "n" : "") + '"><i></i>' + EVS.LABEL[k] + '</div>'; }).join("") + '</div>') +
      (o.status === "ready" ? '<div class="readybox">Ready for pickup. Show order ' + o.id + ' at the counter.</div>' : '') + (eta ? '<p style="font-weight:700;font-size:19px;margin:8px 0">' + eta + '</p>' : '') +
      '<ul style="margin:12px 0 14px 18px;color:var(--mute)">' + o.items.map(function (i) { return '<li>' + i.qty + ' x ' + esc(i.name) + (i.note ? ' (' + esc(i.note) + ')' : '') + '</li>'; }).join("") + '</ul><div class="sms">Demo only: a text to ***-***-' + esc(o.phone.slice(-4)) + ' would say "' + esc(sms) + '". Nothing is really sent.</div>';
  }
  $("#trackBtn").addEventListener("click", function () { openTrk(); });
  var prevStatus = {};
  EVS.on(function () { renderWait(); renderGrid_keep(); if (openEl === $("#trk")) renderTrk(); if (openEl === $("#cart") && mode === "cart") renderCart(); EVS.orders().forEach(function (o) { if (prevStatus[o.id] && prevStatus[o.id] !== o.status && o.id === EVS.last()) toast(o.id + ": " + EVS.LABEL[o.status]); prevStatus[o.id] = o.status; }); });
  EVS.orders().forEach(function (o) { prevStatus[o.id] = o.status; });
  var soldSig = ""; function renderGrid_keep() { var s = JSON.stringify(EVS.settings().soldOut); if (s !== soldSig) { soldSig = s; renderGrid(); } }

  /* deep link: #track=EV-101 */
  renderCats(); setTheme(cats[0], true); soldSig = JSON.stringify(EVS.settings().soldOut); renderGrid(); renderWait(); saveCart();
  if (/track=/.test(location.hash)) openTrk(location.hash.split("=")[1]);
})();
