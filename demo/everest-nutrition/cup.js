/* Canvas cup renderer. One drink is built from separate flying pieces (ice, fruit, boba, lid, straw),
   the same piece-by-piece idea as the construction demo. Used by the hero film and by every concept menu image.
   Units: x and y are in cup heights, x=0 is the cup center, y=0 is the cup base, y goes up. */
(function () {
  var RT = .30, RB = .215, RY = .062, FILL = .84;
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rw(y) { return RB + (RT - RB) * y; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h; }
  var cache = {};

  function build(d) {
    if (cache[d.id]) return cache[d.id];
    var r = rng(hash(d.id)), P = [], i;
    for (i = 0; i < 7; i++) { var y = .46 + r() * .34; P.push({ k: "ice", x: (r() - .5) * 1.7 * (rw(y) - .07), y: y, ry: .07 + i * .035, s: .085 + r() * .03, rot: r() * 1.2 - .6, t0: i * .075, dur: .4, sx: (r() - .5) * .5, sy: 1.5 + r() * .5, spin: (r() - .5) * 6 }); }
    var fr = d.fruit || [], n = 0;
    fr.forEach(function (f) { for (var j = 0; j < 2; j++) { var side = (n++ % 2) ? 1 : -1, y2 = .22 + r() * .5; P.push({ k: f, x: side * (rw(y2) - .075), y: y2, s: .075 + r() * .02, rot: r() * 6, t0: n * .08, dur: .4, sx: side * (1.1 + r() * .4), sy: .9 + r() * .6, spin: (r() - .5) * 9, ph: "fruit" }); } });
    if (fr[0]) P.push({ k: "garnish", x: .16, y: 1.02, s: .1, rot: .4, t0: .55, dur: .4, sx: 1.2, sy: 1.5, spin: 5, ph: "fruit", f: fr[0] });
    if (d.boba) for (i = 0; i < 16; i++) { P.push({ k: "boba", x: ((i % 6) - 2.5) * .058 + (r() - .5) * .02, y: .045 + Math.floor(i / 6) * .052, s: .03, rot: 0, t0: i * .028, dur: .35, sx: (r() - .5) * .3, sy: 1.6 + r() * .4, spin: 0, ph: "boba" }); }
    return (cache[d.id] = P);
  }

  function shape(c, k, s, col) {
    c.lineWidth = Math.max(1, s * .08);
    function circ(f, st) { c.beginPath(); c.arc(0, 0, s, 0, 7); c.fillStyle = f; c.fill(); if (st) { c.strokeStyle = st; c.stroke(); } }
    function segs(n, st) { c.strokeStyle = st; for (var i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i / n * 6.283) * s * .9, Math.sin(i / n * 6.283) * s * .9); c.stroke(); } }
    if (k === "ice") { c.beginPath(); c.roundRect(-s, -s, s * 2, s * 2, s * .28); c.fillStyle = "rgba(255,255,255,.26)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.7)"; c.stroke(); c.beginPath(); c.moveTo(-s * .6, -s * .5); c.lineTo(-s * .1, -s * .6); c.strokeStyle = "rgba(255,255,255,.9)"; c.stroke(); }
    else if (k === "boba") { c.beginPath(); c.arc(0, 0, s, 0, 7); c.fillStyle = "#1a0f12"; c.fill(); c.beginPath(); c.arc(-s * .3, -s * .3, s * .28, 0, 7); c.fillStyle = "rgba(255,255,255,.45)"; c.fill(); }
    else if (k === "orange") { circ("#ff9a1f", "#ffd08a"); circ("#ffb347"); segs(8, "rgba(255,240,200,.85)"); }
    else if (k === "lime") { circ("#4fcf2a", "#d8ff9a"); segs(8, "rgba(230,255,190,.85)"); }
    else if (k === "kiwi") { circ("#7ad13a", "#3a7a1a"); c.beginPath(); c.arc(0, 0, s * .35, 0, 7); c.fillStyle = "#e9ffc4"; c.fill(); for (var i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i) * s * .6, Math.sin(i) * s * .6, s * .06, 0, 7); c.fillStyle = "#111"; c.fill(); } }
    else if (k === "strawberry" || k === "cherry") { var cc = k === "cherry" ? "#b3122f" : "#e61e3c"; c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.3, s * .1, -s * .8, -s, 0, -s * .7); c.bezierCurveTo(s * .8, -s, s * 1.3, s * .1, 0, s); c.fillStyle = cc; c.fill(); c.fillStyle = "#3fae2a"; c.fillRect(-s * .35, -s * .9, s * .7, s * .22); if (k === "strawberry") { c.fillStyle = "#ffe08a"; for (var j = 0; j < 5; j++) { c.fillRect(-s * .5 + (j % 3) * s * .45, -s * .1 + Math.floor(j / 3) * s * .5, 2, 2); } } }
    else if (k === "raspberry" || k === "blackberry") { var rc = k === "blackberry" ? "#2a0f3a" : "#e63c7a"; for (var q = 0; q < 7; q++) { c.beginPath(); c.arc(Math.cos(q) * s * .5, Math.sin(q) * s * .5, s * .45, 0, 7); c.fillStyle = rc; c.fill(); c.strokeStyle = "rgba(255,255,255,.25)"; c.stroke(); } }
    else if (k === "pineapple" || k === "mango") { c.beginPath(); c.moveTo(-s, s * .6); c.lineTo(s, s * .6); c.lineTo(0, -s); c.closePath(); c.fillStyle = k === "mango" ? "#ffb000" : "#ffe03a"; c.fill(); c.strokeStyle = "rgba(255,255,255,.5)"; c.stroke(); }
    else if (k === "watermelon") { c.beginPath(); c.moveTo(-s, -s * .4); c.lineTo(s, -s * .4); c.arc(0, -s * .4, s, 0, 3.14); c.closePath(); c.fillStyle = "#ff4f6a"; c.fill(); c.strokeStyle = "#3fae2a"; c.lineWidth = s * .16; c.stroke(); }
    else if (k === "banana") { circ("#fff0b0", "#e6c35a"); circ("#ffe9a0"); }
    else if (k === "grape") { circ("#7a2cff", "#c9a0ff"); }
    else { circ(col || "#fff"); }
  }

  /* p: {cup, ice, pour, fruit, boba, lid, straw, sweep, bob} each 0..1 */
  function render(c, cx, base, ch, d, p, o) {
    o = o || {};
    var col = d.c, K = ch, X = function (x) { return cx + x * K; }, Y = function (y) { return base - y * K; };
    var lvl = FILL * (1 - Math.pow(1 - cl(p.pour), 2)), ent = 1 - Math.pow(1 - cl(p.cup), 3);
    c.save(); c.translate(0, -(1 - ent) * K * 1.2 + (p.bob || 0) * K * .015);
    c.globalAlpha = ent;
    /* floor shadow */
    var g = c.createRadialGradient(cx, base + 6, 2, cx, base + 6, K * .42); g.addColorStop(0, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.save(); c.translate(0, (1 - ent) * K * 1.2); c.scale(1, .22); c.translate(0, base * (1 / .22 - 1)); c.beginPath(); c.arc(cx, base + 6, K * .42, 0, 7); c.fill(); c.restore();
    /* glow */
    if (o.glow) { var gg = c.createRadialGradient(cx, Y(.5), K * .1, cx, Y(.5), K * .9); gg.addColorStop(0, col[0] + "66"); gg.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gg; c.fillRect(cx - K, Y(1.3), K * 2, K * 1.8); }
    /* body path */
    function body() { c.beginPath(); c.moveTo(X(-RT), Y(1)); c.lineTo(X(-RB), Y(0)); c.ellipse(X(0), Y(0), RB * K, RY * .8 * K, 0, Math.PI, 0, true); c.lineTo(X(RT), Y(1)); c.closePath(); }
    /* back rim and glass */
    body(); c.fillStyle = "rgba(255,255,255,.07)"; c.fill();
    c.save(); body(); c.clip();
    if (lvl > 0.001) {
      var top = Y(lvl), n = col.length;
      for (var i = n - 1; i >= 0; i--) { var y0 = Y(lvl * (i / n)), y1 = Y(lvl * ((i + 1) / n)); var lg = c.createLinearGradient(0, y1, 0, y0); lg.addColorStop(0, col[i]); lg.addColorStop(1, col[Math.min(n - 1, i + 1)] || col[i]); c.fillStyle = lg; c.fillRect(cx - K, y1 - 1, K * 2, y0 - y1 + 2); }
      var sh = c.createLinearGradient(X(-RT), 0, X(RT), 0); sh.addColorStop(0, "rgba(255,255,255,.28)"); sh.addColorStop(.25, "rgba(255,255,255,0)"); sh.addColorStop(.8, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.25)"); c.fillStyle = sh; c.fillRect(cx - K, top, K * 2, base - top);
      c.beginPath(); c.ellipse(cx, top, rw(lvl) * K, RY * K * .8, 0, 0, 7); c.fillStyle = col[0]; c.fill(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.stroke();
      if (d.cream) { c.beginPath(); var sw = 0; c.moveTo(X(-.12), Y(lvl)); c.bezierCurveTo(X(.2), Y(lvl * .8), X(-.25), Y(lvl * .55), X(.08), Y(lvl * .3)); c.lineWidth = K * .045; c.strokeStyle = "rgba(255,245,250,.72)"; c.lineCap = "round"; c.stroke(); }
    }
    c.restore();
    /* pieces */
    var P = build(d), ph = { ice: cl(p.ice), fruit: cl(p.fruit), boba: cl(p.boba) };
    P.forEach(function (q) {
      var pp = ph[q.ph || (q.k === "ice" ? "ice" : "x")] || 0, u = cl((pp - q.t0) / q.dur); if (u <= 0) return;
      var e = 1 - Math.pow(1 - u, 3);
      for (var gi = 3; gi >= 0; gi--) {
        var uu = u - gi * .05; if (gi && (uu <= 0 || u >= 1)) continue; var ee = 1 - Math.pow(1 - Math.max(uu, 0), 3);
        var fy = q.k === "ice" ? q.ry + (q.y - q.ry) * (1 - Math.pow(1 - cl(p.pour * 1.2), 2)) : q.y; var x = q.x + q.sx * (1 - ee), y = fy + q.sy * (1 - ee) + Math.sin(Math.PI * ee) * .12;
        var bob = u >= 1 && q.k === "ice" ? Math.sin((p.bob || 0) * 6.28 + q.x * 9) * .006 : 0;
        c.save(); c.globalAlpha = (gi ? .16 / gi : 1) * ent; c.translate(X(x), Y(y + bob)); c.rotate(q.rot + q.spin * (1 - ee)); shape(c, q.k === "garnish" ? (q.f || "orange") : q.k, q.s * K, col[0]); c.restore();
      }
    });
    /* pour stream */
    if (p.pour > 0 && p.pour < 1) { c.beginPath(); c.moveTo(cx - K * .03, Y(1.9)); c.lineTo(cx + K * .03, Y(1.9)); c.lineTo(cx + K * .022, Y(lvl)); c.lineTo(cx - K * .022, Y(lvl)); c.fillStyle = col[0]; c.globalAlpha = .9 * ent; c.fill(); c.globalAlpha = ent; }
    /* glass edge and front rim */
    body(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.ellipse(X(0), Y(1), RT * K, RY * K, 0, 0, 7); c.strokeStyle = "rgba(255,255,255,.7)"; c.stroke();
    /* whipped top (no lid) */
    if (d.top === "whip" && p.lid >= 1 && o.whip !== false) { c.beginPath(); c.ellipse(cx, Y(1.0), RT * K * .9, RY * K * 1.1, 0, 0, 7); c.fillStyle = "rgba(255,250,245,.92)"; c.fill(); c.beginPath(); c.ellipse(cx, Y(1.075), RT * K * .55, RT * K * .32, 0, Math.PI, 0); c.fillStyle = "#fff"; c.fill(); }
    /* condensation */
    var r = rng(hash(d.id) + 3); c.fillStyle = "rgba(255,255,255,.5)"; for (var di = 0; di < 22; di++) { var yy = .06 + r() * .85, side = r() * 2 - 1; c.beginPath(); c.ellipse(X(side * (rw(yy) - .02)), Y(yy), K * .006, K * .01, 0, 0, 7); c.fill(); }
    /* lid */
    var lu = 1 - Math.pow(1 - cl(p.lid), 3);
    if (lu > 0) { c.save(); c.globalAlpha = ent * cl(p.lid * 3); c.translate(0, -(1 - lu) * K * 1.1); var lx = X(0), ly = Y(1.0);
      c.beginPath(); c.ellipse(lx, ly, (RT + .018) * K, (RY + .008) * K, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.22)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.ellipse(lx, ly, RT * K * .9, K * .24, 0, Math.PI, 0); c.fillStyle = "rgba(255,255,255,.1)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.6)"; c.stroke();
      c.beginPath(); c.ellipse(lx - K * .09, ly - K * .12, K * .05, K * .08, -.5, 0, 7); c.fillStyle = "rgba(255,255,255,.35)"; c.fill(); c.restore(); }
    /* straw */
    var su = 1 - Math.pow(1 - cl(p.straw), 3);
    if (su > 0) { c.save(); c.globalAlpha = ent; c.translate(0, -(1 - su) * K * 1.4); c.lineCap = "round"; c.beginPath(); c.moveTo(X(.03), Y(.25)); c.lineTo(X(.1), Y(1.22)); c.lineWidth = K * .045; c.strokeStyle = o.straw || "#ff2e93"; c.stroke(); c.lineWidth = K * .012; c.strokeStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.moveTo(X(.045), Y(.3)); c.lineTo(X(.105), Y(1.18)); c.stroke(); c.restore(); }
    /* sweep highlight (product rotation) */
    if (p.sweep > 0 && p.sweep < 1) { c.save(); body(); c.clip(); var sx = X(-RT - .2 + p.sweep * (RT * 2 + .4)); var sg = c.createLinearGradient(sx - K * .1, 0, sx + K * .1, 0); sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(.5, "rgba(255,255,255,.55)"); sg.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = sg; c.fillRect(sx - K * .1, Y(1.4), K * .2, K * 1.5); c.restore(); }
    c.restore();
  }

  /* static render into a canvas (menu cards, cart, customizer) */
  function still(cv, d, opt) {
    var w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr; var c = cv.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, w, h);
    var ch = Math.min(h * .72, w * 1.05);
    render(c, w / 2, h * .9, ch, d, { cup: 1, ice: 1, pour: 1, fruit: 1, boba: 1, lid: 1, straw: 1, sweep: 0, bob: .25 }, { glow: true, straw: opt && opt.straw });
  }
  window.EVCup = { render: render, still: still, shape: shape, build: build };
})();
