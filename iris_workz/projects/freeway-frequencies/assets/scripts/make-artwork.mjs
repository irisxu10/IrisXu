// Freeway Frequencies — generate posters, compositions, concept applications and the
// portfolio images from the same renderer the interactive and the project page use
// (interactive/poster.js). Run from anywhere:
//   node scripts/make-artwork.mjs
// Everything here is drawn procedurally from the route data. Application images are
// labelled CONCEPT or PROPOSED: they are proposals, not photographs of real objects or events.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadEnv } from './env.mjs';
import { launch, newPage } from '../qa/tools/cdp.mjs';

const { data, F, root } = loadEnv();
const EXP = root + 'exports/';
for (const d of ['posters', 'compositions', 'applications']) mkdirSync(EXP + d, { recursive: true });
const R = Object.fromEntries(data.routes.map((r) => [r.route, r]));
const T = F.text, C = F.CARBON, P0 = F.PAPER, WH = F.WHITE, n = (v) => Math.round(v * 10) / 10;
const xml = (s) => '<?xml version="1.0" encoding="UTF-8"?>\n' + s;
const out = (rel, svg) => writeFileSync(EXP + rel, xml(svg));
const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const open = (W, H, label, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}">` + (bg ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : '');
const pad = (e, k) => { const p = Math.max(e[2] - e[0], e[3] - e[1]) * k; return [e[0] - p, e[1] - p, e[2] + p, e[3] + p]; };
const desig = (rn) => R[rn].designations.map((d) => d.label).join(' / ');
const FLAT = F.geoFit([0, 0, 1, 1], { x: 0, y: 0, w: 1, h: 1 }); // unused geo fit for t = 1 (score) drawings
// a poster placed at (x, y) with width w; optional rotation (deg) about its centre
const placePoster = (rn, ed, x, y, w, rot = 0) => {
  const k = w / 1800, h = 2400 * k;
  return `<g transform="translate(${n(x)} ${n(y)})${rot ? ` rotate(${rot} ${n(w / 2)} ${n(h / 2)})` : ''} scale(${k.toFixed(5)})">${inner(F.poster(data, rn, { edition: ed }))}</g>`;
};
const tag = (x, y, txt, fg) => T('mono', txt, 18, x, y, fg, 'start', 1.6);
function wrap(s, str, size, x, y, w, fill, lh) {
  let line = '', out2 = '';
  str.split(' ').forEach((word) => { if (line && F.measure('sans', line + ' ' + word, size) > w) { out2 += T('sans', line, size, x, y, fill, 'start'); line = word; y += lh; } else line = line ? line + ' ' + word : word; });
  return s + out2 + T('sans', line, size, x, y, fill, 'start');
}

// ------------------------------------------------------------------ posters (both editions)
for (const rn of F.ORDER) {
  out(`posters/freeway-frequencies-route-${rn}-poster.svg`, F.poster(data, rn, { edition: 'signal' }));
  out(`posters/freeway-frequencies-route-${rn}-poster-mono.svg`, F.poster(data, rn, { edition: 'mono' }));
}
out('freeway-frequencies-six-posters.svg', F.sheet(data, { edition: 'signal' }));
out('freeway-frequencies-six-posters-mono.svg', F.sheet(data, { edition: 'mono' }));

// ------------------------------------------------------------------ hero 2400 x 1350 (carbon)
// Six real scores on one shared distance scale, each led by its route numeral.
function hero() {
  const W = 2400, H = 1350, x0 = 400, kx = (W - x0 - 110) / (88.6 * F.MILE_KM);
  let s = open(W, H, 'Freeway Frequencies: six Los Angeles County freeways as scores on one shared scale', C);
  s += T('condX', 'FREEWAY FREQUENCIES', 46, 110, 128, WH, 'start', 2);
  s += T('mono', 'SIX LOS ANGELES COUNTY FREEWAY SEGMENTS  ·  UNROLLED BY DISTANCE, ONE SHARED SCALE', 17, W - 110, 106, '#A3A39C', 'end', 1.2);
  s += T('mono', 'STRANDS: APPROX. ONE PER 25,000 VEHICLES/DAY, 2024 AADT  ·  HEIGHT: TURN FROM EACH ROUTE’S OVERALL BEARING', 17, W - 110, 134, '#A3A39C', 'end', 1.2);
  F.ORDER.forEach((rn, i) => {
    const P = F.prep(R[rn]), y = 290 + i * 172, col = P.style.color;
    s += F.numeral(rn, x0 - 50, y + 66, 260, 168, col, 'end').svg;
    s += `<path d="M${x0} ${y}H${W - 110}" stroke="#2C2C2A" stroke-width="1.2"/>`;
    s += F.strandSVG(P, 1, FLAT, { x: x0, y, kx, amp: 1.6 }, 5.6, 2.2, { color: col });
  });
  let tk = '';
  for (let mi = 0; mi <= 80; mi += 10) { const tx = x0 + mi * F.MILE_KM * kx; tk += `M${n(tx)} 1262v12`; s += T('mono', String(mi), 15, tx, 1300, '#A3A39C', 'middle'); }
  s += `<path d="${tk}" stroke="#A3A39C" stroke-width="1.5"/>` + T('mono', 'MILES', 15, x0 + 88.6 * F.MILE_KM * kx, 1300, '#A3A39C', 'end', 1);
  return s + '</svg>';
}
out('compositions/hero.svg', hero());

