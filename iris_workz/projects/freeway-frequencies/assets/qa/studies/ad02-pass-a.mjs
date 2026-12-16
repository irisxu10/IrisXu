// Art direction 02, Pass A: signal (carbon) vs monochrome (paper) posters from real data.
import { writeFileSync } from 'node:fs';
import { loadEnv } from '../../scripts/env.mjs';
import { launch, newPage } from '../../../../la-footprints/assets/qa/tools/cdp.mjs';
const { data, F, root } = loadEnv();
const cell = (rn, ed, w) => `<div style="width:${w}px">${F.poster(data, rn, { edition: ed, width: w })}</div>`;
const html = `<!doctype html><meta charset=utf-8><body style="margin:0;padding:30px;background:#fff;font:16px monospace">
<div style="display:flex;gap:24px">${cell(405, 'signal', 560)}${cell(110, 'signal', 560)}${cell(605, 'mono', 560)}${cell(10, 'mono', 560)}</div>
<div style="display:flex;gap:16px;margin-top:20px">${[5, 405, 605, 110, 10, 210].map((r) => cell(r, 'signal', 140)).join('')}${[5, 405, 605].map((r) => cell(r, 'mono', 140)).join('')}</div></body>`;
writeFileSync(root + 'qa/studies/ad02-pass-a.html', html);
const b = await launch();
const pg = await newPage(b, { width: 2380, height: 1060 });
await pg.goto('file://' + root + 'qa/studies/ad02-pass-a.html', 600);
await pg.shot(root + 'qa/studies/ad02-pass-a.png', { clip: { x: 0, y: 0, width: 2380, height: 1060 } });
if (pg.logs.length) console.log(pg.logs);
await pg.close(); await b.close(); console.log('ok');
