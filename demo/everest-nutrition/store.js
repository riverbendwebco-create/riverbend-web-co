/* SIMULATED order backend for the private demo.
   Orders live in this browser's localStorage and sync between the customer page and the staff page
   (same browser) with BroadcastChannel. NOTHING is sent anywhere. No texts, no emails, no payments,
   and nothing reaches the real store. Production would use Supabase or Firebase (see NOTES.md). */
(function () {
  var KO = "ev_demo_orders_v1", KS = "ev_demo_settings_v1", KL = "ev_demo_last_v1";
  var bc = null; try { bc = new BroadcastChannel("ev_demo_sync"); } catch (e) {}
  var subs = [];
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ping() { subs.forEach(function (f) { try { f(); } catch (e) {} }); }
  function emit() { ping(); if (bc) try { bc.postMessage(1); } catch (e) {} }
  if (bc) bc.onmessage = ping;
  window.addEventListener("storage", function (e) { if (e.key === KO || e.key === KS) ping(); });

  var S = window.EVS = {
    STATUS: ["received", "accepted", "preparing", "ready", "completed"],
    LABEL: { received: "Order received", accepted: "Accepted", preparing: "Preparing", ready: "Ready for pickup", completed: "Completed", cancelled: "Cancelled" },
    on: function (f) { subs.push(f); },
    orders: function () { return read(KO, []); },
    get: function (id) { return S.orders().filter(function (o) { return o.id === id; })[0] || null; },
    settings: function () { var s = read(KS, {}); return { paused: !!s.paused, waitMin: s.waitMin || 15, soldOut: s.soldOut || {} }; },
    setSettings: function (p) { var s = S.settings(); for (var k in p) s[k] = p[k]; write(KS, s); emit(); },
    toggleSoldOut: function (id) { var s = S.settings(); if (s.soldOut[id]) delete s.soldOut[id]; else s.soldOut[id] = 1; write(KS, s); emit(); },
    last: function () { return read(KL, null); },
    setLast: function (id) { write(KL, id); },
    /* the server would re-price and validate; this does it against the menu file */
    price: function (line) {
      var d = EV.drinks.filter(function (x) { return x.id === line.id; })[0]; if (!d) return 0;
      var sz = EV.sizes.filter(function (x) { return x.id === line.size; })[0] || EV.sizes[0];
      var add = (line.addons || []).reduce(function (a, id) { var ao = EV.addons.filter(function (x) { return x.id === id; })[0]; return a + (ao ? ao.price : 0); }, 0);
      var sh = (line.shots || []).slice(0, 2).reduce(function (a, id) { var o = EV.shots.filter(function (x) { return x.id === id; })[0]; return a + (o ? o.price : 0); }, 0);
      return Math.round((d.price + sz.add + add + sh) * 100) / 100;
    },
    place: function (cust, lines, when) {
      var s = S.settings(); if (s.paused) return { error: "Online ordering is paused right now." };
      if (!lines.length) return { error: "Your cart is empty." };
      var all = S.orders();
      /* duplicate guard: same name+phone+items within 60 seconds */
      var sig = cust.phone + "|" + JSON.stringify(lines);
      var dup = all.filter(function (o) { return o.sig === sig && Date.now() - o.at < 60000; })[0];
      if (dup) return { order: dup };
      for (var i = 0; i < lines.length; i++) { if (s.soldOut[lines[i].id]) return { error: lines[i].name + " just sold out." }; }
      var n = (read("ev_demo_seq_v1", 100) || 100) + 1; write("ev_demo_seq_v1", n);
      var total = 0; var items = lines.map(function (l) { var p = S.price(l); total += p * l.qty; return { id: l.id, name: l.name, size: l.size, ice: l.ice, shots: (l.shots || []).slice(0, 2), addons: l.addons || [], note: l.note || "", qty: l.qty, each: p }; });
      var o = { id: "EV-" + n, sig: sig, demo: true, name: cust.name, phone: cust.phone, items: items, total: Math.round(total * 100) / 100, note: cust.note || "", when: when, pay: "Pay at pickup", status: "received", at: Date.now(), eta: null, prep: null, log: [{ s: "received", t: Date.now() }] };
      all.unshift(o); write(KO, all); S.setLast(o.id); emit(); return { order: o };
    },
    update: function (id, patch) {
      var all = S.orders(); var o = all.filter(function (x) { return x.id === id; })[0]; if (!o) return;
      for (var k in patch) o[k] = patch[k];
      if (patch.status) o.log.push({ s: patch.status, t: Date.now() });
      write(KO, all); emit();
    },
    accept: function (id, mins) { S.update(id, { status: "accepted", prep: mins, eta: Date.now() + mins * 60000 }); },
    clear: function () { write(KO, []); emit(); }
  };
})();
