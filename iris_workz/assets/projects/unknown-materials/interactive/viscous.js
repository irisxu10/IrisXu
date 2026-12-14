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

  global.ThesisViscous = Viscous;
})(window);
