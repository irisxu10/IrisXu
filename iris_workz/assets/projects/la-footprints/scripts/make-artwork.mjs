// LA Footprints — generate exported artwork and portfolio images from the same
// engine the interactive uses (interactive/badge.js). Run from the project folder:
//   node scripts/make-artwork.mjs
// Writes SVG to exports/, renders PNG through headless Chrome (isolated
// temporary profile in qa/.tmp), converts portfolio images to JPEG with `sips`.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadEnv } from './env.mjs';
import { launch, newPage } from '../qa/tools/cdp.mjs';
import { exportMarks, heroSvg, atlasSvg } from './compose.mjs';

const { data, atlas, B, root } = loadEnv();
const P = Object.fromEntries(data.places.map((p) => [p.slug, p]));
const INK = B.INK, PAPER = B.PAPER, GREY = '#5E5E5A';
const C = { sky: '#B5DDF2', lime: '#C9F58B', pink: '#F47CB9', cobalt: '#2548CB', coral: '#FF684C', solar: '#F6D65C', mist: '#DCE6DE', lavender: '#D9CAEC', peach: '#F8DFD0', white: '#FFFFFF' };
const EXP = root + 'exports/';
for (const d of ['badges', 'marks', 'compositions']) mkdirSync(EXP + d, { recursive: true });
const pad = (n) => String(n).padStart(2, '0');
const T = B.text, inner = B.inner;
const svg = (W, H, bg, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}"><rect width="${W}" height="${H}" fill="${bg}"/>`;
// My LA: nine places named by Iris (scripts/build_atlas.py). Reach is the full window
// for all of them: her associations are with an area, not a point. Note = a short English summary of her own account, confirmed by her.
const AT = Object.fromEntries(atlas.places.map((p) => [p.slug, p]));
const MYLA = atlas.places.map((p) => p.slug);
const place = (slug) => P[slug] || AT[slug];
const markAt = (p, o, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 1000})">${inner(B.markOnly(p, { paper: false, ...o }))}</g>`;
const tag = (label, x, y, fill, ink) => { const w = B.measure('monoM', label, 16, 1.6) + 24; return `<rect x="${x}" y="${y - 22}" width="${w.toFixed(1)}" height="32" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>` + T('monoM', label, 16, x + 12, y, ink || INK, 'start', 1.6); };

// Demonstration choices only: not anyone's visit history.
const SAMPLE = {
  'chinatown-branch-library': ['connection', 'walk'], 'benjamin-franklin-branch-library': ['routine', 'corner'],
  'pio-pico-koreatown-branch-library': ['belonging', 'walk'], 'echo-park': ['rest', 'walk'],
  'leimert-park': ['discovery', 'corner'], 'ted-watkins-memorial-park': ['memory', 'mile'],
  'lake-balboa-park': ['rest', 'mile'], 'pasadena-central-library': ['routine', 'walk'],
  'san-gabriel-library': ['memory', 'walk'], 'santa-monica-main-library': ['connection', 'mile'],
  'long-beach-public-library': ['discovery', 'walk'], 'point-fermin-lighthouse': ['belonging', 'mile'],
};
const opt = (slug, uid, extra) => AT[slug]
  ? { meaning: AT[slug].personal.meaning, second: AT[slug].personal.second || undefined, reach: 'mile', note: AT[slug].personal.association, uid: uid || slug, ...(extra || {}) }
  : { meaning: SAMPLE[slug][0], reach: SAMPLE[slug][1], uid: uid || slug, sample: true, ...(extra || {}) };
const mlabel = (slug) => { const o = opt(slug); const a = B.meaning(o.meaning).label, b = o.second ? B.meaning(o.second).label : ''; return b ? a + ' + ' + b : a; };
const xml = (s) => '<?xml version="1.0" encoding="UTF-8"?>\n' + s;
const files = [];
const out = (rel, s) => { writeFileSync(EXP + rel, xml(s)); files.push(rel); };

// 1. individual badges + marks (Imprint), plus two Field-edition badges -------
for (const p of data.places) {
  const base = `la-footprints-${pad(p.serial)}-${p.slug}-${SAMPLE[p.slug][0]}`;
  out(`badges/${base}.svg`, B.badge(p, opt(p.slug)));
  out(`marks/${base}-mark.svg`, B.markOnly(p, { ...opt(p.slug, 'm' + p.slug), paper: false }));
}
for (const s of ['santa-monica-main-library', 'echo-park']) {
  const p = place(s);
  out(`badges/la-footprints-${pad(p.serial)}-${s}-${SAMPLE[s][0]}-field.svg`, B.badge(p, opt(s, 'f' + s, { edition: 'field' })));
}

// 1b. My LA: nine badges + marks, Laguna Beach flagged Beyond LA -----------------
mkdirSync(EXP + 'my-la', { recursive: true });
for (const p of atlas.places) {
  const base = `la-footprints-my-la-${pad(p.serial)}-${p.slug}`;
  out(`my-la/${base}.svg`, B.badge(p, opt(p.slug, 'ml' + p.slug)));
  out(`my-la/${base}-mark.svg`, B.markOnly(p, { ...opt(p.slug, 'mm' + p.slug), paper: false }));
}
out('la-footprints-my-la-sheet.svg', B.sheet(atlas.places.map((p) => ({ place: p, opt: opt(p.slug, 'mls' + p.serial) })), {
  title: 'My LA', subtitle: 'A personal atlas by Iris Xiaomeng Xu',
  footer: 'STREETS + WATER: US CENSUS TIGER/LINE 2026 (LA + ORANGE CO.)   POINTS: LA COUNTY LMS, TIGER LANDMARK',
}));

// 2. hero and My LA plate: composed from page/layout.json by scripts/compose.mjs, the same
// geometry the page uses. Display choices only: the focus radius makes the inner layer; every
// mark is the same one-mile window.
exportMarks(out);
out('compositions/hero.svg', heroSvg(false));
out('compositions/my-la-plate.svg', atlasSvg(false));

// 3. thumbnail 1200 x 900: the hero at card size
function thumb() {
  const W = 1200, H = 900;
  return svg(W, H, PAPER, 'LA Footprints, Souvenirs of the Ordinary: five real footprints from My LA') + `<g transform="translate(0 75) scale(0.5)">${B.inner(heroSvg(false))}</g></svg>`;
}
out('compositions/thumb.svg', thumb());

// 4. three cards in detail: two Imprint, one Field (labelled) ----------------
function cards() {
  const W = 2400, H = 1300;
  let s = svg(W, H, C.white, 'Three LA Footprints cards: Pio Pico Koreatown Branch Library and Santa Monica Main Library in the Imprint edition, Echo Park in the Field edition');
  const list = [['pio-pico-koreatown-branch-library', {}], ['santa-monica-main-library', {}], ['echo-park', { edition: 'field' }]];
  list.forEach(([slug, extra], i) => {
    const x = 120 + i * 740, y = 90, w = 680;
    s += `<g transform="translate(${x} ${y}) scale(${w / 1000})">${inner(B.badge(place(slug), opt(slug, 'c' + i, extra)))}</g>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${w * 1.4}" fill="none" stroke="${INK}" stroke-width="2"/>`;
    s += T('monoM', extra.edition === 'field' ? 'FIELD EDITION  ·  CELLS = STREET LENGTH PER 100 M' : 'IMPRINT EDITION', 16, x, y + w * 1.4 + 40, INK, 'start', 1.4);
  });
  return s + '</svg>';
}
out('compositions/01-badge-cards.svg', cards());

