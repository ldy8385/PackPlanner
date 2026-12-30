import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { BackHandler, startBackHandler } from '../src/backHandler.js';

const listeners = {};
let pushed;
let left;
globalThis.window = {
  addEventListener: (name, listener) => (listeners[name] = listener),
  history: { pushState: () => pushed++, back: () => left++ },
};
startBackHandler();

beforeEach(() => {
  pushed = 0;
  left = 0;
});

test('나중에 열린 화면이 먼저 처리하고, 처리하는 동안은 사이트를 떠나지 않는다', () => {
  const order = [];
  const home = BackHandler.addEventListener('hardwareBackPress', () => order.push('home') && false);
  const sheet = BackHandler.addEventListener('hardwareBackPress', () => order.push('sheet') && true);
  listeners.pointerup();
  listeners.pointerup();
  assert.equal(pushed, 1);

  listeners.popstate();
  assert.deepEqual(order, ['sheet']);
  assert.deepEqual([pushed, left], [2, 0]);

  sheet.remove();
  listeners.popstate();
  assert.deepEqual(order, ['sheet', 'home']);
  assert.equal(left, 1);
  home.remove();
});
