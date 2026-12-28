import fake from '../jest/fakeFirebase';
import { U, at, plan, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
const openPlan = async () => { app = await screens.openPlan(); };

describe('계획 상세', () => {
  it('짐 현황이 날씨와 사진보다 위에 있고 남은 개수와 총 무게가 함께 나온다', async () => {
    await openPlan();
    const order = ['2개 남음', '2개, 2.3kg', '위치 정보가 없어 날씨를 확인할 수 없습니다.', '메모', '사진'].map(s => app.texts().indexOf(s));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('장비가 없으면 짐 싸기 대신 장비 고르기만 나온다', async () => {
    fake.write(`${U}/plans/p1/items`, []);
    await openPlan();
    expect(['아직 장비가 없습니다.', '장비 고르기', '짐 싸기'].map(app.has)).toEqual([true, true, false]);
  });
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
    expect(['Thu, Dec 31 – Sat, Jan 2', 'Dec 31 – Jan 2'].map(app.has)).toEqual([true, true]);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });

  it('계획 작성의 날짜 칸', async () => {
    app = await screens.open();
    await useLanguage('English');
    await app.press('Plans');
    await app.press('plan-p1');
    await app.menu('Edit trip');
    expect(app.has('December 31, 2026')).toBe(true);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });
});
