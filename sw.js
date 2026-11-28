const scope = self.registration.scope;
const prefix = 'expense-studio:' + scope + '|';
const cacheName = prefix + 'a3f4ad8528142484';
const assets = ["index.html","phone.js","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png"];
const urls = new Set(assets.map(file => new URL(file, scope).href));
const entry = new URL('index.html', scope).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, {cache:'reload'})))
  ));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = ''; url.hash = '';
  const key = event.request.mode === 'navigate' && url.href === scope ? entry : url.href;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || fetch(event.request);
  })());
});
