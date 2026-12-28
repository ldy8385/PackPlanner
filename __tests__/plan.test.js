import fake from '../jest/fakeFirebase';
import { U, at, plan, item, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
const openPlan = async () => { app = await screens.openPlan(); };

describe('계획 상세', () => {
  it('체크 목록이 날씨와 사진보다 위에 있고 준비 개수와 총 무게가 함께 나온다', async () => {
    await openPlan();
    const order = ['장비 목록', '0/2', '총 2.3kg', '날씨', '사진 (0/10)'].map(s => app.texts().indexOf(s));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    await app.press('tarp-1');
    expect(app.has('1/2')).toBe(true);
  });

  it('가방을 접으면 안의 장비가 숨고, 체크해도 접힌 채로 있다', async () => {
    fake.write(`${U}/gears/g4`, { id: 'g4', name: 'pouch-1', category: 'POUCH', weight: 100, tags: [], container: true });
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
      item('i3', 'g3'), item('i4', 'g4', { parentId: 'i3' }), item('i2', 'g2', { parentId: 'i4' }), item('i1', 'g1'),
    ]));
    await openPlan();
    // 공유용 숨은 화면에도 장비 이름이 있어 개수로 본다
    const shown = name => app.texts().filter(s => s === name).length;
    const before = shown('tarp-1');
    await app.press('icon:chevron-up');
    expect(shown('tarp-1')).toBe(before - 1);
    await app.press('tent-1');
    expect(shown('tarp-1')).toBe(before - 1);
    expect(app.has('1/4')).toBe(true);
  });
});

it('체크 목록은 장비 이름을 눌러도 체크된다', async () => {
  await openPlan();
  await app.press('tarp-1');
  const items = Object.values(fake.read(`${U}/plans/p1/items`));
  expect(items.find(i => i.gearId === 'g2').isChecked).toBe(true);
  expect(items.find(i => i.gearId === 'g3').isChecked).toBe(false);
});

it('계획은 가까운 날짜부터, 지난 계획은 그 아래 최근 순으로 나온다', async () => {
  fake.write(`${U}/plans`, {
    a: plan('far', at(12, 31).replace('2026', '2027'), at(12, 31).replace('2026', '2027')),
    b: plan('old', at(3, 1), at(3, 2)),
    c: plan('near', at(12, 30), at(12, 31)),
    d: plan('recent', at(12, 1), at(12, 2)),
    e: plan('today', at(12, 26), at(12, 27)),
  });
  app = await screens.open();
  await app.press('계획');
  const names = () => app.texts().filter(s => s.startsWith('plan-'));
  expect(names()).toEqual(['plan-today', 'plan-near', 'plan-far']);
  await app.press('지난 계획 보기');
  expect(names()).toEqual(['plan-today', 'plan-near', 'plan-far', 'plan-recent', 'plan-old']);
});

describe('영어로 바꾸면 날짜도 영어로 나온다', () => {
  const KOREAN_DATE = /\d+(월|일)/;
  const useLanguage = async name => {
    await app.press('마이');
    await app.press(name);
  };

  it('홈, 계획 목록, 계획 상세, 공유 이미지', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), new Date(2027, 0, 2, 12).toISOString()));
    app = await screens.open();
    expect(app.has('12월 31일 ~ 1월 2일')).toBe(true);
    await useLanguage('English');
    await app.press('Home');
    expect(app.has('Dec 31 – Jan 2')).toBe(true);
    await app.press('Plans');
    expect(app.has('Dec 31 – Jan 2')).toBe(true);
    await app.press('plan-p1');
    // 상세와, 같은 화면에 숨겨 둔 공유 이미지
    expect(app.texts().filter(s => s === 'Dec 31 – Jan 2')).toHaveLength(2);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });

  it('계획 작성의 날짜 칸', async () => {
    app = await screens.open();
    await useLanguage('English');
    await app.press('Plans');
    await app.press('plan-p1');
    await app.press('icon:pencil');
    expect(app.has('December 31, 2026')).toBe(true);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });
});