// 5. method diagram: place → window → orientation → you → footprint ------------
function method() {
  const W = 2400, H = 1100, p = place('echo-park'), cy = 430, R = 180, sc = R / B.WINDOW_R;
  const xs = [250, 720, 1190, 1660, 2130];
  let s = svg(W, H, PAPER, 'How a footprint is made, in five stages, using Echo Park');
  s += T('sans', 'How a footprint is made', 64, 60, 120, INK, 'start');
  s += T('mono', 'WORKED EXAMPLE: ECHO PARK, CITY OF LOS ANGELES  ·  SAMPLE CHOICES', 18, W - 60, 120, INK, 'end', 1.6);
  // 1 place
  s += `<circle cx="${xs[0]}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 9"/><circle cx="${xs[0]}" cy="${cy}" r="10" fill="${INK}"/>`;
  s += `<path d="M${xs[0]} ${cy}H${xs[0] + R}" stroke="${INK}" stroke-width="2"/>` + T('monoM', '805 M', 18, xs[0] + R / 2, cy - 14, INK, 'middle', 1);
  s += T('mono', '34.0725° N', 17, xs[0], cy + 44, INK, 'middle', 1) + T('mono', '118.2606° W', 17, xs[0], cy + 68, INK, 'middle', 1);
  // 2 window + streets
  const roads = p.roads.map((rd) => `<path d="${rd.p.map((q, i) => (i ? 'L' : 'M') + (xs[1] + q[0] * sc).toFixed(1) + ' ' + (cy - q[1] * sc).toFixed(1)).join('')}" fill="none" stroke="${INK}" stroke-width="${['primary', 'secondary'].includes(rd.c) ? 2.6 : 1.3}" ${['walkway', 'trail', 'bikepath', 'stairway'].includes(rd.c) ? 'stroke-dasharray="1 4"' : ''} stroke-linecap="round"/>`).join('');
  s += `<defs><clipPath id="mw"><circle cx="${xs[1]}" cy="${cy}" r="${R}"/></clipPath></defs><circle cx="${xs[1]}" cy="${cy}" r="${R}" fill="${C.white}"/><g clip-path="url(#mw)">${roads}</g><circle cx="${xs[1]}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="2"/>`;
  // 3 orientation ring alone
  s += `<circle cx="${xs[2]}" cy="${cy}" r="${R - 70}" fill="none" stroke="${INK}" stroke-width="1.5"/>` + B.compass(p, xs[2], cy, R - 62, 120, 10, INK);
  // 4 personal: meaning + reach
  const m = B.meaning('rest');
  s += `<circle cx="${xs[3]}" cy="${cy}" r="${R}" fill="${m.ground}" stroke="${INK}" stroke-width="2"/><circle cx="${xs[3]}" cy="${cy}" r="${(500 * sc).toFixed(1)}" fill="${m.over}" stroke="${INK}" stroke-width="2"/>`;
  s += T('sans', 'Rest', 40, xs[3], cy - 4, INK, 'middle') + T('monoM', '500 M RADIUS', 15, xs[3], cy + 26, INK, 'middle', 1.4);
  // 5 result
  s += markAt(p, { meaning: 'rest', reach: 'walk', uid: 'mres' }, xs[4] - 237, cy - 237, 474);
  ['+', '+', '+', '='].forEach((o, i) => { s += T('sans', o, 52, (xs[i] + xs[i + 1]) / 2, cy + 18, INK, 'middle'); });
  // captions + layer tags
  const cap = [
    ['1  PLACE', ['FACT', C.white], 'The published point in LA County’s', 'Location Management System.'],
    ['2  STREETS', ['FACT', C.white], 'TIGER/Line 2026 roads, paths and', 'water inside a circle 1 mile across.'],
    ['3  ORIENTATION', ['COMPUTED', C.sky], 'Directions of driveable streets,', 'by length, in 10° steps.'],
    ['4  YOU', ['PERSONAL', C.pink], 'A meaning sets the colour; a reach', 'radius sets the focus.'],
    ['5  FOOTPRINT', ['RESULT', C.lime], 'Same inputs, same mark,', 'every time.'],
  ];
  s += `<path d="M60 760H${W - 60}" stroke="${INK}" stroke-width="2"/>`;
  cap.forEach((c, i) => {
    const x = xs[i] - 200;
    s += T('monoM', c[0], 19, x, 812, INK, 'start', 2);
    s += tag(c[1][0], x, 862, c[1][1]);
    s += T('sans', c[2], 24, x, 924, INK, 'start') + T('sans', c[3], 24, x, 958, INK, 'start');
  });
  s += T('mono', 'FIELD EDITION ADDS A COMPUTED LAYER: DRIVEABLE STREET LENGTH IN EACH 100 M SQUARE, ON ONE SHARED SCALE (≤100 / ≤200 / ≤300 / >300 M).', 16, 60, 1050, GREY, 'start', 0.8);
  return s + '</svg>';
}
out('compositions/02-generation-system.svg', method());

// 6. same place, six meanings ---------------------------------------------------
function meanings() {
  const W = 2400, H = 1250, p = place('leimert-park');
  const reaches = ['walk', 'corner', 'mile', 'walk', 'corner', 'walk'];
  let s = svg(W, H, C.white, 'Leimert Park drawn six times with six sample meanings');
  s += T('sans', 'One place, six meanings', 64, 60, 120, INK, 'start');
  s += T('mono', 'LEIMERT PARK  ·  GEOGRAPHY HELD CONSTANT  ·  SAMPLE CHOICES, NOT A RECORD OF VISITS', 18, W - 60, 120, INK, 'end', 1.4);
  B.MEANINGS.forEach((m, i) => {
    const x = 60 + (i % 3) * 780, y = 190 + Math.floor(i / 3) * 520, sz = 430;
    s += markAt(p, { meaning: m.id, reach: reaches[i], uid: 'pm' + i }, x, y, sz);
    s += B.chip(m, x + 460, y + 150, 34);
    s += T('sans', m.label, 46, x + 510, y + 182, INK, 'start');
    s += T('mono', m.note.toUpperCase(), 15, x + 462, y + 226, INK, 'start', 0.6);
    s += T('monoM', B.reach(reaches[i]).short, 16, x + 462, y + 262, INK, 'start', 1.2);
  });
  return s + '</svg>';
}
out('compositions/03-personal-layer.svg', meanings());

