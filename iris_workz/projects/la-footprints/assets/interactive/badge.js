/* LA Footprints — drawing engine (Chromatic Cartography edition).
 *
 * Pure functions: (place, personal choices) -> SVG string. Deterministic: the
 * same place data and the same choices always give the same artwork. No
 * randomness and no network. Text is drawn from glyph outlines in glyphs.js,
 * so exported files look the same everywhere; a personal note that uses
 * characters outside the bundled outlines falls back to live SVG text instead
 * of being altered (see noteText).
 *
 * One engine for everything: the interactive (browser, window.LAFBadge) and
 * every portfolio image (Node, scripts/make-artwork.mjs) call these functions.
 *
 * Layers, kept distinct on purpose:
 *   FACT      street + path centrelines and water (TIGER/Line 2026), inside a
 *             circle one statute mile ACROSS (radius 804.672 m), north up, same
 *             scale on every badge; the place point (LA County LMS).
 *   COMPUTED  orientation ring: 36 ticks, length-weighted bearing of DRIVEABLE
 *             roads in 10-degree axial bins (each bin drawn twice, opposite);
 *             field cells: driveable street length per 100 m x 100 m cell,
 *             one shared scale for every place (FIELD_STEPS).
 *   PERSONAL  meaning (colour + word), reach (a radius around the point:
 *             streets beyond it are faded, never removed), date and note.
 */
