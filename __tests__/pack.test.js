import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
// 가방 안에 파우치, 파우치 안에 타프가 들어 있고 텐트는 따로 챙긴다
const openPack = async (checked = []) => {
  fake.write(`${U}/gears/g4`, { id: 'g4', name: 'pouch-1', category: 'POUCH', weight: 100, tags: [], container: true });
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
    item('i3', 'g3'), item('i4', 'g4', { parentId: 'i3' }), item('i2', 'g2', { parentId: 'i4' }), item('i1', 'g1'),
  ].map(i => ({ ...i, isChecked: checked.includes(i.id) }))));
  app = await screens.openPack();
};
const isChecked = gearId =>
  Object.values(fake.read(`${U}/plans/p1/items`)).find(i => i.gearId === gearId).isChecked;
const GEARS = ['bag-1', 'pouch-1', 'tarp-1', 'tent-1'];
const order = () => app.texts().filter(s => GEARS.includes(s) || s.startsWith('챙긴 장비'));

describe('짐 싸기', () => {
  it('남은 개수와 총 무게를 보여 주고, 누르면 챙긴 장비로 내려가 저장된다', async () => {
    await openPack();
    expect(['4개 남음', '모두 3.4kg'].map(app.has)).toEqual([true, true]);
    expect(order()).toEqual(GEARS);
    await app.press('tarp-1');
    expect(app.has('3개 남음')).toBe(true);
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tent-1', '챙긴 장비 1개', 'tarp-1']);
    expect(app.has('pouch-1 안')).toBe(true);
    expect(isChecked('g2')).toBe(true);
    expect(isChecked('g3')).toBe(false);
  });

  it('챙긴 장비를 다시 누르면 제자리로 돌아온다', async () => {
    await openPack(['i2', 'i1']);
    expect(app.has('따로')).toBe(true);
    await app.press('tarp-1');
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '챙긴 장비 1개', 'tent-1']);
    expect(isChecked('g2')).toBe(false);
  });

  it('가방을 먼저 챙겨도 안에 넣을 장비는 어디에 넣는지와 함께 남는다', async () => {
    await openPack(['i3', 'i4']);
    expect(order().slice(0, 2)).toEqual(['tarp-1', 'tent-1']);
    expect(app.has('pouch-1 안')).toBe(true);
  });

  it('챙긴 장비를 접을 수 있다', async () => {
    await openPack(['i1']);
    await app.press('챙긴 장비 1개');
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '챙긴 장비 1개']);
  });

  it('다 챙기면 알려 준다', async () => {
    await openPack(['i3', 'i4', 'i1']);
    await app.press('tarp-1');
    expect(app.has('다 챙겼습니다')).toBe(true);
  });

  it('장비 더하기로 담으면 목록에 바로 나오고, 챙긴 표시는 남는다', async () => {
    fake.write(`${U}/gears/g5`, { id: 'g5', name: 'lamp-1', category: 'LIGHTING', weight: 200, tags: [] });
    await openPack(['i1']);
    await app.press('장비 더하기');
    await app.press('lamp-1');
    await app.press('다음');
    await app.press('저장');
    expect(app.has('4개 남음')).toBe(true);
    expect(app.has('lamp-1')).toBe(true);
    expect(isChecked('g1')).toBe(true);
  });

  it('뒤로 가면 보던 캠핑으로 돌아온다', async () => {
    await openPack();
    await app.press('tent-1');
    await app.back();
    expect(app.has('다 챙겼습니다') || app.has('챙긴 장비 1개')).toBe(false);
    expect(app.has('3개 남음')).toBe(true);
  });
});
