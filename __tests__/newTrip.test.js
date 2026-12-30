import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const saveTrips = (...plans) => fake.write(`${U}/plans`, Object.fromEntries(plans.map(p => [p.id, p])));
const past = (id, month, extra) => ({
  ...plan(id, at(month, 1), at(month, 2), [
    item(`${id}-bag`, 'g3', { isChecked: true }),
    item(`${id}-tarp`, 'g2', { parentId: `${id}-bag`, isChecked: true }),
  ]),
  ...extra,
});
const pickDates = async () => {
  await app.press('날짜 고르기');
  await app.press('30');
  await app.press('31');
  await app.press('확인');
};
/** 처음부터 있던 캠핑을 빼고 새로 저장된 하나 */
const created = (...old) => {
  const [trip] = Object.values(fake.read(`${U}/plans`)).filter(p => !old.includes(p.id));
  const items = Object.values(trip.items || {});
  const gearOf = id => items.find(i => i.id === id)?.gearId;
  return {
    ...trip,
    packing: items.map(i => (i.parentId ? `${i.gearId}<${gearOf(i.parentId)}` : i.gearId)).sort(),
    checked: items.filter(i => i.isChecked).length,
  };
};

describe('새 캠핑', () => {
  it('가장 최근에 다녀온 캠핑의 짐으로 시작하고, 챙긴 표시는 비운다', async () => {
    saveTrips(past('old', 3), past('recent', 11));
    app = await screens.open('새 캠핑');
    expect(app.has('plan-recent')).toBe(true);
    expect(app.has('지난 캠핑, 2개 2.3kg')).toBe(true);
    await pickDates();
    expect(app.has('12월 30일 수요일 ~ 12월 31일 목요일')).toBe(true);
    await app.press('2개로 짐 목록 만들기');
    expect(created('old', 'recent')).toMatchObject({ name: '백패킹', packing: ['g2<g3', 'g3'], checked: 0 });
    // 만든 캠핑이 바로 열리고, 뒤로 가면 첫 화면이다
    expect(['백패킹', '2개 남음', '장비 고르기'].map(app.has)).toEqual([true, true, true]);
    await app.back();
    expect(app.has('D-3')).toBe(true);
  });

  it('고른 방식과 같은 캠핑을 먼저 권한다', async () => {
    saveTrips(past('car', 9, { type: 'AUTO_CAMPING' }), past('recent', 11));
    app = await screens.open('새 캠핑');
    expect(['plan-recent', 'plan-car'].map(app.has)).toEqual([true, false]);
    await app.press('오토캠핑');
    expect(['plan-recent', 'plan-car'].map(app.has)).toEqual([false, true]);
  });

  it('템플릿이나 빈 목록으로도 시작할 수 있다', async () => {
    saveTrips(past('recent', 11));
    app = await screens.open('새 캠핑');
    await app.press('tpl-1');
    expect(app.has('3개로 짐 목록 만들기')).toBe(true);
    await app.press('빈 목록');
    await pickDates();
    await app.press('빈 목록으로 만들기');
    expect(created('recent').packing).toEqual([]);
    expect(app.has('아직 장비가 없습니다.')).toBe(true);
  });

  it('첫 화면의 이대로 다시를 누르면 그 캠핑의 방식과 짐이 골라져 있다', async () => {
    saveTrips(past('car', 9, { type: 'AUTO_CAMPING' }), past('recent', 11));
    app = await screens.open();
    await app.press('이대로 다시', 1);
    expect(['plan-car', '이름은 오토캠핑'].map(app.has)).toEqual([true, true]);
  });

  it('짐이 없던 캠핑은 이대로 다시 할 것이 없다', async () => {
    saveTrips({ ...past('recent', 11), items: [] });
    app = await screens.open();
    expect(app.has('이대로 다시')).toBe(false);
  });

  it('날짜를 안 고르고 만들려고 하면 달력이 열린다', async () => {
    app = await screens.open('새 캠핑', '3개로 짐 목록 만들기');
    expect(app.has('12월')).toBe(true);
    expect(Object.keys(fake.read(`${U}/plans`))).toEqual(['p1']);
  });

  it('이름을 직접 바꾸면 장소나 방식을 바꿔도 그대로 남고, 지우면 지어 준 이름으로 돌아간다', async () => {
    app = await screens.open('새 캠핑', '바꾸기');
    await app.type('예: 주말 캠핑', '송년 캠핑');
    await app.press('오토캠핑');
    await pickDates();
    await app.press('3개로 짐 목록 만들기');
    const first = created('p1');
    expect(first.name).toBe('송년 캠핑');
    await app.back();
    jest.setSystemTime(Date.now() + 60000); // 번호가 만든 시각이라, 시계가 멈춰 있으면 앞의 캠핑을 덮어쓴다
    await app.press('새 캠핑');
    await app.press('바꾸기');
    await app.type('예: 주말 캠핑', '  ');
    await app.press('오토캠핑');
    await pickDates();
    await app.press('3개로 짐 목록 만들기');
    expect(created('p1', first.id).name).toBe('오토캠핑');
    expect(app.has('오토캠핑')).toBe(true);
  });

  it('아무것도 안 바꾸면 묻지 않고 닫힌다', async () => {
    app = await screens.open('새 캠핑');
    await app.back();
    expect(app.has('D-4')).toBe(true);
  });
});

