import fake from '../jest/fakeFirebase';
import { U, at, item, plan, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
const setPlans = (...plans) => fake.write(`${U}/plans`, Object.fromEntries(plans.map(p => [p.id, p])));
const names = () => app.texts().filter(s => s.startsWith('plan-'));

describe('첫 화면', () => {
  it('다음 캠핑의 날짜, 남은 날, 남은 짐이 맨 위에 나온다', async () => {
    app = await screens.open();
    expect(['plan-p1', '12월 31일', 'D-4', '2개 남음', '2개 중 0개 챙김', 'bag-1, tarp-1'].filter(s => !app.has(s))).toEqual([]);
  });

  it('남은 짐이 많으면 세 개까지만 이름을 적는다', async () => {
    setPlans(plan('p1', at(12, 31), at(12, 31), ['a', 'b', 'c', 'd', 'e'].map(id => item(id, 'g1', { isChecked: id === 'a' }))));
    fake.write(`${U}/gears/g1/quantity`, 5);
    app = await screens.open();
    expect(app.has('tent-1, tent-1, tent-1 외 1개')).toBe(true);
  });

  it('짐 싸기를 누르면 바로 챙길 수 있고, 돌아오면 남은 개수가 바뀌어 있다', async () => {
    app = await screens.open('짐 싸기', 'tarp-1');
    await app.back();
    expect(['캠핑', '1개 남음', '2개 중 1개 챙김'].map(app.has)).toEqual([true, true, true]);
  });

  it('가까운 날짜부터 그다음에, 다녀온 캠핑은 그 아래에 최근 순으로 나온다', async () => {
    setPlans(
      plan('far', at(3, 1, 2027), at(3, 2, 2027)), plan('old', at(3, 1), at(3, 2)),
      plan('near', at(12, 30), at(12, 31)), plan('recent', at(12, 1), at(12, 2), [item('i1', 'g1')]),
      plan('today', at(12, 26), at(12, 27)),
    );
    app = await screens.open();
    expect(names()).toEqual(['plan-today', 'plan-near', 'plan-far', 'plan-recent', 'plan-old']);
    expect(app.has('12월 30일 ~ 31일, 장비 아직 없음')).toBe(true);
    expect(app.has('12월 1일 ~ 2일, 1개 1.0kg')).toBe(true);
    await app.press('plan-recent');
    await app.back();
    expect(app.has('그다음')).toBe(true);
  });

  it('잡힌 캠핑이 없으면 만들기를 권하고, 처음 쓰는 사람에게는 기본 장비도 알려 준다', async () => {
    fake.write(`${U}/plans`, null);
    app = await screens.open();
    expect(['아직 잡힌 캠핑이 없습니다', '첫 캠핑 만들기', '기본 장비를 넣어 두었습니다'].map(app.has)).toEqual([true, true, true]);
    await app.press('장비 보기');
    expect(app.has('tent-1')).toBe(true);
  });

  it('다녀온 캠핑만 있으면 첫 캠핑이라고 하지 않는다', async () => {
    setPlans(plan('old', at(3, 1), at(3, 2)));
    app = await screens.open();
    expect(['새 캠핑 만들기', '첫 캠핑 만들기', '기본 장비를 넣어 두었습니다'].map(app.has)).toEqual([true, false, false]);
  });

  it('다음 캠핑의 날씨를 보여 주고, 언어를 바꾸면 다시 받아 온다', async () => {
    fake.write(`${U}/plans/p1/location`, { name: 'Seoul', latitude: 37.1, longitude: 127 });
    global.fetch = jest.fn(async url => {
      const description = url.includes('lang=kr') ? '맑음' : 'clear sky';
      const list = [6, 12, 18].map(hour => ({
        dt: new Date(2026, 11, 31, hour).getTime() / 1000,
        main: { temp: hour - 20, humidity: 50 },
        weather: [{ description, icon: '01d' }],
      }));
      return { ok: true, json: async () => ({ list }) };
    });
    app = await screens.open();
    expect(app.has('최저 -14°, 최고 -2°, 맑음')).toBe(true);
    await app.press('icon:account-outline');
    await app.press('English');
    await app.back();
    expect(app.has('Low -14°, high -2°, clear sky')).toBe(true);
  });

  it('날씨를 받는 동안에도 자리를 잡아 두어 짐 싸기 단추가 움직이지 않는다', async () => {
    fake.write(`${U}/plans/p1/location`, { name: 'Seoul', latitude: 37.2, longitude: 127 });
    global.fetch = jest.fn(() => new Promise(() => {}));
    app = await screens.open();
    expect(app.has('날씨 정보 로딩 중...')).toBe(true);
  });
});

describe('아래 탭과 오른쪽 단추', () => {
  it('캠핑 탭에서는 새 캠핑, 장비 탭에서는 장비 더하기가 된다', async () => {
    app = await screens.open();
    expect(['새 캠핑', '장비 더하기'].map(app.has)).toEqual([true, false]);
    await app.press('장비');
    expect(['새 캠핑', '장비 더하기'].map(app.has)).toEqual([false, true]);
    await app.press('장비 더하기');
    expect(app.has('장비 저장')).toBe(true);
    await app.back();
    expect(app.has('tent-1')).toBe(true);
    await app.back();
    expect(app.has('plan-p1')).toBe(true);
  });

  it('로그아웃했다가 다시 들어오면 첫 화면이 나온다', async () => {
    app = await screens.open('icon:account-outline', '로그아웃');
    await app.press('로그아웃', -1);
    fake.signIn('u1');
    await app.wait(50);
    expect(app.has('plan-p1')).toBe(true);
  });
});

it('어두운 화면에서는 묻는 창도 어두운 색이다', async () => {
  app = await screens.open('icon:account-outline', '다크');
  await app.back();
  await app.back();
  expect(app.colorOf('앱 종료')).toBe('#F3F4F6');
});