// ------------------------------------------------------------------ thumb 1200 x 900 (carbon)
// Built to read at about 280 px wide: six bold numerals over their own scores.
function thumb() {
  const W = 1200, H = 900, cw = 360, ch = 400, x0 = 30, y0 = 40;
  let s = open(W, H, 'Freeway Frequencies', C);
  F.ORDER.forEach((rn, i) => {
    const P = F.prep(R[rn]), col = P.style.color, x = x0 + (i % 3) * (cw + 30), y = y0 + Math.floor(i / 3) * (ch + 30);
    s += F.numeral(rn, x, y + 250, cw, 270, col, 'start').svg;
    s += F.strandSVG(P, 1, FLAT, { x, y: y + 330, kx: cw / P.sMax, amp: 0.9 }, 3.6, 1.6, { color: col });
  });
  return s + '</svg>';
}
out('compositions/thumb.svg', thumb());

// ------------------------------------------------------------------ 01 route study 2400 x 1500 (paper)
function routeStudy() {
  const W = 2400, H = 1500, fit = F.geoFit(pad(F.unionExt(data), 0.03), { x: 80, y: 60, w: W - 160, h: H - 160 });
  let s = open(W, H, 'Six freeway routes at one shared scale over the Los Angeles County outline', P0);
  s += `<path d="${F.countyPath(data, fit)}" fill="none" stroke="#B8B6AD" stroke-width="2" stroke-dasharray="1 8" stroke-linecap="round"/>`;
  F.ORDER.forEach((rn) => { const P = F.prep(R[rn]); s += F.strandSVG(P, 0, fit, { x: 0, y: 0, kx: 0 }, 4.4, 1.9, { color: P.style.light }); });
  const place = { 5: [0.12, -40, -16], 405: [0.72, -44, 20], 10: [0.8, 0, 92], 210: [0.12, 0, -40], 110: [0.12, -36, 20], 605: [0.45, 40, 20] };
  F.ORDER.forEach((rn) => {
    const P = F.prep(R[rn]), ch = P.chains[P.chains.length - 1], p = ch[Math.floor(ch.length * place[rn][0])], q = fit.f(p.x, p.y);
    s += T('condX', String(rn), 72, q[0] + place[rn][1], q[1] + place[rn][2], P.style.light, place[rn][1] < 0 ? 'end' : 'start');
  });
  s += `<path d="M80 ${H - 70}h${n(10 * F.MILE_KM * fit.sc)}" stroke="${C}" stroke-width="3"/>` + T('mono', '10 MI  ·  ONE SHARED SCALE  ·  NORTH UP', 18, 80, H - 36, C, 'start', 1.4);
  s += T('mono', 'ONE STRAND: APPROX. 25,000 VEHICLES/DAY, 2024 AADT  ·  GEOMETRY: CALTRANS SHN  ·  OUTLINE: TIGER/LINE 2026', 16, W - 80, H - 36, C, 'end', 1);
  return s + '</svg>';
}
out('compositions/01-route-study.svg', routeStudy());

