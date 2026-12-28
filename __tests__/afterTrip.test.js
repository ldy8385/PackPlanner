import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const ASK = 'plan-a 잘 다녀오셨나요?';
const QUESTION = '안 쓴 장비가 있었나요?';
const ITEMS = [item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }), item('i1', 'g1'), item('i0', 'g1')];
const saveTrip = extra =>
  fake.write(`${U}/plans`, { a: { ...plan('a', at(12, 20), at(12, 21), ITEMS), ...extra } });
const saved = () => fake.read(`${U}/plans/a`);

describe('다녀온 뒤', () => {
  it('안 쓴 장비와 아쉬웠던 것을 적으면 저장되고, 상세에서 볼 수 있다', async () => {
    saveTrip();
    app = await screens.open();
    expect(app.has(ASK)).toBe(true);
    await app.press('정리하기');
    expect(app.has(QUESTION)).toBe(true);
    // 같은 장비를 여러 개 가져갔어도 한 번만 묻는다
    expect(app.texts().filter(s => s === 'tent-1')).toHaveLength(1);
    await app.press('tent-1');
    await app.press('tarp-1');
    await app.press('tarp-1');
    await app.type('예: 핫팩', '핫팩');
    await app.press('icon:plus');
    await app.type('예: 핫팩', '장갑');
    await app.press('저장');
    expect(saved()).toMatchObject({ unusedGearIds: ['g1'], missed: ['핫팩', '장갑'], isReviewed: true });
    expect(app.has(ASK)).toBe(false);
    await app.press('plan-a');
    expect(['안 쓴 장비: tent-1', '아쉬웠던 것: 핫팩, 장갑'].filter(s => !app.has(s))).toEqual([]);
  });

  it('건너뛰면 다시 묻지 않고, 닫기만 하면 다음에 또 묻는다', async () => {
    saveTrip();
    app = await screens.open('정리하기');
    await app.press('icon:close');
    expect(app.has(ASK)).toBe(true);
    await app.press('정리하기');
    await app.press('건너뛰기');
    expect(app.has(ASK)).toBe(false);
    expect(saved().isReviewed).toBe(true);
    expect(saved().unusedGearIds).toBeUndefined();
  });

  it('적다가 뒤로 가면 묻는다', async () => {
    saveTrip();
    app = await screens.open('정리하기', 'tent-1');
    await app.back();
    expect(app.has('저장하지 않고 나갈까요?')).toBe(true);
    await app.press('나가기');
    expect(saved().isReviewed).toBeUndefined();
  });

  it.each([
    ['다녀온 지 두 주가 지났으면', { startDate: at(12, 11), endDate: at(12, 12) }],
    ['가져간 장비가 없으면', { items: [] }],
  ])('%s 첫 화면에서 묻지 않는다', async (_, extra) => {
    saveTrip(extra);
    app = await screens.open();
    expect(app.has('plan-a')).toBe(true);
    expect(app.has(ASK)).toBe(false);
  });

  it('적어 둔 기록을 고칠 수 있고, 지운 것은 빠진다', async () => {
    saveTrip({ unusedGearIds: ['g1', 'g2'], missed: ['핫팩'], isReviewed: true });
    app = await screens.open('plan-a', '기록 고치기');
    expect(app.has('건너뛰기')).toBe(false);
    await app.press('tent-1');
    await app.press('핫팩');
    await app.press('저장');
    expect(saved().unusedGearIds).toEqual(['g2']);
    expect(saved().missed).toBeUndefined();
    expect(['안 쓴 장비: tarp-1', '아쉬웠던 것: 핫팩'].map(app.has)).toEqual([true, false]);
  });
});

describe('다녀온 캠핑 상세', () => {
  it('남은 짐과 날씨 대신 장비 기록과 이대로 다시가 나온다', async () => {
    saveTrip();
    app = await screens.open('plan-a');
    expect(['장비 4개', '안 쓴 장비 표시하기', '이대로 다시'].filter(s => !app.has(s))).toEqual([]);
    expect(app.texts().filter(s => s.includes('남음'))).toEqual([]);
    expect(app.texts().filter(s => s.includes('날씨'))).toEqual([]);
    await app.press('이대로 다시');
    expect(['새 캠핑', '지난 캠핑, 4개 4.3kg'].filter(s => !app.has(s))).toEqual([]);
    await app.back();
    await app.menu('장비 고르기');
    expect(app.has('고른 장비 4개 · 4.3kg')).toBe(true);
  });

  it('가져간 장비를 볼 수 있지만 챙긴 기록은 바꿀 수 없다', async () => {
    saveTrip({ items: ITEMS.map(i => ({ ...i, isChecked: i.id === 'i3' })) });
    app = await screens.open('plan-a', '장비 보기');
    expect(['장비 4개', '4개 중 1개 챙김 · 4.3kg', 'tarp-1', '가방 밖'].filter(s => !app.has(s))).toEqual([]);
    expect(['bag-1', 'tarp-1', 'tent-1'].map(app.canPress)).toEqual([false, false, false]);
    expect(['남은 것 3', '장비 고르기'].filter(app.has)).toEqual([]);
  });
});
