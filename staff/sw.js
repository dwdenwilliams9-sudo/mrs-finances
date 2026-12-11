// MRS Finances: works offline after one visit online. Online it always fetches the latest files (network first)
// and keeps a copy; offline it uses the copy. The figures stay encrypted in the copy, so the access code is still needed.
const CACHE = 'mrs-offline-v12';
const CORE = ['./', 'index.html', 'keys.json', 'data.enc.json', 'afs.enc.json', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'mrs-badge.png', 'mrsfr-badge.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = u => u.origin === self.location.origin || /(^|\.)(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !keep(u)) return;   // GitHub saves and anything else go straight to the network
  e.respondWith(fetch(r).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(CACHE).then(k => k.put(u.origin === self.location.origin ? u.pathname : r, c)).catch(() => {}); }
    return res;
  }).catch(() => caches.open(CACHE).then(k => k.match(u.origin === self.location.origin ? u.pathname : r, { ignoreSearch: true }).then(m => m || k.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? k.match(new URL('index.html', self.registration.scope).pathname) : undefined)).then(m => m || Response.error()))));
});
