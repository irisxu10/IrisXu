// Minimal Chrome DevTools Protocol driver (Node 22+, built-in WebSocket). No dependencies.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ port = 9333, downloadDir, headed = false } = {}) {
  // Isolated throwaway profile inside qa/.tmp (git-ignored); never the user's browser profile.
  const profile = mkdtempSync(join(new URL('../.tmp/', import.meta.url).pathname, 'chrome-'));
  const proc = spawn(CHROME, [
    ...(headed ? [] : ['--headless=new']), `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb',
    '--allow-file-access-from-files', 'about:blank',
  ], { stdio: 'ignore' });
  let ver;
  for (let i = 0; i < 50; i++) {
    try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); }
  }
  const browser = await connect(ver.webSocketDebuggerUrl);
  return { proc, browser, port, profile, async close() { try { await browser.send('Browser.close'); } catch {} proc.kill(); } };
}

function connect(url) {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    let id = 0;
    const pending = new Map();
    const listeners = [];
    const api = {
      send(method, params = {}, sessionId) {
        const msg = { id: ++id, method, params };
        if (sessionId) msg.sessionId = sessionId;
        ws.send(JSON.stringify(msg));
        return new Promise((res, rej) => pending.set(msg.id, { res, rej, method }));
      },
      on(fn) { listeners.push(fn); },
    };
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        m.error ? p.rej(new Error(p.method + ': ' + m.error.message)) : p.res(m.result);
      } else listeners.forEach((fn) => fn(m));
    };
    ws.onopen = () => resolve(api);
  });
}

export async function newPage(b, { width = 1440, height = 900, dpr = 1, mobile = false, reducedMotion = false, downloadDir, transparent = false } = {}) {
  const { targetId } = await b.browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await b.browser.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => b.browser.send(m, p, sessionId);
  const logs = [];
  b.browser.on((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded') logs.push('log.' + m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await s('Page.enable'); await s('Runtime.enable'); await s('Log.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
  if (mobile) await s('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (transparent) await s('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  if (reducedMotion) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (downloadDir) await b.browser.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir, eventsEnabled: true });
  const page = {
    s, logs, targetId,
    async goto(url, wait = 800) {
      await s('Page.navigate', { url });
      for (let i = 0; i < 100; i++) {
        const r = await page.eval('document.readyState');
        if (r === 'complete') break; await sleep(100);
      }
      await sleep(wait);
    },
    async eval(expr) {
      const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async shot(file, { full = false, clip } = {}) {
      const params = { format: 'png', captureBeyondViewport: full };
      if (full) {
        const h = await page.eval('Math.ceil(document.documentElement.scrollHeight)');
        const w = await page.eval('Math.ceil(document.documentElement.clientWidth)');
        params.clip = { x: 0, y: 0, width: w, height: h, scale: 1 };
      }
      if (clip) params.clip = { ...clip, scale: 1 };
      const { data } = await s('Page.captureScreenshot', params);
      writeFileSync(file, Buffer.from(data, 'base64'));
    },
    async key(key, code, keyCode) {
      await s('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode });
      await s('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode });
    },
    async click(x, y) {
      await s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    },
    close() { return b.browser.send('Target.closeTarget', { targetId }); },
  };
  return page;
}

export { sleep };
