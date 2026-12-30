import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.match(/<body>[\s\S]*?<script>([\s\S]*?)<\/script>/)?.[1] ?? '';
const PLAY = 'https://play.google.com/store/apps/details?id=com.packplanner';

const open = (userAgent, language = 'ko-KR') => {
  const went = [];
  const loaded = [];
  const root = { innerHTML: '' };
  vm.runInNewContext(code, {
    navigator: { userAgent, language },
    location: { replace: address => went.push(address) },
    document: { getElementById: () => root, createElement: () => ({}), body: { append: script => loaded.push(script.src) } },
  });
  return { went, loaded, text: root.innerHTML };
};

test('안드로이드에서 열면 앱을 불러오지 않고 플레이스토어로 보낸다', () => {
  const { went, loaded, text } = open('Mozilla/5.0 (Linux; Android 16; SM-S931N) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36');
  assert.deepEqual(went, [PLAY]);
  assert.deepEqual(loaded, []);
  // 스토어 앱이 따로 열리면 브라우저에는 이 화면이 남는다
  assert.ok(text.includes(`href="${PLAY}"`));
});

test('아이폰과 컴퓨터에서는 그대로 열린다', () => {
  for (const agent of [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 19_2 like Mac OS X) AppleWebKit/605.1.15 Version/19.2 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36',
  ]) {
    const { went, loaded, text } = open(agent);
    assert.deepEqual([went, loaded, text], [[], ['%JS%'], '']);
  }
});

test('소개와 가이드 글은 안드로이드에서도 넘기지 않는다', () => {
  assert.doesNotMatch(readFileSync(new URL('../pages/layout.mjs', import.meta.url), 'utf8'), /Android/);
});