// 7. concept applications A–D -------------------------------------------------
// Flat procedural illustrations built from the actual engine output. Each is labelled
// CONCEPT or PROPOSED: none of these objects has been made, priced or sold, and no
// event has taken place. No stock mockups, no photographs.
mkdirSync(EXP + 'applications', { recursive: true });
const soft = (x, y, w, h, r = 0) => `<rect x="${x + 6}" y="${y + 9}" width="${w}" height="${h}" rx="${r}" fill="${INK}" opacity="0.08"/>`;
const label = (txt, x, y, fill = INK) => T('monoM', txt, 16, x, y, fill, 'start', 1.6);
const conceptLine = (txt, x, y) => T('mono', txt, 17, x, y, INK, 'start', 1.4);
const stick = (slug, carrier, x, y, sz, uid, fill = C.white, extra) => `<g transform="translate(${x} ${y}) scale(${sz / 1000})">${inner(B.markOnly(place(slug), { ...opt(slug, uid, extra), paper: false, carrier, carrierFill: fill }))}</g>`;
const cut = (carrier, x, y, sz) => { // die line 3% outside the carrier
  const k = sz / 1000, o = 14 * k, d = 'stroke="' + C.pink + '" stroke-width="2" stroke-dasharray="7 5" fill="none"';
  if (carrier === 'disc') return `<circle cx="${x + 500 * k}" cy="${y + 500 * k}" r="${486 * k + o}" ${d}/>`;
  if (carrier === 'tile') return `<rect x="${x + 14 * k - o}" y="${y + 14 * k - o}" width="${972 * k + 2 * o}" height="${972 * k + 2 * o}" rx="${28 * k + o}" ${d}/>`;
  const L = x + 14 * k - o, Rr = x + 986 * k + o, B0 = y + 986 * k + o, cy0 = y + 500 * k, r = 486 * k + o;
  return `<path d="M${L} ${B0}V${cy0}A${r} ${r} 0 0 1 ${Rr} ${cy0}V${B0}Z" ${d}/>`;
};
const CARRIERS = ['disc', 'tile', 'arch'];
const TOP = 130; // application images start below the old title band; titles are set as HTML on the page
const appSvg = (W, H, bg, lbl) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${TOP} ${W} ${H - TOP}" width="${W}" height="${H - TOP}" role="img" aria-label="${lbl}"><rect y="${TOP}" width="${W}" height="${H - TOP}" fill="${bg}"/>`;
const ALL = data.places.map((p) => p.slug);

// A. Sticker system: sheet of twelve, die-cut variations, backing card
function appStickers() {
  const W = 2400, H = 1500;
  let s = appSvg(W, H, C.sky, 'Concept: the My LA sticker system: a sheet of nine footprints, die-cut variations and a backing card');
  s += conceptLine('CONCEPT  ·  NOT PRODUCED  ·  FLAT RENDER FROM THE ENGINE, NOT A PHOTOGRAPH', 100, 178);
  // sheet of twelve (kiss-cut on a white liner)
  const sx = 100, sy = 240, sw = 980, sh = 1110;
  s += soft(sx, sy, sw, sh, 18) + `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="${C.white}"/>`;
  s += T('sans', 'My LA', 40, sx + 46, sy + 74, INK, 'start') + T('mono', '9 PLACES  ·  ONE MILE ACROSS EACH', 14, sx + sw - 46, sy + 64, INK, 'end', 1.2);
  MYLA.forEach((slug, i) => {
    const c = CARRIERS[i % 3], sz = 250, x = sx + 80 + (i % 3) * 290, y = sy + 120 + Math.floor(i / 3) * 320;
    s += stick(slug, c, x, y, sz, 'as' + i, PAPER) + cut(c, x, y, sz);
    const lb = (AT[slug].collection === 'beyond' ? 'BEYOND LA  ' : pad(AT[slug].serial) + '  ') + AT[slug].label.toUpperCase();
    s += T('mono', lb, B.fitSize('mono', lb, 13, 260, 9), x + sz / 2, y + sz + 34, INK, 'middle', 0.6);
  });
  s += label('MY LA SHEET OF NINE  ·  A5  ·  KISS-CUT', sx, sy + sh + 52);
  // die-cut variations for one place
  const vx = 1180, vy = 240;
  s += T('monoM', 'DIE-CUT VARIATIONS  ·  ONE PLACE, THREE CARRIERS, SAME MAP SCALE', 16, vx, vy + 10, INK, 'start', 1.4);
  CARRIERS.forEach((c, i) => { const x = vx + i * 380, y = vy + 50; s += stick('silver-lake', c, x, y, 330, 'av' + i, i === 1 ? C.lime : C.white) + cut(c, x, y, 330); s += T('mono', c.toUpperCase(), 14, x + 165, y + 370, INK, 'middle', 1.4); });
  s += T('mono', 'DASHED PINK = CUT LINE  ·  THE ONE-MILE CIRCLE IS IDENTICAL IN EVERY CARRIER', 14, vx, vy + 470, INK, 'start', 1);
  // backing card / packaging
  const bx = 1180, by = 800, bw = 1100, bh = 560;
  s += soft(bx, by, bw, bh, 10) + `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="${C.cobalt}"/>`;
  s += `<rect x="${bx + bw / 2 - 40}" y="${by + 26}" width="80" height="22" rx="11" fill="${C.sky}"/>`; // hang slot
  s += T('sans', 'LA.', 92, bx + 60, by + 190, C.white, 'start') + T('sans', 'Footprints', 92, bx + 60, by + 290, C.white, 'start');
  s += T('mono', 'MY LA  ·  THREE STICKERS', 16, bx + 64, by + 350, C.white, 'start', 1.6);
  s += T('mono', 'STREETS: US CENSUS TIGER/LINE 2026  ·  POINTS: LA COUNTY LMS, TIGER LANDMARK', 12, bx + 64, by + bh - 48, C.white, 'start', 0.8);
  [['arts-district', 590, 80], ['koreatown', 830, 80], ['laguna-beach', 710, 310]].forEach(([slug, dx, dy], i) => { s += stick(slug, CARRIERS[i], bx + dx, by + dy, 210, 'ab' + i, C.white); });
  s += label('BACKING CARD  ·  140 × 70 MM', bx, by + bh + 52);
  return s + '</svg>';
}
out('applications/a-sticker-system.svg', appStickers());

