import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import worker from '../worker/index.js';

const env = { KAKAO_API_KEY: 'kakao-secret', OPENWEATHER_KEY: 'weather-secret' };
let asked;
let answer;

beforeEach(() => {
  asked = [];
  answer = () => Response.json({ documents: [] });
  globalThis.fetch = async (url, options) => {
    asked.push({ url, options });
    return answer();
  };
  const saved = new Map();
  globalThis.caches = {
    default: { match: async key => saved.get(key)?.clone(), put: async (key, value) => saved.set(key, value) },
  };
});

const ask = async (path, { headers = { 'Sec-Fetch-Site': 'same-origin' }, method = 'GET', keys = env } = {}) => {
  const waits = [];
  const response = await worker.fetch(new Request(`https://pack.test${path}`, { headers, method }), keys, {
    waitUntil: promise => waits.push(promise),
  });
  await Promise.all(waits);
  return response;
};

test('장소 찾기는 카카오에 열쇠를 붙여 묻고, 답에는 열쇠가 없다', async () => {
  answer = () => Response.json({ documents: [{ place_name: '자라섬' }] });
  const response = await ask('/api/kakao/search/keyword.json?query=%EC%9E%90%EB%9D%BC%EC%84%AC&size=10&sort=x');
  assert.equal(asked[0].url, 'https://dapi.kakao.com/v2/local/search/keyword.json?query=%EC%9E%90%EB%9D%BC%EC%84%AC&size=10');
  assert.equal(asked[0].options.headers.Authorization, 'KakaoAK kakao-secret');
  const text = await response.text();
  assert.match(text, /자라섬/);
  assert.doesNotMatch(text + JSON.stringify([...response.headers]), /secret/);
});

test('가까운 곳의 날씨는 한 번만 묻는다', async () => {
  await ask('/api/weather?lat=37.81234&lon=127.52345&lang=kr&appid=');
  await ask('/api/weather?lat=37.81111&lon=127.52222&lang=kr&appid=');
  assert.equal(asked.length, 1);
  assert.equal(
    asked[0].url,
    'https://api.openweathermap.org/data/2.5/forecast?lat=37.81&lon=127.52&units=metric&lang=kr&appid=weather-secret',
  );
});

test('다른 사이트나 주소창에서 물으면 거절한다', async () => {
  for (const headers of [{ 'Sec-Fetch-Site': 'cross-site' }, { 'Sec-Fetch-Site': 'none' }, {}, { Referer: 'https://evil.test/' }]) {
    assert.equal((await ask('/api/weather?lat=37&lon=127', { headers })).status, 403);
  }
  // Sec-Fetch-Site 를 보내지 않는 옛 사파리
  assert.equal((await ask('/api/weather?lat=37&lon=127', { headers: { Referer: 'https://pack.test/' } })).status, 200);
  assert.equal(asked.length, 1);
});

test('정해 둔 것 말고는 묻지 않는다', async () => {
  for (const path of ['/api/kakao/../user/me', '/api/kakao/search/category.json', '/api/weather', '/api/weather?lat=a&lon=1', '/api/x']) {
    assert.equal((await ask(path)).status, 404, path);
  }
  assert.equal((await ask('/api/weather?lat=37&lon=127', { method: 'POST' })).status, 405);
  assert.equal(asked.length, 0);
});

test('열쇠를 아직 안 넣었거나 상대가 거절하면 이유를 숨기고 실패로 답하고, 실패는 간직하지 않는다', async () => {
  assert.equal((await ask('/api/weather?lat=37&lon=127', { keys: {} })).status, 503);
  answer = () => new Response('bad key weather-secret', { status: 401 });
  const response = await ask('/api/weather?lat=37&lon=127');
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /secret/);
  answer = () => Response.json({ list: [] });
  assert.equal((await ask('/api/weather?lat=37&lon=127')).status, 200);
});
