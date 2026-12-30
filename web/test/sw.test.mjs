import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const ORIGIN = 'https://packplanner.test';
const code = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');

/** 앱을 한 번 연 브라우저에서 인터넷이 끊긴 때를 흉내 낸다 */
const openOffline = async path => {
  const saved = new Map();
  const listeners = {};
  const toPath = request => new URL(request.url ?? request, ORIGIN).pathname;
  const match = async request => saved.get(toPath(request));
  vm.runInNewContext(code, {
    FILES: ['/assets/main.js'],
    PAGES: ['/guide/packing-list'],
    VERSION: 'test',
    URL,
    Response,
    fetch: async () => { throw new TypeError('Failed to fetch'); },
    caches: { match, open: async () => ({ addAll: async paths => paths.forEach(item => saved.set(item, item)) }) },
    self: { location: { origin: ORIGIN }, skipWaiting() {}, addEventListener: (name, listener) => { listeners[name] = listener; } },
  });
  let answer;
  listeners.install({ waitUntil: promise => { answer = promise; } });
  await answer;
  listeners.fetch({
    request: { method: 'GET', mode: 'navigate', url: ORIGIN + path },
    respondWith: promise => { answer = promise; },
  });
  return answer;
};

test('인터넷이 없어도 앱과 가이드 글이 제 주소에서 열린다', async () => {
  assert.equal(await openOffline('/'), '/');
  assert.equal(await openOffline('/?from=home'), '/');
  assert.equal(await openOffline('/guide/packing-list'), '/guide/packing-list');
});

test('간직하지 않은 주소에 앱 첫 화면을 대신 열지 않는다', async () => {
  assert.equal((await openOffline('/guide/new')).type, 'error');
});
