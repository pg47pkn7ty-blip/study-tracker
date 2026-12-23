// sw.js: stores every app file on the device so the app opens with no network.
// After you change any app file, raise VERSION. Phones then fetch the new files.

const VERSION = '1.5.0';
const PREFIX = 'study-tracker-';
const CACHE = PREFIX + VERSION;

const FILES = [
  './',
  'css/styles.css',
  'js/app.js',
  'js/store.js',
  'js/stats.js',
  'js/syllabus.js',
  'js/quest.js',
  'js/guardians.js',
  'js/voice.js',
  'js/taunts.js',
  'fonts/grenze-gotisch.woff2',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

const scope = new URL('./', self.location.href);

self.addEventListener('install', (event) => {
  // 'reload' skips the browser's HTTP cache. If one file fails, the old version stays in use.
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate-update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  const path = url.pathname.slice(scope.pathname.length);
  const isAppPage = request.mode === 'navigate' && (path === '' || path === 'index.html');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const stored = await cache.match(isAppPage ? scope.href : request, { ignoreSearch: true });
    return stored || fetch(request);
  })());
});
