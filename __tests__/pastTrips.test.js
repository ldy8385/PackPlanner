import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const saveTrips = (...plans) => fake.write(`${U}/plans`, Object.fromEntries(plans.map(p => [p.id, p])));
const past = (id, month, year) => plan(id, at(month, 1, year), at(month, 2, year), [item(`${id}-tarp`, 'g2', { isChecked: true })]);
const names = () => app.texts().filter(s => s.startsWith('plan-'));
const openAll = async () => {
  app = await screens.open('모두 보기');
};

describe('지난 캠핑과 템플릿', () => {
  it('첫 화면에는 최근 세 개만 나오고 모두 보기에 전부 나온다', async () => {
    saveTrips(past('a', 11), past('b', 10), past('c', 9), past('d', 8, 2025));
    app = await screens.open();
    expect(names()).toEqual(['plan-a', 'plan-b', 'plan-c']);
    await app.press('모두 보기');
    expect(names()).toEqual(['plan-a', 'plan-b', 'plan-c', 'plan-d']);
    expect(['11월, 1개 830g', '2025년 8월, 1개 830g', 'tpl-1', '3개 2.8kg'].filter(s => !app.has(s))).toEqual([]);
    await app.press('plan-d');
    expect(app.has('장비 1개')).toBe(true);
    await app.back();
    expect(app.has('plan-d')).toBe(true);
  });

  it('다녀온 캠핑이 없어도 템플릿이 있으면 첫 화면에서 갈 수 있다', async () => {
    app = await screens.open('지난 캠핑과 템플릿');
    expect(['아직 다녀온 캠핑이 없습니다.', 'tpl-1'].map(app.has)).toEqual([true, true]);
  });
});

describe('짐 목록 고르기', () => {
  it('새 캠핑에서 더 보기로 고르면, 적던 내용은 그대로이고 고른 목록이 선택된다', async () => {
    saveTrips(past('a', 11), past('b', 10));
    app = await screens.open('새 캠핑', '바꾸기');
    await app.type('예: 주말 캠핑', '송년 캠핑');
    await app.press('지난 캠핑과 템플릿 더 보기');
    await app.press('plan-b');
    expect(['새 캠핑', 'plan-b', 'plan-a'].map(app.has)).toEqual([true, true, false]);
    await app.back();
    await app.press('계속하기');
    expect(app.has('1개로 짐 목록 만들기')).toBe(true);
  });

  it('짐이 없는 그다음 캠핑에 목록을 가져오면 그 캠핑이 열린다', async () => {
    saveTrips(past('a', 11), plan('p1', at(12, 31), at(12, 31), [item('i', 'g1')]), plan('p2', at(3, 1, 2027), at(3, 2, 2027)));
    app = await screens.open('목록 가져오기', 'plan-a');
    expect(['plan-p2', '1개 남음'].map(app.has)).toEqual([true, true]);
    const [saved] = Object.values(fake.read(`${U}/plans/p2/items`));
    expect([saved.gearId, saved.isChecked]).toEqual(['g2', false]);
    await app.back();
    expect(app.has('목록 가져오기')).toBe(false);
  });

  it('지난번 기록이 있는 목록을 가져올 때는 그대로 가져올지 묻는다', async () => {
    const noted = { ...past('a', 11), unusedGearIds: ['g2'], missed: ['핫팩'] };
    const bring = async answer => {
      saveTrips(noted, plan('p1', at(12, 31), at(12, 31)));
      app = await screens.open('목록 가져오기', 'plan-a');
      expect(app.has('안 쓴 장비 1개를 뺍니다.\n아쉬웠던 것을 넣습니다: 핫팩')).toBe(true);
      await app.press(answer);
      const gears = fake.read(`${U}/gears`);
      return Object.values(fake.read(`${U}/plans/p1/items`)).map(i => gears[i.gearId].name);
    };
    expect(await bring('기록대로 바꾸기')).toEqual(['핫팩']);
    await app.close();
    expect(await bring('그대로 가져오기')).toEqual(['tarp-1']);
    await app.close();
    // 고르지 않고 창을 닫으면 아무것도 가져오지 않는다
    saveTrips(noted, plan('p1', at(12, 31), at(12, 31)));
    app = await screens.open('목록 가져오기', 'plan-a');
    await app.dismiss();
    expect(app.has('그대로 가져오기')).toBe(false);
    expect(app.has('지난 캠핑과 템플릿')).toBe(true);
    expect(fake.read(`${U}/plans/p1/items`) || []).toEqual([]);
  });

  it('짐이 없는 캠핑 상세에서도 가져올 수 있고, 가져올 것이 없으면 단추가 안 나온다', async () => {
    fake.write(`${U}/plans/p1/items`, []);
    app = await screens.open('plan-p1', '목록 가져오기', 'tpl-1');
    expect(app.has('3개 남음')).toBe(true);
    await app.close();
    fake.write(`${U}/plans/p1/items`, []);
    fake.write(`${U}/templates`, null);
    app = await screens.open('plan-p1');
    expect(['장비 고르기', '목록 가져오기'].map(app.has)).toEqual([true, false]);
  });
});

describe('템플릿 고치기', () => {
  const openTemplates = async () => { app = await screens.open('지난 캠핑과 템플릿'); };
  const saved = () => fake.read(`${U}/templates/t1`);

  it('누르거나 메뉴에서 장비를 고치면 저장되고 목록으로 돌아온다', async () => {
    await openTemplates();
    await app.press('tpl-1');
    await app.press('bag-1');
    await app.press('다음');
    await app.press('저장');
    expect(app.has('4개 4.3kg')).toBe(true);
    expect([...saved().gearIds].sort()).toEqual(['g1', 'g1', 'g2', 'g3']);
    await app.menu('장비 고치기');
    expect(app.has('고른 장비 4개 · 4.3kg')).toBe(true);
    await app.back();
    expect(app.has('tpl-1')).toBe(true);
  });

  it('이름을 바꾼다', async () => {
    await openTemplates();
    await app.menu('이름 바꾸기');
    await app.type('예: 백패킹 필수품', '겨울 백패킹');
    await app.press('저장');
    expect(app.has('겨울 백패킹')).toBe(true);
    expect(saved().name).toBe('겨울 백패킹');
    expect(saved().gearIds).toHaveLength(3);
  });

  it('묻고 나서 지우며, 앱을 다시 켜도 돌아오지 않는다', async () => {
    await openTemplates();
    await app.menu('지우기');
    expect(saved()).toBeTruthy();
    await app.press('지우기', -1);
    expect(app.has('tpl-1')).toBe(false);
    await app.close();
    app = await launch();
    expect(app.has('지난 캠핑과 템플릿')).toBe(false);
  });

  it('새로 만든다', async () => {
    await openTemplates();
    await app.press('새 템플릿 만들기');
    await app.type('예: 백패킹 필수품', '여름');
    await app.press('장비 고르기', -1);
    await app.press('tarp-1');
    await app.press('저장');
    await app.press('저장');
    expect(['여름', 'tpl-1', '1개 830g'].map(app.has)).toEqual([true, true, true]);
  });
});
