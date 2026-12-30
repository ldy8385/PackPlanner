/**
 * 신호가 없는 캠핑장에서도 열리게 화면 파일을 간직한다. build.mjs 가 FILES 와 VERSION 을 채운다.
 * 화면 파일은 이름에 내용표가 붙어 바뀌지 않고, index.html 은 연결되면 늘 새것을 받는다.
 */
/* global FILES, VERSION */
const CACHE = `packplanner-${VERSION}`;

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(['/', ...FILES]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('packplanner-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin || pathname.startsWith('/api/')) {return;}
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/')));
    return;
  }
  event.respondWith(caches.match(request).then(saved => saved || fetch(request)));
});
