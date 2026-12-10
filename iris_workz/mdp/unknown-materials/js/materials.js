/* Unknown Materials — five browser material studies (Canvas 2D).
 *
 * These are web interpretations of the five TouchDesigner materials. They keep each
 * material's behavioural identity but are not reproductions of the TD solvers.
 *
 * Shared conventions
 *   - Units: the object's radius is about 1 unit. Origin = object centre, +y points down.
 *   - FLOOR is the shared floor line (the renderer draws a soft light pool there).
 *   - Every study is a constructor taking a seed (deterministic initial state) and exposes
 *       setView(halfWidth, halfHeight)   visible half extents in units
 *       update(dt, t, pointers)          pointers: [{id, x, y, vx, vy, hold, isNew}]
 *       draw(ctx, px, t)                 ctx already transformed to units; px = one CSS pixel
 */
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var FLOOR = 1.02;

  /* ---------- helpers ---------- */

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(i, j) {
    var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function noise2(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(rate, dt) { return 1 - Math.exp(-rate * dt); }
  function angDiff(a, b) {
    var d = (a - b + Math.PI) % TAU;
    if (d < 0) d += TAU;
    return d - Math.PI;
  }

  var SILVER = [214, 224, 234], BRIGHT = [238, 243, 248], ICE = [168, 204, 234];
  function col(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

  function smoothClosed(ctx, xs, ys, n) {
    ctx.moveTo((xs[n - 1] + xs[0]) / 2, (ys[n - 1] + ys[0]) / 2);
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      ctx.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[j]) / 2, (ys[i] + ys[j]) / 2);
    }
    ctx.closePath();
  }
  function smoothOpen(ctx, xs, ys, n) {
    ctx.moveTo(xs[0], ys[0]);
    for (var i = 1; i < n - 1; i++) {
      ctx.quadraticCurveTo(xs[i], ys[i], (xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2);
    }
    ctx.lineTo(xs[n - 1], ys[n - 1]);
  }

  /* =====================================================================
   * 01 — translucent irregular membrane with internal filaments.
   * Contact draws the membrane toward the finger with a lag (a dent from inside,
   * a stretched lobe when dragged outward). Volume redistributes to the rest of the
   * body, a faint memory of the deformation lingers and fades, and the body slumps
   * and breathes on its own.
   * ===================================================================== */
  function Viscous(seed) {
    var rnd = mulberry32(seed);
    var N = 120;
    var cs = new Float32Array(N), sn = new Float32Array(N), ang = new Float32Array(N);
    var base = new Float32Array(N), auto = new Float32Array(N), d = new Float32Array(N), mem = new Float32Array(N);
    var tgt = new Float32Array(N), infl = new Float32Array(N), tmp = new Float32Array(N), rad = new Float32Array(N);
    var PX = new Float32Array(N), PY = new Float32Array(N);
    var so = 3 + rnd() * 40;
    var i, j;

    for (i = 0; i < N; i++) {
      var a = (i / N) * TAU;
      ang[i] = a; cs[i] = Math.cos(a); sn[i] = Math.sin(a);
      var e = 1 / Math.sqrt(Math.pow(cs[i] / 1.1, 2) + Math.pow(sn[i] / 0.82, 2));
      base[i] = e * (1 + 0.2 * (noise2(cs[i] * 1.3 + so, sn[i] * 1.3 + so) - 0.5));
      rad[i] = base[i];
    }

    var F = 26, L = 18, FN = F * L;
    var fil = [];
    for (i = 0; i < F; i++) {
      fil.push({
        x0: -0.92 + rnd() * 0.55, x1: 0.3 + rnd() * 0.62, y: -0.55 + rnd() * 1.05,
        amp: 0.04 + rnd() * 0.2, k: 0.7 + rnd() * 2.4, ph: rnd() * TAU,
        sp: (0.12 + rnd() * 0.22) * (rnd() < 0.5 ? -1 : 1),
        a: 0.1 + rnd() * 0.22, w: 0.6 + rnd() * 1.2, tilt: (rnd() - 0.5) * 0.5
      });
    }
    var fx = new Float32Array(FN), fy = new Float32Array(FN), ox = new Float32Array(FN), oy = new Float32Array(FN);
    var FXd = new Float32Array(L), FYd = new Float32Array(L);
    var pressure = 0;

    function radAt(phi) {
      var f = (phi / TAU) * N;
      f = ((f % N) + N) % N;
      var i0 = Math.floor(f) % N, i1 = (i0 + 1) % N, u = f - Math.floor(f);
      return rad[i0] + (rad[i1] - rad[i0]) * u;
    }

    this.setView = function () {};

    this.update = function (dt, t, ptrs) {
      var slump = 0.5 + 0.5 * Math.sin(t * 0.17);
      for (i = 0; i < N; i++) {
        auto[i] = 0.07 * (noise2(cs[i] * 1.2 + t * 0.045 + so, sn[i] * 1.2 - t * 0.035 + so) - 0.5) +
                  0.035 * slump * Math.max(0, sn[i]) - 0.02 * slump * Math.max(0, -sn[i]);
        tgt[i] = mem[i];
        infl[i] = 0;
      }

      var pTarget = 0;
      for (var p = 0; p < ptrs.length; p++) {
        var P = ptrs[p];
        var pr = Math.hypot(P.x, P.y), ap = Math.atan2(P.y, P.x);
        var q = pr / Math.max(0.2, radAt(ap));
        if (q > 1.5) continue;
        if (q < 1) pTarget += (1 - q) * 0.05;
        var ew = smooth(0.3, 0.8, q) * (1 - smooth(1.2, 1.5, q));
        if (ew < 0.01) continue;
        for (i = 0; i < N; i++) {
          var da = angDiff(ang[i], ap) / 0.4;
          var w = Math.exp(-da * da) * ew;
          if (w < 0.004) continue;
          var pull = clamp(pr - (base[i] + auto[i] + pressure), -0.55, 0.5);
          tgt[i] += (pull - tgt[i]) * w;
          if (w > infl[i]) infl[i] = w;
        }
      }
      pressure += (Math.min(pTarget, 0.08) - pressure) * ease(1.0, dt);

      // delayed, viscous approach to the target
      for (i = 0; i < N; i++) d[i] += (tgt[i] - d[i]) * ease(0.42 + 1.9 * infl[i], dt);

      // surface tension
      var st = ease(9, dt), mean = 0;
      for (i = 0; i < N; i++) tmp[i] = (d[(i + N - 1) % N] + d[(i + 1) % N]) * 0.5;
      for (i = 0; i < N; i++) { d[i] += (tmp[i] - d[i]) * st; mean += d[i]; }
      mean /= N;

      // volume redistribution and memory
      var vr = ease(0.6, dt), mr = ease(0.55, dt), mf = Math.exp(-0.05 * dt);
      for (i = 0; i < N; i++) {
        d[i] -= mean * vr;
        mem[i] += (0.45 * d[i] - mem[i]) * mr * infl[i];
        mem[i] *= mf;
        rad[i] = Math.max(0.22, base[i] + auto[i] + d[i] + pressure);
      }

      // internal filaments: drift, follow the membrane, part around contact and settle slowly
      var n = 0;
      for (var f = 0; f < F; f++) {
        var fl = fil[f];
        var tl = fl.tilt + 0.12 * Math.sin(t * 0.05 + f);
        var ct = Math.cos(tl), stl = Math.sin(tl);
        for (j = 0; j < L; j++, n++) {
          var s = j / (L - 1);
          var u0 = fl.x0 + (fl.x1 - fl.x0) * s;
          var v0 = fl.y + fl.amp * Math.sin(s * Math.PI * fl.k + fl.ph + t * fl.sp) +
                   0.1 * (noise2(u0 * 1.6 + t * 0.05, f * 2.7 + t * 0.03) - 0.5);
          var u = u0 * ct - v0 * stl, v = u0 * stl + v0 * ct;
          var rho = Math.hypot(u, v);
          if (rho > 0.9) { u *= 0.9 / rho; v *= 0.9 / rho; }
          var R = radAt(Math.atan2(v, u));
          fx[n] = u * R; fy[n] = v * R;

          var tx = 0, ty = 0, touched = false;
          for (p = 0; p < ptrs.length; p++) {
            var Q = ptrs[p];
            var dx = fx[n] - Q.x, dy = fy[n] - Q.y, dd = Math.hypot(dx, dy);
            if (dd < 0.45) {
              var ww = 1 - dd / 0.45; ww *= ww;
              var inv = 1 / Math.max(dd, 0.02);
              tx += dx * inv * ww * 0.24 + Q.vx * ww * 0.05;
              ty += dy * inv * ww * 0.24 + Q.vy * ww * 0.05;
              touched = true;
            }
          }
          var tlen = Math.hypot(tx, ty);
          if (tlen > 0.35) { tx *= 0.35 / tlen; ty *= 0.35 / tlen; }
          var r = ease(touched ? 2.6 : 0.32, dt);
          ox[n] += (tx - ox[n]) * r;
          oy[n] += (ty - oy[n]) * r;
        }
      }
    };

    this.draw = function (ctx, px) {
      for (i = 0; i < N; i++) { PX[i] = cs[i] * rad[i]; PY[i] = sn[i] * rad[i]; }

      ctx.save();
      ctx.beginPath();
      smoothClosed(ctx, PX, PY, N);
      var g = ctx.createRadialGradient(-0.25, -0.3, 0.05, 0, 0, 1.25);
      g.addColorStop(0, col(SILVER, 0.02));
      g.addColorStop(0.65, col(SILVER, 0.05));
      g.addColorStop(1, col(SILVER, 0.13));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 0.16; ctx.strokeStyle = col(SILVER, 0.06); ctx.stroke();
      ctx.lineWidth = 0.05; ctx.strokeStyle = col(SILVER, 0.07); ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (var f = 0; f < F; f++) {
        var o = f * L;
        for (j = 0; j < L; j++) { FXd[j] = fx[o + j] + ox[o + j]; FYd[j] = fy[o + j] + oy[o + j]; }
        ctx.beginPath();
        smoothOpen(ctx, FXd, FYd, L);
        var al = fil[f].a;
        ctx.lineWidth = 6 * px; ctx.strokeStyle = col(SILVER, al * 0.14); ctx.stroke();
        ctx.lineWidth = fil[f].w * px; ctx.strokeStyle = col(BRIGHT, al); ctx.stroke();
      }

      // soft specular band near the top of the body
      var tr = radAt(-Math.PI / 2 - 0.25);
      ctx.translate(-0.18, -tr * 0.8);
      ctx.scale(1, 0.2);
      var sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.38);
      sg.addColorStop(0, col(BRIGHT, 0.24));
      sg.addColorStop(1, col(BRIGHT, 0));
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, 0.38, 0, TAU); ctx.fill();
      ctx.restore();

      // rim
      ctx.beginPath();
      smoothClosed(ctx, PX, PY, N);
      ctx.lineWidth = 1.1 * px; ctx.strokeStyle = col(BRIGHT, 0.4); ctx.stroke();

      // left-side rim reflection
      var i0 = Math.round(N * 0.36), i1 = Math.round(N * 0.6);
      ctx.beginPath();
      ctx.moveTo(PX[i0] * 0.965, PY[i0] * 0.965);
      for (i = i0 + 1; i <= i1; i++) ctx.lineTo(PX[i] * 0.965, PY[i] * 0.965);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.5 * px; ctx.strokeStyle = col(BRIGHT, 0.16); ctx.stroke();

      // light gathered along the lower inner wall (light pool seen through the body)
      var b0 = Math.round(N * 0.16), b1 = Math.round(N * 0.34);
      ctx.beginPath();
      ctx.moveTo(PX[b0] * 0.92, PY[b0] * 0.92);
      for (i = b0 + 1; i <= b1; i++) ctx.lineTo(PX[i] * 0.92, PY[i] * 0.92);
      ctx.lineWidth = 7 * px; ctx.strokeStyle = col(SILVER, 0.07); ctx.stroke();
      ctx.lineWidth = 1.2 * px; ctx.strokeStyle = col(BRIGHT, 0.14); ctx.stroke();
    };
  }

  /* =====================================================================
   * 02 — connected filaments and thin membranes.
   * A node-and-spring web. Grabbing a node pulls it with growing resistance; the
   * displacement spreads through connected neighbours and relaxes gradually.
   * Strained filaments brighten. The web breathes and turns very slightly on its own.
   * ===================================================================== */
  function Structural(seed) {
    var rnd = mulberry32(seed);
    var pts = [], tries = 0, i, k;
    while (pts.length < 64 && tries < 5000) {
      tries++;
      var px0 = (rnd() * 2 - 1) * 1.08, py0 = (rnd() * 2 - 1) * 0.92;
      var e = Math.pow(px0 / 1.08, 2) + Math.pow(py0 / 0.92, 2);
      if (e > 1) continue;
      if (e > 0.15 && noise2(px0 * 1.7 + 4.1, py0 * 1.7 + 9.3) < 0.3) continue;
      var ok = true;
      for (k = 0; k < pts.length; k++) {
        var ddx = pts[k][0] - px0, ddy = pts[k][1] - py0;
        if (ddx * ddx + ddy * ddy < 0.024) { ok = false; break; }
      }
      if (ok) pts.push([px0, py0]);
    }
    var n = pts.length;
    var rx = new Float32Array(n), ry = new Float32Array(n), x = new Float32Array(n), y = new Float32Array(n);
    var vx = new Float32Array(n), vy = new Float32Array(n), ax = new Float32Array(n), ay = new Float32Array(n);
    var fx = new Float32Array(n), fy = new Float32Array(n), lit = new Float32Array(n);
    for (i = 0; i < n; i++) { rx[i] = x[i] = pts[i][0]; ry[i] = y[i] = pts[i][1]; }

    var adj = [];
    for (i = 0; i < n; i++) adj.push({});
    var E = [];
    for (i = 0; i < n; i++) {
      var ds = [];
      for (k = 0; k < n; k++) if (k !== i) ds.push([Math.pow(rx[k] - rx[i], 2) + Math.pow(ry[k] - ry[i], 2), k]);
      ds.sort(function (a, b) { return a[0] - b[0]; });
      var cnt = Math.min(ds.length, 3 + (rnd() < 0.35 ? 1 : 0));
      for (var m = 0; m < cnt; m++) {
        var jn = ds[m][1];
        if (!adj[i][jn]) { adj[i][jn] = true; adj[jn][i] = true; E.push([i, jn]); }
      }
    }
    var ne = E.length;
    var ea = new Int16Array(ne), eb = new Int16Array(ne), el = new Float32Array(ne), ec = new Float32Array(ne);
    var eBucket = new Uint8Array(ne);
    for (k = 0; k < ne; k++) {
      ea[k] = E[k][0]; eb[k] = E[k][1];
      el[k] = Math.hypot(rx[eb[k]] - rx[ea[k]], ry[eb[k]] - ry[ea[k]]);
      ec[k] = (rnd() - 0.5) * 0.22;
    }
    var T = [];
    for (k = 0; k < ne; k++) {
      var lo = Math.min(ea[k], eb[k]), hi = Math.max(ea[k], eb[k]);
      for (var c = hi + 1; c < n; c++) {
        if (adj[lo][c] && adj[hi][c] && rnd() < 0.6) T.push(lo, hi, c);
      }
    }
    var nt = T.length / 3, tArea = new Float32Array(nt);
    function area(a, b, c, X, Y) { return Math.abs((X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a])) * 0.5; }
    for (k = 0; k < nt; k++) tArea[k] = Math.max(1e-4, area(T[k * 3], T[k * 3 + 1], T[k * 3 + 2], rx, ry));
    // visual depth: membranes vary in density, some carry a fold line; nodes sit at different depths
    var tTone = new Float32Array(nt), tFold = new Int8Array(nt);
    for (k = 0; k < nt; k++) { tTone[k] = 0.55 + rnd() * 0.9; tFold[k] = rnd() < 0.45 ? Math.floor(rnd() * 3) : -1; }
    var nz = new Float32Array(n);
    for (i = 0; i < n; i++) nz[i] = rnd();

    var grabs = {};

    this.setView = function () {};

    this.update = function (dt, t, ptrs) {
      var p, P, live = {};
      for (p = 0; p < ptrs.length; p++) {
        P = ptrs[p];
        live[P.id] = true;
        if (!(P.id in grabs)) {
          var best = -1, bd = 0.34 * 0.34;
          for (i = 0; i < n; i++) {
            var dx = x[i] - P.x, dy = y[i] - P.y, d2 = dx * dx + dy * dy;
            if (d2 < bd) { bd = d2; best = i; }
          }
          grabs[P.id] = best;
        }
      }
      for (var id in grabs) if (!live[id]) delete grabs[id];

      // autonomous anchors: slow breathing, slight turn and drift
      var br = 1 + 0.018 * Math.sin(t * 0.31), rot = 0.04 * Math.sin(t * 0.11);
      var cr = Math.cos(rot), sr = Math.sin(rot);
      for (i = 0; i < n; i++) {
        var nx = 0.035 * (noise2(rx[i] * 1.3 + t * 0.07, ry[i] * 1.3 + 3) - 0.5);
        var ny = 0.035 * (noise2(rx[i] * 1.3 + 7, ry[i] * 1.3 - t * 0.06) - 0.5);
        ax[i] = (rx[i] * cr - ry[i] * sr) * br + nx;
        ay[i] = (rx[i] * sr + ry[i] * cr) * br + ny;
      }

      var SUB = 3, h = dt / SUB, damp = Math.exp(-3.1 * h);
      for (var s = 0; s < SUB; s++) {
        for (i = 0; i < n; i++) { fx[i] = (ax[i] - x[i]) * 3.2; fy[i] = (ay[i] - y[i]) * 3.2; }
        for (k = 0; k < ne; k++) {
          var a = ea[k], b = eb[k];
          var ex = x[b] - x[a], ey = y[b] - y[a];
          var len = Math.hypot(ex, ey) || 1e-4;
          var f = 58 * (len - el[k]) / len;
          fx[a] += ex * f; fy[a] += ey * f; fx[b] -= ex * f; fy[b] -= ey * f;
        }
        for (p = 0; p < ptrs.length; p++) {
          P = ptrs[p];
          var gi = grabs[P.id];
          if (gi >= 0) {
            // elastic resistance: the further the pull, the less the node follows
            var gx = P.x - ax[gi], gy = P.y - ay[gi], gl = Math.hypot(gx, gy);
            if (gl > 1e-5) { var gs = 0.8 * Math.tanh(gl / 0.8) / gl; gx *= gs; gy *= gs; }
            fx[gi] += (ax[gi] + gx - x[gi]) * 75;
            fy[gi] += (ay[gi] + gy - y[gi]) * 75;
            lit[gi] = 1;
          } else {
            for (i = 0; i < n; i++) {
              var qx = x[i] - P.x, qy = y[i] - P.y, qd = Math.hypot(qx, qy);
              if (qd < 0.26 && qd > 1e-4) {
                var pf = (0.26 - qd) * 90 / qd;
                fx[i] += qx * pf; fy[i] += qy * pf;
                lit[i] = Math.max(lit[i], 0.6);
              }
            }
          }
        }
        for (i = 0; i < n; i++) {
          vx[i] = (vx[i] + fx[i] * h) * damp;
          vy[i] = (vy[i] + fy[i] * h) * damp;
          x[i] += vx[i] * h; y[i] += vy[i] * h;
        }
      }
      var ld = Math.exp(-1.6 * dt);
      for (i = 0; i < n; i++) lit[i] *= ld;
    };

    var STROKES = [col(SILVER, 0.28), col(BRIGHT, 0.46), col(ICE, 0.66)];

    this.draw = function (ctx, px) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';

      // faint volume the web is suspended in
      var vg = ctx.createRadialGradient(-0.2, -0.25, 0.1, 0, 0, 1.2);
      vg.addColorStop(0, col(SILVER, 0.035));
      vg.addColorStop(1, col(SILVER, 0));
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, TAU); ctx.fill();

      // thin membranes
      for (k = 0; k < nt; k++) {
        var a = T[k * 3], b = T[k * 3 + 1], c = T[k * 3 + 2];
        var ratio = area(a, b, c, x, y) / tArea[k];
        ctx.beginPath();
        ctx.moveTo(x[a], y[a]); ctx.lineTo(x[b], y[b]); ctx.lineTo(x[c], y[c]); ctx.closePath();
        ctx.fillStyle = col(SILVER, (0.03 + Math.min(0.07, Math.abs(ratio - 1) * 0.12)) * tTone[k]);
        ctx.fill();
      }
      // fold lines inside some membranes
      ctx.beginPath();
      for (k = 0; k < nt; k++) {
        var fo = tFold[k];
        if (fo < 0) continue;
        var v0 = T[k * 3 + fo], v1 = T[k * 3 + (fo + 1) % 3], v2 = T[k * 3 + (fo + 2) % 3];
        ctx.moveTo(x[v0], y[v0]);
        ctx.lineTo((x[v1] + x[v2]) / 2, (y[v1] + y[v2]) / 2);
      }
      ctx.lineWidth = 0.7 * px;
      ctx.strokeStyle = col(SILVER, 0.1);
      ctx.stroke();

      // filaments, grouped by strain
      for (k = 0; k < ne; k++) {
        var len = Math.hypot(x[eb[k]] - x[ea[k]], y[eb[k]] - y[ea[k]]);
        var sN = Math.abs(len - el[k]) / el[k];
        eBucket[k] = sN < 0.05 ? 0 : sN < 0.15 ? 1 : 2;
      }
      for (var bk = 0; bk < 3; bk++) {
        ctx.beginPath();
        for (k = 0; k < ne; k++) {
          if (eBucket[k] !== bk) continue;
          var xa = x[ea[k]], ya = y[ea[k]], xb = x[eb[k]], yb = y[eb[k]];
          var mx = (xa + xb) / 2 - (yb - ya) * ec[k], my = (ya + yb) / 2 + (xb - xa) * ec[k];
          ctx.moveTo(xa, ya);
          ctx.quadraticCurveTo(mx, my, xb, yb);
        }
        ctx.lineWidth = (bk === 2 ? 1.3 : 1) * px;
        ctx.strokeStyle = STROKES[bk];
        ctx.stroke();
      }

      // nodes: near ones larger and brighter, far ones small and dim
      for (var layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        for (i = 0; i < n; i++) {
          if ((nz[i] > 0.5 ? 1 : 0) !== layer) continue;
          var r = (layer ? 2 : 1.2) * px;
          ctx.moveTo(x[i] + r, y[i]); ctx.arc(x[i], y[i], r, 0, TAU);
        }
        ctx.fillStyle = col(BRIGHT, layer ? 0.7 : 0.35);
        ctx.fill();
      }

      ctx.lineWidth = px;
      for (i = 0; i < n; i++) {
        if (lit[i] < 0.05) continue;
        ctx.beginPath();
        ctx.arc(x[i], y[i], (4 + 4 * lit[i]) * px, 0, TAU);
        ctx.strokeStyle = col(ICE, 0.5 * lit[i]);
        ctx.stroke();
      }
      ctx.restore();
    };
  }

  /* =====================================================================
   * 03 — many small translucent fragments resting in a heap.
   * Touch is a local pusher: fragments are compressed and displaced around the
   * contact, then roll, rearrange and settle. A weak cohesion keeps the heap
   * gathered; occasional small slips happen on their own.
   * Bounded count, spatial hash for neighbour checks, no pre-simulation.
   * ===================================================================== */
  function Granular(seed) {
    var rnd = mulberry32(seed);
    var MAX = 360, i, v;
    var x = new Float32Array(MAX), y = new Float32Array(MAX), vx = new Float32Array(MAX), vy = new Float32Array(MAX);
    var r = new Float32Array(MAX), a = new Float32Array(MAX), lit = new Float32Array(MAX);
    var tone = new Uint8Array(MAX), nv = new Uint8Array(MAX), sx = new Float32Array(MAX * 5), sy = new Float32Array(MAX * 5);
    var cX = new Int32Array(MAX), cY = new Int32Array(MAX);
    var n = 0;

    var sp = 0.072, rowH = sp * 0.87;
    for (var row = 0; n < MAX && row < 60; row++) {
      var yy = FLOOR - 0.036 - row * rowH;
      var hgt = FLOOR - yy;
      if (hgt > 1.65) break;
      var half = Math.pow(1 - hgt / 1.7, 0.7);
      var off = (row % 2) * sp * 0.5;
      for (var xx = -half + off; xx <= half && n < MAX; xx += sp) {
        x[n] = xx + (rnd() - 0.5) * 0.018;
        y[n] = yy + (rnd() - 0.5) * 0.012;
        r[n] = 0.024 + rnd() * 0.011;
        a[n] = rnd() * TAU;
        tone[n] = Math.floor(rnd() * 3);
        var kv = 3 + Math.floor(rnd() * 3);
        nv[n] = kv;
        for (v = 0; v < kv; v++) {
          var an = ((v + (rnd() - 0.5) * 0.7) / kv) * TAU, rr = 0.75 + rnd() * 0.5;
          sx[n * 5 + v] = Math.cos(an) * rr;
          sy[n * 5 + v] = Math.sin(an) * rr;
        }
        n++;
      }
    }

    var CELL = 0.08, GY0 = -3.2, GY1 = 1.3;
    var GX = 3, cols = 0, rows = 0, head = null, next = new Int32Array(MAX);
    function alloc() {
      cols = Math.ceil((2 * GX) / CELL) + 1;
      rows = Math.ceil((GY1 - GY0) / CELL) + 1;
      head = new Int32Array(cols * rows);
    }
    alloc();
    var hw = 2.4, hh = 1.6;

    this.setView = function (w, h) {
      hw = w; hh = h;
      var g = Math.max(2.4, w + 0.2);
      if (Math.abs(g - GX) > 1e-3) { GX = g; alloc(); }
    };

    var nextSlip = 2.5;

    this.update = function (dt, t, ptrs) {
      var SUB = 3, h = dt / SUB, damp = Math.exp(-0.9 * h);
      var wallX = Math.max(1.2, hw - 0.06), ceil = -hh * 1.4;
      var p, P;
      for (var s = 0; s < SUB; s++) {
        for (i = 0; i < n; i++) {
          vy[i] += 2.6 * h;
          vx[i] += -x[i] * 0.55 * h;           // weak gathering toward the heap axis
          vx[i] *= damp; vy[i] *= damp;
          x[i] += vx[i] * h; y[i] += vy[i] * h;
          if (y[i] > FLOOR - r[i]) { y[i] = FLOOR - r[i]; if (vy[i] > 0) vy[i] *= -0.08; vx[i] *= 0.9; }
          if (y[i] < ceil) { y[i] = ceil; vy[i] = Math.abs(vy[i]) * 0.2; }
          if (x[i] < -wallX) { x[i] = -wallX; vx[i] = Math.abs(vx[i]) * 0.2; }
          else if (x[i] > wallX) { x[i] = wallX; vx[i] = -Math.abs(vx[i]) * 0.2; }
        }

        // contact: local pushing and compression
        for (p = 0; p < ptrs.length; p++) {
          P = ptrs[p];
          var R = 0.14 + Math.min(0.08, P.hold * 0.04);
          for (i = 0; i < n; i++) {
            var dx = x[i] - P.x, dy = y[i] - P.y, rr = R + r[i], d2 = dx * dx + dy * dy;
            if (d2 < rr * rr) {
              var dd = Math.sqrt(d2) || 1e-4, nx = dx / dd, ny = dy / dd;
              x[i] = P.x + nx * rr; y[i] = P.y + ny * rr;
              var vn = vx[i] * nx + vy[i] * ny, pn = P.vx * nx + P.vy * ny;
              if (vn < pn) { vx[i] += (pn - vn) * nx; vy[i] += (pn - vn) * ny; }
              vx[i] += (P.vx - vx[i]) * 0.08; vy[i] += (P.vy - vy[i]) * 0.08;
              lit[i] = 1;
            } else if (d2 < (rr + 0.08) * (rr + 0.08)) {
              if (lit[i] < 0.5) lit[i] = 0.5;
            }
          }
        }

        // neighbour collisions via spatial hash
        head.fill(-1);
        for (i = 0; i < n; i++) {
          var gx = clamp(Math.floor((x[i] + GX) / CELL), 0, cols - 1);
          var gy = clamp(Math.floor((y[i] - GY0) / CELL), 0, rows - 1);
          cX[i] = gx; cY[i] = gy;
          var cell = gy * cols + gx;
          next[i] = head[cell]; head[cell] = i;
        }
        for (i = 0; i < n; i++) {
          for (var oy = -1; oy <= 1; oy++) {
            var ry = cY[i] + oy;
            if (ry < 0 || ry >= rows) continue;
            for (var ox = -1; ox <= 1; ox++) {
              var rx = cX[i] + ox;
              if (rx < 0 || rx >= cols) continue;
              for (var j = head[ry * cols + rx]; j !== -1; j = next[j]) {
                if (j <= i) continue;
                var ex = x[j] - x[i], ey = y[j] - y[i], rs = r[i] + r[j], e2 = ex * ex + ey * ey;
                if (e2 >= rs * rs * 1.44 || e2 < 1e-10) continue;
                var ed = Math.sqrt(e2), ux = ex / ed, uy = ey / ed;
                if (ed < rs) {
                  var c = (rs - ed) * 0.425;
                  x[i] -= ux * c; y[i] -= uy * c; x[j] += ux * c; y[j] += uy * c;
                  var rv = (vx[j] - vx[i]) * ux + (vy[j] - vy[i]) * uy;
                  if (rv < 0) { var im = rv * 0.55; vx[i] += im * ux; vy[i] += im * uy; vx[j] -= im * ux; vy[j] -= im * uy; }
                  var tx = -uy, ty = ux;
                  var ft = ((vx[j] - vx[i]) * tx + (vy[j] - vy[i]) * ty) * 0.12;
                  vx[i] += ft * tx; vy[i] += ft * ty; vx[j] -= ft * tx; vy[j] -= ft * ty;
                } else {
                  var co = 0.35 * h; // cohesion
                  vx[i] += ux * co; vy[i] += uy * co; vx[j] -= ux * co; vy[j] -= uy * co;
                }
              }
            }
          }
        }
        for (i = 0; i < n; i++) {
          if (y[i] > FLOOR - r[i]) y[i] = FLOOR - r[i];
          if (vx[i] * vx[i] + vy[i] * vy[i] < 0.0025) { vx[i] *= 0.8; vy[i] *= 0.8; } // settling
        }
      }

      // occasional autonomous slip near the top of the heap
      if (t > nextSlip) {
        nextSlip = t + 2.2 + rnd() * 3.2;
        var best = -1, by = 9;
        for (var q = 0; q < 14; q++) { var k = Math.floor(rnd() * n); if (y[k] < by) { by = y[k]; best = k; } }
        if (best >= 0) {
          vx[best] += (x[best] >= 0 ? 1 : -1) * (0.25 + rnd() * 0.2);
          vy[best] -= 0.12;
          lit[best] = Math.max(lit[best], 0.35);
        }
      }

      var ld = Math.exp(-1.6 * dt);
      for (i = 0; i < n; i++) { a[i] += vx[i] * dt * 5; lit[i] *= ld; }
    };

    var FILL = [col(SILVER, 0.05), col(SILVER, 0.08), col(SILVER, 0.11), col(ICE, 0.2)];
    var STROKE = [col(BRIGHT, 0.22), col(BRIGHT, 0.32), col(BRIGHT, 0.42), col(BRIGHT, 0.7)];

    this.draw = function (ctx, px) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';

      // light scattered inside the heap
      ctx.save();
      ctx.translate(0, FLOOR - 0.45);
      ctx.scale(1, 0.7);
      var hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.05);
      hg.addColorStop(0, col(SILVER, 0.07));
      hg.addColorStop(1, col(SILVER, 0));
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(0, 0, 1.05, 0, TAU); ctx.fill();
      ctx.restore();

      ctx.lineWidth = 0.8 * px;
      for (var b = 0; b < 4; b++) {
        ctx.beginPath();
        for (i = 0; i < n; i++) {
          var bi = lit[i] > 0.45 ? 3 : tone[i];
          if (bi !== b) continue;
          var c = Math.cos(a[i]) * r[i] * 1.15, s = Math.sin(a[i]) * r[i] * 1.15, o = i * 5, kv = nv[i];
          ctx.moveTo(x[i] + sx[o] * c - sy[o] * s, y[i] + sx[o] * s + sy[o] * c);
          for (v = 1; v < kv; v++) ctx.lineTo(x[i] + sx[o + v] * c - sy[o + v] * s, y[i] + sx[o + v] * s + sy[o + v] * c);
          ctx.closePath();
        }
        ctx.fillStyle = FILL[b]; ctx.fill();
        ctx.strokeStyle = STROKE[b]; ctx.stroke();
      }

      // glints: a tiny catch-light on one corner of the denser fragments
      ctx.beginPath();
      var gr = 0.9 * px;
      for (i = 0; i < n; i++) {
        if (tone[i] !== 2) continue;
        var gc = Math.cos(a[i]) * r[i] * 1.15, gs = Math.sin(a[i]) * r[i] * 1.15, go = i * 5;
        var gx = x[i] + sx[go] * gc - sy[go] * gs, gy = y[i] + sx[go] * gs + sy[go] * gc;
        ctx.moveTo(gx + gr, gy); ctx.arc(gx, gy, gr, 0, TAU);
      }
      ctx.fillStyle = col(BRIGHT, 0.5);
      ctx.fill();
      ctx.restore();
    };
  }

  /* =====================================================================
   * 04 — overlapping translucent ribbons / sheets.
   * Dragging moves the layer under the finger most, neighbouring layers less.
   * Layers slide easily along their length but resist sideways displacement;
   * sideways drag lifts and twists the edge (peeling). Everything relaxes slowly.
   * ===================================================================== */
  function Laminar(seed) {
    var rnd = mulberry32(seed);
    var K = 8, M = 44, NP = K * M, i, j, k;
    var rx = new Float32Array(NP), ry = new Float32Array(NP), tx = new Float32Array(NP), ty = new Float32Array(NP);
    var nx = new Float32Array(NP), ny = new Float32Array(NP), wd = new Float32Array(NP);
    var dx = new Float32Array(NP), dy = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP);
    var tw = new Float32Array(NP), tv = new Float32Array(NP), lit = new Float32Array(NP);
    var cx = new Float32Array(NP), cy = new Float32Array(NP);

    for (k = 0; k < K; k++) {
      var yc = -0.62 + k * 0.165 + (rnd() - 0.5) * 0.04;
      var sk = Math.sin(Math.PI * (k + 0.5) / K);
      var erx = 0.6 + 0.45 * sk + (rnd() - 0.5) * 0.1, ery = 0.13 + rnd() * 0.08;
      var tilt = -0.22 + rnd() * 0.16, xc = 0.1 * Math.sin(k * 0.9 + rnd());
      var th0 = -0.5 + rnd() * 0.5, span = 3.4 + rnd() * 0.8;
      var W = 0.05 + rnd() * 0.05;
      var ct = Math.cos(tilt), st = Math.sin(tilt);
      for (j = 0; j < M; j++) {
        var s = j / (M - 1), th = th0 + span * s;
        var ex = Math.cos(th) * erx, ey = Math.sin(th) * ery;
        i = k * M + j;
        rx[i] = xc + ex * ct - ey * st;
        ry[i] = yc + ex * st + ey * ct;
        wd[i] = W * (0.2 + 0.8 * Math.pow(Math.sin(Math.PI * s), 0.6));
      }
      for (j = 0; j < M; j++) {
        i = k * M + j;
        var ia = k * M + Math.max(0, j - 1), ib = k * M + Math.min(M - 1, j + 1);
        var ux = rx[ib] - rx[ia], uy = ry[ib] - ry[ia], ul = Math.hypot(ux, uy) || 1;
        tx[i] = ux / ul; ty[i] = uy / ul; nx[i] = -ty[i]; ny[i] = tx[i];
      }
    }

    var KT = 3, KN = 26, KB = 55, C = 3.0, KTW = 2.0, CTW = 2.6;

    this.setView = function () {};

    this.update = function (dt, t, ptrs) {
      for (i = 0; i < NP; i++) { cx[i] = rx[i] + dx[i]; cy[i] = ry[i] + dy[i]; }
      var ev = ease(9, dt);

      for (var p = 0; p < ptrs.length; p++) {
        var P = ptrs[p];
        // the top-most layer under the finger
        var top = -1, qx, qy, lim;
        for (k = K - 1; k >= 0 && top < 0; k--) {
          for (j = 0; j < M; j++) {
            i = k * M + j;
            qx = cx[i] - P.x; qy = cy[i] - P.y; lim = wd[i] + 0.05;
            if (qx * qx + qy * qy < lim * lim) { top = k; break; }
          }
        }
        if (top < 0) {
          var bd = 0.3 * 0.3;
          for (i = 0; i < NP; i++) {
            qx = cx[i] - P.x; qy = cy[i] - P.y;
            var q2 = qx * qx + qy * qy;
            if (q2 < bd) { bd = q2; top = Math.floor(i / M); }
          }
        }
        if (top < 0) continue;

        for (k = 0; k < K; k++) {
          var cp = Math.exp(-Math.abs(k - top) * 1.15) * (k > top ? 0.3 : 1);
          if (cp < 0.03) continue;
          for (j = 0; j < M; j++) {
            i = k * M + j;
            qx = cx[i] - P.x; qy = cy[i] - P.y;
            var d = Math.hypot(qx, qy);
            if (d > 0.3) continue;
            var w = 1 - d / 0.3, ww = w * w * cp;
            var vt = P.vx * tx[i] + P.vy * ty[i], vn = P.vx * nx[i] + P.vy * ny[i];
            // directional coupling: along the layer slides freely, across is resisted
            var gx = tx[i] * vt + nx[i] * vn * 0.45, gy = ty[i] * vt + ny[i] * vn * 0.45;
            vx[i] += (gx - vx[i]) * ww * ev;
            vy[i] += (gy - vy[i]) * ww * ev;
            if (d > 1e-4) { vx[i] += (qx / d) * ww * 0.5 * dt; vy[i] += (qy / d) * ww * 0.5 * dt; }
            tv[i] += Math.min(2.5, Math.abs(vn)) * ww * 2.2 * dt;
            if (ww > lit[i]) lit[i] = ww;
          }
        }
      }

      var SUB = 2, h = dt / SUB, damp = Math.exp(-C * h), tdamp = Math.exp(-CTW * h);
      for (var sb = 0; sb < SUB; sb++) {
        for (k = 0; k < K; k++) {
          for (j = 0; j < M; j++) {
            i = k * M + j;
            var a = j > 0 ? i - 1 : i, b = j < M - 1 ? i + 1 : i;
            var dt_ = dx[i] * tx[i] + dy[i] * ty[i], dn = dx[i] * nx[i] + dy[i] * ny[i];
            var fx = -(KT * dt_ * tx[i] + KN * dn * nx[i]) + KB * (dx[a] + dx[b] - 2 * dx[i]);
            var fy = -(KT * dt_ * ty[i] + KN * dn * ny[i]) + KB * (dy[a] + dy[b] - 2 * dy[i]);
            vx[i] = (vx[i] + fx * h) * damp;
            vy[i] = (vy[i] + fy * h) * damp;
            var tb = (j > 0 ? tw[i - 1] : tw[i]) + (j < M - 1 ? tw[i + 1] : tw[i]) - 2 * tw[i];
            tv[i] = (tv[i] + (-KTW * tw[i] + 6 * tb) * h) * tdamp;
          }
        }
        for (i = 0; i < NP; i++) {
          dx[i] += vx[i] * h; dy[i] += vy[i] * h;
          var dl = Math.hypot(dx[i], dy[i]);
          if (dl > 0.6) { dx[i] *= 0.6 / dl; dy[i] *= 0.6 / dl; }
          tw[i] += tv[i] * h;
          if (tw[i] < 0) { tw[i] = 0; if (tv[i] < 0) tv[i] = 0; }
          else if (tw[i] > 1.3) { tw[i] = 1.3; if (tv[i] > 0) tv[i] = 0; }
        }
      }
      var ld = Math.exp(-1.8 * dt);
      for (i = 0; i < NP; i++) lit[i] *= ld;
    };

    var Ax = new Float32Array(M), Ay = new Float32Array(M), Bx = new Float32Array(M), By = new Float32Array(M);
    var Sx = new Float32Array(M), Sy = new Float32Array(M), Px = new Float32Array(M), Py = new Float32Array(M);

    this.draw = function (ctx, px, t) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (k = 0; k < K; k++) {
        var maxTw = 0, maxLit = 0;
        for (j = 0; j < M; j++) {
          i = k * M + j;
          var s = j / (M - 1);
          var wave = 0.024 * Math.sin(s * 6.5 - t * 0.55 + k * 0.9) + 0.012 * Math.sin(t * 0.21 + k);
          Px[j] = rx[i] + dx[i] + nx[i] * wave;
          Py[j] = ry[i] + dy[i] + ny[i] * wave;
        }
        for (j = 0; j < M; j++) {
          i = k * M + j;
          var a = Math.max(0, j - 1), b = Math.min(M - 1, j + 1);
          var ux = Px[b] - Px[a], uy = Py[b] - Py[a], ul = Math.hypot(ux, uy) || 1;
          var qx = -uy / ul, qy = ux / ul;
          var c = Math.cos(tw[i]), w = wd[i], lift = Math.sin(tw[i]) * w * 0.8;
          Ax[j] = Px[j] + qx * w * c; Ay[j] = Py[j] + qy * w * c - lift;
          Bx[j] = Px[j] - qx * w * c; By[j] = Py[j] - qy * w * c;
          Sx[j] = Px[j] + qx * w * c * 0.25; Sy[j] = Py[j] + qy * w * c * 0.25 - lift * 0.4;
          if (tw[i] > maxTw) maxTw = tw[i];
          if (lit[i] > maxLit) maxLit = lit[i];
        }
        ctx.beginPath();
        ctx.moveTo(Ax[0], Ay[0]);
        for (j = 1; j < M; j++) ctx.lineTo(Ax[j], Ay[j]);
        for (j = M - 1; j >= 0; j--) ctx.lineTo(Bx[j], By[j]);
        ctx.closePath();
        var depth = 0.65 + 0.35 * (k / (K - 1));   // lower layers read as nearer
        ctx.fillStyle = col(SILVER, (0.05 + 0.04 * maxLit) * depth);
        ctx.fill();

        // thickness: a brighter band toward the leading edge suggests a curved sheet
        ctx.beginPath();
        ctx.moveTo(Ax[0], Ay[0]);
        for (j = 1; j < M; j++) ctx.lineTo(Ax[j], Ay[j]);
        for (j = M - 1; j >= 0; j--) ctx.lineTo(Sx[j], Sy[j]);
        ctx.closePath();
        ctx.fillStyle = col(BRIGHT, (0.045 + 0.05 * maxTw) * depth);
        ctx.fill();

        ctx.beginPath(); smoothOpen(ctx, Ax, Ay, M);
        ctx.lineWidth = 1.1 * px;
        ctx.strokeStyle = maxTw > 0.22 ? col(ICE, 0.5) : col(BRIGHT, (0.3 + 0.2 * maxLit) * depth);
        ctx.stroke();

        ctx.beginPath(); smoothOpen(ctx, Bx, By, M);
        ctx.lineWidth = 0.8 * px; ctx.strokeStyle = col(SILVER, 0.18 * depth); ctx.stroke();

        ctx.beginPath(); smoothOpen(ctx, Sx, Sy, M);
        ctx.strokeStyle = col(SILVER, 0.08); ctx.stroke();
      }
      ctx.restore();
    };
  }

  /* =====================================================================
   * 05 — combined faceted and smoother regions.
   * At first contact the body is rigid: facets light up and flex only slightly.
   * Sustained contact gradually softens the touched region, which then yields,
   * smooths and partly keeps its new shape. On release it regains rigidity over a
   * few seconds. A small soft zone wanders through the body on its own.
   * ===================================================================== */
  function Phase(seed) {
    var rnd = mulberry32(seed);
    var RINGS = 4, SEG = 18, NV = 1 + RINGS * SEG, i, k, r;
    var ox = new Float32Array(NV), oy = new Float32Array(NV), rx = new Float32Array(NV), ry = new Float32Array(NV);
    var x = new Float32Array(NV), y = new Float32Array(NV), vx = new Float32Array(NV), vy = new Float32Array(NV);
    var s = new Float32Array(NV), se = new Float32Array(NV), lit = new Float32Array(NV);
    var fx = new Float32Array(NV), fy = new Float32Array(NV);
    var so = 5 + rnd() * 30;

    ox[0] = 0.04; oy[0] = -0.02;
    for (r = 1; r <= RINGS; r++) {
      for (k = 0; k < SEG; k++) {
        i = 1 + (r - 1) * SEG + k;
        var an = ((k + (r % 2) * 0.5 + (rnd() - 0.5) * 0.35) / SEG) * TAU;
        var outer = 0.86 + 0.28 * noise2(Math.cos(an) * 1.1 + so, Math.sin(an) * 1.1 + so);
        var rr = (r / RINGS) * (r === RINGS ? 1 : 1 + (rnd() - 0.5) * 0.12);
        ox[i] = Math.cos(an) * rr * outer * 1.02;
        oy[i] = Math.sin(an) * rr * outer * 0.88;
      }
    }
    for (i = 0; i < NV; i++) { rx[i] = x[i] = ox[i]; ry[i] = y[i] = oy[i]; }

    var T = [];
    for (k = 0; k < SEG; k++) T.push(0, 1 + k, 1 + ((k + 1) % SEG));
    for (r = 2; r <= RINGS; r++) {
      for (k = 0; k < SEG; k++) {
        var a0 = 1 + (r - 2) * SEG + k, a1 = 1 + (r - 2) * SEG + ((k + 1) % SEG);
        var b0 = 1 + (r - 1) * SEG + k, b1 = 1 + (r - 1) * SEG + ((k + 1) % SEG);
        T.push(a0, b0, b1, a0, b1, a1);
      }
    }
    var nt = T.length / 3, tsh = new Float32Array(nt);
    for (k = 0; k < nt; k++) {
      var a = T[k * 3], b = T[k * 3 + 1], c = T[k * 3 + 2];
      var gx = (ox[a] + ox[b] + ox[c]) / 3, gy = (oy[a] + oy[b] + oy[c]) / 3;
      var light = 0.5 - 0.5 * (gx * 0.6 + gy * 0.8);
      tsh[k] = clamp(0.55 * Math.pow(rnd(), 1.3) + 0.45 * light, 0.05, 1);
    }
    // unique mesh edges (keep the body coherent)
    var seen = {}, EA = [], EB = [];
    for (k = 0; k < T.length; k += 3) {
      for (var m = 0; m < 3; m++) {
        var p0 = T[k + m], p1 = T[k + (m + 1) % 3];
        var key = p0 < p1 ? p0 + ':' + p1 : p1 + ':' + p0;
        if (!seen[key]) { seen[key] = 1; EA.push(p0); EB.push(p1); }
      }
    }
    var ne = EA.length;
    var OUT = 1 + (RINGS - 1) * SEG;
    var spotA = rnd() * TAU;

    this.setView = function () {};

    this.update = function (dt, t, ptrs) {
      var p, P;
      var qx = 0.55 * Math.cos(t * 0.09 + spotA), qy = 0.42 * Math.sin(t * 0.067 + spotA * 1.3);
      var ld = Math.exp(-2.2 * dt);
      for (i = 0; i < NV; i++) {
        var touch = 0;
        for (p = 0; p < ptrs.length; p++) {
          P = ptrs[p];
          var d = Math.hypot(x[i] - P.x, y[i] - P.y);
          if (d < 0.42) {
            var w = 1 - smooth(0.12, 0.42, d);
            if (w > touch) touch = w;
            if (w > lit[i]) lit[i] = w;
          }
        }
        // prolonged contact softens; release slowly restores rigidity
        if (touch > 0) s[i] = Math.min(1, s[i] + touch * 0.42 * dt);
        else s[i] = Math.max(0, s[i] - 0.16 * dt);
        var dq = (x[i] - qx) * (x[i] - qx) + (y[i] - qy) * (y[i] - qy);
        se[i] = Math.max(s[i], 0.28 * Math.exp(-dq / 0.09));
        lit[i] *= ld;
      }

      var SUB = 3, h = dt / SUB;
      for (var sb = 0; sb < SUB; sb++) {
        for (i = 0; i < NV; i++) {
          var sv = se[i], kk = lerp(150, 5, sv), cc = lerp(16, 3.2, sv);
          fx[i] = (rx[i] - x[i]) * kk - vx[i] * cc;
          fy[i] = (ry[i] - y[i]) * kk - vy[i] * cc + 1.2 * sv; // soft regions sag a little
          for (p = 0; p < ptrs.length; p++) {
            P = ptrs[p];
            var ddx = x[i] - P.x, ddy = y[i] - P.y, dd = Math.hypot(ddx, ddy);
            if (dd < 0.34 && dd > 1e-4) {
              var pen = 0.34 - dd;
              var push = lerp(28, 170, sv) * pen / dd;
              fx[i] += ddx * push; fy[i] += ddy * push;
              var pw = pen / 0.34, drag = lerp(1.5, 22, sv) * pw;
              fx[i] += P.vx * drag; fy[i] += P.vy * drag;
            }
          }
        }
        for (k = 0; k < ne; k++) {
          var ea = EA[k], eb = EB[k];
          var ks = lerp(80, 12, (se[ea] + se[eb]) * 0.5);
          var rlx = rx[eb] - rx[ea], rly = ry[eb] - ry[ea];
          var cdx = x[eb] - x[ea], cdy = y[eb] - y[ea];
          var ex = (cdx - rlx) * ks, ey = (cdy - rly) * ks;
          fx[ea] += ex; fy[ea] += ey; fx[eb] -= ex; fy[eb] -= ey;
        }
        for (i = 0; i < NV; i++) {
          vx[i] += fx[i] * h; vy[i] += fy[i] * h;
          x[i] += vx[i] * h; y[i] += vy[i] * h;
        }
      }

      // plasticity while soft; very slow return of the rest shape
      for (i = 0; i < NV; i++) {
        var sv2 = se[i];
        rx[i] += (x[i] - rx[i]) * sv2 * sv2 * 0.5 * dt;
        ry[i] += (y[i] - ry[i]) * sv2 * sv2 * 0.5 * dt;
        rx[i] += (ox[i] - rx[i]) * 0.025 * dt * (1 - sv2);
        ry[i] += (oy[i] - ry[i]) * 0.025 * dt * (1 - sv2);
        var gdx = rx[i] - ox[i], gdy = ry[i] - oy[i], gl = Math.hypot(gdx, gdy);
        if (gl > 0.38) { rx[i] = ox[i] + gdx * 0.38 / gl; ry[i] = oy[i] + gdy * 0.38 / gl; }
      }
    };

    var OX = new Float32Array(SEG), OY = new Float32Array(SEG);
    var IX = new Float32Array(SEG), IY = new Float32Array(SEG);

    this.draw = function (ctx, px) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 0.8 * px;
      for (k = 0; k < nt; k++) {
        var a = T[k * 3], b = T[k * 3 + 1], c = T[k * 3 + 2];
        var sa = (se[a] + se[b] + se[c]) / 3, la = (lit[a] + lit[b] + lit[c]) / 3;
        var gx = (x[a] + x[b] + x[c]) / 3, gy = (y[a] + y[b] + y[c]) / 3;
        var sm = clamp(0.42 - 0.22 * Math.hypot(gx, gy) - 0.18 * (gx * 0.55 + gy * 0.85), 0.05, 0.8);
        var v = lerp(tsh[k], sm, sa * 0.9) + la * 0.18;
        ctx.beginPath();
        ctx.moveTo(x[a], y[a]); ctx.lineTo(x[b], y[b]); ctx.lineTo(x[c], y[c]); ctx.closePath();
        ctx.fillStyle = col(SILVER, 0.03 + 0.2 * v);
        ctx.fill();
        var ea = 0.3 * (1 - sa) * (1 - sa) + la * 0.12;
        if (ea > 0.02) {
          ctx.strokeStyle = col(la > 0.3 ? ICE : BRIGHT, ea);
          ctx.stroke();
        }
      }

      // soft regions: a faint inner luminosity
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < NV; i++) {
        if (se[i] < 0.15) continue;
        var g = ctx.createRadialGradient(x[i], y[i], 0, x[i], y[i], 0.24);
        g.addColorStop(0, col(SILVER, 0.06 * se[i]));
        g.addColorStop(1, col(SILVER, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x[i], y[i], 0.24, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // outline: straight facets where rigid, a smooth curve where soft
      for (k = 0; k < SEG; k++) { OX[k] = x[OUT + k]; OY[k] = y[OUT + k]; }
      ctx.lineWidth = 1.1 * px;
      for (k = 0; k < SEG; k++) {
        var k1 = (k + 1) % SEG, k0 = (k + SEG - 1) % SEG;
        var rig = 1 - (se[OUT + k] + se[OUT + k1]) * 0.5;
        if (rig > 0.03) {
          ctx.beginPath(); ctx.moveTo(OX[k], OY[k]); ctx.lineTo(OX[k1], OY[k1]);
          ctx.strokeStyle = col(BRIGHT, 0.42 * rig + 0.04);
          ctx.stroke();
        }
        var sf = se[OUT + k];
        if (sf > 0.03) {
          ctx.beginPath();
          ctx.moveTo((OX[k0] + OX[k]) / 2, (OY[k0] + OY[k]) / 2);
          ctx.quadraticCurveTo(OX[k], OY[k], (OX[k] + OX[k1]) / 2, (OY[k] + OY[k1]) / 2);
          ctx.strokeStyle = col(BRIGHT, 0.5 * sf);
          ctx.stroke();
        }
      }

      // depth: an inner refracted contour, a rim reflection and a soft specular
      var INNER = 1 + (RINGS - 2) * SEG;
      for (k = 0; k < SEG; k++) { IX[k] = x[INNER + k]; IY[k] = y[INNER + k]; }
      ctx.beginPath(); smoothClosed(ctx, IX, IY, SEG);
      ctx.lineWidth = 0.8 * px; ctx.strokeStyle = col(SILVER, 0.08); ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      var r0 = Math.round(SEG * 0.36), r1 = Math.round(SEG * 0.62);
      ctx.beginPath();
      ctx.moveTo(OX[r0] * 0.94, OY[r0] * 0.94);
      for (k = r0 + 1; k <= r1; k++) ctx.lineTo(OX[k] * 0.94, OY[k] * 0.94);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3 * px; ctx.strokeStyle = col(BRIGHT, 0.12); ctx.stroke();

      var spg = ctx.createRadialGradient(-0.3, -0.42, 0, -0.3, -0.42, 0.32);
      spg.addColorStop(0, col(BRIGHT, 0.13));
      spg.addColorStop(1, col(BRIGHT, 0));
      ctx.fillStyle = spg;
      ctx.beginPath(); ctx.arc(-0.3, -0.42, 0.32, 0, TAU); ctx.fill();
      ctx.restore();
    };
  }

  global.UMMaterials = {
    FLOOR: FLOOR,
    list: [Viscous, Structural, Granular, Laminar, Phase]
  };
})(window);