it('장소를 고르면 이름에 붙고, 지우면 빠진다', async () => {
  global.fetch = jest.fn(async () => ({
    json: async () => ({ documents: [{ id: '1', place_name: '민둥산', address_name: '강원 정선군 남면 무릉리', x: '128.77', y: '37.27' }] }),
  }));
  app = await screens.open('새 캠핑', '장소 고르기');
  await app.type('장소 검색...', '민둥산');
  await app.wait(350);
  await app.press('민둥산');
  await app.press('선택');
  expect(['이름은 민둥산 백패킹', '강원 정선군 남면 무릉리'].map(app.has)).toEqual([true, true]);
  await app.press('icon:close-circle');
  expect(['이름은 백패킹', '장소 고르기'].map(app.has)).toEqual([true, true]);
});

describe('지난번 기록', () => {
  const start = async notes => {
    saveTrips(past('recent', 11, notes));
    app = await screens.open('새 캠핑');
    await pickDates();
  };

  it('안 쓴 장비는 빼고 시작하고, 표시를 끄면 도로 들어간다', async () => {
    await start({ unusedGearIds: ['g2'] });
    expect(app.has('1개로 짐 목록 만들기')).toBe(true);
    await app.press('지난번에 안 쓴 1개는 빼기');
    expect(app.has('2개로 짐 목록 만들기')).toBe(true);
    await app.press('지난번에 안 쓴 1개는 빼기');
    await app.press('1개로 짐 목록 만들기');
    expect(created('recent').packing).toEqual(['g3']);
  });

  it('안 쓴 가방을 빼도 안에 있던 장비는 남는다', async () => {
    await start({ unusedGearIds: ['g3'] });
    await app.press('1개로 짐 목록 만들기');
    expect(created('recent').packing).toEqual(['g2']);
  });

  it('아쉬웠던 것을 넣는다. 가진 장비면 그대로 쓰고, 없으면 장비에 새로 더한다', async () => {
    await start({ missed: ['핫팩', 'Tent-1', 'tarp-1'] });
    expect(app.has('아쉬웠던 핫팩, Tent-1도 넣기')).toBe(true);
    await app.press('4개로 짐 목록 만들기');
    const added = Object.values(fake.read(`${U}/gears`)).filter(g => !['g1', 'g2', 'g3'].includes(g.id));
    expect(added).toEqual([expect.objectContaining({ name: '핫팩', category: 'ETC', weight: 0 })]);
    expect(created('recent').packing).toEqual([added[0].id, 'g1', 'g2<g3', 'g3'].sort());
    expect(app.has('4개 남음')).toBe(true);
  });

  it('넣지 않기로 하면 장비도 새로 생기지 않는다', async () => {
    await start({ missed: ['핫팩'] });
    await app.press('아쉬웠던 핫팩도 넣기');
    await app.press('2개로 짐 목록 만들기');
    expect(Object.keys(fake.read(`${U}/gears`))).toHaveLength(3);
  });

  it('다른 목록을 고르면 묻지 않는다', async () => {
    await start({ unusedGearIds: ['g2'], missed: ['핫팩'] });
    await app.press('tpl-1');
    expect(app.texts().filter(s => s.includes('지난번에') || s.includes('아쉬웠던'))).toEqual([]);
  });
});
