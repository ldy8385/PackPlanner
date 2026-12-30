import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EMAIL, legal } from '../src/legal.js';
import { pages } from '../pages/content.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('빈 값이 섞인 글이 없다', () => {
  for (const { path, title, description, body } of pages) {
    assert.ok(title && description, path);
    assert.doesNotMatch(body, /undefined|NaN|null|\[object/, path);
  }
});

test('문의 주소가 앱과 같다', () => {
  assert.ok(read('../../src/config/server.ts').includes(`'${EMAIL}'`));
});

test('약관과 처리방침은 앱에 있는 이름만 바꾼다', () => {
  for (const [language, texts] of Object.entries(legal)) {
    const app = read(`../../src/i18n/${language}.ts`);
    for (const key of Object.keys(texts)) {assert.ok(app.includes(`${key}:`), `${language} ${key}`);}
  }
});
