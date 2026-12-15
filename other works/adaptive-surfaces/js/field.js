/* ==========================================================================
   THE ENGRAVED FIELD — one line system from habitat to banknote
   --------------------------------------------------------------------------
   Everything on a stage is drawn by ONE set of parallel engraved lines:

     natural      each line rides over the habitat's relief and swells where
                  the light catches it; in shadow it thins to nothing
                  (darkness is negative space, not a fill)
     contour      the same lines terrace into measured contour steps
     engraved     the contours resolve into interlaced guilloché, still
                  carrying the habitat's light and fracture
     banknote     a printing pass reveals Iris's final note (a DOM image
                  laid exactly over self.rect) — the lines never morph into it

   The translation front sweeps left → right; behind it the field is
   engraved, ahead of it it is still habitat. No crossfades.

   Habitat (terrain, light, biological surface, behaviour, palette) is
   supplied per denomination: the engine is the LOCK, the habitat the CHANGE.

   AS.Field(canvas, habitat) → { resize, render(state), rect, gap, toScreen, pressEdge }
   ========================================================================== */

window.AS = window.AS || {};

AS.noise = function (seed) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const perm = new Uint8Array(512), val = new Float32Array(256), a = [];
  for (let i = 0; i < 256; i++) { a.push(i); val[i] = rnd() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = a[i & 255];
  return function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const A = val[perm[perm[X] + Y]], B = val[perm[perm[X + 1] + Y]];
    const C = val[perm[perm[X] + Y + 1]], D = val[perm[perm[X + 1] + Y + 1]];
    return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v;
  };
};

