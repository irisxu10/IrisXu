/* Night Campsite (2026) — core: noise, the fire's strength, the field,
 * the landscape layers, the fire itself and how keepsakes take its light.
 * No images: everything here is drawn with Canvas 2D.
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------- noise
  function hash1(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function hash2(i, j) { var x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }
  function sm(f) { return f * f * (3 - 2 * f); }
  function noise1(x) { var i = Math.floor(x), f = x - i; return hash1(i) + (hash1(i + 1) - hash1(i)) * sm(f); }
  function noise2(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    var a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  // Four octaves with falloff 0.5, like p5's noise(), which the 2025 sketch used.
  function fbm1(x) { var s = 0, a = 0.5, f = 1; for (var o = 0; o < 4; o++) { s += a * noise1(x * f + o * 17.3); a *= 0.5; f *= 2; } return s; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ------------------------------------------------------- fire strength
  // The 2025 rule, unchanged: a slow breath, a quick flutter and a rare
  // flare from slower noise crossing a threshold. The original advanced
  // fireTime by 0.018 each frame (about 1.08 per second at 60 fps); here
  // it is tied to the clock, so the rhythm no longer depends on frame rate.
  // p5's noise() in one dimension (four octaves, falloff 0.5, cosine
  // interpolation over a table of 4096 random values, filled once per visit
  // as p5 does), so the flare threshold of 0.85 means what it meant in 2025.
  var PERLIN = null;
  function p5noise(x) {
    if (!PERLIN) { PERLIN = new Float32Array(4096); for (var i = 0; i < 4096; i++) PERLIN[i] = Math.random(); }
    if (x < 0) x = -x;
    var xi = Math.floor(x), xf = x - xi, r = 0, amp = 0.5;
    for (var o = 0; o < 4; o++) {
      var cf = 0.5 * (1 - Math.cos(xf * Math.PI)), a = PERLIN[xi & 4095];
      r += (a + cf * (PERLIN[(xi + 1) & 4095] - a)) * amp;
      amp *= 0.5; xi <<= 1; xf *= 2;
      if (xf >= 1) { xi++; xf--; }
    }
    return r;
  }
  function fireIntensity(seconds) {
    var t = seconds * 1.08;
    var mainPulse = Math.sin(t * 0.3) * 0.12;
    var microFlutter = p5noise(t * 2) * 0.08;
    var burst = p5noise(t * 0.15) > 0.85 ? 0.15 : 0;
    return 0.85 + mainPulse + microFlutter + burst;
  }

  // ------------------------------------------------------------ geometry
  // The ground is a plane seen at an angle. Distances on it are measured as
  // a fraction of the clearing (Rx across, Ry in depth), not in pixels, so
  // the light reaches the same place on a phone and on a wide screen.
  function Geometry(W, H) {
    var g = {};
    g.W = W; g.H = H;
    g.hy = Math.round(H * (W / H > 1.15 ? 0.5 : 0.4));
    g.gh = H - g.hy;
    g.fx = W / 2;
    g.fy = g.hy + g.gh * 0.38;
    g.portrait = W / H < 0.9;
    if (g.portrait) {
      // a phone held upright: a wider, flatter clearing that fills the width
      g.Rx = W * 0.64; g.Ry = Math.min(g.gh * 0.6, g.Rx * 0.56);
      g.fireW = clamp(g.Rx * 0.25, 50, 132);
      g.base = clamp(W * 0.145, 46, 94);
    } else {
      g.Ry = g.gh * 0.6;
      g.Rx = Math.min(W * 0.46, g.Ry * 2.7);
      g.fireW = clamp(g.Rx * 0.2, 50, 132);
      g.base = clamp(Math.min(W, H * 1.7) * 0.074, 46, 94);
    }
    g.depth = function (y) { return 0.62 + 0.55 * clamp((y - g.hy) / g.gh, 0, 1); };
    g.dn = function (x, y) { var u = (x - g.fx) / g.Rx, v = (y - g.fy) / g.Ry; return Math.sqrt(u * u + v * v); };
    g.reach = function (strength) { return 0.72 + 0.34 * strength; };
    // light at a point: full inside 14% of the reach, none at its edge
    g.falloff = function (r) { if (r <= 0.14) return 1; var f = 1 - smooth(0.14, 1, r); return Math.pow(f, 1.25); };
    g.light = function (x, y, strength) { return g.falloff(g.dn(x, y) / g.reach(strength)) * Math.min(1, strength); };
    g.toNorm = function (x, y) { return { u: (x - g.fx) / g.Rx, v: (y - g.fy) / g.Ry }; };
    g.fromNorm = function (u, v) { return { x: g.fx + u * g.Rx, y: g.fy + v * g.Ry }; };
    return g;
  }

  // ------------------------------------------------------------- layers
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  function pine(c, x, base, h, w, col, rnd) {
    c.fillStyle = col;
    var tiers = 4 + Math.floor(rnd() * 3);
    c.beginPath();
    var lean = (rnd() - 0.5) * w * 0.12;
    for (var i = 0; i < tiers; i++) {
      var p0 = i / tiers, p1 = (i + 1.35) / tiers;
      var yb = base - h * 0.08 - (h * 0.92) * p0 * 0.86;
      var yt = base - h * Math.min(1, p1);
      var hw = w * (1 - p0 * 0.82) * 0.5 * (0.8 + rnd() * 0.4), skew = (rnd() - 0.5) * hw * 0.25;
      c.moveTo(x - hw + skew, yb + (rnd() - 0.5) * h * 0.02);
      c.lineTo(x - hw * 0.55, yb - (yb - yt) * 0.18);
      c.lineTo(x + lean * p1 + (rnd() - 0.5) * w * 0.05, yt);
      c.lineTo(x + hw * 0.6, yb - (yb - yt) * 0.2);
      c.lineTo(x + hw + skew, yb + (rnd() - 0.5) * h * 0.02); c.closePath();
    }
    c.fill();
    c.fillRect(x - w * 0.04, base - h * 0.1, w * 0.08, h * 0.1);
  }

  function ridge(c, W, y0, amp, seed, col, step) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, c.canvas.height);
    for (var x = 0; x <= W + step; x += step) c.lineTo(x, y0 - (fbm1(x / W * 3.2 + seed) - 0.45) * amp * 2);
    c.lineTo(W, c.canvas.height); c.closePath(); c.fill();
  }

  // Draws the landscape (hills, trees, ground) twice with the same seeds:
  // once by moonlight, once by firelight. The fire's field decides how
  // much of the second one shows.
  function buildLandscape(g, dpr, lit) {
    var W = g.W, H = g.H, cv = canvas(W * dpr, H * dpr), c = cv.getContext("2d");
    c.scale(dpr, dpr);
    var rnd = rng(7);
    var P = lit ? {
      far: "#2A1F24", near: "#2B1D18", treeB: "#4A3226", treeF: "#5A3826", mist: "rgba(160,90,50,0.26)",
      g0: "#5E3E24", g1: "#3A2616", blade: ["#B08A45", "#C9A05A", "#8C6C34", "#DDB274"], peb: "#9A7E62", pebHi: "#D4AE84", ash: "#7E6E62"
    } : {
      far: "#1F2446", near: "#181C38", treeB: "#171B38", treeF: "#0A0D1B", mist: "rgba(86,84,128,0.2)",
      g0: "#141B20", g1: "#090C0C", blade: ["#1C2826", "#1A2422", "#202D2B", "#1E2A2E"], peb: "#1A2026", pebHi: "#2E3846", ash: "#15191C"
    };
    ridge(c, W, g.hy - g.gh * 0.12, g.gh * 0.1, 3.1, P.far, 8);
    ridge(c, W, g.hy - g.gh * 0.04, g.gh * 0.07, 9.7, P.near, 8);
    // trees: a back row and a scattered front row along the horizon
    var r1 = rng(11), r2 = rng(23), th = Math.min(g.gh, W * (g.portrait ? 0.72 : 0.42));
    for (var x = -20; x < W + 20; x += 9 + r1() * 20) {
      if (r1() < 0.16) { x += 30 + r1() * 50; continue; }
      var h = th * (0.12 + r1() * 0.16 + 0.06 * fbm1(x / W * 6));
      pine(c, x, g.hy + 1, h, h * 0.4, P.treeB, r1);
    }
    var mist = c.createLinearGradient(0, g.hy - th * 0.16, 0, g.hy + 4);
    mist.addColorStop(0, "rgba(0,0,0,0)"); mist.addColorStop(1, P.mist);
    c.fillStyle = mist; c.fillRect(0, g.hy - th * 0.16, W, th * 0.16 + 4);
    for (var x2 = -30; x2 < W + 30; x2 += 26 + r2() * 70) {
      var side = Math.abs(x2 - g.fx) / (W / 2);
      if (side < 0.42 && r2() < 0.85) continue;
      var h2 = th * (0.3 + r2() * 0.22 + side * 0.22);
      pine(c, x2, g.hy + g.gh * (0.01 + r2() * 0.05), h2, h2 * 0.42, P.treeF, r2);
    }
    // ground
    var gr = c.createLinearGradient(0, g.hy, 0, H);
    gr.addColorStop(0, P.g0); gr.addColorStop(1, P.g1);
    c.fillStyle = gr; c.fillRect(0, g.hy, W, g.gh);
    if (!lit) {
      // moonlight lying across the far ground, from the moon's side
      c.save(); c.translate(W * 0.72, g.hy + g.gh * 0.3); c.scale(1, 0.22);
      var ml = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.5);
      ml.addColorStop(0, "rgba(120,140,190,0.13)"); ml.addColorStop(1, "rgba(120,140,190,0)");
      c.fillStyle = ml; c.beginPath(); c.arc(0, 0, W * 0.5, 0, Math.PI * 2); c.fill(); c.restore();
    }
    // ash and bare earth around the fire
    c.save(); c.translate(g.fx, g.fy); c.scale(1, 0.4);
    var ag = c.createRadialGradient(0, 0, 0, 0, 0, g.fireW * 1.3);
    ag.addColorStop(0, P.ash); ag.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = ag; c.beginPath(); c.arc(0, 0, g.fireW * 1.3, 0, Math.PI * 2); c.fill(); c.restore();
    // grass, pebbles, twigs: same positions in both layers
    var r3 = rng(41), n = Math.round(W * g.gh / 760 * (g.density || 1));
    for (var i = 0; i < n; i++) {
      var gx = r3() * W, gy = g.hy + 3 + Math.pow(r3(), 0.75) * g.gh, d = g.depth(gy);
      if (g.dn(gx, gy) < 0.17) continue;
      var bh = (3 + r3() * 8) * d * d, col = P.blade[Math.floor(r3() * 4)], nb = 2 + Math.floor(r3() * 3), lean = (r3() - 0.5) * 0.9;
      c.strokeStyle = col; c.lineWidth = Math.max(0.7, 0.9 * d); c.beginPath();
      for (var b = 0; b < nb; b++) { var bx = gx + (b - nb / 2) * 1.6 * d, bl = bh * (0.6 + r3() * 0.5), ln = lean + (r3() - 0.5) * 0.7; c.moveTo(bx, gy); c.quadraticCurveTo(bx + ln * bl * 0.3, gy - bl * 0.6, bx + ln * bl * 0.8, gy - bl); }
      c.stroke();
    }
    var r4 = rng(59), np = Math.round(W * g.gh / 5200);
    for (var k = 0; k < np; k++) {
      var px = r4() * W, py = g.hy + g.gh * (0.08 + r4() * 0.92), dp = g.depth(py), s = (2 + r4() * 5) * dp;
      if (g.dn(px, py) < 0.18) continue;
      c.fillStyle = P.peb; c.beginPath(); c.ellipse(px, py, s, s * 0.55, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.pebHi; c.beginPath(); c.ellipse(px - s * 0.2, py - s * 0.2, s * 0.5, s * 0.22, 0, 0, Math.PI * 2); c.fill();
    }
    var r5 = rng(71);
    for (var t = 0; t < 9; t++) {
      var tx = g.fx + (r5() - 0.5) * g.Rx * 1.5, ty = g.fy + (r5() - 0.3) * g.Ry * 1.1;
      if (g.dn(tx, ty) < 0.22 || ty < g.hy + 8) continue;
      var tl = (10 + r5() * 16) * g.depth(ty), ta = (r5() - 0.5) * 0.8;
      c.strokeStyle = lit ? "#6A4826" : "#141A1C"; c.lineWidth = 1.6 * g.depth(ty); c.beginPath();
      c.moveTo(tx - Math.cos(ta) * tl, ty - Math.sin(ta) * tl * 0.4); c.lineTo(tx + Math.cos(ta) * tl, ty + Math.sin(ta) * tl * 0.4); c.stroke();
    }
    return cv;
  }

  function buildSky(g, dpr) {
    var cv = canvas(g.W * dpr, g.hy * dpr + 4), c = cv.getContext("2d");
    c.scale(dpr, dpr);
    var gr = c.createLinearGradient(0, 0, 0, g.hy);
    gr.addColorStop(0, "rgb(11,18,42)"); gr.addColorStop(0.55, "rgb(36,40,74)"); gr.addColorStop(1, "rgb(78,58,72)");
    c.fillStyle = gr; c.fillRect(0, 0, g.W, g.hy + 2);
    return cv;
  }

  function makeStars(g, count) {
    var r = rng(101), out = [];
    for (var i = 0; i < count; i++) {
      var y = Math.pow(r(), 1.4) * g.hy * 0.92;
      out.push({ x: r() * g.W, y: y, s: 0.5 + r() * r() * 1.4, p: r() * 6.28, f: 0.4 + r() * 1.6, tw: r() < 0.35, a: 0.35 + r() * 0.6 });
    }
    return out;
  }

  // ---------------------------------------------------------------- fire
  function tongue(c, bx, by, w, h, seed, t, sway) {
    var n = 10, L = [], R = [];
    for (var k = 0; k <= n; k++) {
      var p = k / n;
      var hw = (w / 2) * Math.pow(1 - p, 0.75) * (0.8 + 0.4 * noise2(seed * 3.1, t * 3 + p * 2.5));
      var sx = (noise2(seed * 7.3, t * 1.7 - p * 1.6) - 0.5) * sway * Math.pow(p, 1.3);
      L.push([bx + sx - hw, by - p * h]); R.push([bx + sx + hw, by - p * h]);
    }
    c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (var i = 1; i <= n; i++) c.lineTo(L[i][0], L[i][1]);
    for (var j = n; j >= 0; j--) c.lineTo(R[j][0], R[j][1]);
    c.closePath();
  }

  function drawFire(c, g, t, strength, glowScale) {
    var fw = g.fireW, fx = g.fx, fy = g.fy, s = clamp(strength, 0, 1.2);
    // coal bed
    c.save(); c.translate(fx, fy); c.scale(1, 0.38);
    var cg = c.createRadialGradient(0, 0, 0, 0, 0, fw * 0.75);
    cg.addColorStop(0, "rgba(255,150,60," + (0.75 * s) + ")"); cg.addColorStop(0.5, "rgba(200,70,30," + (0.5 * s) + ")"); cg.addColorStop(1, "rgba(80,20,10,0)");
    c.fillStyle = cg; c.beginPath(); c.arc(0, 0, fw * 0.75, 0, Math.PI * 2); c.fill(); c.restore();
    // ring of stones
    for (var i = 0; i < 11; i++) {
      var a = (i / 11) * Math.PI * 2 + 0.2, sx = fx + Math.cos(a) * fw * 0.78, sy = fy + Math.sin(a) * fw * 0.28;
      var front = Math.sin(a) > 0, rs = fw * (0.085 + 0.02 * hash1(i));
      rs *= 1.25;
      c.fillStyle = front ? "#4A3C34" : "#3A2E28";
      c.beginPath(); c.ellipse(sx, sy - rs * 0.2, rs, rs * 0.7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(255,168,104," + (0.5 * s * (front ? 0.55 : 1)) + ")";
      c.beginPath(); c.ellipse(sx - Math.cos(a) * rs * 0.3, sy - rs * 0.5, rs * 0.62, rs * 0.28, 0, 0, Math.PI * 2); c.fill();
    }
    // logs
    var logs = [[-0.5, 0.42], [0.5, -0.42], [0, 0.05]];
    for (var l = 0; l < logs.length; l++) {
      c.save(); c.translate(fx + logs[l][0] * fw * 0.1, fy - fw * 0.06); c.rotate(logs[l][1]);
      var lw = fw * 0.95, lh = fw * 0.13;
      c.fillStyle = "#2C1B12"; c.beginPath(); c.roundRect(-lw / 2, -lh / 2, lw, lh, lh / 2); c.fill();
      c.fillStyle = "rgba(255,120,40," + (0.55 * s) + ")"; c.beginPath(); c.roundRect(-lw * 0.3, -lh / 2, lw * 0.6, lh * 0.35, lh * 0.2); c.fill();
      c.restore();
    }
    // flames: three passes of tongues, each brighter and smaller
    var Hf = fw * 1.55 * (0.55 + 0.45 * s), N = 7, base = fy - fw * 0.08;
    var passes = [
      { k: 1, wk: 1, op: "source-over", c0: "rgba(255,96,34,0.92)", c1: "rgba(214,58,24,0.55)", c2: "rgba(150,30,16,0)" },
      { k: 0.74, wk: 0.66, op: "lighter", c0: "rgba(255,170,64,0.85)", c1: "rgba(255,120,40,0.35)", c2: "rgba(255,90,30,0)" },
      { k: 0.44, wk: 0.42, op: "lighter", c0: "rgba(255,246,206,0.95)", c1: "rgba(255,212,120,0.4)", c2: "rgba(255,170,60,0)" }
    ];
    for (var pI = 0; pI < passes.length; pI++) {
      var P = passes[pI];
      c.globalCompositeOperation = P.op;
      var gr = c.createLinearGradient(0, base, 0, base - Hf * P.k);
      gr.addColorStop(0, P.c0); gr.addColorStop(0.5, P.c1); gr.addColorStop(1, P.c2);
      c.fillStyle = gr;
      for (var q = 0; q < N; q++) {
        var off = (q / (N - 1) - 0.5), centre = 1 - Math.abs(off) * 1.3;
        var h = Hf * P.k * centre * (0.62 + 0.5 * noise2(q * 5.7 + pI, t * 1.5));
        var w = fw * 0.34 * P.wk * (0.75 + 0.35 * centre);
        tongue(c, fx + off * fw * 0.78 * P.wk, base, w, h, q + pI * 10, t, fw * 0.55);
        c.fill();
      }
    }
    // a soft halo of light around the flames
    c.globalCompositeOperation = "lighter";
    var hg = c.createRadialGradient(fx, base - Hf * 0.35, 0, fx, base - Hf * 0.35, fw * 1.7);
    hg.addColorStop(0, "rgba(255,150,70," + (0.26 * s) + ")"); hg.addColorStop(1, "rgba(255,110,40,0)");
    c.fillStyle = hg; c.beginPath(); c.arc(fx, base - Hf * 0.35, fw * 1.7, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = "source-over";
  }

  // ------------------------------------------------------------ particles
  function Particles(max) { this.max = max; this.list = []; this.acc = 0; this.sacc = 0; }
  Particles.prototype.step = function (g, dt, t, strength, rate) {
    var fw = g.fireW;
    this.acc += dt * rate * strength * strength;
    while (this.acc > 1 && this.list.length < this.max) {
      this.acc -= 1;
      this.list.push({ k: 0, x: g.fx + (Math.random() - 0.5) * fw * 0.6, y: g.fy - fw * (0.1 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 12, vy: -(28 + Math.random() * 60) * (fw / 90), life: 0, max: 1.2 + Math.random() * 2.2, s: 0.8 + Math.random() * 1.6, seed: Math.random() * 100 });
    }
    if (this.acc > 1) this.acc = 1;
    this.sacc += dt * 2.6;
    while (this.sacc > 1) {
      this.sacc -= 1;
      if (this.list.length < this.max + 14) this.list.push({ k: 1, x: g.fx + (Math.random() - 0.5) * fw * 0.3, y: g.fy - fw * 1.3, vx: 0, vy: -16 * (fw / 90), life: 0, max: 5 + Math.random() * 3, s: fw * 0.08, seed: Math.random() * 100 });
    }
    for (var i = this.list.length - 1; i >= 0; i--) {
      var p = this.list[i];
      p.life += dt;
      if (p.life > p.max) { this.list.splice(i, 1); continue; }
      var wind = (noise2(p.seed, t * 0.6 + p.life * 0.8) - 0.5) * (p.k ? 26 : 46);
      p.x += (p.vx + wind) * dt; p.y += p.vy * dt;
      if (!p.k) p.vy *= (1 - 0.15 * dt);
    }
  };
  Particles.prototype.draw = function (c, kind) {
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i], a = 1 - p.life / p.max;
      if (p.k !== kind) continue;
      if (kind === 1) {
        var r = p.s * (1 + p.life * 0.9);
        c.fillStyle = "rgba(150,140,150," + (0.07 * a * Math.min(1, p.life * 2)) + ")";
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      } else {
        var hot = a > 0.6 ? "255,230,150" : a > 0.3 ? "255,150,60" : "200,70,30";
        c.fillStyle = "rgba(" + hot + "," + (a * 0.95) + ")";
        c.beginPath(); c.arc(p.x, p.y, p.s * (0.6 + a * 0.6), 0, Math.PI * 2); c.fill();
      }
    }
  };

  // ------------------------------------------------- how keepsakes take light
  // A 2026 design system: each material answers firelight differently.
  //  reveal — how much light it needs before its colour shows (gamma)
  //  rim    — the edge facing the fire: width and strength
  //  wash   — warm colour across the whole surface, from warmth (slow)
  //  lag    — seconds for its warmth to follow the light
  //  glint  — metal only: a small bright highlight
  var MATERIALS = {
    metal:   { reveal: 1.5, rimW: 0.22, rim: 0.75, wash: 0.10, lag: 1.2, glint: 1 },
    paper:   { reveal: 0.8, rimW: 0.5,  rim: 0.55, wash: 0.22, lag: 0.7, glint: 0 },
    fabric:  { reveal: 1.0, rimW: 0.8,  rim: 0.28, wash: 0.30, lag: 3.0, glint: 0 },
    organic: { reveal: 1.0, rimW: 0.45, rim: 0.4,  wash: 0.20, lag: 2.0, glint: 0 },
    stone:   { reveal: 1.25, rimW: 0.35, rim: 0.35, wash: 0.26, lag: 9.0, glint: 0 }
  };

  var spriteCache = {};
  function sprite(item, px, dpr) {
    var key = item.id + "@" + px + "@" + dpr;
    if (spriteCache[key]) return spriteCache[key];
    var pad = 4, w = Math.ceil(px * 1.1) + pad * 2, h = Math.ceil(px * 1.1) + pad * 2;
    var cv = canvas(w * dpr, h * dpr), c = cv.getContext("2d");
    c.scale(dpr, dpr); c.translate(w / 2, h - pad - px * 0.04); c.scale(px, px);
    c.lineCap = "round"; c.lineJoin = "round";
    item.draw(c);
    var out = { cv: cv, w: w, h: h, ox: w / 2, oy: h - pad - px * 0.04 };
    spriteCache[key] = out;
    return out;
  }

  var scratch = null;
  // Draws one keepsake at (x, y) with light (instant), warmth (lagged),
  // the direction of the fire and the moonlight.
  function drawKeepsake(c, item, x, y, px, dpr, light, warmth, fireAng, moon, flicker, opts) {
    opts = opts || {};
    var M = MATERIALS[item.material], sp = sprite(item, Math.round(px / 2) * 2, dpr);
    if (!scratch) scratch = canvas(10, 10);
    if (scratch.width < sp.cv.width || scratch.height < sp.cv.height) { scratch.width = Math.max(scratch.width, sp.cv.width); scratch.height = Math.max(scratch.height, sp.cv.height); }
    var s = scratch.getContext("2d"), W = sp.cv.width, H = sp.cv.height;
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = "source-over"; s.globalAlpha = 1;
    s.clearRect(0, 0, W, H);
    s.drawImage(sp.cv, 0, 0);
    s.globalCompositeOperation = "source-atop";
    var reveal = Math.pow(clamp(light, 0, 1), M.reveal);
    if (opts.flat) reveal = clamp(light, 0, 1) * 0.4;
    // darkness: the night swallows colour and detail
    s.fillStyle = "rgba(9,12,26," + (0.86 * (1 - reveal)) + ")"; s.fillRect(0, 0, W, H);
    if (!opts.flat) {
      // warmth: a slow wash of amber
      s.fillStyle = "rgba(255,138,60," + (M.wash * clamp(warmth, 0, 1)) + ")"; s.fillRect(0, 0, W, H);
      // the edge facing the fire
      var cx = W / 2, cy = H * 0.6, dx = Math.cos(fireAng), dy = Math.sin(fireAng) * 0.5;
      var rg = s.createLinearGradient(cx + dx * W * 0.5, cy + dy * H * 0.5, cx - dx * W * (M.rimW - 0.5), cy - dy * H * (M.rimW - 0.5));
      rg.addColorStop(0, "rgba(255,176,96," + (M.rim * light * flicker) + ")"); rg.addColorStop(1, "rgba(255,176,96,0)");
      s.fillStyle = rg; s.fillRect(0, 0, W, H);
      // moonlight from the upper right keeps a faint edge in the dark
      var mg = s.createLinearGradient(W, 0, W * 0.45, H * 0.55);
      mg.addColorStop(0, "rgba(176,196,255," + (0.34 * moon * (1 - light)) + ")"); mg.addColorStop(1, "rgba(176,196,255,0)");
      s.fillStyle = mg; s.fillRect(0, 0, W, H);
    }
    c.drawImage(scratch, 0, 0, W, H, x - sp.ox, y - sp.oy, sp.w, sp.h);
    if (M.glint && item.glint && !opts.flat) {
      var gx = x + item.glint[0] * px, gy = y + item.glint[1] * px, ga = Math.pow(clamp(light, 0, 1), 0.6) * flicker;
      if (ga > 0.02) {
        c.globalCompositeOperation = "lighter";
        var gg = c.createRadialGradient(gx, gy, 0, gx, gy, px * 0.16);
        gg.addColorStop(0, "rgba(255,236,200," + (0.9 * ga) + ")"); gg.addColorStop(1, "rgba(255,180,90,0)");
        c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, px * 0.16, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = "source-over";
      }
    }
  }

  window.NC_CORE = {
    noise1: noise1, noise2: noise2, fbm1: fbm1, clamp: clamp, smooth: smooth, rng: rng,
    fireIntensity: fireIntensity, p5noise: p5noise, Geometry: Geometry, canvas: canvas,
    buildLandscape: buildLandscape, buildSky: buildSky, makeStars: makeStars,
    drawFire: drawFire, Particles: Particles, MATERIALS: MATERIALS, drawKeepsake: drawKeepsake, sprite: sprite
  };
})();
