/* eslint-env jest */
import { launch } from './appDriver';
import fake from './fakeFirebase';
import i18n from '../src/i18n';

export const U = 'users/u1';
export const at = (month, day, year = 2026) => new Date(year, month - 1, day, 12).toISOString();
export const plan = (id, start, end, items = []) => ({
  id, name: `plan-${id}`, startDate: start, endDate: end, createdAt: at(1, 1),
  destination: 'Seoul', type: 'BACKPACKING', isCompleted: false, items,
});
export const item = (id, gearId, extra) => ({ id, gearId, isChecked: false, quantity: 1, ...extra });

/**
 * 2026년 12월 27일 아침에, 장비 세 개(텐트 3개, 타프, 가방)와
 * 가방에 타프를 넣은 12월 31일 계획 하나, 템플릿 하나를 가진 사람의 앱.
 * 화면을 여는 함수를 돌려준다.
 */
export const useSeededApp = () => {
  let app;
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date(2026, 11, 27, 9),
      doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate',
        'clearImmediate', 'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    });
    fake.reset();
    fake.write(`${U}/gears/g1`, { id: 'g1', name: 'tent-1', category: 'TENT', weight: 1000, tags: [], quantity: 3 });
    fake.write(`${U}/gears/g2`, { id: 'g2', name: 'tarp-1', category: 'TARP', weight: 830, tags: [] });
    fake.write(`${U}/gears/g3`, { id: 'g3', name: 'bag-1', category: 'BAG', weight: 1500, tags: [], container: true });
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
      item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }),
    ]));
    fake.write(`${U}/templates/t1`, { id: 't1', name: 'tpl-1', gearIds: ['g1', 'g1', 'g2'], createdAt: at(1, 1), updatedAt: at(1, 1) });
    fake.signIn('u1');
    global.fetch = jest.fn(async () => { throw new Error('offline'); });
  });
  afterEach(async () => {
    await app?.close();
    app = undefined;
    await i18n.changeLanguage('ko');
    jest.useRealTimers();
  });

  const open = async (...labels) => {
    app = await launch();
    for (const label of labels) { await app.press(label); }
    return app;
  };
  return {
    open,
    openGears: async () => {
      await open();
      await app.press('장비', -1);
      return app;
    },
    openTemplate: async () => {
      await open();
      await app.press('장비', -1);
      await app.press('템플릿');
      await app.press('tpl-1');
      return app;
    },
    openPlan: () => open('계획', 'plan-p1'),
    openPack: () => open('계획', 'plan-p1', '짐 싸기'),
  };
};