// ------------------------------------------------------------------ 02 system: geography → poster, 2400 x 1100 (paper)
function system(rn = 110) {
  const W = 2400, H = 1100, r = R[rn], P = F.prep(r), col = P.style.light, mono = F.edition('mono');
  let s = open(W, H, `How a route becomes a poster, shown for Route ${rn}`, P0);
  const cw = 380, gap = 64, x0 = (W - (5 * cw + 4 * gap)) / 2, top = 190, bh = 600;
  const stages = [
    ['01', 'GEOGRAPHY', 'FACT', 'Caltrans postmile geometry, one carriageway, north up.'],
    ['02', 'TRAFFIC', 'FACT', '2024 AADT at each count location. Strands = AADT / 25,000, rounded, minimum one.'],
    ['03', 'UNROLLING', 'DERIVED', 'The route straightened by Caltrans odometer distance.'],
    ['04', 'SCORE', 'DERIVED', 'Height = turn away from the overall bearing, smoothed over about 1.5 km.'],
    ['05', 'POSTER', 'RESULT', 'Numeral, score, map and key on one 18 × 24 in grid.'],
  ];
  s += T('condX', 'FROM ROUTE TO SCORE', 64, x0, 112, C, 'start', 1);
  s += T('mono', `ROUTE ${rn}  ·  ${desig(rn)}  ·  EACH PANEL SCALED TO FIT`, 17, W - x0, 108, C, 'end', 1.2);
  stages.forEach(([no, k, kind, cap], i) => {
    const bx = x0 + i * (cw + gap), box = { x: bx, y: top, w: cw, h: bh }, fit = F.geoFit(pad(r.extent_km, 0.06), box);
    if (i === 0) s += `<path d="${F.centerline(P, fit)}" fill="none" stroke="${C}" stroke-width="2.4"/>`;
    if (i === 1) s += F.strandSVG(P, 0, fit, { x: 0, y: 0, kx: 0 }, 4.6, 1.9, { color: col });
    if (i === 2) s += F.strandSVG(P, 0.5, fit, { x: bx, y: top + bh / 2, kx: cw / P.sMax, amp: 2.2 }, 4.6, 1.9, { color: col });
    if (i === 3) s += F.score(P, { x: bx, y: top + bh / 2, w: cw, amp: 2.2, gap: 4.6, sw: 1.9, ed: { ...mono, ink: () => col }, labels: false });
    if (i === 4) s += placePoster(rn, 'signal', bx + (cw - 330) / 2, top + (bh - 440) / 2, 330);
    if (i < 4) s += `<path d="M${bx + cw + 14} ${top + bh / 2}h${gap - 28}" stroke="${C}" stroke-width="2"/><path d="M${bx + cw + gap - 22} ${top + bh / 2 - 7}l8 7-8 7" fill="none" stroke="${C}" stroke-width="2"/>`;
    s += `<path d="M${bx} ${top + bh + 40}H${bx + cw}" stroke="${C}" stroke-width="2"/>`;
    s += T('mono', no, 17, bx, top + bh + 78, C, 'start', 1) + T('mono', kind, 15, bx + cw, top + bh + 78, '#77776F', 'end', 1.4);
    s += T('condX', k, 40, bx, top + bh + 126, C, 'start', 1);
    s = wrap(s, cap, 20, bx, top + bh + 166, cw, C, 28);
  });
  return s + '</svg>';
}
out('compositions/02-map-to-score.svg', system(110));

// ------------------------------------------------------------------ kinetic demonstration (animated SVG)
// A self-contained animation of the Route 405 score: dashes flow at an artistic tempo.
// Respects prefers-reduced-motion (still strands). No sound. Not traffic speed.
function kinetic(rn = 405) {
  const S = F.stage(data, rn, 1, { edition: 'signal' });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000" role="img" aria-label="Animated score for Route ${rn}; motion is artistic, not traffic speed">` +
    `<style>.ff-strand{stroke-dasharray:18 6;animation:f 6s linear infinite;animation-delay:calc(var(--q) * -0.37s)}@keyframes f{to{stroke-dashoffset:-96}}@media (prefers-reduced-motion:reduce){.ff-strand{animation:none;stroke-dasharray:none}}</style>` +
    `<rect width="1600" height="1000" fill="${C}"/>` + S.svg + T('mono', 'MOTION IS INTERPRETATION: TEMPO, NOT SPEED', 15, 1520, 976, '#A3A39C', 'end', 1) + '</svg>';
}
out('compositions/kinetic-405.svg', kinetic(405));

