/* ==========================================================================
   HABITATS — what CHANGES per denomination (the engine in field.js is the LOCK)
   --------------------------------------------------------------------------
   Each habitat supplies:
     terrain(u, v, t) → { h, crack, grain }   the habitat material as a height field
     light, closeLight  { u, v, r, k }        the light pool (field scale / close range)
     lightAt(u, v, t)   optional              light structure: caustics, dapple…
     shadeK             relief contrast       (hard sun > night lamp > water)
     surface            biological surface    an SDF in habitat units that emerges
                                              inside the same line field
     behaviour          grip | deflect | channel | shift | shed
     ambient            true → the environment moves slowly while on screen
     palette            ground, natural (about 25 % colour), contour, engraved A / B

   Habitat units: about 1.3 fill the screen at field scale.
   Everything is procedural; no photographs are used.
   ========================================================================== */

window.AS = window.AS || {};

(function () {
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const TAU = Math.PI * 2;

  function hash2(i, j, s) {
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // faceted cells at one scale → { plane height, fracture (0–1 at cell borders) }
  function facets(u, v, sc, seed, edge) {
    const x = u * sc, y = v * sc, xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, cx = 0, cy = 0, ci = 0, cj = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = xi + i, b = yi + j;
      const px = a + 0.15 + 0.7 * hash2(a, b, seed), py = b + 0.15 + 0.7 * hash2(a, b, seed + 1);
      const d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < d1) { d2 = d1; d1 = d; cx = px; cy = py; ci = a; cj = b; } else if (d < d2) d2 = d;
    }
    const gx = hash2(ci, cj, seed + 2) * 2 - 1, gy = hash2(ci, cj, seed + 3) * 2 - 1, base = hash2(ci, cj, seed + 4);
    const plane = base * 0.6 + (gx * (x - cx) + gy * (y - cy)) * 0.55;
    const gap = Math.sqrt(d2) - Math.sqrt(d1);
    return { plane, frac: sstep(edge, 0, gap), d1: Math.sqrt(d1) };
  }
  function capsule(px, py, ax, ay, bx, by, r) {
    const pax = px - ax, pay = py - ay, bax = bx - ax, bay = by - ay;
    const hh = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay));
    return Math.hypot(pax - bax * hh, pay - bay * hh) - r;
  }
  function smin(a, b, k) { const h = clamp01(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h); }
  // screen bounding box of a surface around a centre (habitat units)
  const boxer = (cx, cy, rx, ry) => (cam, field) => {
    const [x0, y0] = field.toScreen(cx - rx, cy - ry, cam);
    const [x1, y1] = field.toScreen(cx + rx, cy + ry, cam);
    return [x0, y0, x1, y1];
  };

  /* ==================================================================
     GECKO — night wall: fractured stone in faceted planes
     ================================================================== */
  function stone(seed, crackScale) {
    const n = AS.noise(seed);
    const cs = crackScale || 1;
    return function terrain(u, v) {
      const wu = u + n(u * 9 + 3, v * 9) * 0.012, wv = v + n(u * 9, v * 9 - 5) * 0.012;
      const big = facets(wu, wv, 3.1 * cs, seed, 0.05);
      const mid = facets(wu, wv, 8.5 * cs, seed + 11, 0.035);
      const w1 = n(u * 1.6 + 3.1, v * 1.6 - 1.7);
      const weather = n(u * 22 + 11, v * 22 - 7) * 0.6 + n(u * 55 - 3, v * 55 + 9) * 0.4;
      const r2 = 1 - Math.abs(n(wu * 14 * cs - 4, wv * 14 * cs + 6));
      const micro = 0.55 * sstep(0.965, 0.997, r2);
      const crack = Math.min(1, big.frac + 0.55 * mid.frac * (1 - big.frac) + micro);
      const h = w1 * 0.35 + big.plane * 0.5 + mid.plane * 0.16 + weather * 0.07 - crack * 0.42;
      return { h, crack, grain: weather };
    };
  }

  /* gecko foot — palm, five splayed toes, expanded pads with lamellae */
  function geckoFoot(cx, cy, fs) {
    const toes = [
      { a: -163, l: 1.0 }, { a: -124, l: 1.42 }, { a: -93, l: 1.62 }, { a: -57, l: 1.4 }, { a: -18, l: 1.08 },
    ].map((t) => {
      const r = (t.a * Math.PI) / 180, dx = Math.cos(r), dy = Math.sin(r);
      const tip = [cx + dx * t.l * fs, cy + dy * t.l * fs];
      const pad0 = [tip[0] - dx * 0.62 * fs, tip[1] - dy * 0.62 * fs];
      return { dx, dy, tip, pad0 };
    });
    const limb = [cx + Math.cos(1.95) * 1.9 * fs, cy + Math.sin(2.05) * 1.25 * fs];
    const reach = 2.2 * fs;
    return {
      rk: [0.8, 0.35],
      box: boxer(cx, cy + reach * 0.1, reach, reach * 1.1),
      anchors() { return toes.map((t) => [(t.tip[0] + t.pad0[0]) / 2, (t.tip[1] + t.pad0[1]) / 2]); },
      at(u, v) {
        let d = Math.hypot(u - cx, v - cy) - 0.5 * fs;
        d = smin(d, capsule(u, v, cx, cy, limb[0], limb[1], 0.34 * fs), 0.25 * fs);
        let padD = 1e9, ridge = 0;
        for (const t of toes) {
          d = smin(d, capsule(u, v, cx, cy, t.pad0[0], t.pad0[1], 0.13 * fs), 0.12 * fs);
          const pd = capsule(u, v, t.pad0[0], t.pad0[1], t.tip[0], t.tip[1], 0.24 * fs);
          d = smin(d, pd, 0.1 * fs);
          if (pd < padD) {
            padD = pd;
            const along = ((u - t.tip[0]) * -t.dx + (v - t.tip[1]) * -t.dy) / fs;
            ridge = 0.5 + 0.5 * Math.cos((along / 0.075) * TAU);
          }
        }
        const sd = d / fs;
        const pad = sstep(0.04, -0.06, padD / fs);
        return { inside: sstep(0.05, -0.05, sd), dome: Math.sqrt(clamp01(-sd / 0.32)), ridge: ridge * pad };
      },
    };
  }

  /* ==================================================================
     TURTLE — open water over sand; moving caustic light; a shell
     ================================================================== */
  function seabed(seed) {
    const n = AS.noise(seed);
    return function terrain(u, v) {
      const swell = n(u * 1.3 + 2, v * 1.3 - 4);
      const ph = (u * 0.8 + v * 0.6) * 19 + 1.1 * n(u * 2.2 + 5, v * 2.2);
      const s = ph - Math.floor(ph);
      const ripple = s < 0.7 ? s / 0.7 : (1 - s) / 0.3;            // asymmetric sand ripple
      const grain = n(u * 48 - 3, v * 48 + 1);
      const h = 0.42 * swell + 0.06 * ripple * sstep(-0.4, 0.2, n(u * 3 - 7, v * 3)) + 0.03 * grain;
      return { h, crack: 0, grain };
    };
  }
  function caustics(seed) {
    const n = AS.noise(seed);
    return function lightAt(u, v, t) {
      const tt = t || 0;
      const a = n(u * 6.5 + tt * 0.045, v * 6.5 - tt * 0.03);
      const b = n(u * 8.4 - tt * 0.035 + 5, v * 8.4 + tt * 0.04 + 2);
      const net = Math.pow(1 - Math.abs(a), 7) * 0.7 + Math.pow(1 - Math.abs(b), 7) * 0.55;
      const ray = Math.pow(0.5 + 0.5 * Math.sin(u * 7 + v * 2.4 + 0.8 * n(u * 0.9, tt * 0.02)), 3);
      return 0.26 + 1.3 * net + 0.26 * ray * (1 - clamp01(v * 0.8));
    };
  }
  /* a shell from above: vertebral and costal plates inside a ring of
     marginals; head and flippers leave the plates (shell geometry) */
  function shell(cx, cy, a, b) {
    const parts = [
      [cx + a * 1.02, cy - b * 0.05, cx + a * 1.42, cy - b * 0.12, b * 0.26],         // head
      [cx + a * 0.55, cy - b * 0.82, cx + a * 0.98, cy - b * 1.75, b * 0.2],          // front flippers
      [cx + a * 0.55, cy + b * 0.82, cx + a * 0.98, cy + b * 1.75, b * 0.2],
      [cx - a * 0.72, cy - b * 0.7, cx - a * 1.02, cy - b * 1.12, b * 0.15],          // rear flippers
      [cx - a * 0.72, cy + b * 0.7, cx - a * 1.02, cy + b * 1.12, b * 0.15],
    ];
    return {
      rk: [0.4, 0.8],
      box: boxer(cx + a * 0.2, cy, a * 1.75, b * 2.0),
      // the current parts around the whole shell (a hollow contact: the shell itself is not pushed)
      anchors() { return [[cx + a * 0.15, cy, a * 1.9]]; },
      at(u, v) {
        const x = (u - cx) / a, y = (v - cy) / b, rr = Math.hypot(x, y);
        let limbD = 1e9;
        for (const p of parts) limbD = Math.min(limbD, capsule(u, v, p[0], p[1], p[2], p[3], p[4]));
        const sd = Math.min((rr - 1) * Math.min(a, b), limbD);
        const inside = sstep(0.006, -0.006, sd);
        if (inside < 0.001) return { inside: 0, dome: 0, ridge: 0.5 };
        if (rr > 1.0) {                                          // skin of head and flippers: fine scales
          return { inside, dome: 0.35 * sstep(0, -0.03, limbD), ridge: 0.5 + 0.35 * Math.sin(u * 300) * Math.sin(v * 300) };
        }
        let border, ring, dome = Math.sqrt(clamp01(1 - rr * rr));
        const ay = Math.abs(y), wv = 0.27 - 0.06 * x * x;          // half-width of the vertebral row
        if (rr > 0.8) {                                          // marginal ring
          const ang = (Math.atan2(y, x) / TAU) * 24, f = ang - Math.floor(ang);
          border = Math.max(sstep(0.05, 0, Math.abs(rr - 0.82)), sstep(0.07, 0, Math.min(f, 1 - f)));
          ring = Math.min(f, 1 - f) * 2;
        } else if (ay < wv) {                                    // five vertebral plates, chevron edges
          const xb = x - 0.14 * (ay / wv), g = (xb + 0.98) / 0.39, f = g - Math.floor(g);
          border = Math.max(sstep(0.07, 0, Math.min(f, 1 - f)), sstep(0.03, 0, Math.abs(ay - wv)));
          ring = Math.min(Math.min(f, 1 - f) * 2, (wv - ay) / wv);
        } else {                                                 // four costal plates each side, radiating
          const th = Math.atan2(ay, x), g = (th - 0.32) / 0.64, f = g - Math.floor(g);
          border = Math.max(sstep(0.06, 0, Math.min(f, 1 - f)), sstep(0.03, 0, Math.abs(ay - wv)));
          ring = Math.min(Math.min(f, 1 - f) * 2, (0.8 - rr) * 4);
        }
        dome += 0.035 * Math.cos(clamp01(ring) * 26);             // growth rings inside each plate
        return { inside, dome: dome * 0.85 - border * 0.25, ridge: 1 - border };
      },
    };
  }

  /* ==================================================================
     THORNY DEVIL — red-earth desert under a hard sun; spines, channels
     ================================================================== */
  function desert(seed) {
    const n = AS.noise(seed);
    return function terrain(u, v) {
      const dune = n(u * 1.25 + 1, v * 1.25 + 3);
      const ph = (u + 0.42 * v) * 58 + 2.6 * n(u * 2.4 - 4, v * 2.4 + 6);
      const ripple = 0.5 + 0.5 * Math.sin(TAU * ph + 0.7 * Math.sin(TAU * ph));   // wind-sorted, asymmetric
      const crustM = sstep(0.4, 0.56, n(u * 2.1 + 9, v * 2.1 - 2));
      const crust = facets(u + n(u * 20, v * 20) * 0.006, v, 11, seed, 0.045);
      const grain = n(u * 70 + 3, v * 70 - 9) * 0.7 + n(u * 140, v * 140) * 0.3;
      const pebble = sstep(0.62, 0.8, n(u * 26 - 11, v * 26 + 4)) * (1 - crustM);
      const h = 0.48 * dune + 0.035 * ripple * sstep(-0.3, 0.4, n(u * 4 + 2, v * 4 - 3)) * (1 - crustM) + crustM * (0.12 * crust.plane - 0.22 * crust.frac) + 0.12 * pebble;
      return { h, crack: crustM * crust.frac * 0.9, grain };
    };
  }
  /* skin: conical spines on a hex lattice, larger along the dorsal ridge,
     with grooves (channels) between the scales */
  function spines(cx, cy, a, b) {
    const S = 0.044, R3 = Math.sqrt(3);
    return {
      rk: [0.45, 0.75],
      box: boxer(cx, cy, a * 1.08, b * 1.15),
      anchors() { return [[cx - a * 0.6, cy + b * 0.12], [cx - a * 0.2, cy + b * 0.05], [cx + a * 0.2, cy - b * 0.02], [cx + a * 0.6, cy - b * 0.1]]; },
      at(u, v) {
        const x = (u - cx) / a, y = (v - cy) / b;
        const e = x * x + y * y;
        const inside = sstep(1.04, 0.88, e);
        if (inside < 0.001) return { inside: 0, dome: 0, ridge: 0.5 };
        const q = (u - cx) / S, r = (v - cy) / (S * R3 / 2);
        let best = 1e9, bx = 0, by = 0, sec = 1e9;
        const rj = Math.round(r);
        for (let j = rj - 1; j <= rj + 1; j++) {
          const off = (j & 1) ? 0.5 : 0;
          const iq = Math.round(q - off);
          for (let i = iq - 1; i <= iq + 1; i++) {
            const px = i + off + 0.18 * (hash2(i, j, 5) - 0.5), py = j + 0.18 * (hash2(i, j, 6) - 0.5);
            const d = Math.hypot(q - px, (r - py) * R3 / 2);
            if (d < best) { sec = best; best = d; bx = px; by = py; } else if (d < sec) sec = d;
          }
        }
        const ny = (by * (S * R3 / 2)) / b;
        const ridgeLine = Math.exp(-(ny * ny) / 0.05);
        const size = 0.35 + 0.95 * ridgeLine * (0.6 + 0.4 * hash2(Math.round(bx * 2), Math.round(by), 9));
        // a cone with linear flanks and a point, standing in granular skin
        const cone = Math.max(0, 1 - best / (0.4 * (0.6 + 0.6 * size)));
        const gran = Math.sin(u * 900) * Math.sin(v * 900);
        const groove = sstep(0.08, 0, sec - best);
        const dome = Math.sqrt(clamp01(1 - e)) * 0.35 + cone * size * 1.25 + 0.05 * gran - groove * 0.16;
        return { inside, dome, ridge: clamp01(0.42 + cone * 0.75 + 0.12 * gran - groove * 0.45) };
      },
    };
  }

  /* ==================================================================
     CHAMELEON — canopy: leaf planes, veins, a branch; dappled light
     ================================================================== */
  function canopy(seed) {
    const n = AS.noise(seed);
    const SC = 3.4;
    const cells = new Map();   // leaf parameters per grid cell, computed once
    const leaf = (a, b) => {
      const key = a * 4096 + b;
      let c = cells.get(key);
      if (!c) {
        const ang = (hash2(a, b, seed + 2) - 0.5) * 1.6 + 0.3, L = 0.9 + 0.5 * hash2(a, b, seed + 3);
        c = { ccx: a + 0.5 + 0.5 * (hash2(a, b, seed) - 0.5), ccy: b + 0.5 + 0.5 * (hash2(a, b, seed + 1) - 0.5),
          ca: Math.cos(ang), sa: Math.sin(ang), L, W: L * (0.27 + 0.1 * hash2(a, b, seed + 4)), z: hash2(a, b, seed + 5) };
        cells.set(key, c);
      }
      return c;
    };
    return function terrain(u, v) {
      const gx = u * SC, gy = v * SC, xi = Math.floor(gx), yi = Math.floor(gy);
      let top = -1, hgt = -0.42, vein = 0, edge = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const c = leaf(xi + i, yi + j), L = c.L, z = c.z;
        if (z < top) continue;
        const dx = gx - c.ccx, dy = gy - c.ccy;
        const lx = dx * c.ca + dy * c.sa + L / 2;
        if (lx < 0 || lx > L) continue;
        const ly = -dx * c.sa + dy * c.ca;
        const half = c.W * Math.pow(Math.sin((Math.PI * lx) / L), 0.8);
        if (Math.abs(ly) > half) continue;
        top = z;
        const across = ly / half;
        hgt = 0.1 + 0.32 * z - 0.12 * across * across + 0.06 * (lx / L);
        const mid = sstep(0.05, 0, Math.abs(ly));
        const lat = lx * 7 - Math.abs(ly) * 9, lf = lat - Math.floor(lat);
        vein = Math.max(mid, 0.6 * sstep(0.08, 0, Math.min(lf, 1 - lf)) * sstep(0.95, 0.4, Math.abs(across)));
        edge = sstep(0.82, 1, Math.abs(across));
      }
      // a branch crossing the canopy
      const bd = Math.abs(v - (0.64 + 0.18 * (u - 0.4) + 0.05 * n(u * 1.4, 3))) / 0.032;
      if (bd < 1) {
        const bark = 0.5 + 0.5 * n(u * 60, v * 9);
        const bh = 0.4 + 0.3 * Math.sqrt(1 - bd * bd) - 0.06 * bark;
        if (bh > hgt) { hgt = bh; vein = 0.3 * sstep(0.55, 0.8, bark); edge = sstep(0.8, 1, bd); top = 1; }
      }
      const grain = n(u * 50 + 2, v * 50 - 1);
      return { h: hgt - 0.1 * vein, crack: Math.max(vein * 0.75, edge * 0.6, top < 0 ? 0.55 : 0), grain };
    };
  }
  function dapple(seed) {
    const n = AS.noise(seed);
    return function lightAt(u, v, t) {
      const tt = (t || 0) * 0.012;
      const d = sstep(0.0, 0.42, n(u * 4.2 + tt, v * 4.2 - tt * 0.6)) * 0.8 + sstep(0.15, 0.5, n(u * 9 - tt, v * 9 + 4)) * 0.35;
      return 0.28 + 1.05 * d;
    };
  }
  /* the coiled tail: an archimedean spiral of bead scales */
  function coil(cx, cy, R) {
    const turns = 2.6, B = R / (turns * TAU);
    return {
      rk: [0.45, 0.75],
      box: boxer(cx, cy, R * 1.15, R * 1.15),
      anchors() { return [[cx, cy], [cx + R * 0.6, cy - R * 0.4], [cx - R * 0.5, cy + R * 0.45]]; },
      at(u, v) {
        const x = u - cx, y = v - cy;
        const r = Math.hypot(x, y), th = Math.atan2(y, x) + Math.PI;
        let best = 1e9, arc = 0, wid = 1;
        for (let k = 0; k <= turns + 1; k++) {
          const ang = th + k * TAU, rr = B * ang;
          if (rr > R * 1.02) break;
          const w = R * 0.1 * (0.35 + 0.65 * (rr / R));
          const d = Math.abs(r - rr) / w;
          if (d < best) { best = d; arc = ang * rr; wid = w; }
        }
        const inside = sstep(1.05, 0.85, best);
        if (inside < 0.001) return { inside: 0, dome: 0, ridge: 0.5 };
        const across = clamp01(best);
        const bead = 0.5 + 0.5 * Math.cos((arc / (wid * 0.55)) * Math.PI) * Math.cos(across * Math.PI * 2.2);
        return { inside, dome: Math.sqrt(1 - across * across) * 0.8 + 0.12 * bead, ridge: 0.3 + 0.7 * bead };
      },
    };
  }

  /* ==================================================================
     SNAKE — low ground: rock strata and grass in a cool, low light;
     a continuous body of scale rows (one long arc, not a wave)
     ================================================================== */
  function ground(seed) {
    const n = AS.noise(seed);
    return function terrain(u, v, t) {
      const uu = u + (t || 0) * 0.0035;                         // the ground drifts laterally, slowly
      const big = n(uu * 1.1 + 4, v * 1.1);
      const sv = (v + 0.12 * n(uu * 1.3, v * 1.3 + 2) + 0.05 * uu) * 10;
      const s = sv - Math.floor(sv), strata = s < 0.85 ? s / 0.85 : (1 - s) / 0.15;
      const rockM = sstep(0.52, 0.66, n(uu * 2.4 - 6, v * 2.4 + 5));
      const rock = facets(uu, v, 9, seed, 0.035);
      const grassM = sstep(0.18, 0.45, n(uu * 3.1 + 8, v * 3.1 - 8)) * (1 - rockM);
      const blade = Math.pow(Math.max(0, n(uu * 40, v * 40 + 3)), 2);      // low tufts
      const grain = n(uu * 64 - 2, v * 64 + 2);
      const h = 0.4 * big + 0.22 * strata * (1 - rockM) + rockM * (0.18 * rock.plane - 0.18 * rock.frac) + 0.12 * blade * grassM;
      return { h, crack: rockM * rock.frac * 0.85, grain };
    };
  }
  function scaleBody(cx, cy, hw) {
    const centre = (u) => cy + 0.55 * (u - cx) * (u - cx) - 0.06 * (u - cx);
    return {
      rk: [0.4, 0.8],
      box: (cam, field) => [-20, field.toScreen(0, cy - hw * 4, cam)[1], field.w + 20, field.toScreen(0, cy + hw * 4, cam)[1]],
      anchors() { return [-0.16, -0.06, 0.04, 0.14].map((d) => [cx + d, centre(cx + d)]); },
      at(u, v) {
        const across = (v - centre(u)) / hw;
        const inside = sstep(1.05, 0.88, Math.abs(across));
        if (inside < 0.001) return { inside: 0, dome: 0, ridge: 0.5 };
        const a = u * 52 + across * 3.2, b = u * 52 - across * 3.2;
        const fa = a - Math.floor(a), fb = b - Math.floor(b);
        const edge = Math.min(Math.min(fa, 1 - fa), Math.min(fb, 1 - fb));
        const keel = sstep(0.06, 0, Math.abs(fa - fb));
        const ridge = clamp01(sstep(0, 0.12, edge) * 0.85 + keel * 0.25);
        return { inside, dome: Math.sqrt(clamp01(1 - across * across)) * 0.85 + 0.1 * ridge, ridge };
      },
    };
  }

  /* ==================================================================
     THE FIVE HABITATS (+ the opening field)
     Colour: `natural` carries about a quarter of the note's palette; the
     engraved colours carry all of it; the note itself is always stronger.
     ================================================================== */
  const TURTLE_C = [0.72, 0.55], THORNY_C = [0.7, 0.56], CHAM_C = [0.72, 0.52], GECKO_C = [0.74, 0.58], SNAKE_C = [0.66, 0.55];

  AS.habitats = {
    turtle: {
      terrain: seabed(41),
      lightAt: caustics(42),
      light: { u: 0.55, v: 0.2, r: 0.85, k: 1.0 },
      closeLight: { u: 0.7, v: 0.45, r: 0.35, k: 1.05 },
      shadeK: 0.04,
      surface: shell(TURTLE_C[0], TURTLE_C[1], 0.08, 0.062),
      focus: { u: TURTLE_C[0] + 0.02, v: TURTLE_C[1] },
      behaviour: 'deflect', contactR: 2.1,
      ambient: true,
      palette: {
        ground: '#06110f',
        natural: [200, 216, 206], contour: [118, 196, 166],
        engravedA: [54, 172, 128], engravedB: [176, 220, 200],
        edge: [216, 224, 213],
      },
    },
    thorny: {
      terrain: desert(51),
      light: { u: 0.18, v: 0.05, r: 1.0, k: 0.86 },
      closeLight: { u: 0.5, v: 0.38, r: 0.42, k: 0.88 },
      shadeK: 0.075,
      surface: spines(THORNY_C[0], THORNY_C[1], 0.13, 0.07),
      focus: { u: THORNY_C[0], v: THORNY_C[1] },
      behaviour: 'channel', contactR: 1.4,
      palette: {
        ground: '#110c08',
        natural: [230, 200, 164], contour: [214, 150, 84],
        engravedA: [206, 118, 52], engravedB: [176, 192, 146],
        edge: [228, 219, 208],
      },
    },
    chameleon: {
      terrain: canopy(61),
      lightAt: dapple(62),
      light: { u: 0.62, v: 0.3, r: 0.8, k: 1.0 },
      closeLight: { u: 0.68, v: 0.45, r: 0.32, k: 1.08 },
      shadeK: 0.06,
      surface: coil(CHAM_C[0], CHAM_C[1], 0.085),
      focus: { u: CHAM_C[0] + 0.02, v: CHAM_C[1] },
      behaviour: 'shift', contactR: 2.4, attach: 900, release: 3200,
      ambient: true,
      shiftColours: [[214, 84, 168], [88, 196, 200], [168, 110, 220], [226, 150, 92]],
      palette: {
        ground: '#0d0913',
        natural: [214, 204, 220], contour: [180, 136, 204],
        engravedA: [198, 88, 172], engravedB: [96, 196, 198],
        edge: [221, 213, 217],
      },
    },
    gecko: {
      terrain: stone(20, 1),
      light: { u: 0.56, v: 0.34, r: 0.36, k: 1.05 },
      closeLight: { u: 0.778, v: 0.505, r: 0.17, k: 1.12 },
      shadeK: 0.055,
      surface: geckoFoot(GECKO_C[0], GECKO_C[1], 0.06),
      focus: { u: GECKO_C[0], v: GECKO_C[1] },
      behaviour: 'grip', contactR: 1,
      palette: {
        // graphite night, crimson shadow, warm directional light, a little gold
        ground: '#0e0a0a',
        natural: [222, 206, 196], contour: [208, 118, 92],
        engravedA: [214, 74, 46], engravedB: [226, 168, 92],
        edge: [232, 215, 209],
      },
    },
    snake: {
      terrain: ground(71),
      light: { u: -0.25, v: 0.5, r: 1.15, k: 0.96 },
      closeLight: { u: 0.35, v: 0.5, r: 0.5, k: 1.1 },
      shadeK: 0.085,
      surface: scaleBody(SNAKE_C[0], SNAKE_C[1], 0.05),
      focus: { u: SNAKE_C[0], v: SNAKE_C[1] },
      behaviour: 'shed', contactR: 1.3, attach: 260, release: 2400,
      ambient: true,
      palette: {
        ground: '#061015',
        natural: [198, 214, 216], contour: [112, 182, 190],
        engravedA: [44, 170, 180], engravedB: [206, 174, 104],
        edge: [218, 227, 226],
      },
    },
  };

  /* The opening: one continuous field in which the five habitats meet,
     left → right in denomination order, each with its colour signature. */
  const ORDER = ['turtle', 'thorny', 'chameleon', 'gecko', 'snake'];
  const MIX = (c, k) => c.map((x, i) => Math.round(x * k + [214, 210, 200][i] * (1 - k)));
  AS.habitats.opening = {
    terrain(u, v, t, xn) {
      const f = clamp01(xn == null ? 0.5 : xn) * 4;
      const i = Math.min(3, Math.floor(f)), k = sstep(0.3, 0.7, f - i);
      const A = AS.habitats[ORDER[i]].terrain(u * 1.2, v * 1.2, 0);
      if (k < 0.002) return A;
      const B = AS.habitats[ORDER[i + 1]].terrain(u * 1.2, v * 1.2, 0);
      return { h: A.h + (B.h - A.h) * k, crack: A.crack + (B.crack - A.crack) * k, grain: (A.grain || 0) + ((B.grain || 0) - (A.grain || 0)) * k };
    },
    light: { u: 0.62, v: 0.2, r: 0.95, k: 0.95 },
    shadeK: 0.06,
    palette: {
      ground: '#0a0d10',
      natural: [214, 212, 202], contour: [214, 212, 202], engravedA: [214, 212, 202], engravedB: [214, 212, 202],
      columns: ORDER.map((id) => MIX(AS.habitats[id].palette.engravedA, 0.5)),
      edge: [230, 225, 214],
    },
  };
  AS.habitats.order = ORDER;
})();
