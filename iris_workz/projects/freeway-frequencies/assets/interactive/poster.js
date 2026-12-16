/* Freeway Frequencies — shared renderer (browser: window.FFPoster; Node: same file via vm).
 *
 * Data → form (all deterministic):
 *   geometry   Caltrans SHN Postmiles, LA County, mainline, one carriageway (data/routes-data.js)
 *   strands    1 strand per 25,000 vehicles/day of Caltrans 2024 AADT (both directions combined),
 *              stepped between count locations; where AADT is missing, a single dotted line
 *   colour     the route's dominant direction family (N–S, NW–SE, E–W pairs), checked against data
 *   score      the route unrolled by distance (Caltrans odometer at each chain start + measured
 *              length); comparison views share one scale, single-route views state their scale
 *   motion     artistic only: dash flow speed is a visitor-set tempo, never traffic speed
 */
(function (root) {
  'use strict';

  var VPS = 25000;            // vehicles per day per strand
  var MAX_SLOTS = 14;         // 345,000 / 25,000 = 13.8 → 14
  var MILE_KM = 1.609344;

  // Route colour = the route's dominant direction family, checked against each
  // route's measured orientation histogram (strongest 10° bin): N–S blues
  // (110, 605), NW–SE warm (5, 405), E–W greens (10, 210). Two inks per route:
  // `color` for the carbon (signal) edition, `light` for paper backgrounds.
  // Deviations from the guide tokens are for contrast only (10 and 110 on carbon,
  // 210 and 605 on paper).
  var ROUTE_STYLE = {
    110: { axis: 'N–S', color: '#4A68F2', light: '#2746E8' },
    605: { axis: 'N–S', color: '#37B9DC', light: '#1F8FB3' },
    5: { axis: 'NW–SE', color: '#FF482B', light: '#E2361C' },
    405: { axis: 'NW–SE', color: '#FF9A21', light: '#D97706' },
    10: { axis: 'E–W', color: '#16A878', light: '#006D50' },
    210: { axis: 'E–W', color: '#C8EF35', light: '#6F8A0C' }
  };
  var CARBON = '#171717', PAPER = '#F0EEE6', WHITE = '#FFFFFF', ASPHALT = '#8F918F';
  var INK = CARBON, GREY = ASPHALT;
  function edition(e) { // 'signal' (carbon field, route ink) | 'mono' (paper field, carbon ink)
    return e === 'mono'
      ? { id: 'mono', bg: PAPER, fg: CARBON, dim: '#77776F', faint: '#C9C7BE', ink: function () { return CARBON; } }
      : { id: 'signal', bg: CARBON, fg: WHITE, dim: '#A3A39C', faint: '#3A3A38', ink: function (st) { return st.color; } };
  }

  function n(v) { return Math.round(v * 10) / 10; }
  function glyphs() { return root.FF_GLYPHS || {}; }
  function measure(font, str, size, track) {
    var f = glyphs()[font]; if (!f) return 0;
    var k = size / f.upm, w = 0;
    for (var i = 0; i < str.length; i++) { var g = f.g[str[i]] || f.g['?']; w += g[0] * k + (i < str.length - 1 ? (track || 0) : 0); }
    return w;
  }
  function text(font, str, size, x, y, fill, anchor, track) {
    var f = glyphs()[font]; if (!f || !str) return '';
    var k = size / f.upm, w = measure(font, str, size, track), ox = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, out = '', cx = 0;
    for (var i = 0; i < str.length; i++) {
      var g = f.g[str[i]] || f.g['?'];
      if (g[1]) out += '<path transform="translate(' + n(ox + cx) + ' ' + n(y) + ') scale(' + k.toFixed(5) + ')" d="' + g[1] + '"/>';
      cx += g[0] * k + (track || 0);
    }
    return '<g fill="' + fill + '" aria-hidden="true">' + out + '</g>';
  }

  // ------------------------------------------------------------ data preparation
  var cache = {};
  function prep(route) {
    if (cache[route.route]) return cache[route.route];
    // de-duplicate count locations (some are listed twice with identical values)
    var seen = {}, pts = [];
    route.aadt.points.forEach(function (p) { var k = p.pm + '|' + p.back + '|' + p.ahead; if (!seen[k]) { seen[k] = 1; pts.push(p); } });
    pts.sort(function (a, b) { return a.s_km - b.s_km; });
    function aadtAt(s) {
      if (!pts.length) return null;
      if (s < pts[0].s_km) return pts[0].back != null ? pts[0].back : null;
      for (var i = pts.length - 1; i >= 0; i--) {
        if (pts[i].s_km <= s) {
          var a = pts[i].ahead;
          if (a == null && i + 1 < pts.length) a = pts[i + 1].back;
          if (a == null && i + 1 >= pts.length) a = null;
          return a;
        }
      }
      return null;
    }
    var chains = route.samples.map(function (ch) {
      var pts2 = ch.map(function (s) { var v = aadtAt(s[2]); return { x: s[0], y: s[1], s: s[2], d: s[3], h: s[4], v: v, k: v == null ? 0 : Math.max(1, Math.round(v / VPS)) }; });
      // heading relative to the route's net bearing, unwrapped, then smoothed (±15 samples ≈ ±1.5 km)
      var prev = null, acc = [];
      pts2.forEach(function (p) {
        var dv = ((p.h - route.net_bearing_deg + 540) % 360) - 180;
        if (prev !== null) { while (dv - prev > 180) dv -= 360; while (dv - prev < -180) dv += 360; }
        acc.push(dv); prev = dv;
      });
      pts2.forEach(function (p, i) {
        var a = Math.max(0, i - 15), b = Math.min(acc.length - 1, i + 15), sum = 0;
        for (var j = a; j <= b; j++) sum += acc[j];
        p.dev = sum / (b - a + 1);
      });
      return pts2;
    });
    var sMax = 0;
    chains.forEach(function (c) { c.forEach(function (p) { if (p.s > sMax) sMax = p.s; }); });
    cache[route.route] = { route: route, chains: chains, points: pts, sMax: sMax, style: ROUTE_STYLE[route.route] };
    return cache[route.route];
  }

  // slot order from the centre out: 0, +1, -1, +2, -2 ... ; strand present if rank < k
  var SLOTS = [];
  (function () { for (var r = 0; r < MAX_SLOTS; r++) SLOTS.push(r === 0 ? 0 : (r % 2 ? (r + 1) / 2 : -r / 2)); })();

  // ------------------------------------------------------------ geometry transforms
  // geo box: {x0,y0,w,h} in px, fit to km extent (uniform scale, north up)
  function geoFit(ext, box) {
    var w = ext[2] - ext[0], h = ext[3] - ext[1], sc = Math.min(box.w / w, box.h / h);
    var ox = box.x + (box.w - w * sc) / 2, oy = box.y + (box.h - h * sc) / 2;
    return { sc: sc, f: function (x, y) { return [ox + (x - ext[0]) * sc, oy + (ext[3] - y) * sc]; } };
  }

  // Build strand paths for one route at morph t (0 = map, 1 = score).
  // fitG: geoFit; score: {x, y, kx (px per km)}; gap px between strands.
  function strands(P, t, fitG, score, gap) {
    var paths = [], dotted = '', ease = t * t * (3 - 2 * t);
    for (var q = 0; q < MAX_SLOTS; q++) paths.push('');
    P.chains.forEach(function (ch) {
      var geo = ch.map(function (p) { return fitG.f(p.x, p.y); });
      var pos = ch.map(function (p, i) {
        var g = geo[i], sx = score.x + p.s * score.kx, sy = score.y - (p.dev || 0) * (score.amp || 0);
        return [g[0] + (sx - g[0]) * ease, g[1] + (sy - g[1]) * ease];
      });
      // map normals (screen space) over ±1.2 km so wide bundles do not wobble, blended toward vertical as the route unrolls
      var NW = 12;
      var nrm = geo.map(function (p, i) {
        var a = geo[Math.max(0, i - NW)], b = geo[Math.min(geo.length - 1, i + NW)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        var nx = (-dy / L) * (1 - ease), ny = (dx / L) * (1 - ease) + (-1) * ease, M = Math.hypot(nx, ny) || 1;
        return [nx / M, ny / M];
      });
      for (var q = 0; q < MAX_SLOTS; q++) {
        var off = SLOTS[q] * gap, open = false, d = '';
        for (var i = 0; i < ch.length; i++) {
          var on = ch[i].k > q;
          if (on) { d += (open ? 'L' : 'M') + n(pos[i][0] + nrm[i][0] * off) + ' ' + n(pos[i][1] + nrm[i][1] * off); open = true; }
          else open = false;
        }
        paths[q] += d;
      }
      // missing AADT → dotted centre line
      var open2 = false;
      for (var j = 0; j < ch.length; j++) {
        if (ch[j].k === 0) { dotted += (open2 ? 'L' : 'M') + n(pos[j][0]) + ' ' + n(pos[j][1]); open2 = true; } else open2 = false;
      }
    });
    return { paths: paths, dotted: dotted };
  }

  function strandSVG(P, t, fitG, score, gap, w, opts) {
    var S = strands(P, t, fitG, score, gap), col = (opts && opts.color) || P.style.color, out = '';
    var dash = opts && opts.dash;
    S.paths.forEach(function (d, q) {
      if (!d) return;
      out += '<path class="ff-strand" style="--q:' + q + '" d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="butt"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    });
    if (S.dotted) out += '<path d="' + S.dotted + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-dasharray="1 ' + n(gap * 2) + '" stroke-linecap="round"/>';
    return out;
  }

  function countyPath(data, fit) {
    return data.county_outline.map(function (r) { return r.map(function (p, i) { var q = fit.f(p[0], p[1]); return (i ? 'L' : 'M') + n(q[0]) + ' ' + n(q[1]); }).join('') + 'Z'; }).join('');
  }
  function centerline(P, fit) {
    return P.chains.map(function (ch) { return ch.map(function (p, i) { var q = fit.f(p.x, p.y); return (i ? 'L' : 'M') + n(q[0]) + ' ' + n(q[1]); }).join(''); }).join('');
  }

  function fmt(v) { return v == null ? '—' : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function miles(m) { return (m / 1609.344).toFixed(1); }
  function designationLine(r) {
    return r.designations.map(function (d) { return d.label + ' (PM ' + d.from_pm + '–' + d.to_pm + ')'; }).join('  ·  ');
  }

  // ------------------------------------------------------------ shared pieces
  function routeOf(data, rn) { return data.routes.filter(function (x) { return x.route === rn; })[0]; }
  // Big outlined numeral, fitted into a width.
  function numeral(rn, x, y, maxW, maxSize, fill, anchor) {
    var str = String(rn), size = maxSize;
    while (measure('condX', str, size, -size * 0.01) > maxW && size > 40) size -= 4;
    return { svg: text('condX', str, size, x, y, fill, anchor || 'start', -size * 0.01), size: size, w: measure('condX', str, size, -size * 0.01) };
  }
  // Score block: the route unrolled by distance (Caltrans odometer basis).
  //   o: { x, y (centre line), w (px), kx (px/km, optional: default fills w), amp (px per degree),
  //        gap, sw, ed (edition), ticks (miles step), labels (bool) }
  function score(P, o) {
    var r = P.route, ed = o.ed || edition('signal'), st = P.style, out = '';
    var kx = o.kx || o.w / P.sMax, col = ed.ink(st), amp = o.amp;
    if (o.labels !== false) {
      out += '<path d="M' + o.x + ' ' + o.y + 'H' + n(o.x + o.w) + '" stroke="' + ed.faint + '" stroke-width="1.5" stroke-dasharray="2 6"/>';
      [45, -45].forEach(function (dg) {
        var yy = o.y - dg * amp;
        out += '<path d="M' + n(o.x + o.w + 14) + ' ' + n(yy) + 'h16" stroke="' + ed.dim + '" stroke-width="2"/>' + text('mono', (dg > 0 ? '+' : '–') + '45°', 16, o.x + o.w + 36, yy + 6, ed.dim, 'start');
      });
    }
    out += strandSVG(P, 1, geoFit(r.extent_km, { x: 0, y: 0, w: 10, h: 10 }), { x: o.x, y: o.y, kx: kx, amp: amp }, o.gap, o.sw, { color: col });
    if (o.labels === false) return out;
    // distance ticks
    var step = o.ticks || 10, ticks = '', ty = o.y + 45 * amp + 40;
    for (var mi = 0; mi * MILE_KM <= P.sMax + 0.01; mi += step) { var tx = o.x + mi * MILE_KM * kx; ticks += 'M' + n(tx) + ' ' + n(ty) + 'v14'; out += text('mono', String(mi), 17, tx, ty + 40, ed.fg, 'middle'); }
    out += '<path d="' + ticks + '" stroke="' + ed.fg + '" stroke-width="2"/>' + text('mono', 'MI', 17, o.x + P.sMax * kx + 18, ty + 40, ed.fg, 'start');
    // designation breaks (I- / SR-)
    var odo0 = r.odometer_start_mi;
    r.designations.forEach(function (d, i) {
      if (i === 0) return;
      var bx = o.x + (d.from_odo - odo0) * MILE_KM * kx;
      out += '<path d="M' + n(bx) + ' ' + n(o.y - 45 * amp - 10) + 'V' + n(ty - 6) + '" stroke="' + ed.fg + '" stroke-width="2" stroke-dasharray="4 6"/>';
      out += text('mono', r.designations[i - 1].label + ' | ' + d.label, 17, bx, o.y - 45 * amp - 22, ed.fg, 'middle', 1);
    });
    // geometry gaps (never bridged)
    P.chains.forEach(function (ch, i) {
      if (i === 0) return;
      var g = r.gaps[i - 1], gx = o.x + ch[0].s * kx;
      out += '<path d="M' + n(gx) + ' ' + n(o.y + 45 * amp + 4) + 'v22" stroke="' + ed.fg + '" stroke-width="3"/>';
      out += text('mono', 'GAP ' + (g.straight_gap_m >= 1000 ? (g.straight_gap_m / 1000).toFixed(1) + ' KM' : Math.round(g.straight_gap_m) + ' M'), 15, gx + 8, o.y + 45 * amp + 24, ed.fg, 'start', 0.6);
    });
    return out;
  }
  // Reference map: true geometry, north up, county outline, other routes faint.
  function refMap(data, P, box, ed, o) {
    o = o || {};
    var r = P.route, ext = (o.ext || r.extent_km).slice(), pad = Math.max(ext[2] - ext[0], ext[3] - ext[1]) * 0.08;
    ext = [ext[0] - pad, ext[1] - pad, ext[2] + pad, ext[3] + pad];
    var fit = geoFit(ext, box), id = 'rm' + r.route + ed.id + (o.uid || ''), out = '';
    out += '<defs><clipPath id="' + id + '"><rect x="' + box.x + '" y="' + box.y + '" width="' + box.w + '" height="' + box.h + '"/></clipPath></defs><g clip-path="url(#' + id + ')">';
    out += '<path d="' + countyPath(data, fit) + '" fill="none" stroke="' + ed.dim + '" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/>';
    data.routes.forEach(function (x) { if (x.route !== r.route) out += '<path d="' + centerline(prep(x), fit) + '" fill="none" stroke="' + ed.faint + '" stroke-width="2.4"/>'; });
    out += strandSVG(P, 0, fit, { x: 0, y: 0, kx: 0 }, o.gap || 4.4, o.sw || 2, { color: ed.ink(P.style) });
    out += '</g>';
    var mi5 = 5 * MILE_KM * fit.sc;
    out += '<path d="M' + box.x + ' ' + (box.y + box.h + 22) + 'h' + n(mi5) + '" stroke="' + ed.fg + '" stroke-width="3"/>' + text('mono', '5 MI', 16, box.x, box.y + box.h + 50, ed.fg, 'start', 1);
    out += text('mono', 'N ↑', 18, box.x + box.w, box.y + box.h + 30, ed.fg, 'end', 1);
    return out;
  }

  // ------------------------------------------------------------ poster (1800 x 2400, 18 x 24 in)
  function poster(data, routeNum, opt) {
    opt = opt || {};
    var r = routeOf(data, routeNum), P = prep(r), st = P.style, ed = edition(opt.edition);
    var W = 1800, H = 2400, M = 90, out = '', col = ed.ink(st);
    out += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + (opt.width || W) + '" height="' + (opt.width ? Math.round(opt.width * H / W) : H) + '" role="img" aria-label="Freeway Frequencies poster, Route ' + routeNum + ', ' + (ed.id === 'mono' ? 'monochrome' : 'signal') + ' edition">';
    out += '<rect width="' + W + '" height="' + H + '" fill="' + ed.bg + '"/>';
    out += text('condM', 'FREEWAY FREQUENCIES', 30, M, 96, ed.fg, 'start', 4);
    out += text('mono', 'FF/' + String(routeNum).padStart(3, '0') + '  ·  ' + (ed.id === 'mono' ? 'MONOCHROME' : 'SIGNAL') + ' EDITION', 20, W - M, 94, ed.fg, 'end', 1.6);
    var num = numeral(routeNum, M - 14, 1010, W - 2 * M + 20, 1180, ed.fg);
    out += num.svg;
    // identity row
    out += '<path d="M' + M + ' 1060H' + (W - M) + '" stroke="' + ed.fg + '" stroke-width="3"/>';
    out += text('cond', r.designations.map(function (d) { return d.label; }).join(' / '), 66, M, 1140, col === CARBON ? ed.fg : col, 'start', 1);
    out += text('mono', 'LOS ANGELES COUNTY SEGMENT', 20, M, 1180, ed.fg, 'start', 1.4);
    out += text('mono', miles(r.length_m) + ' MI  ·  ' + (r.length_m / 1000).toFixed(1) + ' KM  ·  ' + st.axis + ' FAMILY', 20, W - M, 1180, ed.fg, 'end', 1.4);
    // score (primary)
    var sy = 1440, amp = 3.2, sw = W - 2 * M - 90;
    out += text('condM', 'SCORE', 30, M, 1262, ed.fg, 'start', 4);
    out += text('mono', 'UNROLLED BY DISTANCE · HEIGHT = TURN FROM THE ROUTE’S OVERALL BEARING · THIS ROUTE SCALED TO FILL THE WIDTH', 15, W - M, 1260, ed.dim, 'end', 0.5);
    out += score(P, { x: M, y: sy, w: sw, amp: amp, gap: 9, sw: 4.6, ed: ed, ticks: P.sMax / MILE_KM > 40 ? 10 : 5 });
    out += text('mono', 'BUSIEST COUNT LOCATION: ' + fmt(r.aadt.max) + ' VEHICLES/DAY (2024 AADT)  ·  ' + r.aadt.peak_location.desc, 16, M, 1745, ed.fg, 'start', 0.6);
    // reference map + key
    out += '<path d="M' + M + ' 1790H' + (W - M) + '" stroke="' + ed.fg + '" stroke-width="2"/>';
    out += refMap(data, P, { x: M, y: 1830, w: 760, h: 390 }, ed, { gap: 5.2, sw: 2.2 });
    var kx0 = 940, ky = 1866;
    out += text('condM', 'KEY', 26, kx0, ky, ed.fg, 'start', 3);
    out += '<path d="M' + kx0 + ' ' + (ky + 34) + 'h80M' + kx0 + ' ' + (ky + 44) + 'h80M' + kx0 + ' ' + (ky + 54) + 'h80" stroke="' + col + '" stroke-width="4"/>';
    out += text('sans', 'One strand: approx. 25,000 vehicles per day, 2024', 22, kx0 + 100, ky + 44, ed.fg, 'start');
    out += text('sans', 'AADT, both directions, rounded; minimum one.', 22, kx0 + 100, ky + 72, ed.fg, 'start');
    out += '<path d="M' + kx0 + ' ' + (ky + 116) + 'h80" stroke="' + col + '" stroke-width="4" stroke-dasharray="1 14" stroke-linecap="round"/>';
    out += text('sans', 'Dotted: no published count (not zero).', 22, kx0 + 100, ky + 124, ed.fg, 'start');
    out += '<path d="M' + (kx0 + 40) + ' ' + (ky + 150) + 'v26" stroke="' + ed.fg + '" stroke-width="3"/>';
    out += text('sans', 'Gap in the source geometry, never joined.', 22, kx0 + 100, ky + 172, ed.fg, 'start');
    out += text('sans', 'Strand width is symbolic, not road width.', 22, kx0 + 100, ky + 218, ed.fg, 'start');
    out += text('sans', ed.id === 'mono' ? 'Monochrome edition: direction family in text.' : 'Colour: the route’s dominant direction family.', 22, kx0 + 100, ky + 252, ed.fg, 'start');
    out += text('sans', 'Map scaled to fit this route; north up.', 22, kx0 + 100, ky + 286, ed.fg, 'start');
    out += text('mono', 'GEOMETRY: CALTRANS STATE HIGHWAY NETWORK POSTMILES (TSN EXTRACT 10 OCT 2022)  ·  TRAFFIC: CALTRANS TRAFFIC CENSUS, 2024 AADT', 14, M, 2320, ed.dim, 'start', 0.4);
    out += text('mono', 'COUNTY OUTLINE: US CENSUS TIGER/LINE 2026  ·  MOTION AND COLOUR ARE INTERPRETATION  ·  NOT A RECORD OF ANY TRIP  ·  IRIS XIAOMENG XU, 2026', 14, M, 2348, ed.dim, 'start', 0.4);
    out += '</svg>';
    return out;
  }

  // Six-poster contact sheet, 3 x 2, 3000 x 2600.
  var ORDER = [5, 405, 605, 110, 10, 210];
  function sheet(data, opt) {
    opt = opt || {};
    var ed = edition(opt.edition), W = 3000, H = 2600, pw = 840, ph = 1120, gx = 90, x0 = (W - (3 * pw + 2 * gx)) / 2, y0 = 220, out = '';
    out += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Freeway Frequencies, six posters">';
    out += '<rect width="' + W + '" height="' + H + '" fill="' + (ed.id === 'mono' ? '#DCDAD1' : '#0E0E0E') + '"/>';
    out += text('condX', 'FREEWAY FREQUENCIES', 72, x0, 150, ed.id === 'mono' ? CARBON : WHITE, 'start', 2);
    out += text('mono', 'SIX ROUTES  ·  LOS ANGELES COUNTY SEGMENTS  ·  CALTRANS GEOMETRY + 2024 AADT', 22, W - x0, 146, ed.id === 'mono' ? CARBON : WHITE, 'end', 1.5);
    ORDER.forEach(function (rn, i) {
      var x = x0 + (i % 3) * (pw + gx), y = y0 + Math.floor(i / 3) * (ph + 90);
      out += '<g transform="translate(' + x + ' ' + y + ') scale(' + (pw / 1800) + ')">' + poster(data, rn, opt).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>';
    });
    return out + '</svg>';
  }


  // ------------------------------------------------------------ stage (1600 x 1000): map ↔ score morph
  // Shared by the interactive and the project page. route: number | 'all'; t: 0 map … 1 score.
  var STAGE_KX = 1440 / (88.6 * MILE_KM); // one shared distance scale for every route
  function pad(ext, k) { var p = Math.max(ext[2] - ext[0], ext[3] - ext[1]) * k; return [ext[0] - p, ext[1] - p, ext[2] + p, ext[3] + p]; }
  function unionExt(data) {
    return data.routes.reduce(function (e, o) { return [Math.min(e[0], o.extent_km[0]), Math.min(e[1], o.extent_km[1]), Math.max(e[2], o.extent_km[2]), Math.max(e[3], o.extent_km[3])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
  }
  function stage(data, route, t, opt) {
    opt = opt || {};
    var ed = edition(opt.edition), W = 1600, H = 1000, out = '', ease = t * t * (3 - 2 * t);
    var mapOp = Math.max(0, 1 - ease * 1.6), scoreOp = Math.max(0, (ease - 0.45) / 0.55), KX = STAGE_KX;
    var line = ed.id === 'mono' ? '#BDBCB6' : '#4A4A47', lab = ed.id === 'mono' ? '#8A8983' : '#8C8C86';
    if (route !== 'all') {
      var r = routeOf(data, route), P = prep(r), col = ed.ink(P.style);
      var fit = geoFit(pad(r.extent_km, 0.05), { x: 80, y: 40, w: 1440, h: 870 });
      out += '<g opacity="' + mapOp.toFixed(2) + '"><path d="' + countyPath(data, fit) + '" fill="none" stroke="' + line + '" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/>';
      data.routes.forEach(function (o) {
        if (o.route === r.route) return;
        out += '<path d="' + centerline(prep(o), fit) + '" fill="none" stroke="' + line + '" stroke-width="2"/>';
        var ch = prep(o).chains[0], mid = ch[Math.floor(ch.length / 2)], q = fit.f(mid.x, mid.y);
        if (q[0] > 70 && q[0] < W - 70 && q[1] > 30 && q[1] < H - 60) out += text('cond', String(o.route), 26, q[0] + 8, q[1] - 8, lab, 'start');
      });
      out += '<path d="M80 ' + (H - 50) + 'h' + n(5 * MILE_KM * fit.sc) + '" stroke="' + ed.fg + '" stroke-width="2"/>' + text('mono', '5 MI · NORTH UP · SCALED TO FIT', 15, 80, H - 24, ed.fg, 'start', 1) + '</g>';
      var y0 = 500, amp = 3;
      out += '<g opacity="' + scoreOp.toFixed(2) + '"><path d="M80 ' + y0 + 'H1520" stroke="' + line + '" stroke-width="1.2" stroke-dasharray="2 6"/>';
      var tk = '';
      for (var mi = 0; mi * MILE_KM <= P.sMax + 0.01; mi += 10) { var tx = 80 + mi * MILE_KM * KX; tk += 'M' + n(tx) + ' ' + (y0 + 300) + 'v12'; out += text('mono', String(mi), 15, tx, y0 + 334, ed.fg, 'middle'); }
      out += '<path d="' + tk + '" stroke="' + ed.fg + '" stroke-width="1.5"/>' + text('mono', 'MILES ALONG THE ROUTE · SAME SCALE FOR ALL SIX', 15, 80, y0 + 370, ed.fg, 'start', 1);
      out += text('mono', '+30°', 14, 1520, y0 - 30 * amp + 5, lab, 'end') + text('mono', '–30°', 14, 1520, y0 + 30 * amp + 5, lab, 'end');
      r.designations.forEach(function (d, i) {
        if (!i) return;
        var bx = 80 + (d.from_odo - r.odometer_start_mi) * MILE_KM * KX;
        out += '<path d="M' + n(bx) + ' ' + (y0 - 220) + 'V' + (y0 + 220) + '" stroke="' + ed.fg + '" stroke-width="1.5" stroke-dasharray="4 6"/>' + text('mono', r.designations[i - 1].label + ' | ' + d.label, 15, bx, y0 - 232, ed.fg, 'middle', 1);
      });
      P.chains.forEach(function (ch, i) {
        if (!i) return;
        var g = r.gaps[i - 1], gx = 80 + ch[0].s * KX;
        out += '<path d="M' + n(gx) + ' ' + (y0 + 150) + 'v20" stroke="' + ed.fg + '" stroke-width="2"/>' + text('mono', 'GAP ' + (g.straight_gap_m >= 1000 ? (g.straight_gap_m / 1000).toFixed(1) + ' KM' : Math.round(g.straight_gap_m) + ' M'), 13, gx + 6, y0 + 168, ed.fg, 'start', 0.6);
      });
      out += '</g><g style="--dash:18 6">' + strandSVG(P, t, fit, { x: 80, y: y0, kx: KX, amp: amp }, 7, 2.6, { color: col }) + '</g>';
      return { svg: out, label: 'Route ' + r.route + ' drawn as ' + (t < 0.05 ? 'a map' : t > 0.95 ? 'a score' : 'a map unrolling into a score') + '. Strand count follows 2024 traffic counts.', color: col };
    }
    var fitA = geoFit(pad(unionExt(data), 0.04), { x: 80, y: 30, w: 1440, h: 900 });
    out += '<g opacity="' + mapOp.toFixed(2) + '"><path d="' + countyPath(data, fitA) + '" fill="none" stroke="' + line + '" stroke-width="1.6" stroke-dasharray="1 6" stroke-linecap="round"/>';
    out += '<path d="M80 ' + (H - 50) + 'h' + n(10 * MILE_KM * fitA.sc) + '" stroke="' + ed.fg + '" stroke-width="2"/>' + text('mono', '10 MI · NORTH UP · ONE SHARED SCALE', 15, 80, H - 24, ed.fg, 'start', 1) + '</g>';
    ORDER.forEach(function (rn, i) {
      var P = prep(routeOf(data, rn)), y = 110 + i * 150, c = ed.ink(P.style);
      out += '<g opacity="' + scoreOp.toFixed(2) + '">' + text('cond', String(rn), 40, 66, y + 14, c, 'end') + '</g>';
      out += '<g style="--dash:10 6">' + strandSVG(P, t, fitA, { x: 80, y: y, kx: KX, amp: 1.1 }, 3.2, 1.3, { color: c }) + '</g>';
    });
    out += '<g opacity="' + scoreOp.toFixed(2) + '">' + text('mono', 'MILES ALONG EACH ROUTE · SAME SCALE', 15, 80, H - 24, ed.fg, 'start', 1) + '</g>';
    return { svg: out, label: 'All six routes on one shared scale, drawn as ' + (t < 0.05 ? 'a map' : t > 0.95 ? 'stacked scores' : 'maps unrolling into scores') + '.', color: ed.fg };
  }

  var api = { stage: stage, STAGE_KX: STAGE_KX, unionExt: unionExt, sheet: sheet, ORDER: ORDER, VPS: VPS, ROUTE_STYLE: ROUTE_STYLE, PAPER: PAPER, INK: INK, GREY: GREY, CARBON: CARBON, WHITE: WHITE, ASPHALT: ASPHALT, edition: edition, numeral: numeral, score: score, refMap: refMap, routeOf: routeOf, prep: prep, geoFit: geoFit, strands: strands, strandSVG: strandSVG, countyPath: countyPath, centerline: centerline, poster: poster, text: text, measure: measure, fmt: fmt, miles: miles, designationLine: designationLine, MILE_KM: MILE_KM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FFPoster = api;
})(typeof window !== 'undefined' ? window : globalThis);
