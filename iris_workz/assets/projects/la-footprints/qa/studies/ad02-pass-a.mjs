// Art direction 02, Pass A: Urban Imprint vs Chromatic Field from real data,
// at card scale and at archive-thumbnail scale. Internal study (not published).
import { writeFileSync } from 'node:fs';
import { loadEnv } from '../../scripts/env.mjs';
import { launch, newPage } from '../tools/cdp.mjs';
const { data, B, root } = loadEnv();
const P = Object.fromEntries(data.places.map((p) => [p.slug, p]));
const picks = [['echo-park', 'rest', 'walk'], ['chinatown-branch-library', 'connection', 'walk'], ['santa-monica-main-library', 'routine', 'mile'], ['point-fermin-lighthouse', 'belonging', 'corner'], ['leimert-park', 'discovery', 'corner'], ['long-beach-public-library', 'memory', 'walk']];
const row = (ed, w) => picks.map(([s, m, r]) => `<div style="width:${w}px">${B.badge(P[s], { meaning: m, reach: r, edition: ed, uid: ed + s, width: w, sample: true })}</div>`).join('');
const thumbs = (ed) => picks.map(([s, m, r]) => B.markOnly(P[s], { meaning: m, reach: r, edition: ed, uid: 't' + ed + s }, 110)).join('');
const html = `<!doctype html><meta charset=utf-8><body style="margin:0;padding:40px;background:#fff;font:16px monospace">
<h2>A. Urban Imprint (overprint reach)</h2><div style="display:flex;gap:24px">${row('imprint', 380)}</div>
<h2>B. Chromatic Field (100 m street-length cells)</h2><div style="display:flex;gap:24px">${row('field', 380)}</div>
<h2>Thumbnail scale (110 px)</h2><div style="display:flex;gap:16px">${thumbs('imprint')}</div><div style="display:flex;gap:16px;margin-top:12px">${thumbs('field')}</div></body>`;
writeFileSync(root + 'qa/studies/ad02-pass-a.html', html);
const b = await launch();
const pg = await newPage(b, { width: 2440, height: 1640 });
await pg.goto('file://' + root + 'qa/studies/ad02-pass-a.html', 400);
await pg.shot(root + 'qa/studies/ad02-pass-a.png', { clip: { x: 0, y: 0, width: 2440, height: 1640 } });
if (pg.logs.length) console.log(pg.logs);
await pg.close(); await b.close();
console.log('ok');
