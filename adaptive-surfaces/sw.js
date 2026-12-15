/* Adaptive Surfaces — private copy. Decrypts files under ./app/ once unlocked.
   The key lives only in this browser's IndexedDB (non-extractable) and expires. */
const SCOPE = new URL('./', self.location).href;
const APP = SCOPE + 'app/';
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('adaptive-surfaces-lock', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('k');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function readKey() {
  const db = await idb();
  const v = await new Promise((res) => { const q = db.transaction('k').objectStore('k').get('key'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
  db.close();
  return v && v.exp > Date.now() ? v : null;
}
let meta = null;
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(APP)) return;
  e.respondWith(serve(e.request, url));
});

async function serve(req, url) {
  let rel = decodeURIComponent(url.pathname.slice(new URL(APP).pathname.length));
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const k = await readKey();
  if (!k) return req.mode === 'navigate' ? Response.redirect(SCOPE, 302) : new Response('', { status: 403 });
  if (!meta) meta = await (await fetch(SCOPE + 'lock.json', { cache: 'no-cache' })).json();
  const name = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(meta.salt + '/' + rel))).slice(0, 32);
  const r = await fetch(SCOPE + 'x/' + name);
  if (!r.ok) return new Response('', { status: 404 });
  const buf = await r.arrayBuffer();
  try {
    const body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k.key, buf.slice(12));
    const ext = rel.split('.').pop().toLowerCase();
    return new Response(body, { headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
  } catch (err) {
    meta = null;   // the site was rebuilt with a new salt: back to the lock screen
    return req.mode === 'navigate' ? Response.redirect(SCOPE, 302) : new Response('', { status: 403 });
  }
}
