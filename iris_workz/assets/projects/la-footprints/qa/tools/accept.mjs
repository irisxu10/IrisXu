// LA Footprints: real-browser acceptance run, for Iris to start by hand.
//
//   node qa/tools/accept.mjs http://localhost:8000/other-work/la-footprints.html
//
// What it does
// - Opens a VISIBLE Chrome window with a fresh, throwaway profile in qa/.tmp
//   (never your own browser profile, history, cookies or passwords).
// - Waits while YOU unlock the page in that window, by hand. The script does not
//   read, type, store or inspect the access code, and does not touch site-lock.js.
// - After you press Enter in the terminal (or, with --wait-unlock, once the project
//   content is visible), it checks the page at 1440, 1024, 768 and
//   390 px (plus 390 px with reduced motion), saves full-page screenshots, and writes
//   qa/acceptance/report.json. Everything it saves stays in qa/acceptance/.
// - It writes to localStorage only inside the throwaway profile, which is deleted at the end.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { launch, newPage, sleep } from './cdp.mjs';

const url = process.argv[2];
if (!url) { console.error('Usage: node qa/tools/accept.mjs <url of other-work/la-footprints.html>'); process.exit(1); }
const OUT = new URL('../acceptance/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const WIDTHS = [[1440, 900, false], [1024, 800, false], [768, 1024, true], [390, 844, true]];

const b = await launch({ headed: true, port: 9334 });
const page = await newPage(b, { width: 1440, height: 900 });
const results = [];
const check = (width, name, pass, detail = '') => { results.push({ width, name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${width}  ${name}${detail ? '  · ' + detail : ''}`); };

try {
  await page.goto(url, 1200);
  if (process.argv.includes('--wait-unlock')) {
    // Poll only whether the project content is showing. Never reads inputs, keys or the lock's state.
    console.log('\nWaiting (up to 15 minutes) for the page to be unlocked by hand in the Chrome window…');
    const t0 = Date.now();
    // Unlocked = what is on top at the centre of the screen is the project page itself, three polls in a row.
    // (The content renders blurred behind the lock, so its mere presence is not enough.)
    let streak = 0;
    while (streak < 3) {
      if (Date.now() - t0 > 15 * 60 * 1000) throw new Error('page was not unlocked within 15 minutes');
      await sleep(2000);
      streak = (await page.eval(`(() => { const m = document.querySelector('main.lafp'); if (!m || !window.LAFApp || m.getBoundingClientRect().height === 0) return false;
      const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (!hit || hit.closest('dialog, [role=dialog], form')) return false;
      return !!hit.closest('main.lafp, body > header, .site-footer'); })()`).catch(() => false)) ? streak + 1 : 0;
    }
    console.log('Unlocked: starting checks.');
  } else {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    await rl.question('\nUnlock the page in the Chrome window that just opened, wait until the project page is visible, then press Enter here. ');
    rl.close();
  }

  for (const [w, h, mobile, mode] of [...WIDTHS.map((x) => [...x, '']), [390, 844, true, 'reduced']]) {
    await page.s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await page.s('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await page.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: mode === 'reduced' ? 'reduce' : 'no-preference' }] });
    await page.s('Page.reload'); await sleep(1800);
    // measurement only: jump instead of smooth-scrolling, so positions and screenshots are settled
    await page.eval(`document.documentElement.style.scrollBehavior = 'auto'`).catch(() => {});
    const tag = w + (mode ? '-' + mode : '');
    const unlocked = await page.eval(`!!document.querySelector('main.lafp') && document.querySelector('main.lafp').getBoundingClientRect().height > 0 && !!window.LAFApp`);
    check(tag, 'page is unlocked and the maker loaded', unlocked && (await page.eval(`(() => { const m = document.querySelector('main.lafp'); if (!m || !window.LAFApp || m.getBoundingClientRect().height === 0) return false;
      const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (!hit || hit.closest('dialog, [role=dialog], form')) return false;
      return !!hit.closest('main.lafp, body > header, .site-footer'); })()`)));
    if (!unlocked) continue;

    const r = await page.eval(`(() => {
      const de = document.documentElement, out = {};
      out.overflowX = de.scrollWidth - de.clientWidth;
      out.siteHeaderPos = getComputedStyle(document.querySelector('body > header')).position;
      out.fixedInMain = [...document.querySelectorAll('main *')].filter((e) => getComputedStyle(e).position === 'fixed').length;
      out.fonts = ['700 20px "LAF Sans"', '20px "LAF Mono"', 'italic 20px "LAF Serif"'].map((f) => document.fonts.check(f));
      out.heroButtons = document.querySelectorAll('.lafp-hm-btn').length;
      out.brokenImgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.split('/').pop());
      return out;
    })()`);
    check(tag, 'no horizontal overflow', r.overflowX <= 0, 'overflow ' + r.overflowX + ' px');
    check(tag, 'site header is not fixed over the page', r.siteHeaderPos !== 'fixed', r.siteHeaderPos);
    check(tag, 'nothing inside main is position: fixed', r.fixedInMain === 0, String(r.fixedInMain));
    check(tag, 'project fonts loaded', r.fonts.every(Boolean), JSON.stringify(r.fonts));
    check(tag, 'five hero marks', r.heroButtons === 5);

    // anchors: each target lands near the top of the viewport and is not covered
    for (const id of ['my-la', 'lafp-studio', 'lafp-objects', 'lafp-collective', 'lafp-notes']) {
      const a = await page.eval(`(() => { const el = document.getElementById('${id}'); el.scrollIntoView({ block: 'start' }); const t = el.getBoundingClientRect().top; const hit = document.elementFromPoint(innerWidth / 2, Math.max(2, t + 4)); return { t: Math.round(t), inside: !!hit && (el.contains(hit) || hit === el) }; })()`);
      check(tag, 'anchor #' + id, Math.abs(a.t) < 40 && a.inside, JSON.stringify(a));
    }
    await page.eval('scrollTo(0, 0)');
    await page.shot(`${OUT}${tag}-full.png`, { full: true });
    await page.shot(`${OUT}${tag}-hero.png`);

    // hero: turn a mark over and back, by keyboard
    const hero = await page.eval(`(async () => { const b = document.querySelector('.lafp-hm-btn'); b.focus(); b.click(); await new Promise((r) => setTimeout(r, 900)); const s1 = [b.getAttribute('aria-pressed'), b.querySelector('.lafp-turn').classList.contains('is-back'), b.getAttribute('aria-label').startsWith('Back')]; b.click(); return s1.concat([b.getAttribute('aria-pressed')]); })()`);
    check(tag, 'hero mark turns over and back', hero.join() === 'true,true,true,false', hero.join());

    // My LA: one plate. Select a footprint, read it, turn its token, then make your own (place only)
    const plate = await page.eval(`(async () => {
      const btns = [...document.querySelectorAll('.lafp-pm-btn')], shown = () => [...document.querySelectorAll('.lafp-read')].filter((r) => !r.hidden).map((r) => r.dataset.place);
      const first = shown();
      const sl = document.querySelector('.lafp-pm-btn[data-place="silver-lake"]'); sl.focus(); sl.click(); await new Promise((r) => setTimeout(r, 400));
      const box = sl.getBoundingClientRect(), plateBox = document.querySelector('.lafp-plate').getBoundingClientRect();
      return { n: btns.length, first, after: shown(), pressed: sl.getAttribute('aria-pressed'), others: btns.filter((b) => b.getAttribute('aria-pressed') === 'true').length,
        theme: (document.querySelector('.lafp-pt.is-on') || {}).dataset?.theme, inside: box.left >= plateBox.left - 1 && box.right <= plateBox.right + 1 };
    })()`);
    check(tag, 'plate shows nine footprints, one reader entry at a time', plate.n === 9 && plate.first.join() === 'la-state-historic-park', JSON.stringify(plate));
    check(tag, 'selecting Silver Lake shows only Silver Lake', plate.after.join() === 'silver-lake' && plate.pressed === 'true' && plate.others === 1 && plate.theme === 'creative', JSON.stringify(plate));
    check(tag, 'plate marks stay inside the plate', plate.inside);
    const extra = await page.eval(`(async () => {
      const up = document.querySelector('#lafp-read-silver-lake .lafp-read-up'), upShown = getComputedStyle(up).display !== 'none';
      document.getElementById('lafp-dir').open = true;
      const f = document.getElementById('lafp-filter'); f.value = 'zzqx'; f.dispatchEvent(new Event('input', { bubbles: true }));
      const none = (document.getElementById('lafp-nomatch') || {}).textContent || '', heads = [...document.querySelectorAll('#laf-place-options .laf-group')].filter((h) => !h.hidden).length;
      f.value = 'silver'; f.dispatchEvent(new Event('input', { bubbles: true }));
      const headsSilver = [...document.querySelectorAll('#laf-place-options .laf-group')].filter((h) => !h.hidden).map((h) => h.textContent);
      f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('lafp-dir').open = false;
      return { upShown, none, heads, headsSilver };
    })()`);
    check(tag, '"Back to all nine" shows only when the reader is under the plate', extra.upShown === (w <= 1180), JSON.stringify(extra));
    check(tag, 'place filter: no match says so and hides both group headings', /No place matches/.test(extra.none) && extra.heads === 0, JSON.stringify(extra));
    check(tag, 'place filter: only the My LA heading stays for "silver"', extra.headsSilver.length === 1 && /My LA/.test(extra.headsSilver[0]), JSON.stringify(extra));
    await page.shot(`${OUT}${tag}-my-la.png`, { clip: await page.eval(`(() => { const w = document.querySelector('.lafp-atlas-wrap'); w.scrollIntoView({ block: 'start' }); const r = w.getBoundingClientRect(); return { x: 0, y: r.top + scrollY, width: innerWidth, height: Math.min(r.height, innerHeight - r.top) }; })()`) }).catch(() => {});
    const my = await page.eval(`(async () => {
      const t = [...document.querySelectorAll('[data-turn]')].find((b) => b.offsetParent); t.click(); await new Promise((r) => setTimeout(r, 900));
      const box = document.getElementById(t.getAttribute('data-turn')); const turned = box.classList.contains('is-back') && box.querySelector('.lafp-side-b').getAttribute('aria-hidden') === 'false';
      t.click();
      const before = window.LAFApp.state.meaning;
      document.querySelector('#lafp-read-silver-lake [data-make]').click(); await new Promise((r) => setTimeout(r, 1200));
      return { turned, slug: window.LAFApp.state.slug, meaningKept: window.LAFApp.state.meaning === before, memory: document.getElementById('laf-memory').value, status: document.getElementById('laf-status').textContent };
    })()`);
    check(tag, 'My LA token turns over', my.turned);
    check(tag, 'Make your own opens Silver Lake in the maker', my.slug === 'silver-lake', my.status);
    check(tag, 'Make your own copies no meaning or words', my.meaningKept && my.memory === '');

    // maker: token view, a Unicode memory, collect, add a memory, reload, persistence
    const mk = await page.eval(`(async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms));
      localStorage.removeItem('laFootprints.collection.v1');
      const tv = document.querySelector('input[name="laf-view"][value="token"]'); tv.click(); await w(400);
      const token = document.getElementById('laf-badge').classList.contains('is-token');
      document.querySelector('input[name="laf-view"][value="badge"]').click();
      const ta = document.getElementById('laf-memory'); ta.value = 'Café & 夜市 — “the long way home” 🌙'; ta.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('laf-collect').click(); await w(500);
      const saved = JSON.parse(localStorage.getItem('laFootprints.collection.v1') || '[]');
      const items = document.querySelectorAll('#laf-grid > li').length;
      return { token, saved: saved.length, items, firstMem: (saved[0] && (saved[0].memories || [])[0]) || '' };
    })()`);
    check(tag, 'token preview switches', mk.token);
    check(tag, 'collect saves one item with the Unicode memory', mk.saved === 1 && mk.items === 1 && mk.firstMem.includes('夜市'), JSON.stringify(mk));
    await page.s('Page.reload'); await sleep(1500);
    const kept = await page.eval(`document.querySelectorAll('#laf-grid > li').length`);
    check(tag, 'collection persists after reload', kept === 1, String(kept));
    if (mode === 'reduced') {
      const tr = await page.eval(`getComputedStyle(document.querySelector('.lafp-turn > img')).transitionDuration`);
      check(tag, 'reduced motion: no turn animation', /^0s/.test(tr), tr);
    }
    await page.eval(`localStorage.removeItem('laFootprints.collection.v1')`);
  }
  const errs = page.logs.filter((l) => /EXCEPTION|^error|log\.error/.test(l) && !/favicon\.ico/.test(l)); // the browser's own favicon request is not a page error
  check('all', 'no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
} finally {
  writeFileSync(OUT + 'report.json', JSON.stringify({ url, ran: new Date().toISOString(), results, logs: page.logs }, null, 2));
  await b.close();
  try { rmSync(b.profile, { recursive: true, force: true }); } catch {}
  const fails = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - fails} passed, ${fails} failed. Screenshots and report.json in ${OUT}`);
  console.log('Not covered here (check by hand): SVG/PNG downloads, touch gestures on a real phone, screen-reader output, the look of each screenshot.');
}
