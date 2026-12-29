/* DSBS service worker. Cache versionne, mise a jour non bloquante. */
const VERSION = '2.0.0';
const CACHE = 'dsbs-' + VERSION;
const CORE = [
  './', './index.html', './services.html', './methode.html', './a-propos.html',
  './realisations.html', './ia-automatisation.html', './tech-ai.html', './express.html',
  './contact.html', './mentions-legales.html', './confidentialite.html', './404.html',
  './offline.html', './assets/styles.css', './assets/app.js',
  './assets/fonts/dsbs-sans-regular.woff2', './assets/fonts/dsbs-sans-bold.woff2',
  './assets/favicon.svg', './assets/icons/icon-192.png', './manifest.webmanifest'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (!r || !r.ok) {
            return caches.match('./404.html').then((m) => m || caches.match('./offline.html'));
          }
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return r;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('./offline.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        fetch(req).then((r) => caches.open(CACHE).then((c) => c.put(req, r))).catch(() => {});
        return cached;
      }
      return fetch(req)
        .then((r) => {
          if (r && r.status === 200) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return r;
        })
        .catch(() => caches.match('./offline.html'));
    })
  );
});