// B. Personal city passport: cover, one interior spread, closed booklet
function appPassport() {
  const W = 2400, H = 1300, pw = 560, ph = 790;
  let s = appSvg(W, H, C.peach, 'Concept: Iris’s personal edition of a city passport booklet, with cover, an interior spread and a closed booklet');
  s += conceptLine('CONCEPT  ·  A PERSONAL NOTEBOOK, NOT AN OFFICIAL DOCUMENT  ·  NOT PRODUCED  ·  FLAT RENDER', 100, 178);
  // cover
  const cx = 100, cy = 300;
  s += soft(cx, cy, pw, ph, 14) + `<rect x="${cx}" y="${cy}" width="${pw}" height="${ph}" rx="14" fill="${C.cobalt}"/>`;
  s += `<circle cx="${cx + pw / 2}" cy="${cy + 330}" r="170" fill="none" stroke="${C.sky}" stroke-width="3"/>` + B.compass(place('la-state-historic-park'), cx + pw / 2, cy + 330, 182, 40, 4, C.sky);
  s += T('sans', 'LA.', 70, cx + 50, cy + 640, C.white, 'start') + T('sans', 'Footprints', 70, cx + 50, cy + 712, C.white, 'start');
  s += T('mono', 'MY LA  ·  PERSONAL EDITION', 14, cx + 54, cy + 752, C.sky, 'start', 2);
  s += label('COVER', cx, cy + ph + 52);
  // interior spread
  const sx = 760, sy = 300, p = place('la-state-historic-park'), po = opt('la-state-historic-park', 'bp0');
  s += soft(sx, sy, pw * 2, ph, 8) + `<rect x="${sx}" y="${sy}" width="${pw * 2}" height="${ph}" rx="8" fill="${C.white}"/><path d="M${sx + pw} ${sy}V${sy + ph}" stroke="#D9D6CF" stroke-width="2"/>`;
  s += T('mono', 'MY LA  ·  NO. ' + pad(p.serial), 14, sx + 44, sy + 60, INK, 'start', 1.6);
  s += markAt(p, po, sx + 70, sy + 80, 420);
  s += T('sans', p.label, B.fitSize('sans', p.label, 34, pw - 90, 20), sx + 44, sy + 560, INK, 'start');
  s += B.noteText('“' + po.note + '”', 24, sx + 44, sy + 600, INK, pw - 90);
  s += B.chip(B.meaning(po.meaning), sx + 44, sy + 636, 24) + B.chip(B.meaning(po.second), sx + 58, sy + 636, 24) + T('monoM', mlabel('la-state-historic-park').toUpperCase() + '  ·  FULL WINDOW', 15, sx + 96, sy + 654, INK, 'start', 1.2);
  s += `<path d="M${sx + 44} ${sy + 700}H${sx + pw - 44}" stroke="${INK}" stroke-width="1.2"/>` + T('mono', 'NOTES  ______________________________', 13, sx + 44, sy + 730, INK, 'start', 1) + T('mono', 'PUBLIC REFERENCE POINT, NOT A SPECIFIC VISIT', 11, sx + 44, sy + 760, GREY, 'start', 0.8);
  // right page: four slots, two filled, two empty
  const rx = sx + pw + 40, slots = [['pasadena', 1], ['glendale', 1], ['laguna-beach', 1], [null, 0]];
  s += T('mono', 'COLLECTED', 14, rx, sy + 60, INK, 'start', 1.6);
  slots.forEach(([slug], i) => {
    const x = rx + (i % 2) * 250, y = sy + 100 + Math.floor(i / 2) * 330, sz = 220;
    if (slug) { s += markAt(place(slug), opt(slug, 'bs' + i), x, y, sz); s += T('mono', place(slug).label.toUpperCase(), B.fitSize('mono', place(slug).label.toUpperCase(), 11, 230, 8), x, y + sz + 28, INK, 'start', 0.4); }
    else { s += `<circle cx="${x + sz / 2}" cy="${y + sz / 2}" r="${sz * 0.4}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 7"/>`; s += T('mono', 'ADD A FOOTPRINT', 11, x + sz / 2, y + sz / 2 + 4, INK, 'middle', 1); }
  });
  s += label('INTERIOR SPREAD  ·  IRIS’S PERSONAL EDITION', sx, sy + ph + 52);
  // closed booklet, three-quarter view (simple skew)
  const bx = 2000, by = 520;
  for (let i = 6; i >= 0; i--) s += `<g transform="translate(${bx + i * 3} ${by + i * 3}) skewY(-8)"><rect width="280" height="400" rx="10" fill="${i ? '#E9E4DA' : C.cobalt}" stroke="${i ? '#CFC8BB' : 'none'}"/></g>`;
  s += `<g transform="translate(${bx} ${by}) skewY(-8)">` + T('sans', 'LA.', 36, 30, 330, C.white, 'start') + T('sans', 'Footprints', 36, 30, 370, C.white, 'start') + `<circle cx="140" cy="160" r="88" fill="none" stroke="${C.sky}" stroke-width="2.5"/></g>`;
  s += label('BOOKLET  ·  A6, 24 PAGES', bx, by + 520);
  return s + '</svg>';
}
out('applications/b-city-passport.svg', appPassport());

// C. Civic merchandise: pin, postcard (front + back), tote, meaning cards
function appMerch() {
  const W = 2400, H = 1500;
  let s = appSvg(W, H, '#F3F4F0', 'Concept: LA Footprints merchandise: an Arts District enamel pin, a Laguna Beach postcard front and back, a Silver Lake tote and six Koreatown meaning cards');
  s += conceptLine('CONCEPT  ·  A SYSTEM ANYONE COULD PERSONALIZE  ·  NOT MANUFACTURED OR FOR SALE  ·  DATA CREDITS ON EVERY ITEM', 100, 178);
  // pin
  const px = 100, py = 300;
  s += `<circle cx="${px + 200}" cy="${py + 200}" r="196" fill="#C9C2B0"/>` + stick('arts-district', 'disc', px + 12, py + 12, 376, 'cpin', C.white, { ring: false });
  s += `<circle cx="${px + 200}" cy="${py + 200}" r="190" fill="none" stroke="#9B937F" stroke-width="5"/>`;
  s += label('ENAMEL PIN  ·  30 MM  ·  SHOWN ENLARGED', px, py + 450);
  // tote
  const tx = 100, ty = 900, tw = 420, th = 420;
  s += `<path d="M${tx + 110} ${ty}C${tx + 110} ${ty - 140} ${tx + 310} ${ty - 140} ${tx + 310} ${ty}" fill="none" stroke="#E8E1CF" stroke-width="22"/>`;
  s += soft(tx, ty, tw, th) + `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="#F1EADB"/>`;
  s += markAt(place('silver-lake'), opt('silver-lake', 'ctote'), tx + 70, ty + 30, 280);
  s += T('sans', 'Silver Lake', 28, tx + 60, ty + 360, INK, 'start') + T('mono', 'LA. FOOTPRINTS', 13, tx + 60, ty + 390, INK, 'start', 1.6);
  s += label('TOTE  ·  NATURAL COTTON', tx, ty + th + 52);
  // postcard front + back
  const cx = 640, cy = 300, cw = 760, ch = 520;
  s += soft(cx, cy, cw, ch) + `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="${C.lime}"/>`;
  s += markAt(place('laguna-beach'), opt('laguna-beach', 'cpc'), cx + 20, cy + 50, 420);
  s += T('sans', 'Greetings from', 30, cx + 480, cy + 130, INK, 'start') + T('sans', 'Laguna Beach', 38, cx + 480, cy + 190, INK, 'start');
  s += T('mono', 'BEYOND LA  ·  ORANGE COUNTY', 13, cx + 482, cy + 240, INK, 'start', 1.4) + T('mono', 'ONE MILE ACROSS', 13, cx + 482, cy + 266, INK, 'start', 1.4);
  const bx = cx, by = cy + ch + 60;
  s += soft(bx, by, cw, ch) + `<rect x="${bx}" y="${by}" width="${cw}" height="${ch}" fill="${C.white}"/><path d="M${bx + cw / 2} ${by + 40}V${by + ch - 40}" stroke="${INK}" stroke-width="1.2"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${bx + cw / 2 + 30} ${by + 250 + i * 56}H${bx + cw - 40}" stroke="${INK}" stroke-width="1.2"/>`;
  s += `<rect x="${bx + cw - 130}" y="${by + 40}" width="90" height="110" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 5"/>`;
  s += T('mono', 'BEYOND LA  ·  LAGUNA BEACH', 12, bx + 40, by + 70, INK, 'start', 1);
  s += T('mono', 'CITY OF LAGUNA BEACH, ORANGE COUNTY', 12, bx + 40, by + 94, INK, 'start', 1);
  s += T('mono', 'STREETS + WATER: US CENSUS TIGER/LINE 2026', 11, bx + 40, by + ch - 70, INK, 'start', 0.6) + T('mono', 'POINT: TIGER LANDMARK, LAGUNA BEACH CITY HALL', 11, bx + 40, by + ch - 50, INK, 'start', 0.6);
  s += label('POSTCARD  ·  FRONT AND BACK  ·  148 × 105 MM', cx, by + ch + 52);
  // meaning cards fanned (six meanings, one place)
  const mx = 1520, my = 330;
  B.MEANINGS.forEach((m, i) => {
    const x = mx + (i % 3) * 270, y = my + Math.floor(i / 3) * 520;
    s += soft(x, y, 240, 400, 12) + `<rect x="${x}" y="${y}" width="240" height="400" rx="12" fill="${m.ground}"/>`;
    s += markAt(place('koreatown'), { meaning: m.id, reach: 'walk', uid: 'cm' + i, ring: false }, x + 20, y + 30, 200);
    s += T('sans', m.label, 30, x + 22, y + 290, m.ink || INK, 'start');
    // the reflective question for this meaning, wrapped to the card
    let ln = '', ly = y + 322;
    m.ask.split(' ').forEach((w) => { if (ln && B.measure('sans', ln + ' ' + w, 16) > 196) { s += T('sans', ln, 16, x + 22, ly, m.ink || INK, 'start'); ln = w; ly += 21; } else ln = ln ? ln + ' ' + w : w; });
    s += T('sans', ln, 16, x + 22, ly, m.ink || INK, 'start') + T('mono', 'KOREATOWN', 12, x + 22, y + 380, m.ink || INK, 'start', 1.4);
  });
  s += label('MEANING CARDS  ·  ONE PLACE, SIX QUESTIONS: EVERYONE ANSWERS THEIR OWN', mx, my + 980);
  return s + '</svg>';
}
out('applications/c-civic-merchandise.svg', appMerch());

