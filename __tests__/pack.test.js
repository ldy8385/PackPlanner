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
const order = () => app.texts().filter(s => [...GEARS, '가방 밖'].includes(s));
const checks = () => app.texts().filter(s => /^icon:check(box-blank)?-circle-outline$/.test(s)).map(s => s === 'icon:check-circle-outline');

describe('장비 보기', () => {
  it('가방에 담은 대로 모두 보여 주고, 누르면 그 자리에서 챙긴 것으로 바뀌어 저장된다', async () => {
    await openPack();
    expect(['4개 남음', '4개 중 0개 챙김 · 3.4kg'].map(app.has)).toEqual([true, true]);
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '가방 밖', 'tent-1']);
    expect(checks()).toEqual([false, false, false, false]);
    await app.press('tarp-1');
    expect(['3개 남음', '4개 중 1개 챙김 · 3.4kg'].map(app.has)).toEqual([true, true]);
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '가방 밖', 'tent-1']);
    expect(checks()).toEqual([false, false, true, false]);
    expect(isChecked('g2')).toBe(true);
    expect(isChecked('g3')).toBe(false);
    await app.press('tarp-1');
    expect(app.has('4개 남음')).toBe(true);
    expect(isChecked('g2')).toBe(false);
  });

  it('가방이 없으면 한 목록으로 보여 준다', async () => {
    fake.write(`${U}/plans/p1/items`, [item('i2', 'g2'), item('i1', 'g1')]);
    app = await screens.openPack();
    expect(order()).toEqual(['tarp-1', 'tent-1']);
  });

  it('남은 것만 모아 볼 수 있고, 먼저 챙긴 가방에 넣을 장비는 어디에 넣는지 알려 준다', async () => {
    await openPack(['i3', 'i4']);
    expect(app.has('pouch-1 안')).toBe(false);
    await app.press('남은 것 2');
    expect(order()).toEqual(['tarp-1', '가방 밖', 'tent-1']);
    expect(app.has('pouch-1 안')).toBe(true);
    await app.press('tent-1');
    expect(order()).toEqual(['tarp-1']);
    await app.press('전체');
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '가방 밖', 'tent-1']);
  });

  it('남은 것을 마저 챙기면 다 챙겼다고 알리고 전체를 보여 준다', async () => {
    await openPack(['i3', 'i4', 'i1']);
    await app.press('남은 것 1');
    await app.press('tarp-1');
    expect(app.has('다 챙겼습니다')).toBe(true);
    expect(order()).toEqual(['bag-1', 'pouch-1', 'tarp-1', '가방 밖', 'tent-1']);
  });

  it('장비 고르기로 담으면 목록에 바로 나오고, 챙긴 표시는 남는다', async () => {
    fake.write(`${U}/gears/g5`, { id: 'g5', name: 'lamp-1', category: 'LIGHTING', weight: 200, tags: [] });
    await openPack(['i1']);
    await app.press('장비 고르기');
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
    expect(order()).toEqual([]);
    expect(app.has('3개 남음')).toBe(true);
  });
});
