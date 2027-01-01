// При каждом обновлении файлов меняй номер, иначе телефон оставит старую версию.
const CACHE = 'panda-trening-1.1.0';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/core.js', 'js/db.js', 'js/figure.js', 'js/food.js', 'fonts/nunito.woff2',
  'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/energy-0.webp', 'img/energy-25.webp', 'img/energy-75.webp', 'img/mood-50.webp', 'img/mood-100.webp'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('panda-trening-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'update') skipWaiting(); });
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