AS.Field = function (canvas, habitat) {
  const ctx = canvas.getContext('2d');
  const H = habitat;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ASPECT = AS.ASPECT || 1.75;

  const self = { w: 0, h: 0, dpr: 1, gap: 7, step: 5, rect: null };

  self.resize = function (W, Hh) {
    const r = W ? { width: W, height: Hh } : canvas.getBoundingClientRect();
    self.w = Math.max(1, Math.round(r.width));
    self.h = Math.max(1, Math.round(r.height));
    self.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(self.w * self.dpr);
    canvas.height = Math.round(self.h * self.dpr);
    const small = Math.min(self.w, self.h);
    self.gap = Math.max(6, Math.min(9.5, small / 100));
    self.step = self.w < 700 ? 4 : 5;
    // the note: true proportions, centred in the stage
    const narrow = self.w < 700;
    const nw = narrow ? self.w * 0.9 : Math.min(self.w * 0.58, self.h * 0.48 * ASPECT, 900);
    const nh = nw / ASPECT;
    self.rect = { x: Math.round((self.w - nw) / 2), y: Math.round(self.h * (narrow ? 0.4 : 0.45) - nh / 2), w: Math.round(nw), h: Math.round(nh) };
  };

  /* quiet zones: where text sits, the engraving thins to negative space */
  self.quietFrom = function (els) {
    const c = canvas.getBoundingClientRect();
    return els.filter(Boolean).map((el) => {
      const r = el.getBoundingClientRect();
      return r.width && r.height
        ? { x: r.left - c.left - 18, y: r.top - c.top - 12, w: r.width + 36, h: r.height + 24 } : null;
    }).filter(Boolean);
  };

  self.toWall = (x, y, cam) => [cam.u + (x - self.w / 2) / cam.S, cam.v + (y - self.h / 2) / cam.S];
  self.toScreen = (u, v, cam) => [self.w / 2 + (u - cam.u) * cam.S, self.h / 2 + (v - cam.v) * cam.S];

  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const BEH = H.behaviour || 'grip';

  /* ------------------------------------------------------------------
     Build the line geometry for the current state.
     famA all lines · famB the interlacing guilloché (engraved only)
     famS shed layers (snake: an old surface left behind)
     ------------------------------------------------------------------ */
  function build(st) {
    const { w, h, gap: G, step } = self;
    const cam = st.cam, A = G * 1.55;
    const R = self.rect;
    const bandC = R.y + R.h / 2, bandH = R.h * 0.5;
    const lam = Math.max(220, w * 0.2);
    const front = st.front == null ? -1 : st.front;
    const ld = H.light, lpool = st.lamp || ld;
    const e = 0.0025;
    const t = st.t || 0;
    const contacts = st.contacts || [];
    const CR = G * 7.5 * (H.contactR || 1), CR2 = CR * CR;
    const foot = H.surface && st.foot > 0 ? H.surface : null;
    const fbox = foot ? foot.box(cam, self) : null;
    const rk = (foot && foot.rk) || [0.8, 0.35];
    const quiet = st.quiet || [], QF = 46;
    const FW = 0.42;
    const shadeK = H.shadeK || 0.055;
    const lightAt = H.lightAt;

    const famA = [], famB = [], famS = [];
    const j0 = -3, j1 = Math.ceil(h / G) + 3;
    const off = ((cam.v * cam.S) % G + G) % G;

    for (let j = j0; j <= j1; j++) {
      const y0 = j * G - off;
      const jj = j + Math.round((cam.v * cam.S) / G);
      const topA = [], botA = [], topB = [], botB = [], topS = [], botS = [];
      let anyB = false, anyS = false;
      const envE = sstep(bandH * 1.75, bandH * 0.95, Math.abs(y0 - bandC));

      for (let x = -step; x <= w + step; x += step) {
        const xn = x / w;
        let m = clamp01((front - xn) / FW); m = m * m * (3 - 2 * m);
        if (m > 0.5) m = 0.5 + (m - 0.5) * envE;

        // --- habitat
        const u = cam.u + (x - w / 2) / cam.S, v = cam.v + (y0 - h / 2) / cam.S;
        const T = H.terrain(u, v, t, xn);
        let hgt = T.h;
        const du = u - lpool.u, dv = v - lpool.v, dl = Math.hypot(du, dv) || 1;
        const lu = du / dl, lv = dv / dl;
        const slope = (hgt - H.terrain(u - lu * e, v - lv * e, t, xn).h) / e;
        const shade = clamp01(0.5 + shadeK * slope);
        let pool = lpool.k * Math.exp(-(dl * dl) / (lpool.r * lpool.r));
        if (lightAt) pool *= lightAt(u, v, t);
        let B = Math.pow(pool * (0.2 + 0.8 * shade), 1.3) * (1 - 0.92 * T.crack);

        // --- biological surface (emerges inside the same line field)
        let insideK = 0;
        if (foot && x >= fbox[0] && x <= fbox[2] && y0 >= fbox[1] && y0 <= fbox[3]) {
          const F = foot.at(u, v);
          if (F.inside > 0.001) {
            const k = F.inside * st.foot;
            insideK = k;
            const F2 = foot.at(u - lu * e, v - lv * e);
            const fslope = ((F.dome + F.ridge * 0.4) - (F2.dome + F2.ridge * 0.4)) / e;
            const fsh = clamp01(0.55 + 0.03 * fslope);
            hgt = lerp(hgt, F.dome * 0.7 + F.ridge * 0.3, k);
            B = lerp(B, Math.pow(Math.min(1.4, pool) * (0.2 + 0.8 * fsh), 1.15) * (rk[0] + rk[1] * F.ridge), k);
          }
        }

        // --- three geometries of the same line
        const yN = y0 - hgt * A;
        const q = 0.22, kq = hgt / q, fl = Math.floor(kq);
        const yC = y0 - (fl + sstep(0.35, 0.65, kq - fl)) * q * A;
        const yE = y0 - hgt * A * 0.95 + envE * (0.85 * G * Math.sin((2 * Math.PI * x) / lam + jj * 0.43)
                              + 0.3 * G * Math.sin((2 * Math.PI * x) / (lam * 0.31) - jj * 0.8));
        let y = m < 0.5 ? lerp(yN, yC, m * 2) : lerp(yC, yE, (m - 0.5) * 2);

        const wN = B * G * 0.8;
        const wC = 0.03 + B * G * 0.42;
        const wE = (0.25 + 1.9 * Math.min(B, 1.2)) * envE;
        let wd = m < 0.5 ? lerp(wN, wC, m * 2) : lerp(wC, wE, (m - 0.5) * 2);
        const gr = T.grain == null ? 1 : 0.62 + 0.76 * clamp01(0.5 + 0.9 * T.grain);
        wd *= lerp(gr, 1, m * 0.8);

        // --- behaviour: how this surface answers a point of contact
        let catchW = 0, shedK = 0;
        for (let c = 0; c < contacts.length; c++) {
          const ct = contacts[c];
          if (ct.s < 0.003) continue;
          const dx = x - ct.x, dy = y - ct.y;
          if (BEH === 'channel') {                       // lines converge into a channel along the drag
            const ex = dx / (CR * 2.4), ey = dy / CR, e2 = ex * ex + ey * ey;
            if (e2 > 1) continue;
            const f = 1 - e2, f2 = f * f * ct.s * (1 - 0.8 * m);
            y -= dy * 0.6 * f2; catchW += f2 * 0.5;
            continue;
          }
          const d2 = dx * dx + dy * dy, cr2 = ct.r ? ct.r * ct.r : CR2;
          if (d2 > cr2) continue;
          const f = 1 - d2 / cr2, f2 = f * f * ct.s * (1 - 0.8 * m) * (ct.hollow ? 1 - insideK : 1);
          if (BEH === 'grip') {                          // lines catch, hold, stretch toward the contact
            let pull = (ct.y - y) * 0.5 * f2;
            if (pull > G * 1.5) pull = G * 1.5; else if (pull < -G * 1.5) pull = -G * 1.5;
            y += pull; catchW += f2;
          } else if (BEH === 'deflect') {                // the current parts around a protected space
            y += (ct.r ? ct.r * 0.09 : G * 2.6) * f2 * Math.tanh(dy / (G * 1.1));
            wd *= 1 - 0.55 * f2;
          } else if (BEH === 'shed') {                   // a thin renewed line; the old layer lifts off
            wd *= 1 - 0.6 * f2; shedK = Math.max(shedK, f2);
          }
          // 'shift' changes colour only (see render)
        }
        wd += catchW * 0.9;

        let qk = 1;
        for (let k = 0; k < quiet.length; k++) {
          const r = quiet[k];
          const dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - y0, 0, y0 - r.y - r.h);
          const d = Math.hypot(dx, dy);
          if (d < QF) qk *= 0.12 + 0.88 * (d / QF) * (d / QF);
        }
        wd *= qk;
        const hw = Math.max(0, wd) / 2;
        topA.push(x, y - hw); botA.push(x, y + hw);

        if (BEH === 'shed') {
          const sh = shedK * (0.5 + 0.9 * Math.min(B, 1)) * G * 0.28 * qk;
          const ys = y - G * (0.35 + 0.25 * shedK);
          topS.push(x, ys - sh / 2); botS.push(x, ys + sh / 2);
          if (sh > 0.05) anyS = true;
        }

        // --- family B: the interlacing guilloché, born in the engraving
        if (m > 0.55) {
          const kB = (m - 0.55) / 0.45;
          const yb = y0 + G / 2 - hgt * A * 0.95 + envE * (0.85 * G * Math.sin((2 * Math.PI * x) / lam - jj * 0.43 + Math.PI)
                                         + 0.3 * G * Math.sin((2 * Math.PI * x) / (lam * 0.31) + jj * 0.8));
          const hb = Math.max(0, (0.2 + 1.5 * Math.min(B, 1.2)) * envE * kB * qk) / 2;
          topB.push(x, yb - hb); botB.push(x, yb + hb); anyB = true;
        } else if (anyB) {
          topB.push(x, y0); botB.push(x, y0);
        }
      }
      famA.push(ribbon(topA, botA));
      if (anyB) famB.push(ribbon(topB, botB));
      if (anyS) famS.push(ribbon(topS, botS));
    }
    return { famA, famB, famS };
  }

  function ribbon(top, bot) {
    const p = new Path2D();
    p.moveTo(top[0], top[1]);
    for (let i = 2; i < top.length; i += 2) p.lineTo(top[i], top[i + 1]);
    for (let i = bot.length - 2; i >= 0; i -= 2) p.lineTo(bot[i], bot[i + 1]);
    p.closePath();
    return p;
  }

  /* the colour of the printing pass: natural → contour → engraved */
  function passStyle(front, P, alpha) {
    let nat = rgba(P.natural, alpha);
    if (P.columns) {                                    // opening: five colour signatures, left → right
      const g = ctx.createLinearGradient(0, 0, self.w, 0);
      P.columns.forEach((c, i) => g.addColorStop(i / (P.columns.length - 1), rgba(c, alpha)));
      nat = g;
    }
    if (front == null || front < -0.02) return nat;
    const x0 = (front - 0.42) * self.w, x1 = front * self.w;
    const g = ctx.createLinearGradient(x0, 0, Math.max(x0 + 1, x1), 0);
    g.addColorStop(0, rgba(P.engravedA, alpha));
    g.addColorStop(0.5, rgba(P.contour, alpha));
    g.addColorStop(1, rgba(P.natural, alpha));
    return g;
  }

  /* the press edge of the printing pass: one wavering edge (paper feed),
     returned as a CSS polygon in percent of the note, for the DOM note */
  const _st = AS.noise(33);
  self.pressEdge = function (paper) {
    const R = self.rect;
    if (paper >= 1) return 'none';
    if (paper <= 0) return 'polygon(0 0, 0 0, 0 100%, 0 100%)';
    const amp = Math.min(12, R.w * 0.015), fx = -amp + (R.w + 2 * amp) * paper;
    const pts = ['0 0'];
    for (let y = 0; y <= R.h; y += Math.max(6, R.h / 40)) {
      const x = fx + amp * _st(y / 90, 0.5);
      pts.push(`${((x / R.w) * 100).toFixed(2)}% ${((y / R.h) * 100).toFixed(2)}%`);
    }
    pts.push(`${(((fx + amp * _st(R.h / 90, 0.5)) / R.w) * 100).toFixed(2)}% 100%`, '0 100%');
    return `polygon(${pts.join(',')})`;
  };

  /* ------------------------------------------------------------------
     render(state)
       cam {u,v,S}     where we look and how close (px per habitat unit)
       t               seconds of ambient time (water, canopy, ground)
       lamp            optional override of the light pool
       foot 0–1        biological surface emergence
       contacts []     {x, y, s} screen-space points of contact
       front           printing-pass position (0–1 of the width), or null
       paper 0–1       how much of the note has been printed (DOM)
       outside 0–1     how much of the habitat remains around the note
       chroma 0–1      chromatic migration (chameleon)
       intro 0–1       line weight growth (opening)
       inspect         {light, turn (0–π)}
     ------------------------------------------------------------------ */
  self.render = function (st) {
    const { w, h, dpr } = self, P = H.palette, R = self.rect;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = P.ground;
    ctx.fillRect(0, 0, w, h);

    const ins = st.inspect || {};
    const geo = build(st);
    const intro = st.intro == null ? 1 : st.intro;
    const out = st.outside == null ? 1 : st.outside;

    ctx.globalAlpha = intro * (0.12 + 0.88 * out);
    ctx.fillStyle = passStyle(st.front, P, 0.92);
    geo.famA.forEach((p) => ctx.fill(p));
    if (geo.famS.length) {
      ctx.fillStyle = rgba(P.contour, 0.55);
      geo.famS.forEach((p) => ctx.fill(p));
    }
    if (geo.famB.length) {
      ctx.fillStyle = rgba(P.engravedB, 0.85);
      geo.famB.forEach((p) => ctx.fill(p));
    }

    // chromatic migration: colour moves through the lines, region by region
    if (H.shiftColours) {
      const C = H.shiftColours, t = st.t || 0;
      const regions = [];
      const amb = st.chroma == null ? 0.4 : st.chroma;
      if (amb > 0) {
        for (let i = 0; i < 3; i++) {
          regions.push({
            x: w * (0.5 + 0.38 * Math.sin(t * 0.045 + i * 2.1)), y: h * (0.5 + 0.34 * Math.cos(t * 0.037 + i * 1.7)),
            r: Math.max(w, h) * 0.26, c: C[i % C.length], a: 0.5 * amb,
          });
        }
      }
      (st.contacts || []).forEach((ct, i) => {
        if (ct.s > 0.01) regions.push({ x: ct.x, y: ct.y, r: self.gap * 22, c: C[(i + Math.floor(t / 6)) % C.length], a: 0.85 * ct.s });
      });
      regions.forEach((g) => {
        const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
        gr.addColorStop(0, rgba(g.c, g.a.toFixed(3)));
        gr.addColorStop(1, rgba(g.c, 0));
        ctx.fillStyle = gr;
        geo.famA.forEach((p) => ctx.fill(p));
      });
    }
    ctx.globalAlpha = 1;

    // inspection, in the room around the note (the note itself is DOM)
    if ((st.paper || 0) > 0) {
      if (ins.light > 0) {                            // held against light: the surround falls away
        ctx.fillStyle = `rgba(0,0,0,${(0.5 * ins.light).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      const sx = Math.abs(Math.cos(ins.turn || 0));
      if (ins.turn && sx < 0.1) {                     // edge-on: the paper's thickness
        ctx.fillStyle = rgba(P.edge || [240, 235, 225], 0.9);
        ctx.fillRect(R.x + R.w / 2 - 0.75, R.y, 1.5, R.h);
      }
    }
  };

  self.resize();
  return self;
};

/* ==========================================================================
   CONTACTS — how a surface takes hold, and lets go
   A contact forms where the pointer rests, holds while the pointer stays
   near it, and releases slowly once the pointer leaves. Exponential
   approach only: no springs, no overshoot.
   ========================================================================== */
AS.Contacts = function (opts) {
  const o = Object.assign({ radius: 34, attach: 220, release: 700, max: 7 }, opts);
  const list = [];
  let last = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    list,
    touch(x, y) {
      const cur = list.find((c) => c.target === 1);
      if (cur && Math.hypot(cur.x - x, cur.y - y) < o.radius) return;
      if (cur) cur.target = 0;
      list.push({ x, y, s: reduce ? 1 : 0, target: 1 });
      while (list.length > o.max) list.shift();
    },
    lift() { list.forEach((c) => { c.target = 0; }); },
    clear() { list.length = 0; last = 0; },
    step(now) {
      const dt = Math.min(64, now - (last || now)); last = now;
      let busy = false;
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i], tau = c.target ? o.attach : o.release;
        c.s = reduce ? c.target : c.s + (c.target - c.s) * (1 - Math.exp(-dt / tau));
        if (Math.abs(c.target - c.s) > 0.004) busy = true;
        else c.s = c.target;
        if (c.target === 0 && c.s < 0.004) list.splice(i, 1);
      }
      if (!busy) last = 0;
      return busy;
    },
  };
};
