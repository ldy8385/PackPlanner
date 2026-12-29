import AsyncStorage from '@react-native-async-storage/async-storage';
import fake from '../jest/fakeFirebase';
import { at, item, plan, seedApp, U } from '../jest/seededApp';

// 첫 화면을 그릴 때마다 시작하기 목록이 있었는지 적는다
const mockGuideShown = [];
jest.mock('../src/screens/CampScreen', () => {
  const { createElement } = require('react');
  const CampScreen = jest.requireActual('../src/screens/CampScreen').default;
  return {
    __esModule: true,
    default: props => {
      mockGuideShown.push(!!props.guide);
      return createElement(CampScreen, props);
    },
  };
});

const EMPTY = '아직 잡힌 캠핑이 없습니다';
const TENT = { id: 'g1', name: 'tent-1', category: 'TENT', weight: 1000, tags: [] };
const screens = seedApp();
let app;

beforeEach(async () => {
  await AsyncStorage.clear();
  fake.write(U, null);
  fake.write('defaults/gears', [{ id: '1', name: 'gas-1', category: 'COOKING', weight: 211, tags: [] }]);
});

it('가입하면 빈 화면 대신 시작하기 목록이 나오고, 넣어 준 장비는 내 장비로 치지 않는다', async () => {
  app = await screens.open();
  expect([app.has('시작하기'), app.has('4개 중 0개'), app.has(EMPTY), app.has('기본 장비를 넣어 두었습니다')])
    .toEqual([true, true, false, false]);
  await app.press('내 장비 더하기');
  expect(app.has('장비 더하기')).toBe(true);
});

it('기기에 저장한 것을 늦게 읽어도 예전 빈 화면이 먼저 비치지 않는다', async () => {
  mockGuideShown.length = 0;
  app = await screens.open();
  expect(new Set(mockGuideShown)).toEqual(new Set([true]));
});

it('캠핑을 만들기 전에는 장비 고르기와 체크하기를 누를 수 없다', async () => {
  app = await screens.open();
  const canPress = () => ['첫 캠핑 만들기', '가져갈 장비 고르기', '챙긴 장비 체크하기'].map(app.canPress);
  expect(canPress()).toEqual([true, false, false]);
  await app.press('첫 캠핑 만들기');
  expect(app.has('새 캠핑')).toBe(true);
  await app.close();
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31)));
  app = await screens.open();
  // 한 일은 다시 누르지 않는다
  expect(canPress()).toEqual([false, true, false]);
});

it('하나씩 하면 체크되고, 앱을 다시 켜도 이어지며, 다 하면 사라진다', async () => {
  app = await screens.open();
  await app.close();
  fake.write(`${U}/gears/g1`, TENT);
  app = await screens.open();
  expect(app.has('4개 중 1개')).toBe(true);
  await app.close();
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31)));
  app = await screens.open();
  expect([app.has('plan-p1'), app.has('4개 중 2개')]).toEqual([true, true]);

  await app.press('가져갈 장비 고르기');
  await app.press('tent-1');
  await app.press('저장');
  expect(app.has('4개 중 3개')).toBe(true);
  await app.press('챙긴 장비 체크하기');
  await app.press('tent-1');
  await app.back();
  expect([app.has('plan-p1'), app.has('시작하기')]).toEqual([true, false]);

  await app.press('장비 보기');
  await app.press('tent-1');
  await app.close();
  app = await screens.open();
  expect(app.has('시작하기')).toBe(false);
});

it('그만 보기를 누르면 원래의 빈 화면이 나오고, 다시 켜도 나오지 않는다', async () => {
  app = await screens.open();
  await app.press('그만 보기');
  expect([app.has('시작하기'), app.has(EMPTY)]).toEqual([false, true]);
  await app.close();
  app = await screens.open();
  expect([app.has('시작하기'), app.has(EMPTY)]).toEqual([false, true]);
});

it('캠핑이 있던 사람에게는 나오지 않고, 캠핑을 지워도 나오지 않는다', async () => {
  fake.write(`${U}/gears/g1`, TENT);
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [item('i1', 'g1')]));
  app = await screens.open();
  expect(app.has('시작하기')).toBe(false);
  await app.press('plan-p1');
  await app.menu('캠핑 지우기');
  await app.press('지우기', -1);
  expect([app.has('시작하기'), app.has(EMPTY)]).toEqual([false, true]);
});

it('기기를 함께 쓰는 다른 사람에게는 따로 나온다', async () => {
  app = await screens.open();
  await app.press('그만 보기');
  await app.close();
  fake.signIn('u2');
  app = await screens.open();
  expect(app.has('시작하기')).toBe(true);
});
