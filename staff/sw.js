// MRS Finances: works offline. Online it fetches the latest files; with no internet, or when the internet does not answer within 5 seconds, it opens the copy on this device.
// "Offline" button / automatic sync: the page asks this worker to fetch every file the app needs and store it (message 'sync').
// The figures stay encrypted in the copy, so the access code is still needed offline.
const VERSION = 15;
const CORE = ['index.html', 'keys.json', 'data.enc.json', 'afs.enc.json', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'mrs-badge.png', 'mrsfr-badge.png', 'ppt-title-badge.jpg', 'ppt-title-mark.jpg', 'ppt-title-motto.png'];
const LIBS = ['https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js', 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'];
// Offline store of this app only. It is kept in this app's own database, not in the shared browser cache:
// all apps on this web address share that cache, and another app's update could empty it.
const DBN = 'offline ' + new URL(self.registration.scope).pathname;
const db = () => new Promise((ok, no) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const getF = k => tx('readonly', s => s.get(k)).catch(() => undefined), keysF = () => tx('readonly', s => s.getAllKeys()).catch(() => []);
const asRes = f => new Response(f.b, { headers: { 'Content-Type': f.t || 'application/octet-stream' } });
async function putF(k, res) { const e = res.headers.get('etag') || '', t = res.headers.get('content-type') || ''; if (e) { const old = await getF(k); if (old && old.e === e) return; } const b = await res.arrayBuffer(); await tx('readwrite', s => s.put({ b, t, e }, k)); }
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
const keep = u => u.origin === self.location.origin || /(^|\.)(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname);
const own = u => u.origin === self.location.origin, keyOf = u => own(u) ? u.pathname.replace(/\/$/, '/index.html') : u.href;
async function save1(href) { const u = new URL(href, self.registration.scope); if (!keep(u)) return true;
  const res = await fetch(u.href, own(u) ? { cache: 'no-cache' } : { mode: 'cors', credentials: 'omit' }); if (!res.ok) return false;
  if (u.hostname === 'fonts.googleapis.com') { const css = await res.clone().text(); await Promise.all([...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))].map(f => getF(f).then(h => h || save1(f)).catch(() => 0))); }
  await putF(keyOf(u), res); return true; }
async function store(list) { let ok = 0, bad = 0; for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(x => save1(x).then(r => r ? ok++ : bad++, () => bad++))); return { ok, bad }; }
async function heal() { const have = new Set(await keysF()), miss = CORE.concat(LIBS).filter(x => !have.has(keyOf(new URL(x, self.registration.scope)))); if (miss.length) await store(miss); }
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(store(CORE.concat(LIBS))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mrs-offline-')).map(k => caches.delete(k)))).then(() => self.clients.claim())));   // only this app's own old copies
self.addEventListener('message', e => { const d = e.data || {}; if (d.type !== 'sync') return;
  e.waitUntil(store([...new Set(CORE.concat(LIBS, d.urls || []))]).then(r => { const m = Object.assign({ type: 'synced', t: Date.now() }, r); if (e.ports && e.ports[0]) e.ports[0].postMessage(m); else if (e.source) e.source.postMessage(m); })); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !keep(u)) return;   // GitHub saves and anything else go straight to the network
  const k = keyOf(u);
  e.respondWith((async () => {
    const hit = await getF(k);
    if (!own(u)) {                              // libraries and fonts never change: from the device first
      if (hit) return asRes(hit);
      try { const res = await fetch(u.href, { mode: 'cors', credentials: 'omit' }); if (res.ok) e.waitUntil(putF(k, res.clone()).catch(() => {})); return res; } catch (x) { return fetch(r); }
    }
    if (r.mode === 'navigate') e.waitUntil(heal().catch(() => {}));
    if (hit && !navigator.onLine) return asRes(hit);
    const net = fetch(r).then(res => { if (res.ok) e.waitUntil(putF(k, res.clone()).catch(() => {})); return res; });
    const data = /\.json$/.test(u.pathname), say = () => { if (data && navigator.onLine) self.clients.matchAll().then(cs => cs.forEach(c => c.postMessage({ type: 'saved-copy' }))); };
    try { const res = await (hit ? within(net, data ? 20000 : 5000) : net); return hit && res.status >= 500 ? asRes(hit) : res; }
    catch (x) { net.catch(() => {}); if (hit) { say(); return asRes(hit); } const home = r.mode === 'navigate' && await getF(keyOf(new URL('index.html', self.registration.scope))); return home ? asRes(home) : Response.error(); }
  })());
});
