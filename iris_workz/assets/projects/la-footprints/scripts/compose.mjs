// LA Footprints — the hero and the My LA plate, composed from page/layout.json.
// The page (scripts/build_page.py) places the same exported marks at the same
// positions in CSS; this module draws the compositions as SVG so they can be
// reviewed and exported. Run on its own to render review studies:
//   node scripts/compose.mjs        -> qa/.tmp/layout/*.png (not published)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.mjs';

const env = loadEnv();
const { data, atlas, B, root } = env;
export const LAYOUT = JSON.parse(readFileSync(root + 'page/layout.json', 'utf8'));
const AT = Object.fromEntries(atlas.places.map((p) => [p.slug, p]));
const INK = B.INK, PAPER = '#FDFDFA', GREY = '#5B5E5A';
const T = B.text;
const pad = (n) => String(n).padStart(2, '0');

// my meaning and second meaning; reach and edition are display choices from the layout
export const markOpt = (slug, extra = {}, uid) => {
  const p = AT[slug].personal;
  return { meaning: p.meaning, second: p.second || undefined, reach: extra.reach || 'mile', edition: extra.edition || 'imprint', uid: uid || slug, paper: false };
};
export const heroFile = (i, slug) => `hero/la-footprints-hero-${i + 1}-${slug}.svg`;
export const atlasFile = (slug) => `atlas/la-footprints-atlas-${pad(AT[slug].serial)}-${slug}.svg`;

// exported marks: one per hero position and one per My LA place, as laid out
export function exportMarks(out) {
  mkdirSync(root + 'exports/hero', { recursive: true });
  mkdirSync(root + 'exports/atlas', { recursive: true });
  LAYOUT.hero.marks.forEach((h, i) => out(heroFile(i, h.slug), B.markOnly(AT[h.slug], markOpt(h.slug, h, 'hm' + i))));
  LAYOUT.atlas.marks.forEach((a) => out(atlasFile(a.slug), B.markOnly(AT[a.slug], markOpt(a.slug, a, 'am' + a.slug))));
}

const at = (svg, cx, cy, size, blend) => `<g style="mix-blend-mode:${blend || 'multiply'}" transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 1000})">${B.inner(svg)}</g>`;
const frame = (W, H, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}"><rect width="${W}" height="${H}" fill="${PAPER}"/><g style="isolation:isolate">`;

// Hero. Desktop: type over a horizontal frieze. Mobile: the frieze sits between the title and the subtitle.
export const HERO_TYPE = {
  meta: 'IRIS XIAOMENG XU   ·   2026   ·   A PERSONAL ATLAS OF LOS ANGELES',
  title: ['LA.', 'Footprints.'], sub: ['SOUVENIRS OF', 'THE ORDINARY.'],
  q: 'What would you miss if you left Los Angeles?',
};
export function heroSvg(mobile) {
  const L = LAYOUT.hero, [W, H] = mobile ? L.mobileFrame : L.frame;
  let s = frame(W, H, 'LA Footprints, Souvenirs of the Ordinary: five real footprints from My LA, overlapping at different display sizes');
  L.marks.forEach((h, i) => { const [x, y, z] = mobile ? h.m : h.d; s += at(B.markOnly(AT[h.slug], markOpt(h.slug, h, 'hs' + i + (mobile ? 'm' : ''))), x, y, z); });
  s += '</g>';
  if (!mobile) {
    s += T('mono', HERO_TYPE.meta, 20, 110, 120, INK, 'start', 2.4);
    s += T('sans', 'LA.', 330, 100, 470, INK, 'start') + T('sans', 'Footprints.', 330, 100, 754, INK, 'start');
    s += T('sans', HERO_TYPE.sub[0], 104, 2300, 290, INK, 'end', 1) + T('sans', HERO_TYPE.sub[1], 104, 2300, 394, INK, 'end', 1);
    s += T('italic', HERO_TYPE.q, 60, 2300, 478, INK, 'end');
  }
  return s + '</svg>';
}

export const themeNames = (key) => LAYOUT.atlas.marks.filter((a) => a.theme === key).map((a) => pad(AT[a.slug].serial) + ' ' + AT[a.slug].label.toUpperCase()).join('  ·  ');

// My LA plate: nine footprints grouped by the five ideas in my own description.
export function atlasSvg(mobile) {
  const L = LAYOUT.atlas, [W, H] = mobile ? L.mobileFrame : L.frame;
  let s = frame(W, H, 'My LA: nine footprints grouped by theme');
  s += `<path d="${mobile ? L.county.m : L.county.d}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="10 9"/>`;
  L.marks.forEach((a) => { const [x, y, z] = mobile ? a.m : a.d; s += at(B.markOnly(AT[a.slug], markOpt(a.slug, a, 'as' + a.slug + (mobile ? 'm' : ''))), x, y, z); });
  s += '</g>';
  const ty = L.type[mobile ? 'm' : 'd'];
  for (const t of L.themes) {
    const [x, y] = mobile ? t.m : t.d;
    s += T('monoM', t.n, ty.n, x, y - ty.nGap, GREY, 'start', 1.4);
    s += T('italic', t.title, ty.title, x, y, INK, 'start');
    if (ty.names) s += T('mono', themeNames(t.key), ty.names, x, y + ty.namesGap, GREY, 'start', 0.5);
  }
  return s + '</svg>';
}

// review studies (not published): qa/.tmp/layout/
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { launch, newPage } = await import('../qa/tools/cdp.mjs');
  const dir = root + 'qa/.tmp/layout/';
  mkdirSync(dir, { recursive: true });
  const jobs = [['hero-desktop', heroSvg(false), LAYOUT.hero.frame], ['hero-mobile', heroSvg(true), LAYOUT.hero.mobileFrame],
    ['atlas-desktop', atlasSvg(false), LAYOUT.atlas.frame], ['atlas-mobile', atlasSvg(true), LAYOUT.atlas.mobileFrame]];
  const b = await launch();
  try {
    for (const [name, svg, [w, h]] of jobs) {
      writeFileSync(dir + name + '.svg', svg);
      const pg = await newPage(b, { width: w, height: h });
      await pg.goto('file://' + dir + name + '.svg', 300);
      await pg.shot(dir + name + '.png', { clip: { x: 0, y: 0, width: w, height: h } });
      await pg.close();
    }
  } finally { await b.close(); }
  console.log('studies in', dir);
}