// ------------------------------------------------------------------ application B: urban poster campaign (concept)
// A generic concrete wall elevation drawn procedurally. No signage forms, no agency marks.
function campaign() {
  const W = 2400, H = 1400, ground = 1230, pxPerM = 380;
  let s = open(W, H, 'Concept: Freeway Frequencies posters pasted along a generic concrete wall, drawn as an elevation', '#D9D7CF');
  for (let x = 0; x < W; x += 400) s += `<rect x="${x}" y="150" width="400" height="${ground - 150}" fill="${(x / 400) % 2 ? '#C9C7BE' : '#CECCC3'}"/><path d="M${x} 150V${ground}" stroke="#B4B2A9" stroke-width="3"/>`;
  s += `<path d="M0 150H${W}" stroke="#B4B2A9" stroke-width="6"/><rect x="0" y="${ground}" width="${W}" height="${H - ground}" fill="#8F918F"/><path d="M0 ${ground}H${W}" stroke="#6E706E" stroke-width="4"/>`;
  // a run of six 18 x 24 in posters (0.457 x 0.610 m), centres at 1.5 m
  const pw = 0.457 * pxPerM, ph = pw * 4 / 3, cy = ground - 1.5 * pxPerM;
  F.ORDER.forEach((rn, i) => { s += placePoster(rn, i % 2 ? 'mono' : 'signal', 210 + i * (pw + 24), cy - ph / 2, pw); });
  // a large-format pair (1.2 x 1.6 m), bottom at 0.6 m
  const bw = 1.2 * pxPerM, bh = bw * 4 / 3, by = ground - 0.5 * pxPerM - bh, bx = W - 2 * bw - 48;
  s += placePoster(10, 'signal', bx, by, bw) + placePoster(210, 'signal', bx + bw + 24, by, bw);
  // 1.7 m scale figure, outline only
  const fx = 110, fh = 1.7 * pxPerM, fy = ground - fh;
  s += `<g fill="none" stroke="${C}" stroke-width="3" stroke-linecap="round"><circle cx="${fx}" cy="${n(fy + 0.12 * pxPerM)}" r="${n(0.1 * pxPerM)}"/><path d="M${fx} ${n(fy + 0.22 * pxPerM)}V${n(fy + fh * 0.52)}M${n(fx - 0.18 * pxPerM)} ${n(fy + fh * 0.45)}L${fx} ${n(fy + 0.32 * pxPerM)}L${n(fx + 0.18 * pxPerM)} ${n(fy + fh * 0.45)}M${fx} ${n(fy + fh * 0.52)}L${n(fx - 0.12 * pxPerM)} ${ground}M${fx} ${n(fy + fh * 0.52)}L${n(fx + 0.12 * pxPerM)} ${ground}"/></g>`;
  s += T('mono', '1.7 M', 16, fx, ground + 36, C, 'middle', 1);
  s += tag(60, 96, 'CONCEPT  ·  HYPOTHETICAL STREET CAMPAIGN  ·  NOT INSTALLED  ·  ELEVATION DRAWN TO APPROXIMATE SCALE', C);
  s += T('mono', '18 × 24 IN RUN, ALTERNATING SIGNAL AND MONOCHROME  ·  LARGE-FORMAT PAIR, 1.2 × 1.6 M', 18, W - 60, H - 64, WH, 'end', 1.4);
  return s + '</svg>';
}
out('applications/b-urban-campaign.svg', campaign());

