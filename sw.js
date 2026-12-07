/* نون — خدمة العمل أوفلاين */
const CACHE = 'noon-v1';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/style.css', './assets/css/fonts.css',
  './assets/js/app.js', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png',
  './assets/fonts/amiri-arabic-400-normal.woff2', './assets/fonts/amiri-arabic-700-normal.woff2',
  './assets/fonts/amiri-latin-400-normal.woff2', './assets/fonts/amiri-latin-700-normal.woff2',
  './assets/fonts/aref-ruqaa-arabic-400-normal.woff2', './assets/fonts/aref-ruqaa-arabic-700-normal.woff2',
  './assets/fonts/cairo-arabic-400-normal.woff2', './assets/fonts/cairo-arabic-600-normal.woff2',
  './assets/fonts/cairo-arabic-700-normal.woff2', './assets/fonts/cairo-latin-400-normal.woff2',
  './assets/fonts/cairo-latin-600-normal.woff2', './assets/fonts/cairo-latin-700-normal.woff2'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