// D. Collective footprint wall: proposed participation scenario + diagram
function appWall() {
  const W = 2400, H = 1500;
  let s = appSvg(W, H, PAPER, 'Proposed scenario: a collective footprint wall where visitors place printed stickers on a county map. Diagram only.');
  s += conceptLine('PROPOSED SCENARIO  ·  NOT IMPLEMENTED  ·  PAPER ONLY: NO DATABASE, NO DATA LEAVES THE VISITOR’S DEVICE', 100, 178);
  // wall: county outline at true lon/lat, pins at the 12 places
  const ring = data.county_outline_lonlat, k = Math.cos(34 * Math.PI / 180);
  let lo0 = Infinity, la0 = Infinity, lo1 = -Infinity, la1 = -Infinity;
  data.places.forEach((p) => { lo0 = Math.min(lo0, p.lon); lo1 = Math.max(lo1, p.lon); la0 = Math.min(la0, p.lat); la1 = Math.max(la1, p.lat); });
  const padd = 0.05; lo0 -= padd; lo1 += padd; la0 -= padd; la1 += padd;
  const wx = 100, wy = 240, ww = 1360, wh = 1100, sc = Math.min(ww / ((lo1 - lo0) * k), wh / (la1 - la0));
  const f = (lo, la) => [wx + (lo - lo0) * k * sc, wy + (la1 - la) * sc];
  s += `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="#F3F5F2" stroke="#E5E7E2" stroke-width="2"/>`; // gallery white: a pale ground, not a muted block
  s += `<defs><clipPath id="wall"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/></clipPath></defs><g clip-path="url(#wall)">`;
  const rings = Array.isArray(ring[0][0]) ? ring : [ring];
  rings.forEach((r) => { s += `<path d="${r.map((q, i) => (i ? 'L' : 'M') + f(q[0], q[1]).map((v) => v.toFixed(1)).join(' ')).join('')}Z" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="2 6"/>`; });
  data.places.forEach((p, i) => {
    const [x, y] = f(p.lon, p.lat);
    s += `<circle cx="${x}" cy="${y}" r="58" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 6"/><circle cx="${x}" cy="${y}" r="7" fill="${INK}"/>` + T('mono', pad(p.serial), 14, x + 14, y - 12, INK, 'start', 1);
  });
  // Iris's own footprints (the eight inside LA County) at their true positions: examples, not other participants
  // Stickers that would overlap are fanned out (deterministic relaxation); a leader line keeps each true point.
  const mine = MYLA.filter((slug) => AT[slug].collection === 'atlas').map((slug) => { const [x, y] = f(AT[slug].lon, AT[slug].lat); return { slug, ox: x, oy: y, x, y }; });
  const sz = 92, gap = sz + 56;
  for (let it = 0; it < 400; it++) {
    for (let a = 0; a < mine.length; a++) for (let b = a + 1; b < mine.length; b++) {
      const A = mine[a], Bq = mine[b]; let dx = Bq.x - A.x, dy = Bq.y - A.y, d = Math.hypot(dx, dy);
      if (d < 1e-6) { dx = b - a; dy = 1; d = Math.hypot(dx, dy); }
      if (d < gap) { const m = (gap - d) / 2 / d; A.x -= dx * m; A.y -= dy * m; Bq.x += dx * m; Bq.y += dy * m; }
    }
    mine.forEach((q) => { q.x += (q.ox - q.x) * 0.004; q.y += (q.oy - q.y) * 0.004; });
  }
  mine.forEach((q) => { if (Math.hypot(q.x - q.ox, q.y - q.oy) > 8) s += `<path d="M${q.ox.toFixed(1)} ${q.oy.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}" stroke="${INK}" stroke-width="1.4"/>`; s += `<circle cx="${q.ox.toFixed(1)}" cy="${q.oy.toFixed(1)}" r="5" fill="${C.white}" stroke="${INK}" stroke-width="1.6"/>`; });
  mine.forEach((q, i) => { s += stick(q.slug, CARRIERS[i % 3], q.x - sz / 2, q.y - sz / 2, sz, 'dw' + i, C.white); });
  s += `</g>`;
  s += T('mono', 'STICKERS: IRIS’S 8 LA COUNTY FOOTPRINTS (EXAMPLES), LINE TO TRUE POSITION  ·  PINS: 12 STARTING PLACES  ·  DOTTED RINGS: ROOM FOR OTHER PEOPLE (HYPOTHETICAL)', 13, wx, wy + wh + 40, INK, 'start', 0.8);
  // participation diagram
  const dx = 1560, steps = [
    ['1', 'Choose', 'A visitor picks a place, answers one question and, if they like, writes a memory, on a local screen.'],
    ['2', 'Print', 'The token prints on site as two parts: a public front and a private back. Nothing is stored or sent.'],
    ['3', 'Place', 'They pin the front, map and colour only, beside its place. The back, with their words, goes home with them.'],
    ['4', 'Read', 'Many LAs side by side: the wall would show which meanings gather where. No words are displayed.'],
  ];
  steps.forEach(([no, k2, t], i) => {
    const y = 270 + i * 270;
    s += `<path d="M${dx} ${y}H${W - 100}" stroke="${INK}" stroke-width="2"/>`;
    s += T('sans', no, 64, dx, y + 82, C.cobalt, 'start') + T('sans', k2, 40, dx + 80, y + 70, INK, 'start');
    let line = '', ly = y + 124;
    t.split(' ').forEach((w) => { if (line && B.measure('sans', line + ' ' + w, 22) > W - 100 - dx) { s += T('sans', line, 22, dx, ly, INK, 'start'); line = w; ly += 32; } else line = line ? line + ' ' + w : w; });
    s += T('sans', line, 22, dx, ly, INK, 'start');
  });
  return s + '</svg>';
}
out('applications/d-collective-wall.svg', appWall());