// ------------------------------------------------------------------ application C: graphic specimen zine (concept)
function zine() {
  const W = 2400, H = 1500, pw = 620, ph = 880; // A5-like proportion
  let s = open(W, H, 'Concept: a printed graphic specimen, cover and one interior spread', '#E4E2DA');
  const shadow = (x, y, w, h) => `<rect x="${x + 8}" y="${y + 12}" width="${w}" height="${h}" fill="#000" opacity="0.07"/>`;
  // cover
  const cx = 150, cy = 330;
  s += shadow(cx, cy, pw, ph) + `<rect x="${cx}" y="${cy}" width="${pw}" height="${ph}" fill="${C}"/>`;
  s += T('condX', 'FREEWAY', 80, cx + 44, cy + 116, WH, 'start', 1) + T('condX', 'FREQUENCIES', 80, cx + 44, cy + 196, WH, 'start', 1);
  s += T('mono', 'A GRAPHIC SPECIMEN  ·  SIX ROUTES', 15, cx + 44, cy + 238, '#A3A39C', 'start', 1.4);
  const kx = (pw - 88) / (88.6 * F.MILE_KM);
  F.ORDER.forEach((rn, i) => { const P = F.prep(R[rn]); s += F.strandSVG(P, 1, FLAT, { x: cx + 44, y: cy + 330 + i * 84, kx, amp: 0.7 }, 2.6, 1.1, { color: P.style.color }); });
  s += T('mono', 'LOS ANGELES COUNTY  ·  2024 AADT  ·  ONE SHARED SCALE', 13, cx + 44, cy + ph - 44, '#A3A39C', 'start', 1.1);
  s += T('mono', 'COVER', 16, cx, cy + ph + 60, C, 'start', 1.6);
  // spread: left = numeral specimen, right = route 405 map + score (monochrome edition)
  const sx = 940, sy = 330, mono = F.edition('mono'), P = F.prep(R[405]);
  s += shadow(sx, sy, pw * 2, ph) + `<rect x="${sx}" y="${sy}" width="${pw * 2}" height="${ph}" fill="${P0}"/>`;
  s += `<path d="M${sx + pw} ${sy}V${sy + ph}" stroke="#CFCDC4" stroke-width="2"/>`;
  s += T('mono', 'NUMERALS  ·  BARLOW CONDENSED EXTRABOLD', 14, sx + 44, sy + 60, C, 'start', 1.2);
  s += F.numeral(405, sx + 40, sy + 450, pw - 80, 420, C, 'start').svg;
  s += T('condX', '0123456789', 82, sx + 44, sy + 590, C, 'start', 2);
  s = wrap(s, 'Six route numbers carry the whole system. Each is set large, then held to one grid with its score.', 22, sx + 44, sy + 668, pw - 100, C, 32);
  s += T('mono', '12', 14, sx + 44, sy + ph - 40, C, 'start') + T('mono', '13', 14, sx + 2 * pw - 44, sy + ph - 40, C, 'end');
  s += T('mono', 'I-405  ·  ' + F.miles(R[405].length_m) + ' MI  ·  NW–SE FAMILY', 14, sx + pw + 44, sy + 60, C, 'start', 1.2);
  s += F.refMap(data, P, { x: sx + pw + 44, y: sy + 90, w: pw - 88, h: 400 }, mono, { gap: 3.6, sw: 1.5, uid: 'zine' });
  s += F.score(P, { x: sx + pw + 44, y: sy + 700, w: pw - 88, amp: 1.5, gap: 4, sw: 1.6, ed: mono, labels: false });
  s += T('mono', 'SCORE SCALED TO THE PAGE WIDTH', 12, sx + pw + 44, sy + 820, '#77776F', 'start', 1);
  s += T('mono', 'SPREAD', 16, sx, sy + ph + 60, C, 'start', 1.6);
  s += tag(150, 170, 'CONCEPT  ·  PRINTED SPECIMEN, A5 PORTRAIT  ·  NOT YET PRINTED  ·  FLAT RENDER, NOT A PHOTOGRAPH', C);
  return s + '</svg>';
}
out('applications/c-specimen-zine.svg', zine());

