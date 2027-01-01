// При каждом обновлении файлов меняй номер, иначе телефон оставит старую версию.
const CACHE = 'panda-tracker-0.8.1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/core.js', 'js/db.js', 'js/report.js', 'lib/jspdf.umd.min.js',
  'fonts/nunito.woff2', 'fonts/nunito-400.ttf', 'fonts/nunito-700.ttf', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png',
  'img/mood-0.webp', 'img/mood-25.webp', 'img/mood-50.webp', 'img/mood-75.webp', 'img/mood-100.webp',
  'img/anxiety-25.webp', 'img/anxiety-50.webp', 'img/anxiety-75.webp', 'img/anxiety-100.webp',
  'img/irritability-25.webp', 'img/irritability-50.webp', 'img/irritability-75.webp', 'img/irritability-100.webp',
  'img/impulsivity-25.webp', 'img/impulsivity-50.webp', 'img/impulsivity-75.webp', 'img/impulsivity-100.webp',
  'img/energy-0.webp', 'img/energy-25.webp', 'img/energy-75.webp', 'img/energy-100.webp',
  'img/thoughts-0.webp', 'img/thoughts-25.webp', 'img/thoughts-75.webp', 'img/thoughts-100.webp', 'img/cloud-a.webp', 'img/cloud-b.webp', 'img/cloud-big.webp',
  'img/interest-0.webp', 'img/interest-25.webp', 'img/interest-75.webp', 'img/interest-100.webp',
  'img/yarn-0.webp', 'img/yarn-25.webp', 'img/social-0.webp', 'img/social-25.webp', 'img/social-75.webp', 'img/social-100.webp'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('panda-tracker-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'update') skipWaiting(); });
const TRENING = new URL('trening/', registration.scope).href; // отдельное приложение со своим sw.js, сюда не вмешиваться
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.startsWith(TRENING)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