// E. Memory tokens: two-sided keepsakes. Iris's three use her own confirmed words;
// the fourth is blank, for a visitor. No invented memories.
function appTokens() {
  const W = 2400, H = 1500;
  let s = appSvg(W, H, C.lavender, 'Concept: two-sided memory tokens. Fronts show the true map of Laguna Beach, Silver Lake and Koreatown; backs show the question for each meaning and Iris’s own words. A fourth token is blank, for a visitor.');
  s += conceptLine('CONCEPT  ·  NOT PRODUCED  ·  FLAT RENDER FROM THE ENGINE  ·  THE WORDS ON IRIS’S TOKENS ARE HER OWN', 100, TOP + 48);
  const cols = ['laguna-beach', 'silver-lake', 'koreatown', null], sz = 480, x0 = 150, gap = 540, yF = TOP + 110, yB = yF + sz + 80;
  cols.forEach((slug, i) => {
    const x = x0 + i * gap;
    if (slug) {
      const p = place(slug), o = { ...opt(slug, 'tk' + i), memories: [p.personal.association] };
      s += `<g transform="translate(${x} ${yF}) scale(${sz / 1000})">${inner(B.token(p, o, 'front'))}</g>`;
      s += `<g transform="translate(${x} ${yB}) scale(${sz / 1000})">${inner(B.token(p, o, 'back'))}</g>`;
      s += label((p.collection === 'beyond' ? 'BEYOND LA  ·  ' : 'MY LA  ·  ') + p.label.toUpperCase(), x + 10, yB + sz + 56);
    } else {
      const c = x + sz / 2;
      s += `<circle cx="${c}" cy="${yF + sz / 2}" r="${sz * 0.486}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="3 9"/>` + T('mono', 'YOUR PLACE', 18, c, yF + sz / 2 + 6, INK, 'middle', 2);
      s += `<g transform="translate(${x} ${yB}) scale(${sz / 1000})">${inner(B.token(place('echo-park'), { meaning: 'memory', reach: 'walk', memories: [], uid: 'tkv', anonymous: true }, 'back'))}</g>`;
      s += label('YOURS  ·  BLANK UNTIL YOU WRITE IT', x + 10, yB + sz + 56);
    }
  });
  s += T('monoM', 'FRONT', 16, 70, yF + sz / 2, INK, 'middle', 2.4) + T('monoM', 'BACK', 16, 70, yB + sz / 2, INK, 'middle', 2.4);
  return s + '</svg>';
}
out('applications/e-memory-tokens.svg', appTokens());

// F. Memory token production artwork: separate front and back per My LA place, plus a blank back.
// Iris's backs carry her associations (short English summaries of her own accounts).
mkdirSync(EXP + 'tokens', { recursive: true });
const TOKENS = [];
atlas.places.forEach((p) => {
  const o = { ...opt(p.slug, 'tf' + p.serial), memories: [p.personal.association] };
  const base = `tokens/la-footprints-token-${pad(p.serial)}-${p.slug}`;
  out(base + '-front.svg', B.token(p, o, 'front')); out(base + '-back.svg', B.token(p, o, 'back'));
  TOKENS.push(base + '-front', base + '-back');
});
out('tokens/la-footprints-token-blank-back.svg', B.token(place('echo-park'), { meaning: 'memory', reach: 'walk', memories: [], uid: 'tblank', anonymous: true }, 'back'));
TOKENS.push('tokens/la-footprints-token-blank-back');

// G. Physical visualisations: rendered from the real token / sticker / passport artwork.
// Concept visualisations, not photographs; nothing has been manufactured.
mkdirSync(EXP + 'mockups', { recursive: true });
const MOCKDEFS = `<defs>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="14"/><feOffset dx="10" dy="22"/><feComponentTransfer><feFuncA type="linear" slope="0.18"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="shs" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feOffset dx="3" dy="7"/><feComponentTransfer><feFuncA type="linear" slope="0.22"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <radialGradient id="sheen" cx="0.3" cy="0.25" r="0.9"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"/><stop offset="0.6" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
  <linearGradient id="gutter" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.82" stop-color="#000" stop-opacity="0.05"/><stop offset="1" stop-color="#000" stop-opacity="0.16"/></linearGradient>
</defs>`;
// a printed board token: face + 2 mm edge + grain + soft sheen; d = face diameter in px
const physToken = (p, o, side, cx, cy, d, rot = 0, uid = 'pt') => {
  const k = d / 972, t = d * 0.055; // 2 mm board on a 38 mm token
  let g = `<g transform="rotate(${rot} ${cx} ${cy})" filter="url(#sh)">`;
  g += `<circle cx="${cx + t * 0.25}" cy="${cy + t}" r="${d / 2}" fill="#D6D4CB"/><circle cx="${cx + t * 0.12}" cy="${cy + t * 0.5}" r="${d / 2}" fill="#E7E5DE"/>`;
  g += `<g transform="translate(${cx - 500 * k} ${cy - 500 * k}) scale(${k})">${inner(B.token(p, { ...o, uid }, side))}</g>`;
  g += `<circle cx="${cx}" cy="${cy}" r="${d / 2}" fill="#FFFFFF" filter="url(#grain)"/><circle cx="${cx}" cy="${cy}" r="${d / 2}" fill="url(#sheen)"/>`;
  return g + '</g>';
};
const mockSvg = (W, H, bg, lbl) => svg(W, H, bg, lbl) + MOCKDEFS;
const mockNote = (txt, x, y) => T('monoM', txt, 17, x, y, INK, 'start', 1.6);

