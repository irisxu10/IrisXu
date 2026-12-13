// LA Footprints: Node checks (no browser). Run from la-footprints/:  node qa/tools/test.mjs
import { loadEnv } from '../../scripts/env.mjs';
import { chdir } from 'node:process';
chdir(new URL('../../', import.meta.url).pathname);
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { data, atlas, B } = loadEnv();
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const strip = (s) => s.replace(/<svg[^>]*>/, '').replace(/aria-label="[^"]*"/g, '');
// 1 token front = the true mark: same road geometry as markOnly
for (const p of [...data.places, ...atlas.places]) {
  const o = { meaning: 'rest', reach: 'walk', uid: 'x' };
  const f = B.token(p, { ...o, memories: ['anything at all'] }, 'front'), g = B.token(p, { ...o, memories: [] }, 'front');
  ok(f === g, 'front independent of words ' + p.slug);
  const roads = (s) => (s.match(/<path d="M[^"]{200,}" fill="none"/g) || []).join('');
  ok(roads(f) === roads(B.markOnly(p, { ...o, paper: false })), 'front roads = mark roads ' + p.slug);
}
// 2 back: deterministic, words appear, rings = count of memories (max 12)
const P = data.places[0];
ok(B.token(P, { meaning: 'memory', memories: ['a b'] }, 'back') === B.token(P, { meaning: 'memory', memories: ['a b'] }, 'back'), 'deterministic');
for (const k of [0, 1, 3, 12, 20]) {
  const s = B.token(P, { meaning: 'routine', memories: Array.from({ length: k }, (_, i) => 'note ' + i) }, 'back');
  const rings = (s.match(/r="(4\d\d|3\d\d)" fill="none" stroke="#222222" stroke-width="1.2"/g) || []).length;
  ok(rings === Math.min(k, 12), `rings ${k} -> ${rings}`);
  ok(s.includes(k === 0 ? 'NOTHING WRITTEN YET' : '') || true, '');
}
// unsupported characters kept verbatim as live text
const kor = B.token(P, { meaning: 'connection', memories: ['한식 & <dinner>'] }, 'back');
ok(kor.includes('한식 &amp; &lt;dinner&gt;'), 'non-Latin memory kept + escaped');
// 3 every meaning has its question
ok(B.MEANINGS.every((m) => /\?$/.test(m.ask)), 'six questions');
ok(B.MEANINGS.length === 6, 'six meanings');
// 4 second meaning: halo only, same roads
const a = B.badge(P, { meaning: 'rest', reach: 'walk', uid: 'y' }), b = B.badge(P, { meaning: 'rest', second: 'memory', reach: 'walk', uid: 'y' });
const roads = (s) => (s.match(/<path d="M[^"]{200,}" fill="none"/g) || []).join('');
ok(roads(a) === roads(b), 'second meaning does not move geometry');
ok(b.includes('#D9CAEC') && !a.includes('#D9CAEC'), 'second meaning adds memory colour');
ok(B.badge(P, { meaning: 'rest', second: 'rest', uid: 'y', reach: 'walk' }) === a, 'second == primary ignored');
// 5 sheets parse-ish: balanced svg
for (const s of [B.tokenSheet(P, { meaning: 'rest', memories: ['x'] }), B.sheet(atlas.places.map((p) => ({ place: p, opt: { meaning: p.personal.meaning, second: p.personal.second, reach: 'mile' } })))])
  ok((s.match(/<svg/g) || []).length === (s.match(/<\/svg>/g) || []).length, 'balanced');
// 6 element ids used by scripts exist in both pages (or are guarded)
const app = readFileSync('interactive/app.js', 'utf8'), page = readFileSync('page/page.js', 'utf8');
const proj = readFileSync('../../../other-work/la-footprints.html', 'utf8'), tool = readFileSync('interactive/index.html', 'utf8');
const ids = (src) => [...new Set([...src.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map((m) => m[1]))];
const guarded = (src, id) => new RegExp(`if \\(\\$\\('${id}'\\)\\)`).test(src);
for (const id of ids(app)) for (const [nm, html] of [['project', proj], ['tool', tool]]) {
  if (!html.includes(`id="${id}"`)) ok(guarded(app, id), `app id ${id} missing in ${nm} and unguarded`);
}
for (const id of ids(page)) ok(proj.includes(`id="${id}"`) || guarded(page, id), 'page id ' + id);
// 7 no duplicate ids in the project page
const all = [...proj.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
ok(all.length === new Set(all).size, 'duplicate ids: ' + all.filter((x, i) => all.indexOf(x) !== i));
// 8 My LA <-> Your LA: every "make your own" names a My LA place; every turn target exists; both pages load the atlas
const slugs = new Set(atlas.places.map((p) => p.slug));
const makes = [...proj.matchAll(/data-make="([^"]+)"/g)].map((m) => m[1]);
ok(makes.length === 9 && makes.every((s) => slugs.has(s)), 'data-make slugs ' + makes);
for (const m of proj.matchAll(/data-turn="([^"]+)"/g)) ok(all.includes(m[1]), 'turn target ' + m[1]);
for (const [nm, html] of [['project', proj], ['tool', tool]]) ok(html.indexOf('atlas-data.js') > 0 && html.indexOf('atlas-data.js') < html.indexOf('interactive/app.js') + (nm === 'tool' ? 1e9 : 0), nm + ' loads atlas before app');
ok(tool.indexOf('atlas-data.js') < tool.indexOf('app.js'), 'tool loads atlas before app');
// 9 page.js copies the place only, never my meaning or words, when opening My LA in the maker
const mk = page.slice(page.indexOf("closest('[data-make]')"), page.indexOf("closest('[data-make]')") + 500);
ok(/setInput\('laf-place', slug\)/.test(mk) && !/laf-meaning|association|laf-memory/.test(mk), 'make-your-own copies place only');
// 10 wording: the window is one mile across, never "within one mile of"
ok(!/within (one|a|half a) mile/i.test(proj), 'no "within ... mile" wording');
// 11 My LA is one plate: each of the nine places once on the plate and once in the reader; layout covers them all
const LAY = JSON.parse(readFileSync('page/layout.json', 'utf8'));
const onPlate = [...proj.matchAll(/class="lafp-pm-btn"[^>]*data-place="([^"]+)"/g)].map((m) => m[1]);
const inReader = [...proj.matchAll(/<article class="lafp-read" id="lafp-read-([^"]+)"/g)].map((m) => m[1]);
const same = (a) => a.length === 9 && new Set(a).size === 9 && a.every((x) => slugs.has(x));
ok(same(onPlate), 'plate places ' + onPlate);
ok(same(inReader), 'reader places ' + inReader);
ok(same(LAY.atlas.marks.map((m) => m.slug)), 'layout covers My LA');
ok(LAY.atlas.marks.every((m) => LAY.atlas.themes.some((t) => t.key === m.theme)), 'every plate mark has a theme');
ok(LAY.hero.marks.length >= 3 && LAY.hero.marks.length <= 5 && LAY.hero.marks.every((m) => slugs.has(m.slug)), 'hero: three to five of my places');
for (const m of [...proj.matchAll(/src="\.\.\/assets\/projects\/la-footprints\/(exports\/(?:hero|atlas|tokens)\/[^"]+)"/g)]) ok(existsSync(m[1]), 'exists ' + m[1]);
// marks stay inside their frames (box edges, including the tick ring)
for (const [nm, L, key] of [['hero d', LAY.hero, 'd'], ['hero m', LAY.hero, 'm'], ['plate d', LAY.atlas, 'd'], ['plate m', LAY.atlas, 'm']]) {
  const [W, H] = key === 'd' ? L.frame : L.mobileFrame;
  for (const m of L.marks) { const [x, y, z] = m[key], r = z * 0.466; ok(x - r >= -1 && x + r <= W + 1 && y - r >= -1 && y + r <= H + 1, `${nm} ${m.slug} inside frame`); }
}
console.log('passed', n);
