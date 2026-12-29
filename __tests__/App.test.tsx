/**
 * @format
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {expect, it} from '@jest/globals';

import {launch} from '../jest/appDriver';
import fake from '../jest/fakeFirebase';

it('소개 카드를 본 기기에서는 로그인 전에 로그인 화면이 나온다', async () => {
  fake.reset();
  await AsyncStorage.setItem('packplanner_intro_seen', 'true');
  const app = await launch();
  expect([app.has('Google로 계속하기'), app.has('건너뛰기')]).toEqual([true, false]);
  await app.close();
});
