import fake from '../jest/fakeFirebase';
import { U, at, item, plan, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
// 오늘은 12월 27일. 가방 안에 타프가 들어 있고 텐트는 따로 챙긴다
const saveTrip = (start, end, checked = ['g1', 'g2', 'g3']) =>
  fake.write(`${U}/plans/p1`, plan('p1', at(12, start), at(12, end), [
    item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }), item('i1', 'g1'),
  ].map(i => ({ ...i, isChecked: checked.includes(i.gearId) }))));
const saved = gearId => Object.values(fake.read(`${U}/plans/p1/items`)).find(i => i.gearId === gearId);

describe('지금 할 일', () => {
  it.each([
    ['떠나기 전날에는 짐을 다 쌌어도', 28, 29, undefined, '짐 싸기'],
    ['첫날 짐을 막 다 쌌으면', 27, 28, undefined, '짐 싸기'],
    ['가운데 날 덜 챙긴 짐이 있으면', 26, 28, ['g3'], '짐 싸기'],
    ['가운데 날 짐을 다 챙겨 두었으면', 26, 28, undefined, '철수 확인'],
    ['마지막 날이면 짐을 덜 챙겼어도', 26, 27, ['g3'], '철수 확인'],
    ['당일치기인데 덜 챙긴 짐이 있으면', 27, 27, ['g3'], '짐 싸기'],
    ['당일치기 짐을 다 쌌으면', 27, 27, undefined, '철수 확인'],
  ])('%s', async (_, start, end, checked, button) => {
    saveTrip(start, end, checked);
    app = await screens.open();
    expect(['짐 싸기', '철수 확인'].filter(app.has)).toEqual([button]);
    await app.press('plan-p1');
    expect(['짐 싸기', '철수 확인'].filter(app.has)).toEqual([button]);
  });

  it('캠핑 중에는 점 세 개 단추에서 다른 쪽으로도 갈 수 있다', async () => {
    saveTrip(27, 28);
    app = await screens.openPlan();
    await app.menu('철수 확인');
    expect(app.has('plan-p1 철수')).toBe(true);
    await app.back();
    await app.back();
    saveTrip(26, 27);
    await app.close();
    app = await screens.openPlan();
    await app.menu('짐 싸기');
    expect(app.has('챙긴 장비 3개')).toBe(true);
  });
});

describe('철수 확인', () => {
  it('가져온 장비만 확인하고, 챙기면 저장된다', async () => {
    saveTrip(26, 27, ['g2', 'g3']);
    app = await screens.open();
    expect(app.has('가져온 장비 2개')).toBe(true);
    await app.press('철수 확인');
    expect(['2개 안 챙김', '가져온 장비 2개', 'bag-1에 있던 장비'].filter(s => !app.has(s))).toEqual([]);
    expect(app.has('짐 쌀 때 챙겼다고 표시하지 않은 장비는 뺐습니다: tent-1')).toBe(true);
    await app.press('tarp-1');
    expect(['1개 안 챙김', '챙긴 장비 1개'].filter(s => !app.has(s))).toEqual([]);
    expect(saved('g2')).toMatchObject({ isReturned: true, isChecked: true });
    await app.back();
    expect(['1개 안 챙김', '2개 중 1개 챙김'].filter(s => !app.has(s))).toEqual([]);
  });

  it('짐 쌀 때 아무것도 표시하지 않았으면 목록에 있는 장비를 모두 확인한다', async () => {
    saveTrip(26, 27, []);
    app = await screens.open('철수 확인');
    expect(app.has('3개 안 챙김')).toBe(true);
    expect(app.texts().some(s => s.startsWith('짐 쌀 때'))).toBe(false);
  });

  it('덜 챙기고 끝내려고 하면 무엇이 남았는지 알려 준다', async () => {
    saveTrip(26, 27);
    app = await screens.open('철수 확인', 'tent-1', '철수 끝내기');
    expect(['아직 2개를 안 챙겼습니다', 'bag-1, tarp-1'].filter(s => !app.has(s))).toEqual([]);
    await app.press('더 찾아보기');
    expect(app.has('철수 끝내기')).toBe(true);
    expect(fake.read(`${U}/plans/p1/isPackedUp`)).toBeUndefined();
    await app.press('철수 끝내기');
    await app.press('그래도 끝내기');
    expect(fake.read(`${U}/plans/p1/isPackedUp`)).toBe(true);
  });

  it('다 챙기고 끝내면 바로 안 쓴 장비를 묻고, 그날부터 다녀온 캠핑이 된다', async () => {
    saveTrip(26, 27);
    app = await screens.open('철수 확인', 'tent-1', 'tarp-1', 'bag-1');
    expect(app.has('다 챙겼습니다')).toBe(true);
    await app.press('철수 끝내기');
    expect(app.has('안 쓴 장비가 있었나요?')).toBe(true);
    await app.press('건너뛰기');
    expect(['아직 잡힌 캠핑이 없습니다', '다녀온 캠핑', 'plan-p1'].filter(s => !app.has(s))).toEqual([]);
  });

  it('철수를 끝낸 뒤에도 그날은 다시 확인할 수 있고, 날짜를 미루면 다음 캠핑으로 돌아간다', async () => {
    saveTrip(26, 27);
    fake.write(`${U}/plans/p1/isPackedUp`, true);
    app = await screens.openPlan();
    expect(app.has('이대로 다시')).toBe(true);
    await app.menu('철수 확인');
    expect(app.has('3개 안 챙김')).toBe(true);
    await app.back();
    await app.menu('캠핑 고치기');
    await app.press('12월 26일 토요일 ~ 12월 27일 일요일');
    await app.press('30');
    await app.press('31');
    await app.press('확인');
    await app.press('저장');
    expect(fake.read(`${U}/plans/p1/isPackedUp`)).toBeUndefined();
    await app.back();
    expect(app.has('D-3')).toBe(true);
  });
});