function mockTokens() {
  const W = 2400, H = 1500;
  let s = mockSvg(W, H, '#F3F4F0', 'Concept visualisation: double-sided memory tokens on a table, printed on 2 mm board. Fronts show the true maps of Silver Lake, Los Angeles State Historic Park and Koreatown; backs show the meaning question and Iris’s association. Rendered, not photographed.');
  const tk = (slug) => ({ ...opt(slug), memories: [AT[slug].personal.association] });
  // a stack of four, edges visible
  // every token is the same object (38 mm), so every token is drawn at the same size
  ['pasadena', 'glendale', 'west-hollywood'].forEach((slug, i) => { s += physToken(place(slug), tk(slug), 'front', 440 - i * 6, 980 - i * 26, 520, -8 + i * 5, 'stk' + i); });
  s += physToken(place('la-state-historic-park'), tk('la-state-historic-park'), 'front', 422, 902, 520, 6, 'stk3');
  // the pair: one place, both sides
  s += physToken(place('silver-lake'), tk('silver-lake'), 'front', 1110, 620, 520, -4, 'p1');
  s += physToken(place('silver-lake'), tk('silver-lake'), 'back', 1720, 660, 520, 7, 'p2');
  // loose ones
  s += physToken(place('koreatown'), tk('koreatown'), 'back', 2080, 1150, 520, -14, 'l1');
  s += physToken(place('laguna-beach'), tk('laguna-beach'), 'front', 1570, 1240, 520, 18, 'l2');
  // scale
  s += `<path d="M850 940H1370M850 928V952M1370 928V952" stroke="${INK}" stroke-width="2"/>` + T('mono', '38 MM ACROSS  ·  2 MM BOARD  ·  BOTH SIDES', 18, 1110, 990, INK, 'middle', 1.4);
  s += mockNote('CONCEPT VISUALISATION  ·  RENDERED FROM THE PROJECT ARTWORK, NOT PHOTOGRAPHED  ·  NOT MANUFACTURED', 90, 90);
  s += T('mono', 'FRONT: WHERE IT IS', 18, 1110, 320, INK, 'middle', 2) + T('mono', 'BACK: WHY IT MATTERS', 18, 1720, 360, INK, 'middle', 2);
  return s + '</svg>';
}
out('mockups/memory-tokens.svg', mockTokens());

function mockStickers() {
  const W = 2400, H = 1500;
  let s = mockSvg(W, H, '#F3F4F0', 'Concept visualisation: a glassine sleeve holding the My LA sticker sheet of nine footprints, with one die-cut sticker peeled off beside it. Rendered, not photographed.');
  // sticker sheet (white, kiss-cut), slightly rotated, partly out of a translucent sleeve
  const sx = 520, sy = 230, sw = 1000, sh = 1180;
  let sheet = `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="#FFFFFF"/>`;
  sheet += T('sans', 'My LA', 44, sx + 60, sy + 92, INK, 'start') + T('mono', '9 FOOTPRINTS  ·  ONE MILE ACROSS EACH', 15, sx + sw - 60, sy + 88, INK, 'end', 1.4);
  MYLA.forEach((slug, i) => {
    const x = sx + 60 + (i % 3) * 300, y = sy + 150 + Math.floor(i / 3) * 330, sz = 280;
    if (i === 4) { sheet += cut('disc', x, y, sz) + `<circle cx="${x + sz / 2}" cy="${y + sz / 2}" r="${sz * 0.486}" fill="#F1F1EC"/>`; return; } // the peeled one leaves a backing gap
    sheet += stick(slug, CARRIERS[i % 3], x, y, sz, 'ms' + i, C.white) + cut(CARRIERS[i % 3], x, y, sz);
  });
  s += `<g transform="rotate(-5 1020 820)" filter="url(#sh)">${sheet}<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="#FFFFFF" filter="url(#grain)"/></g>`;
  // glassine sleeve over the lower half
  s += `<g transform="rotate(-5 1020 820)"><rect x="${sx - 30}" y="${sy + 560}" width="${sw + 60}" height="${sh - 470}" rx="8" fill="#FFFFFF" opacity="0.55" stroke="#D9DAD3" stroke-width="2"/>`;
  s += `<rect x="${sx + 40}" y="${sy + 1080}" width="460" height="110" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>` + T('sans', 'LA. Footprints.', 34, sx + 64, sy + 1128, INK, 'start') + T('mono', 'MY LA  ·  NINE STICKERS', 12, sx + 64, sy + 1166, INK, 'start', 1.2) + '</g>';
  // the peeled sticker, lifted, with a curled edge
  const px = 1700, py = 520, ps = 420;
  s += `<g transform="rotate(12 ${px + ps / 2} ${py + ps / 2})" filter="url(#sh)">${stick('pasadena', 'disc', px, py, ps, 'peel', C.white)}<path d="M${px + ps * 0.83} ${py + ps * 0.86}a${ps * 0.49} ${ps * 0.49} 0 0 1 ${-ps * 0.2} ${ps * 0.11}q${ps * 0.12} ${-ps * 0.02} ${ps * 0.2} ${-ps * 0.11}Z" fill="#E9E8E2"/></g>`;
  s += T('mono', 'DIE-CUT VINYL  ·  70 MM ACROSS', 17, px + ps / 2, py + ps + 90, INK, 'middle', 1.6);
  s += mockNote('CONCEPT VISUALISATION  ·  RENDERED FROM THE PROJECT ARTWORK, NOT PHOTOGRAPHED  ·  NOT MANUFACTURED', 90, 90);
  return s + '</svg>';
}
out('mockups/sticker-pack.svg', mockStickers());

