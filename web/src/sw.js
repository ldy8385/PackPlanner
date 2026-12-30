/**
 * 신호가 없는 캠핑장에서도 열리게 화면 파일과 소개·가이드 글을 간직한다. build.mjs 가 FILES, PAGES, VERSION 을 채운다.
 * 화면 파일은 이름에 내용표가 붙어 바뀌지 않고, index.html 과 글은 연결되면 늘 새것을 받는다.
 */
/* global FILES, PAGES, VERSION */
const CACHE = `packplanner-${VERSION}`;

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(['/', ...PAGES, ...FILES]))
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
    // 간직한 것이 없으면 앱을 대신 열지 않고 브라우저의 연결 안내가 나오게 한다
    event.respondWith(fetch(request).catch(async () => (await caches.match(pathname)) || Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then(saved => saved || fetch(request)));
});