// ------------------------------------------------------------------ application D: kinetic exhibition (proposed scenario)
function exhibition() {
  const W = 2400, H = 1400;
  let s = open(W, H, 'Proposed exhibition scenario: plan and projection wall elevation', P0);
  s += tag(100, 110, 'PROPOSED SCENARIO  ·  NOT STAGED  ·  NO SOUND  ·  MOTION IS ARTISTIC TEMPO, NOT TRAFFIC SPEED', C);
  // plan (left)
  const px = 100, py = 200, pw = 860, ph = 1000;
  s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="${C}" stroke-width="10"/>`;
  s += `<path d="M${px + pw - 240} ${py + ph}h160" stroke="${P0}" stroke-width="14"/>`;
  s += `<path d="M${px + 60} ${py + 28}H${px + pw - 60}" stroke="${C}" stroke-width="18"/>`;
  s += T('mono', 'A  PROJECTION WALL', 15, px + 60, py + 78, C, 'start', 1);
  F.ORDER.forEach((rn, i) => { const yy = py + 150 + i * 130; s += `<rect x="${px + 6}" y="${yy}" width="14" height="96" fill="${F.ROUTE_STYLE[rn].light}"/>` + T('cond', String(rn), 30, px + 34, yy + 60, C, 'start'); });
  s += T('mono', 'B  SIX POSTERS', 15, px + 34, py + ph - 40, C, 'start', 1);
  s += `<rect x="${px + 330}" y="${py + 520}" width="300" height="70" fill="none" stroke="${C}" stroke-width="3"/>` + T('mono', 'C  BENCH', 15, px + 480, py + 562, C, 'middle', 1);
  s += `<rect x="${px + pw - 150}" y="${py + 360}" width="90" height="60" fill="${C}"/>` + T('mono', 'D  ROUTE + PAUSE CONTROL', 15, px + pw - 60, py + 454, C, 'end', 1);
  s += `<path d="M${px} ${py + ph + 50}h${n(pw / 4)}" stroke="${C}" stroke-width="3"/>` + T('mono', '2 M  ·  PLAN, ROOM APPROX. 8 × 9.3 M (INDICATIVE)', 15, px, py + ph + 84, C, 'start', 1);
  // elevation (right): a frame from the live renderer
  const ex = 1080, ey = 200, ew = 1220, eh = 762, S = F.stage(data, 405, 1, { edition: 'signal' });
  s += `<rect x="${ex}" y="${ey}" width="${ew}" height="${eh}" fill="${C}"/><g transform="translate(${ex} ${ey}) scale(${(ew / 1600).toFixed(4)})">${S.svg}</g>`;
  s += T('mono', 'A  PROJECTION WALL, ELEVATION  ·  FRAME FROM THE LIVE RENDERER (ROUTE 405, SCORE STATE)', 15, ex, ey + eh + 40, C, 'start', 1);
  ['Choose a route on the control.', 'The map unrolls into its score.', 'Dashes flow at a chosen tempo.', 'Pause holds the drawing still.'].forEach((t, i) => {
    const x = ex + i * (ew / 4);
    s += `<path d="M${x} ${ey + eh + 90}h${ew / 4 - 30}" stroke="${C}" stroke-width="2"/>` + T('condX', String(i + 1), 44, x, ey + eh + 150, C, 'start');
    s = wrap(s, t, 19, x, ey + eh + 190, ew / 4 - 40, C, 26);
  });
  return s + '</svg>';
}
out('applications/d-kinetic-exhibition.svg', exhibition());

// ------------------------------------------------------------------ raster
const RASTER = [
  ['compositions/hero.svg', 'hero', 2400, 1350, '82'],
  ['compositions/thumb.svg', 'thumb', 1200, 900, '82'],
  ['compositions/01-route-study.svg', '01-route-study', 2400, 1500, '80'],
  ['compositions/02-map-to-score.svg', '02-map-to-score', 2400, 1100, '82'],
  ['freeway-frequencies-six-posters.svg', '03-poster-collection', 3000, 2600, '76'],
  ['applications/b-urban-campaign.svg', '05-app-urban-campaign', 2400, 1400, '78'],
  ['applications/c-specimen-zine.svg', '06-app-specimen-zine', 2400, 1500, '78'],
  ['applications/d-kinetic-exhibition.svg', '07-app-kinetic-exhibition', 2400, 1400, '80'],
];
const b = await launch();
for (const [src, name, w, h, q] of RASTER) {
  const pg = await newPage(b, { width: w, height: h });
  await pg.goto('file://' + EXP + src, 300);
  const png = root + 'qa/.tmp/' + name + '.png';
  await pg.shot(png, { clip: { x: 0, y: 0, width: w, height: h } });
  if (pg.logs.length) console.log(name, pg.logs);
  await pg.close();
  const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', q];
  if (w > 2400) args.push('--resampleWidth', '2400');
  execFileSync('sips', [...args, png, '--out', root + name + '.jpg'], { stdio: 'ignore' });
}
// one high-resolution PNG per poster per edition (2700 x 3600)
for (const rn of F.ORDER) for (const sfx of ['', '-mono']) {
  const pg = await newPage(b, { width: 1800, height: 2400, dpr: 1.5 });
  await pg.goto('file://' + EXP + `posters/freeway-frequencies-route-${rn}-poster${sfx}.svg`, 300);
  await pg.shot(EXP + `posters/freeway-frequencies-route-${rn}-poster${sfx}.png`, { clip: { x: 0, y: 0, width: 1800, height: 2400 } });
  await pg.close();
}
// two portfolio poster details, 1200 x 1600: one per edition
const jpg = (src, dst) => execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '--resampleWidth', '1200', src, '--out', dst], { stdio: 'ignore' });
jpg(EXP + 'posters/freeway-frequencies-route-110-poster.png', root + '04-poster-110.jpg');
jpg(EXP + 'posters/freeway-frequencies-route-210-poster-mono.png', root + '04-poster-210.jpg');
await b.close();
console.log('done');