(function (root) {
  'use strict';

  var WINDOW_R = 804.672;   // metres: half of one statute mile
  var PAPER = '#FDFDFA'; // gallery white: the same neutral as the project page
  var INK = '#222222';

  // Personal meaning -> colour tokens. Colours belong to the visitor's reason,
  // never to a place or a community. ids are stored in saved collections: do not rename.
  //   ground  disc colour        ink   streets + text on the disc
  //   pale    water fill         over  translucent reach overprint
  var MEANINGS = [
    { id: 'belonging', ask: 'Where do you feel most like yourself?', label: 'Belonging', note: 'a place that feels like mine', ground: '#FF684C', ink: '#222222', pale: '#F8DFD0', over: '#F6D65C' },
    { id: 'routine', ask: 'Where do you keep finding yourself?', label: 'Routine', note: 'a place I return to', ground: '#2548CB', ink: '#F7F6EF', pale: '#6F86DC', over: '#B5DDF2' },
    { id: 'connection', ask: 'Where do you feel connected to others?', label: 'Connection', note: 'a place where I meet people', ground: '#F47CB9', ink: '#222222', pale: '#F8DFD0', over: '#C9F58B' },
    { id: 'rest', ask: 'Where can you finally slow down?', label: 'Rest', note: 'a place where I slow down', ground: '#B5DDF2', ink: '#222222', pale: '#F7F6EF', over: '#C9F58B' },
    { id: 'discovery', ask: 'Where does your curiosity take you?', label: 'Discovery', note: 'a place I found', ground: '#F6D65C', ink: '#222222', pale: '#F7F6EF', over: '#F47CB9' },
    { id: 'memory', ask: 'What place would you carry with you?', label: 'Memory', note: 'a place I carry with me', ground: '#D9CAEC', ink: '#222222', pale: '#F7F6EF', over: '#FF684C' }
  ];
  // Reach = a straight-line radius from the point (not a walking route).
  // ids are stored in saved collections: do not rename.
  var REACH = [
    { id: 'corner', label: '250 m radius', short: '250 M RADIUS', m: 250 },
    { id: 'walk', label: '500 m radius', short: '500 M RADIUS', m: 500 },
    { id: 'mile', label: 'Full window (805 m radius)', short: 'FULL WINDOW', m: WINDOW_R }
  ];
  var EDITIONS = [
    { id: 'imprint', label: 'Imprint', note: 'streets and water' },
    { id: 'field', label: 'Field', note: 'streets over measured street-length cells' }
  ];
  // Chromatic Field: driveable street length (metres) inside each 100 x 100 m cell.
  // One fixed scale for every place, so cells compare across badges.
  var CELL_M = 100;
  var FIELD_STEPS = [100, 200, 300]; // (0,100] (100,200] (200,300] (300,∞)

  // Stroke weight by TIGER road class (MTFCC). Same order as before, lighter overall so the
  // spaces between streets read as clearly as the streets (primary : local = 2.2 : 1).
  var ROAD_W = { primary: 11, secondary: 8.5, local: 5, ramp: 4, service: 2.6, alley: 2.3, private: 2.6, parking: 1.8, trail: 1.9, walkway: 1.7, stairway: 1.7, bikepath: 1.9, bridlepath: 1.7, internal: 1.7, other: 2.4 };
  var PATHS = { trail: 1, walkway: 1, stairway: 1, bikepath: 1, bridlepath: 1 };
  var NOT_DRIVEABLE = { trail: 1, walkway: 1, stairway: 1, bikepath: 1, bridlepath: 1, parking: 1, internal: 1 };

  function meaning(id) { for (var i = 0; i < MEANINGS.length; i++) if (MEANINGS[i].id === id) return MEANINGS[i]; return MEANINGS[0]; }
  function reach(id) { for (var i = 0; i < REACH.length; i++) if (REACH[i].id === id) return REACH[i]; return REACH[2]; }
  function edition(id) { return id === 'field' ? EDITIONS[1] : EDITIONS[0]; }
  // Optional secondary meaning: a thin chromatic halo just outside the map disc.
  // It never touches the geography; null when absent, unknown or equal to the primary.
  function second(opt) {
    if (!opt || !opt.second || opt.second === opt.meaning) return null;
    for (var i = 0; i < MEANINGS.length; i++) if (MEANINGS[i].id === opt.second) return MEANINGS[i];
    return null;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n(v) { return Math.round(v * 10) / 10; }
  function pad2(v) { return (v < 10 ? '0' : '') + v; }
  function mix(a, b, t) { // hex colour blend, used only for field tints
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), out = '#';
    [16, 8, 0].forEach(function (sh) { var v = Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t); out += (v < 16 ? '0' : '') + v.toString(16); });
    return out.toUpperCase();
  }

  // ------------------------------------------------------------ text as outlines
  function glyphs() { return (root.LAF_GLYPHS || {}); }
  function supports(font, str) {
    var f = glyphs()[font]; if (!f) return false;
    for (var i = 0; i < str.length; i++) if (!f.g[str[i]]) return false;
    return true;
  }
  function unsupported(font, str) {
    var f = glyphs()[font], out = [];
    for (var i = 0; i < str.length; i++) if (!f || !f.g[str[i]]) { if (out.indexOf(str[i]) < 0) out.push(str[i]); }
    return out;
  }
  function measure(font, str, size, track) {
    var f = glyphs()[font]; if (!f) return 0;
    var k = size / f.upm, w = 0;
    for (var i = 0; i < str.length; i++) { var g = f.g[str[i]] || f.g['?']; w += g[0] * k + (i < str.length - 1 ? (track || 0) : 0); }
    return w;
  }
  // anchor: 'start' | 'middle' | 'end'. Returns an SVG <g> of glyph outlines.
  function text(font, str, size, x, y, fill, anchor, track) {
    var f = glyphs()[font]; if (!f || !str) return '';
    var k = size / f.upm, w = measure(font, str, size, track);
    var ox = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    var out = '', cx = 0;
    for (var i = 0; i < str.length; i++) {
      var g = f.g[str[i]] || f.g['?'];
      if (g[1]) out += '<path transform="translate(' + n(ox + cx) + ' ' + n(y) + ') scale(' + k.toFixed(5) + ')" d="' + g[1] + '"/>';
      cx += g[0] * k + (track || 0);
    }
    return '<g fill="' + fill + '" aria-hidden="true">' + out + '</g>';
  }
  // Personal note: outlines when every character is available; otherwise live
  // SVG text in the viewer's serif (the note is never altered or stripped).
  function noteText(str, size, x, y, fill, maxW) {
    if (!str) return '';
    if (supports('italic', str)) {
      while (measure('italic', str, size) > maxW && size > 18) size -= 1;
      return text('italic', str, size, x, y, fill, 'start');
    }
    return '<text x="' + n(x) + '" y="' + n(y) + '" fill="' + fill + '" font-family="\'Instrument Serif\', Georgia, \'Noto Serif\', \'Apple SD Gothic Neo\', \'Noto Sans CJK KR\', serif" font-style="italic" font-size="' + size + '"' + (str.length * size * 0.55 > maxW ? ' textLength="' + n(maxW) + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(str) + '</text>';
  }
  function fitSize(font, str, size, maxW, min) {
    while (measure(font, str, size) > maxW && size > (min || 20)) size -= 1;
    return size;
  }

  // ------------------------------------------------------------ geography
  function coordLabel(p) { return Math.abs(p.lat).toFixed(4) + '° N  ' + Math.abs(p.lon).toFixed(4) + '° W'; }
  function serial(p) { return pad2(p.serial); }
  function roadsPath(place, s, cx, cy) {
    var groups = {};
    place.roads.forEach(function (rd) {
      var d = '';
      rd.p.forEach(function (pt, i) { d += (i ? 'L' : 'M') + n(cx + pt[0] * s) + ' ' + n(cy - pt[1] * s); });
      (groups[rd.c] = groups[rd.c] || []).push(d);
    });
    return groups;
  }
  function waterPath(place, s, cx, cy) {
    var d = '';
    place.water.forEach(function (w) {
      w.rings.forEach(function (ring) {
        ring.forEach(function (pt, i) { d += (i ? 'L' : 'M') + n(cx + pt[0] * s) + ' ' + n(cy - pt[1] * s); });
        d += 'Z';
      });
    });
    return d;
  }
  // Driveable street length per 100 m cell (metres), keyed "i,j" from the SW
  // corner of the window's bounding square. Segments are split into pieces of
  // at most 2 m and assigned by midpoint (summed over all cells this equals
  // metrics.street_length_m to the metre). Cells on the circle edge cover only
  // part of their area, so they read lower.
  var fieldCache = {};
  function cellLengths(place) {
    if (fieldCache[place.slug]) return fieldCache[place.slug];
    var cells = {};
    place.roads.forEach(function (rd) {
      if (NOT_DRIVEABLE[rd.c]) return;
      for (var i = 0; i < rd.p.length - 1; i++) {
        var x0 = rd.p[i][0], y0 = rd.p[i][1], x1 = rd.p[i + 1][0], y1 = rd.p[i + 1][1];
        var L = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.ceil(L / 2));
        for (var j = 0; j < k; j++) {
          var t = (j + 0.5) / k, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          var key = Math.floor((x + WINDOW_R) / CELL_M) + ',' + Math.floor((y + WINDOW_R) / CELL_M);
          cells[key] = (cells[key] || 0) + L / k;
        }
      }
    });
    return (fieldCache[place.slug] = cells);
  }
  function fieldStep(v) { for (var i = 0; i < FIELD_STEPS.length; i++) if (v <= FIELD_STEPS[i]) return i; return FIELD_STEPS.length; }
  function fieldColors(m) { // four tints from pale to the full meaning colour
    return [mix(PAPER, m.ground, 0.4), mix(PAPER, m.ground, 0.66), mix(PAPER, m.ground, 0.88), m.ground];
  }

  // Orientation ring: 36 ticks in the margin outside the disc (never inside the map).
  function compass(place, cx, cy, r0, maxLen, w, color) {
    var bins = place.metrics.orientation_bins_10deg, mx = Math.max.apply(null, bins) || 1, out = '';
    for (var i = 0; i < 36; i++) {
      var b = bins[i % 18], L = 3 + (b / mx) * maxLen;
      var a = (i * 10 + 5 - 90) * Math.PI / 180;
      out += 'M' + n(cx + r0 * Math.cos(a)) + ' ' + n(cy + r0 * Math.sin(a)) + 'L' + n(cx + (r0 + L) * Math.cos(a)) + ' ' + n(cy + (r0 + L) * Math.sin(a));
    }
    return '<path d="' + out + '" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="butt" fill="none"/>';
  }

  // The mark: the full one-mile circle. Never cropped by any carrier.
  function mark(place, opt, cx, cy, R, uid) {
    var m = meaning(opt.meaning), rc = reach(opt.reach), ed = edition(opt.edition);
    var s = R / WINDOW_R, k = R / 380;
    var reachR = rc.m * s, full = rc.id === 'mile';
    var out = '<defs><clipPath id="c' + uid + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + R + '"/></clipPath>'
      + '<clipPath id="r' + uid + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + n(reachR) + '"/></clipPath>'
      + '<pattern id="h' + uid + '" width="' + n(8 * k) + '" height="' + n(8 * k) + '" patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="' + m.pale + '"/><path d="M0 ' + n(4 * k) + 'H' + n(8 * k) + '" stroke="' + m.ink + '" stroke-opacity="0.55" stroke-width="' + n(1.3 * k) + '"/></pattern></defs>';
    var m2 = second(opt);
    if (m2) out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + n(R + 12 * k) + '" fill="' + m2.ground + '" stroke="' + INK + '" stroke-width="' + n(1.2 * k) + '"/>';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + (ed.id === 'field' ? PAPER : m.ground) + '"/>';
    out += '<g clip-path="url(#c' + uid + ')">';
    if (ed.id === 'field') {
      var cells = cellLengths(place), tints = fieldColors(m), cs = CELL_M * s, by = [[], [], [], []], core = [], g = cs * 0.09, q = cs * 0.3;
      Object.keys(cells).forEach(function (key) {
        // each measured 100 m cell is one block, inset so the grid reads as pixels; empty cells stay open
        var ij = key.split(','), x = cx + (+ij[0] * CELL_M - WINDOW_R) * s, y = cy - ((+ij[1] + 1) * CELL_M - WINDOW_R) * s, st = fieldStep(cells[key]);
        by[st].push('M' + n(x + g) + ' ' + n(y + g) + 'h' + n(cs - 2 * g) + 'v' + n(cs - 2 * g) + 'h' + n(-cs + 2 * g) + 'Z');
        // second measured layer: the densest cells (over 300 m of street) carry a core in the contrast colour
        if (st === 3) core.push('M' + n(x + q) + ' ' + n(y + q) + 'h' + n(cs - 2 * q) + 'v' + n(cs - 2 * q) + 'h' + n(-cs + 2 * q) + 'Z');
      });
      var fsvg = '';
      by.forEach(function (d, i) { if (d.length) fsvg += '<path d="' + d.join('') + '" fill="' + tints[i] + '"/>'; });
      if (core.length) fsvg += '<path d="' + core.join('') + '" fill="' + m.over + '"/>';
      // personal focus, as in Imprint: full strength inside the radius, quieter beyond it
      out += full ? fsvg : '<g opacity="0.32">' + fsvg + '</g><g clip-path="url(#r' + uid + ')">' + fsvg + '</g>';
    }
    // personal focus: a solid inner layer (Imprint) or a translucent overprint over the measured cells (Field)
    if (!full && ed.id === 'imprint') out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + n(reachR) + '" fill="' + m.over + '"/>';
    var wd = waterPath(place, s, cx, cy);
    if (wd) out += '<path d="' + wd + '" fill="url(#h' + uid + ')" fill-rule="evenodd"/>';
    var ink = ed.id === 'field' ? INK : m.ink;
    var groups = roadsPath(place, s, cx, cy);
    var order = ['bridlepath', 'walkway', 'stairway', 'trail', 'bikepath', 'parking', 'internal', 'other', 'private', 'alley', 'service', 'ramp', 'local', 'secondary', 'primary'];
    function layer(opacity, widthK, col) {
      var g = '';
      order.forEach(function (c) {
        if (!groups[c]) return;
        var wdt = ROAD_W[c] * k * widthK * (ed.id === 'field' ? 0.42 : 1);
        g += '<path d="' + groups[c].join('') + '" fill="none" stroke="' + (col || ink) + '" stroke-width="' + n(wdt) + '" stroke-linecap="round" stroke-linejoin="round"' + (PATHS[c] ? ' stroke-dasharray="' + n(1 * k) + ' ' + n(4 * k) + '"' : '') + (opacity < 1 ? ' opacity="' + opacity + '"' : '') + '/>';
      });
      return g;
    }
    if (full) out += ed.id === 'field' ? '<g opacity="0.7">' + layer(1, 1) + '</g>' : layer(1, 1);
    else {
      out += layer(0.4, 0.6);                                   // beyond reach: same streets, quieter
      var inInk = ed.id === 'imprint' ? INK : ink;            // dark ink on the light overprint
      out += '<g clip-path="url(#r' + uid + ')">' + layer(1, 1, inInk) + '</g>';
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + n(reachR) + '" fill="none" stroke="' + inInk + '" stroke-width="' + n(2.2 * k) + '"' + (ed.id === 'field' ? ' stroke-dasharray="' + n(0.1 * k) + ' ' + n(7 * k) + '" stroke-linecap="round"' : '') + '/>';
    }
    out += '</g>';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + INK + '" stroke-width="' + n(2 * k) + '"/>';
    // the place point (LMS coordinate)
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + n(13 * k) + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="' + n(3 * k) + '"/>';
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + n(5 * k) + '" fill="' + INK + '"/>';
    return out;
  }

  function svgOpen(W, H, label, width) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + (width || W) + '" height="' + (width ? Math.round(width * H / W) : H) + '" role="img" aria-label="' + esc(label) + '">';
  }
  function chip(m, x, y, size) { // meaning token: colour + outline, always paired with the word
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + size + '" height="' + size + '" fill="' + m.ground + '" stroke="' + INK + '" stroke-width="1.5"/>';
  }
  function a11y(place, opt) {
    var m = meaning(opt.meaning), rc = reach(opt.reach);
    var m2 = second(opt);
    return 'LA Footprints: ' + place.label + ', ' + m.label + (m2 ? ' and ' + m2.label : '') + ', ' + rc.label + (opt.edition === 'field' ? ', field edition' : '');
  }

  // ------------------------------------------------------------ formats
  // Card 1000 x 1400: mark > place name > personal meaning > technical line.
  function badge(place, opt) {
    opt = opt || {};
    var m = meaning(opt.meaning), rc = reach(opt.reach), ed = edition(opt.edition);
    var uid = (opt.uid || place.slug) + '-' + m.id + '-' + rc.id + '-' + ed.id;
    var W = 1000, H = 1400, cx = 500, cy = 520, R = 352, X0 = 64, X1 = 936;
    var out = svgOpen(W, H, a11y(place, opt), opt.width);
    out += '<rect width="' + W + '" height="' + H + '" fill="' + PAPER + '"/>';
    var coll = place.collection; // undefined = civic sample set; 'atlas' = My LA; 'beyond' = Beyond LA, an Orange County regional extension
    out += text('monoM', coll === 'beyond' ? 'LA FOOTPRINTS  ·  BEYOND LA' : coll === 'atlas' ? 'LA FOOTPRINTS  ·  MY LA' : 'LA FOOTPRINTS', 20, X0, 72, INK, 'start', 2.4);
    out += text('monoM', coll === 'beyond' ? 'REGIONAL EXTENSION' : 'NO. ' + serial(place) + (opt.sample ? '  SAMPLE' : ''), 20, X1, 72, INK, 'end', 2.4);
    out += compass(place, cx, cy, R + 18, 62, 5, INK);
    out += text('monoM', 'N', 22, cx, cy - R - 92, INK, 'middle');
    out += mark(place, opt, cx, cy, R, uid);
    // place name
    var y = 1036, size = fitSize('sans', place.label, 72, X1 - X0, 40);
    out += text('sans', place.label, size, X0, y, INK, 'start');
    var jl = !coll ? place.jurisdiction + '  ·  ' + place.type : place.type === 'City' ? place.jurisdiction + '  ·  ' + place.county : place.type + '  ·  ' + place.jurisdiction;
    out += text('mono', jl.toUpperCase(), 20, X0, y + 42, INK, 'start', 0.8);
    // personal meaning
    var y2 = y + 128;
    var m2 = second(opt), ml = m.label + (m2 ? ' + ' + m2.label : ''), mx = X0 + 54;
    out += chip(m, X0, y2 - 34, 36);
    if (m2) { out += chip(m2, X0 + 22, y2 - 34, 36); mx += 22; }
    out += text('sans', ml, fitSize('sans', ml, 40, 520, 26), mx, y2 - 2, INK, 'start');
    var right = [rc.short];
    if (opt.date) right.unshift(opt.date.toUpperCase());
    out += text('monoM', right.join('  ·  '), 20, X1, y2 - 6, INK, 'end', 1.4);
    if (opt.note) out += noteText('“' + opt.note + '”', 36, X0, y2 + 58, INK, X1 - X0);
    // technical line
    out += '<path d="M' + X0 + ' 1268H' + X1 + '" stroke="' + INK + '" stroke-width="1.2"/>';
    out += text('mono', coordLabel(place) + '   1 MILE ACROSS   NORTH UP', 17, X0, 1302, INK, 'start', 0.6);
    out += text('mono', ed.id === 'field' ? 'RING ORIENTATION · CELLS STREET M/100 M' : 'RING: STREET ORIENTATION', 17, X1, 1302, INK, 'end', 0.6);
    var cred = 'STREETS + WATER: US CENSUS TIGER/LINE 2026   POINT: LA COUNTY LMS';
    if (coll) cred = 'STREETS + WATER: TIGER/LINE 2026' + (coll === 'beyond' ? ' (ORANGE CO.)' : '') + '   PUBLIC REFERENCE POINT: ' + String(place.source && place.source.record_name === 'Los Angeles SHP' ? 'LA State Historic Park' : (place.source && place.source.record_name) || '').toUpperCase();
    out += text('mono', cred, fitSize('mono', cred, 15, X1 - X0, 10), X0, 1342, '#5E5E5A', 'start', 0.3);
    out += '</svg>';
    return out;
  }

  // Mark on a carrier (sticker, pin, grid). The full circle always fits inside.
  //   carrier: 'none' | 'disc' | 'tile' | 'arch'
  function markOnly(place, opt, size) {
    opt = opt || {};
    var m = meaning(opt.meaning), rc = reach(opt.reach), ed = edition(opt.edition);
    var uid = 'm' + (opt.uid || place.slug) + '-' + m.id + '-' + rc.id + '-' + ed.id;
    var W = 1000, cx = 500, cy = 500, R = 380, out = svgOpen(W, W, a11y(place, opt), size);
    var carrier = opt.carrier || 'none', paper = opt.paper === undefined ? PAPER : opt.paper;
    if (paper) out += '<rect width="1000" height="1000" fill="' + paper + '"/>';
    if (carrier === 'tile') out += '<rect x="14" y="14" width="972" height="972" rx="28" fill="' + (opt.carrierFill || PAPER) + '" stroke="' + INK + '" stroke-width="4"/>';
    if (carrier === 'disc') out += '<circle cx="500" cy="500" r="486" fill="' + (opt.carrierFill || PAPER) + '" stroke="' + INK + '" stroke-width="4"/>';
    if (carrier === 'arch') out += '<path d="M14 986V500A486 486 0 0 1 986 500V986Z" fill="' + (opt.carrierFill || PAPER) + '" stroke="' + INK + '" stroke-width="4"/>';
    if (opt.ring !== false) out += compass(place, cx, cy, R + 16, 70, 5.5, opt.tickColor || INK);
    out += mark(place, opt, cx, cy, R, uid);
    out += '</svg>';
    return out;
  }
  // ------------------------------------------------------------ memory token (two-sided)
  // Front: the place's true mark on a round carrier. Back: the meaning's question
  // and the person's own words. Each memory they choose to write down adds one
  // thin ring on the back: a count of written notes, never a measure of feeling.
  function wrap(font, str, size, widthAt, y0, lh, maxLines) {
    var words = String(str).split(/\s+/).filter(Boolean), lines = [], line = '', i = 0;
    while (i < words.length && lines.length < maxLines) {
      var w = widthAt(y0 + lines.length * lh), test = line ? line + ' ' + words[i] : words[i];
      if (!line || measure(font, test, size) <= w) { line = test; i++; }
      else { lines.push(line); line = ''; }
    }
    if (line && lines.length < maxLines) lines.push(line);
    lines.full = i >= words.length;
    if (!lines.full && lines.length) lines[lines.length - 1] = lines[lines.length - 1].replace(/[\s,.;:]*$/, '') + '…';
    return lines;
  }
  function token(place, opt, side) {
    opt = opt || {};
    var m = meaning(opt.meaning), m2 = second(opt), cx = 500, cy = 500;
    if (side !== 'back') {
      var o = {}; for (var k in opt) o[k] = opt[k];
      o.carrier = 'disc'; o.carrierFill = PAPER; o.paper = false; o.uid = 't' + (opt.uid || place.slug);
      return markOnly(place, o, opt.width).replace(/aria-label="([^"]*)"/, 'aria-label="Memory token, front. $1"');
    }
    var mems = (opt.memories || []).filter(function (x) { return x && String(x).trim(); });
    var words = mems.length ? mems[mems.length - 1] : '';
    var out = svgOpen(1000, 1000, 'Memory token, back. ' + place.label + '. ' + m.ask + (words ? ' Their words: ' + words : ' No words written yet.'), opt.width);
    out += '<circle cx="500" cy="500" r="486" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="4"/>';
    // meaning band(s) just inside the rim
    out += '<circle cx="500" cy="500" r="452" fill="none" stroke="' + m.ground + '" stroke-width="30"/>';
    if (m2) out += '<circle cx="500" cy="500" r="430" fill="none" stroke="' + m2.ground + '" stroke-width="10"/>';
    out += '<circle cx="500" cy="500" r="467" fill="none" stroke="' + INK + '" stroke-width="1.5"/><circle cx="500" cy="500" r="437" fill="none" stroke="' + INK + '" stroke-width="1.5"/>';
    // one hairline per written memory (max 12 drawn), inside the band
    var nRings = Math.min(mems.length, 12);
    for (var r = 0; r < nRings; r++) out += '<circle cx="500" cy="500" r="' + (418 - r * 9) + '" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="' + (r ? '2 5' : 'none') + '"/>';
    var inner = 400 - Math.max(0, nRings - 1) * 9;
    var widthAt = function (y) { var d = Math.abs(y - cy); return d >= inner ? 0 : 2 * Math.sqrt(inner * inner - d * d) - 90; };
    out += text('monoM', 'WHY IT MATTERS', 20, cx, 200, INK, 'middle', 3);
    var ask = m.ask, asz = fitSize('sans', ask, 34, widthAt(250) , 22);
    out += text('sans', ask, asz, cx, 256, INK, 'middle');
    out += '<path d="M440 300H560" stroke="' + INK + '" stroke-width="1.5"/>';
    if (words) {
      if (supports('italic', words)) {
        var sz = 52, lines;
        for (;;) { lines = wrap('italic', words, sz, widthAt, 380, sz * 1.12, 5); if (lines.full || sz <= 30) break; sz -= 4; }
        var ly = 380 + (5 - lines.length) * sz * 0.4;
        lines.forEach(function (ln, i) { out += text('italic', ln, sz, cx, ly + i * sz * 1.12, INK, 'middle'); });
      } else {
        // characters outside the outlined serif: live text in the viewer's font, never altered
        var lw = wrap('italic', words, 40, widthAt, 400, 46, 5);
        lw.forEach(function (ln, i) { out += '<text x="500" y="' + (400 + i * 46) + '" text-anchor="middle" fill="' + INK + '" font-family="\'Instrument Serif\', Georgia, \'Noto Serif\', \'Apple SD Gothic Neo\', \'Noto Sans CJK KR\', serif" font-style="italic" font-size="40">' + esc(ln) + '</text>'; });
      }
    } else {
      out += '<circle cx="500" cy="500" r="120" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-dasharray="2 8"/>';
      out += text('mono', 'YOUR WORDS', 20, cx, 507, INK, 'middle', 2);
    }
    var nm = place.label.toUpperCase();
    if (!opt.anonymous) out += text('monoM', nm, fitSize('monoM', nm, 22, widthAt(720), 14), cx, 720, INK, 'middle', 1.6); // a blank token names no place
    var foot = (mems.length > 1 ? mems.length + ' MEMORIES WRITTEN' : mems.length ? '1 MEMORY WRITTEN' : 'NOTHING WRITTEN YET') + (opt.date ? '  ·  ' + String(opt.date).toUpperCase() : '');
    out += text('mono', foot, 17, cx, 758, INK, 'middle', 1.2);
    out += text('mono', 'LA FOOTPRINTS', 15, cx, 812, '#5E5E5A', 'middle', 2.4);
    return out + '</svg>';
  }
  // Both sides on one sheet for printing (front left, back right).
  function tokenSheet(place, opt) {
    var f = inner(token(place, opt, 'front')), b = inner(token(place, opt, 'back'));
    var out = svgOpen(2200, 1240, 'Memory token for ' + place.label + ', front and back');
    out += '<rect width="2200" height="1240" fill="#FFFFFF"/>';
    out += '<g transform="translate(60 60)">' + f + '</g><g transform="translate(1140 60)">' + b + '</g>';
    out += text('monoM', 'FRONT', 20, 560, 1150, INK, 'middle', 3) + text('monoM', 'BACK', 20, 1640, 1150, INK, 'middle', 3);
    out += text('mono', 'CUT ON THE OUTER LINE  ·  ' + coordLabel(place) + '  ·  STREETS + WATER: US CENSUS TIGER/LINE 2026', 16, 1100, 1200, '#5E5E5A', 'middle', 0.6);
    return out + '</svg>';
  }

  // Method stages on a 1000 x 1000 field, cumulative: 1 place, 2 streets,
  // 3 orientation, 4 you (the Imprint mark), 5 field (the Field mark).
  // Same geometry and scale as every badge.
  function stage(place, opt, step) {
    opt = opt || {};
    if (step >= 4) { var o = {}; for (var k0 in opt) o[k0] = opt[k0]; o.edition = step >= 5 ? 'field' : 'imprint'; o.paper = false; o.uid = (opt.uid || 'stage') + step; return markOnly(place, o); }
    var cx = 500, cy = 500, R = 380, s = R / WINDOW_R, k = 1, out = svgOpen(1000, 1000, 'Method step ' + step + ' for ' + place.label), uid = 'st' + (opt.uid || '') + step;
    out += '<defs><clipPath id="c' + uid + '"><circle cx="500" cy="500" r="' + R + '"/></clipPath>'
      + '<pattern id="h' + uid + '" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4H8" stroke="' + INK + '" stroke-opacity="0.5" stroke-width="1.3"/></pattern></defs>';
    out += '<circle cx="500" cy="500" r="' + R + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="2"' + (step < 2 ? ' stroke-dasharray="3 9"' : '') + '/>';
    if (step >= 2) {
      var g = roadsPath(place, s, cx, cy), wd = waterPath(place, s, cx, cy), body = '';
      if (wd) body += '<path d="' + wd + '" fill="url(#h' + uid + ')" fill-rule="evenodd"/>';
      ['bridlepath', 'walkway', 'stairway', 'trail', 'bikepath', 'parking', 'internal', 'other', 'private', 'alley', 'service', 'ramp', 'local', 'secondary', 'primary'].forEach(function (c) {
        if (g[c]) body += '<path d="' + g[c].join('') + '" fill="none" stroke="' + INK + '" stroke-width="' + n(ROAD_W[c] * 0.8) + '" stroke-linecap="round" stroke-linejoin="round"' + (PATHS[c] ? ' stroke-dasharray="1 4"' : '') + '/>';
      });
      out += '<g clip-path="url(#c' + uid + ')">' + body + '</g>';
    } else {
      out += '<path d="M500 500H' + (500 + R) + '" stroke="' + INK + '" stroke-width="2"/>' + text('monoM', '805 M', 26, 500 + R / 2, 484, INK, 'middle', 1);
      out += text('mono', coordLabel(place), 24, 500, 560, INK, 'middle', 0.6);
    }
    if (step >= 3) out += compass(place, cx, cy, R + 16, 70, 5.5, INK);
    out += '<circle cx="500" cy="500" r="13" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="3"/><circle cx="500" cy="500" r="5" fill="' + INK + '"/>';
    return out + '</svg>';
  }
  function inner(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }

  // Collection sheet (A-ratio 2100 x 2970): up to 12 footprints at one map scale.
  // items: [{ place, opt }]. Used by the interactive export and the portfolio sheet.
  function sheet(items, o) {
    o = o || {};
    var W = 2100, H = 2970, X0 = 120, X1 = W - 120, list = items.slice(0, 12);
    var out = svgOpen(W, H, o.label || 'LA Footprints collection sheet, ' + list.length + ' footprints');
    out += '<rect width="' + W + '" height="' + H + '" fill="' + PAPER + '"/>';
    out += text('sans', o.title || 'LA Footprints', 120, X0, 250, INK, 'start');
    out += text('mono', (o.subtitle || 'A PERSONAL COLLECTION').toUpperCase(), 24, X0, 310, INK, 'start', 2);
    out += text('mono', list.length + ' FOOTPRINT' + (list.length === 1 ? '' : 'S') + '   EACH CIRCLE ONE MILE ACROSS   SAME SCALE   NORTH UP', 22, X1, 310, INK, 'end', 1.2);
    out += '<path d="M' + X0 + ' 360H' + X1 + '" stroke="' + INK + '" stroke-width="2"/>';
    // Nine or fewer: three taller rows fill the page instead of leaving the lower third empty.
    var cols = 3, cw = (X1 - X0) / cols, rows = Math.ceil(list.length / cols), ch = rows <= 3 ? 760 : 610, y0 = rows <= 3 ? 480 : 420;
    list.forEach(function (it, i) {
      var p = it.place, op = it.opt || {}, x = X0 + (i % cols) * cw, y = y0 + Math.floor(i / cols) * ch, sz = 470;
      var mo = {}; for (var k in op) mo[k] = op[k]; mo.uid = 's' + i; mo.paper = false;
      out += '<g transform="translate(' + n(x + (cw - sz) / 2) + ' ' + y + ') scale(' + (sz / 1000) + ')">' + inner(markOnly(p, mo)) + '</g>';
      var tx = x + (cw - sz) / 2 + 10, ty = y + sz + 30, m = meaning(op.meaning);
      out += text('sans', p.label, fitSize('sans', p.label, 34, cw - 60, 22), tx, ty, INK, 'start');
      var m2 = op.second && op.second !== op.meaning ? meaning(op.second) : null, cx = tx;
      out += chip(m, cx, ty + 20, 22); cx += m2 ? 14 : 0;
      if (m2) out += chip(m2, cx, ty + 20, 22);
      var line = (p.collection === 'beyond' ? 'Beyond LA  ·  ' : '') + m.label + (m2 ? ' + ' + m2.label : '') + '  ·  ' + (op.date || reach(op.reach).short);
      out += text('monoM', line.toUpperCase(), fitSize('monoM', line.toUpperCase(), 18, cw - 110, 14), cx + 34, ty + 38, INK, 'start', 1);
    });
    out += '<path d="M' + X0 + ' ' + (H - 150) + 'H' + X1 + '" stroke="' + INK + '" stroke-width="2"/>';
    out += text('mono', (o.footer || 'STREETS + WATER: US CENSUS BUREAU TIGER/LINE 2026   PLACES: LA COUNTY LOCATION MANAGEMENT SYSTEM'), 20, X0, H - 100, INK, 'start', 1);
    out += text('mono', 'RING: ORIENTATION OF DRIVEABLE STREETS   COLOUR: PERSONAL MEANING', 20, X0, H - 66, INK, 'start', 1);
    out += '</svg>';
    return out;
  }

  var api = {
    MEANINGS: MEANINGS, REACH: REACH, EDITIONS: EDITIONS, PAPER: PAPER, INK: INK, WINDOW_R: WINDOW_R, CELL_M: CELL_M, FIELD_STEPS: FIELD_STEPS,
    badge: badge, markOnly: markOnly, sheet: sheet, inner: inner, text: text, measure: measure, fitSize: fitSize, supports: supports, unsupported: unsupported,
    coordLabel: coordLabel, meaning: meaning, reach: reach, edition: edition, cellLengths: cellLengths, fieldColors: fieldColors, fieldStep: fieldStep, compass: compass, chip: chip, noteText: noteText, stage: stage, second: second, token: token, tokenSheet: tokenSheet
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LAFBadge = api;
})(typeof window !== 'undefined' ? window : globalThis);
