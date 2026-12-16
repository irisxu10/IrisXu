import { writeFileSync } from 'node:fs';
import { loadEnv } from '../../scripts/env.mjs';
import { launch, newPage } from '../tools/cdp.mjs';
const { data, F, root } = loadEnv();
let html = '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#999}.row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:14px}svg{width:100%;height:auto;display:block}</style><div class=row>';
for (const r of [5, 405, 10, 210, 110, 605]) html += F.poster(data, r).replace(/width="\d+" height="\d+"/, '');
writeFileSync(root + 'qa/studies/posters.html', html + '</div>');
const b = await launch(); const pg = await newPage(b, { width: 1500, height: 900 });
await pg.goto('file://' + root + 'qa/studies/posters.html', 500); await pg.shot(root + 'qa/studies/posters.png', { full: true }); console.log(pg.logs.join('\n')); await b.close();
