import fake from '../jest/fakeFirebase';
import { U, at, plan, item, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
const openTemplate = async () => { app = await screens.openTemplate(); };
const openPlan = async () => { app = await screens.openPlan(); };

describe('짐 담기', () => {
  const openPacking = async () => {
    await openPlan();
    await app.press('장비 고르기');
  };
  // 저장된 계획을 '장비' 또는 '장비<가방' 으로 줄인다
  const saved = () => {
    const items = Object.values(fake.read(`${U}/plans/p1/items`));
    const gearOf = id => items.find(i => i.id === id)?.gearId;
    return items.map(i => (i.parentId ? `${i.gearId}<${gearOf(i.parentId)}` : i.gearId)).sort();
  };

  it('줄을 누르면 담기고 다시 누르면 빠지며, 가방 안 장비까지 센다', async () => {
    await openPacking();
    expect(app.has('담은 장비 2개 · 2.3kg')).toBe(true);
    expect(app.has('타프 · 830g · bag-1에 들어 있음')).toBe(true);
    await app.press('tent-1');
    expect(app.has('담은 장비 3개 · 3.3kg')).toBe(true);
    await app.press('tent-1');
    expect(app.has('담은 장비 2개 · 2.3kg')).toBe(true);
  });

  it('전부 빼고 저장하면 계획이 빈다', async () => {
    await openPacking();
    await app.press('tarp-1');
    await app.press('bag-1');
    await app.press('저장');
    expect(app.has('아직 장비가 없습니다.')).toBe(true);
    expect(saved()).toEqual([]);
  });

  it('여러 개 가진 장비는 가진 만큼만 담긴다', async () => {
    await openPacking();
    await app.press('tent-1');
    for (const n of [2, 3, 3]) {
      await app.press('icon:plus');
      expect(app.has(`${n}/3`)).toBe(true);
    }
    await app.press('icon:minus');
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g1', 'g2<g3', 'g3']);
  });

  it('이름과 태그로 찾고, 가진 장비가 있는 분류만 칩으로 나온다', async () => {
    fake.write(`${U}/gears/g2/tags`, ['겨울']);
    await openPacking();
    expect(['텐트/쉘터', '타프', '배낭/가방', '침낭'].map(app.has)).toEqual([true, true, true, false]);
    await app.type('장비 이름이나 태그로 찾기', '#겨울');
    expect(['tent-1', 'tarp-1', 'bag-1'].map(app.has)).toEqual([false, true, false]);
    await app.type('장비 이름이나 태그로 찾기', 'TENT');
    expect(['tent-1', 'tarp-1', 'bag-1'].map(app.has)).toEqual([true, false, false]);
    await app.type('장비 이름이나 태그로 찾기', '없는 것');
    expect(app.has('찾는 장비가 없습니다.')).toBe(true);
  });

  it('담은 것에서 접어 둔 가방은 장비를 빼도 접힌 채로 있다', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
      item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }), item('i1', 'g1'),
    ]));
    await openPacking();
    await app.press('담은 것 3');
    expect(app.has('1.5kg · 장비 1개 들어 있음')).toBe(true);
    await app.press('icon:chevron-up');
    expect(app.has('tarp-1')).toBe(false);
    await app.press('tent-1');
    expect(app.has('담은 것 2')).toBe(true);
    expect(app.has('tarp-1')).toBe(false);
  });

  it('가방에 넣을 장비를 한꺼번에 고르고, 고르는 동안 순서가 바뀌지 않는다', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
      item('i1', 'g1'), item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }),
    ]));
    await openPacking();
    await app.press('담은 것 3');
    await app.press('장비 넣기');
    expect(app.has('bag-1에 넣을 장비')).toBe(true);
    const order = () => app.texts().filter(s => ['tent-1', 'tarp-1'].includes(s)).slice(-2);
    expect(order()).toEqual(['tent-1', 'tarp-1']);
    await app.press('tent-1', -1);
    expect(order()).toEqual(['tent-1', 'tarp-1']);
    await app.press('tarp-1', -1);
    await app.press('완료');
    await app.press('저장');
    expect(saved()).toEqual(['g1<g3', 'g2', 'g3']);
  });

  it('가방을 빼면 안에 있던 장비는 남는다', async () => {
    await openPacking();
    await app.press('bag-1');
    await app.press('저장');
    expect(saved()).toEqual(['g2']);
  });

  it('템플릿을 불러오면 없는 장비만 담고, 이미 담은 가방에 이어서 넣는다', async () => {
    fake.write(`${U}/templates/t1`, {
      id: 't1', name: 'tpl-1', gearIds: ['g3', 'g1', 'g1', 'g2'], createdAt: at(1, 1), updatedAt: at(1, 1),
      items: [
        { ...item('a', 'g3'), children: [item('b', 'g1'), item('c', 'g1')] },
        item('d', 'g2'),
      ],
    });
    await openPacking();
    await app.press('템플릿');
    await app.press('tpl-1');
    expect(app.has('담은 장비 4개 · 4.3kg')).toBe(true);
    await app.press('저장');
    expect(saved()).toEqual(['g1<g3', 'g1<g3', 'g2<g3', 'g3']);
  });

  it('담은 구조가 없는 옛 템플릿을 열어도 같은 장비 여러 개가 그대로 있다', async () => {
    await openTemplate();
    await app.press('장비 선택', -1);
    expect(app.has('담은 장비 3개 · 2.8kg')).toBe(true);
  });

  it('담은 구조가 없는 옛 템플릿도 가진 만큼만 담는다', async () => {
    await openPacking();
    await app.press('템플릿');
    await app.press('tpl-1');
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g1', 'g2<g3', 'g3']);
  });
});
