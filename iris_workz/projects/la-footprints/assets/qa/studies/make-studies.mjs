// Early concept studies, re-rendered with the CURRENT engine.
//
//   node qa/studies/make-studies.mjs
//
// studies.html / studies.png in this folder are the archived record of the first
// three directions (A archival stamp, B modular tile, C compass mark + tag). A and B
// were retired, and their functions were later removed from interactive/badge.js, so
// this script no longer overwrites that record: it writes to qa/.tmp/studies/ and
// draws a direction only if the engine still provides it. Reach ids follow the engine
// ('block' was renamed 'corner').
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadEnv } from '../../scripts/env.mjs';
import { launch, newPage } from '../tools/cdp.mjs';

const { data, B, root } = loadEnv();
const OUT = root + 'qa/.tmp/studies/';
mkdirSync(OUT, { recursive: true });
const pick = ['chinatown-branch-library', 'echo-park', 'santa-monica-main-library', 'point-fermin-lighthouse'].map((s) => data.places.find((p) => p.slug === s));
const ms = ['belonging', 'connection', 'rest', 'memory'];
const reach = ['mile', 'walk', 'corner', 'walk'];
const cell = (svg) => `<div class="c">${svg.replace(/width="\d+" height="\d+"/, '')}</div>`;
const row = (title, fn) => `<h2>${title}</h2>` + (typeof fn === 'function'
  ? '<div class=row>' + pick.map((p, i) => cell(fn(p, i))).join('') + '</div>'
  : '<p class=gone>Retired: no longer in the engine. See the archived qa/studies/studies.png.</p>');

let html = '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#fff;font:14px sans-serif}h2{margin:20px}.gone{margin:0 20px 20px;color:#555}.row{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:0 20px 20px}.c svg{width:100%;height:auto;display:block}</style>';
html += row('A — archival stamp', B.studyA && ((p) => B.studyA(p, {})));
html += row('B — modular tile', B.studyB && ((p, i) => B.studyB(p, { meaning: ms[i] })));
html += row('C — compass mark + tag (the direction that became LA Footprints)', (p, i) => B.badge(p, { meaning: ms[i], reach: reach[i], date: 'JUN 2026', uid: 'st' + i }));
writeFileSync(OUT + 'studies.html', html);

const b = await launch();
try {
  const pg = await newPage(b, { width: 1600, height: 1000 });
  await pg.goto('file://' + OUT + 'studies.html', 600);
  await pg.shot(OUT + 'studies.png', { full: true });
  if (pg.logs.length) console.log(pg.logs.join('\n'));
  console.log('wrote', OUT + 'studies.html', 'and studies.png');
} finally {
  await b.close();
}