function mockPassport() {
  const W = 2400, H = 1500;
  let s = mockSvg(W, H, '#F3F4F0', 'Concept visualisation: Iris’s personal edition of the city passport, closed beside an open spread with the Los Angeles State Historic Park footprint and her association, and collected footprints of Pasadena, Glendale and Laguna Beach. Rendered, not photographed.');
  // closed booklet
  const cx0 = 150, cy0 = 330, cw = 560, ch = 790;
  s += `<g transform="rotate(-6 ${cx0 + cw / 2} ${cy0 + ch / 2})" filter="url(#sh)"><rect x="${cx0 + 8}" y="${cy0 + 8}" width="${cw}" height="${ch}" rx="14" fill="#1B3AA8"/><rect x="${cx0}" y="${cy0}" width="${cw}" height="${ch}" rx="14" fill="${C.cobalt}"/>`;
  s += markAt(place('la-state-historic-park'), { ...opt('la-state-historic-park', 'pc'), reach: 'walk' }, cx0 + 80, cy0 + 70, 400);
  s += T('sans', 'LA.', 70, cx0 + 50, cy0 + 620, '#FFFFFF', 'start') + T('sans', 'Footprints.', 70, cx0 + 50, cy0 + 700, '#FFFFFF', 'start') + T('mono', 'MY LA  ·  PERSONAL EDITION', 15, cx0 + 52, cy0 + 750, '#FFFFFF', 'start', 1.6);
  s += `<rect x="${cx0}" y="${cy0}" width="${cw}" height="${ch}" rx="14" fill="#FFFFFF" filter="url(#grain)"/></g>`;
  // open spread with cover edge and page stack
  const ox = 860, oy = 250, pw = 700, ph = 980;
  s += `<g filter="url(#sh)"><rect x="${ox - 14}" y="${oy - 12}" width="${pw * 2 + 28}" height="${ph + 24}" rx="16" fill="${C.cobalt}"/>`;
  for (let i = 4; i >= 0; i--) s += `<rect x="${ox - i * 2}" y="${oy + i * 1.5}" width="${pw * 2 + i * 4}" height="${ph}" rx="6" fill="${i ? '#ECEBE5' : '#FFFFFF'}"/>`;
  s += '</g>';
  // left page
  const lp = place('la-state-historic-park');
  s += T('mono', 'MY LA  ·  NO. 01', 15, ox + 60, oy + 80, INK, 'start', 1.6);
  s += markAt(lp, { ...opt('la-state-historic-park', 'pl') }, ox + 110, oy + 120, 480);
  s += T('sans', lp.label, 34, ox + 60, oy + 690, INK, 'start');
  s += T('sans', B.meaning('belonging').ask, 22, ox + 60, oy + 740, GREY, 'start');
  s += B.noteText(lp.personal.association, 30, ox + 60, oy + 792, INK, pw - 200);
  s += B.chip(B.meaning('belonging'), ox + 60, oy + 830, 22) + B.chip(B.meaning('rest'), ox + 74, oy + 830, 22) + T('mono', 'BELONGING + REST  ·  ONE MILE ACROSS', 14, ox + 112, oy + 848, INK, 'start', 1.2);
  s += `<path d="M${ox + 60} ${oy + 900}H${ox + pw - 60}" stroke="${INK}" stroke-width="1" stroke-dasharray="3 6"/>` + T('mono', 'PUBLIC REFERENCE POINT, NOT A SPECIFIC VISIT', 12, ox + 60, oy + 930, GREY, 'start', 1.2);
  // right page: collected
  const rx = ox + pw;
  s += T('mono', 'COLLECTED', 15, rx + 100, oy + 80, INK, 'start', 1.6);
  [['pasadena', 0, 0], ['glendale', 1, 0], ['laguna-beach', 0, 1]].forEach(([slug, c, r]) => {
    const x = rx + 70 + c * 300, y = oy + 130 + r * 400;
    s += markAt(place(slug), opt(slug, 'pr' + slug), x, y, 270) + T('mono', (AT[slug].collection === 'beyond' ? 'BEYOND LA  ·  ' : '') + place(slug).label.toUpperCase(), 13, x + 135, y + 310, INK, 'middle', 1.2);
  });
  s += `<circle cx="${rx + 70 + 300 + 135}" cy="${oy + 530 + 135}" r="118" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 8"/>` + T('mono', 'NEXT', 14, rx + 505, oy + 670, INK, 'middle', 2);
  s += `<rect x="${ox + pw - 60}" y="${oy}" width="120" height="${ph}" fill="url(#gutter)"/><rect x="${ox + pw}" y="${oy}" width="60" height="${ph}" fill="url(#gutter)" transform="matrix(-1 0 0 1 ${2 * (ox + pw)} 0)"/>`;
  s += `<rect x="${ox}" y="${oy}" width="${pw * 2}" height="${ph}" fill="#FFFFFF" filter="url(#grain)"/>`;
  s += T('mono', 'A6 BOOKLET  ·  24 PAGES  ·  105 × 148 MM', 17, ox + pw, oy + ph + 90, INK, 'middle', 1.6);
  s += mockNote('CONCEPT VISUALISATION  ·  A PERSONAL NOTEBOOK, NOT AN OFFICIAL DOCUMENT  ·  RENDERED, NOT PHOTOGRAPHED', 90, 90);
  return s + '</svg>';
}
out('mockups/personal-passport.svg', mockPassport());

// 8. the twelve-place collection sheet (shared engine function) ------------------
out('la-footprints-sample-collection-sheet.svg', B.sheet(data.places.map((p) => ({ place: p, opt: opt(p.slug, 'sh' + p.serial) })), { title: 'LA Footprints', subtitle: 'Twelve sample places, sample choices' }));

// raster ------------------------------------------------------------------------
const RASTER = [
  ['compositions/hero.svg', 'hero', 2400, 1500],
  ['compositions/thumb.svg', 'thumb', 1200, 900],
  ['compositions/01-badge-cards.svg', '01-badge-cards', 2400, 1300],
  ['compositions/02-generation-system.svg', '02-generation-system', 2400, 1100],
  ['compositions/03-personal-layer.svg', '03-personal-layer', 2400, 1250],
  ['applications/a-sticker-system.svg', '06-app-sticker-system', 2400, 1370],
  ['applications/b-city-passport.svg', '07-app-city-passport', 2400, 1170],
  ['applications/c-civic-merchandise.svg', '08-app-civic-merchandise', 2400, 1370],
  ['applications/d-collective-wall.svg', '09-app-collective-wall', 2400, 1370],
  ['applications/e-memory-tokens.svg', '11-app-memory-tokens', 2400, 1370],
  ['la-footprints-my-la-sheet.svg', '10-my-la-sheet', 2100, 2970],
  ['mockups/memory-tokens.svg', '12-mockup-memory-tokens', 2400, 1500],
  ['mockups/sticker-pack.svg', '13-mockup-sticker-pack', 2400, 1500],
  ['mockups/personal-passport.svg', '14-mockup-passport', 2400, 1500],
  ['la-footprints-sample-collection-sheet.svg', '05-collection-sheet', 2100, 2970],
];
const b = await launch();
for (const [src, name, w, h] of RASTER) {
  const pg = await newPage(b, { width: w, height: h });
  await pg.goto('file://' + EXP + src, 300);
  const png = root + 'qa/.tmp/' + name + '.png';
  await pg.shot(png, { clip: { x: 0, y: 0, width: w, height: h } });
  if (pg.logs.length) console.log(name, pg.logs);
  await pg.close();
  const q = name === 'thumb' ? '74' : '76';
  if (name === '05-collection-sheet' || name === '10-my-la-sheet') {
    execFileSync('cp', [png, EXP + (name === '05-collection-sheet' ? 'la-footprints-sample-collection-sheet.png' : 'la-footprints-my-la-sheet.png')]);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '76', '--resampleWidth', '1200', png, '--out', root + name + '.jpg'], { stdio: 'ignore' });
  } else execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', q, png, '--out', root + name + '.jpg'], { stdio: 'ignore' });
}
{ // transparent PNG token sides for a separate compositing workflow (1600 px)
  mkdirSync(EXP + 'tokens/png', { recursive: true });
  for (const t of TOKENS) {
    const pg = await newPage(b, { width: 1000, height: 1000, dpr: 1.6, transparent: true });
    await pg.goto('file://' + EXP + t + '.svg', 150);
    await pg.shot(EXP + 'tokens/png/' + t.split('/').pop() + '.png', { clip: { x: 0, y: 0, width: 1000, height: 1000 } });
    await pg.close();
  }
}
{ // one PNG badge for the exports folder (2000 x 2800)
  const pg = await newPage(b, { width: 1000, height: 1400, dpr: 2 });
  await pg.goto('file://' + EXP + 'badges/la-footprints-04-echo-park-rest.svg', 300);
  await pg.shot(EXP + 'badges/la-footprints-04-echo-park-rest.png', { clip: { x: 0, y: 0, width: 1000, height: 1400 } });
  await pg.close();
}
await b.close();
console.log('wrote', files.length, 'SVG files');
