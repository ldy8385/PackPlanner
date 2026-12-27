/**
 * @format
 */
import {expect, it} from '@jest/globals';

import {launch} from '../jest/appDriver';
import fake from '../jest/fakeFirebase';

it('로그인 전에는 로그인 화면이 나온다', async () => {
  fake.reset();
  const app = await launch();
  expect(app.has('Google로 계속하기')).toBe(true);
  await app.close();
});
