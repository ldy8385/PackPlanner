import fake from '../jest/fakeFirebase';
import { U, at, plan, seedApp, item } from '../jest/seededApp';

const screens = seedApp();
let app;
const openPlan = async () => { app = await screens.openPlan(); };

describe('계획 상세', () => {
  it('짐 현황이 날씨와 사진보다 위에 있고 남은 개수와 총 무게가 함께 나온다', async () => {
    await openPlan();
    const order = ['2개 남음', '2개, 2.3kg', '위치 정보가 없어 날씨를 확인할 수 없습니다.', '메모', '사진'].map(s => app.texts().indexOf(s));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('장비가 없으면 장비 보기 대신 장비 고르기만 나온다', async () => {
    fake.write(`${U}/plans/p1/items`, []);
    await openPlan();
    expect(['아직 장비가 없습니다.', '장비 고르기', '장비 보기'].map(app.has)).toEqual([true, true, false]);
  });
});

describe('영어로 바꾸면 날짜도 영어로 나온다', () => {
  const KOREAN_DATE = /\d+(월|일)/;
  const useLanguage = async name => {
    await app.press('icon:account-outline');
    await app.press(name);
    await app.back();
  };

  it('첫 화면, 캠핑 상세, 공유 이미지', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), new Date(2027, 0, 2, 12).toISOString(), [item('a', 'g1')]));
    app = await screens.open();
    expect(app.has('12월 31일 ~ 1월 2일')).toBe(true);
    await useLanguage('English');
    expect(app.has('Dec 31 – Jan 2')).toBe(true);
    await app.press('plan-p1');
    expect(app.has('Thu, Dec 31 – Sat, Jan 2')).toBe(true);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
    await app.menu('Share as image');
    const drawn = await app.drawn();
    expect(drawn).toContain('Dec 31 – Jan 2');
    expect([...app.texts(), ...drawn].filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });

  it('계획 작성의 날짜 칸', async () => {
    app = await screens.open();
    await useLanguage('English');
    await app.press('plan-p1');
    await app.menu('Edit trip');
    expect(app.has('Thu, Dec 31')).toBe(true);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });
});
