import fake from '../jest/fakeFirebase';
import { U, at, plan, item, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const openTemplate = async () => { app = await screens.openTemplate(); };
const openPlan = async () => { app = await screens.openPlan(); };

// 저장된 계획을 '장비' 또는 '장비<가방' 으로 줄인다
const saved = () => {
  const items = Object.values(fake.read(`${U}/plans/p1/items`));
  const gearOf = id => items.find(i => i.id === id)?.gearId;
  return items.map(i => (i.parentId ? `${i.gearId}<${gearOf(i.parentId)}` : i.gearId)).sort();
};

describe('장비 고르기', () => {
  const openPacking = async () => {
    await openPlan();
    await app.press('장비 고르기');
  };
  const save = async () => {
    if (app.has('다음')) { await app.press('다음'); }
    await app.press('저장');
  };

  it('줄을 누르면 골라지고 다시 누르면 빠지며, 가방 안 장비까지 센다', async () => {
    await openPacking();
    expect(app.has('고른 장비 2개 · 2.3kg')).toBe(true);
    await app.press('tent-1');
    expect(app.has('고른 장비 3개 · 3.3kg')).toBe(true);
    await app.press('tent-1');
    expect(app.has('고른 장비 2개 · 2.3kg')).toBe(true);
  });

  it('고른 것만 모아 보고, 거기서 누르면 빠진다', async () => {
    await openPacking();
    await app.press('고른 것 2');
    expect(['tent-1', 'tarp-1', 'bag-1'].map(app.has)).toEqual([false, true, true]);
    await app.press('tarp-1');
    expect(['고른 것 1', 'tarp-1', 'bag-1'].map(app.has)).toEqual([true, false, true]);
    await app.press('bag-1');
    expect(app.has('아직 고른 장비가 없습니다.\n전체 목록에서 장비를 눌러 고르세요.')).toBe(true);
  });

  it('가방을 골랐으면 다음, 하나도 안 골랐으면 바로 저장이 나온다', async () => {
    await openPacking();
    expect(['다음', '저장'].map(app.has)).toEqual([true, false]);
    await app.press('bag-1');
    expect(['다음', '저장'].map(app.has)).toEqual([false, true]);
  });

  it('배낭과 파우치는 수납 가능 여부가 꺼진 채 저장되어 있어도 가방으로 본다', async () => {
    fake.write(`${U}/gears/g3/container`, null);
    await openPacking();
    expect(['다음', '저장'].map(app.has)).toEqual([true, false]);
    await save();
    expect(saved()).toEqual(['g2<g3', 'g3']);
  });

  it('전부 빼고 저장하면 계획이 빈다', async () => {
    await openPacking();
    await app.press('tarp-1');
    await app.press('bag-1');
    await save();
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
    await save();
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

  it('가방을 빼면 안에 있던 장비는 남는다', async () => {
    await openPacking();
    await app.press('bag-1');
    await save();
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
    expect(app.has('고른 장비 4개 · 4.3kg')).toBe(true);
    await save();
    expect(saved()).toEqual(['g1<g3', 'g1<g3', 'g2<g3', 'g3']);
  });

  it('가방 구조가 없는 옛 템플릿을 열어도 같은 장비 여러 개가 그대로 있다', async () => {
    await openTemplate();
    expect(app.has('고른 장비 3개 · 2.8kg')).toBe(true);
  });

  it('가방 구조가 없는 옛 템플릿도 가진 만큼만 담는다', async () => {
    await openPacking();
    await app.press('템플릿');
    await app.press('tpl-1');
    await save();
    expect(saved()).toEqual(['g1', 'g1', 'g2<g3', 'g3']);
  });
});

describe('가방에 담기', () => {
  // 배낭 안에 타프와 파우치, 파우치 안에 랜턴. 텐트와 의자는 아직 가방 밖에 있다
  const openBags = async () => {
    fake.write(`${U}/gears/g4`, { id: 'g4', name: 'pouch-1', category: 'POUCH', weight: 100, tags: [], container: true });
    fake.write(`${U}/gears/g5`, { id: 'g5', name: 'lamp-1', category: 'LIGHTING', weight: 200, tags: [] });
    fake.write(`${U}/gears/g6`, { id: 'g6', name: 'chair-1', category: 'CHAIR', weight: 900, tags: [] });
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
      item('i4', 'g4', { parentId: 'i3' }), item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }),
      item('i5', 'g5', { parentId: 'i4' }), item('i1', 'g1'), item('i6', 'g6'),
    ]));
    await openPlan();
    await app.press('장비 고르기');
    await app.press('다음');
  };
  const rows = () => app.texts().filter(s => !s.startsWith('icon:'));
  const PUT = '여기에 넣기';

  it('파우치 안까지 전체가 한 화면에 나온다', async () => {
    await openBags();
    expect(rows()).toEqual([
      '가방에 담기', '옮길 장비를 누르고, 넣을 가방을 누르세요.',
      'bag-1', '3개 · 2.6kg', 'tarp-1', 'pouch-1', '1개 · 300g', 'lamp-1',
      '가방 밖', '모두 고르기', 'tent-1', 'chair-1',
      '모두 6개 · 4.5kg', '저장',
    ]);
  });

  it('여러 개를 고르고 가방을 누르면 함께 들어간다', async () => {
    await openBags();
    await app.press('tent-1');
    await app.press('tarp-1');
    expect(['넣을 가방을 누르세요.', 'tent-1 외 1개', '저장'].map(app.has)).toEqual([true, true, false]);
    await app.press('pouch-1');
    expect(rows().slice(2, 10)).toEqual(['bag-1', '4개 · 3.6kg', 'pouch-1', '3개 · 2.1kg', 'lamp-1', 'tent-1', 'tarp-1', '가방 밖']);
    await app.press('저장');
    expect(saved()).toEqual(['g1<g4', 'g2<g4', 'g3', 'g4<g3', 'g5<g4', 'g6']);
  });

  it('파우치를 통째로 꺼냈다가 다시 넣는다', async () => {
    await openBags();
    await app.press('pouch-1');
    // 이미 배낭에 들어 있으니 밖으로만 옮길 수 있다
    expect([PUT, '밖으로 꺼내기'].map(app.has)).toEqual([false, true]);
    await app.press('밖으로 꺼내기');
    expect(rows().slice(2, 8)).toEqual(['bag-1', '1개 · 2.3kg', 'tarp-1', 'pouch-1', '1개 · 300g', 'lamp-1']);
    await app.press('pouch-1');
    await app.press(PUT);
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g2<g3', 'g3', 'g4<g3', 'g5<g4', 'g6']);
  });

  it('가방은 자기 안에 든 가방에 넣을 수 없다', async () => {
    await openBags();
    await app.press('bag-1');
    expect([PUT, '밖으로 꺼내기'].map(app.has)).toEqual([false, false]);
    await app.press('pouch-1');
    await app.press('취소');
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g2<g3', 'g3', 'g4<g3', 'g5<g4', 'g6']);
  });

  it('파우치 안의 파우치, 그 안의 파우치까지 넣고 저장한다', async () => {
    fake.write(`${U}/gears/g7`, { id: 'g7', name: 'case-1', category: 'POUCH', weight: 50, tags: [], container: true });
    fake.write(`${U}/gears/g8`, { id: 'g8', name: 'case-2', category: 'POUCH', weight: 30, tags: [], container: true });
    await openBags();
    await app.back();
    for (const gear of ['case-1', 'case-2']) { await app.press(gear); }
    await app.press('다음');
    for (const [gear, bag] of [['case-1', 'pouch-1'], ['case-2', 'case-1'], ['lamp-1', 'case-2']]) {
      await app.press(gear);
      await app.press(bag);
    }
    expect(rows().slice(2, 12)).toEqual([
      'bag-1', '5개 · 2.7kg', 'tarp-1', 'pouch-1', '3개 · 380g', 'case-1', '2개 · 280g', 'case-2', '1개 · 230g', 'lamp-1',
    ]);
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g2<g3', 'g3', 'g4<g3', 'g5<g8', 'g6', 'g7<g4', 'g8<g7']);
    await app.press('장비 고르기');
    await app.press('다음');
    expect(rows().slice(2, 12).filter(x => x.includes('case'))).toEqual(['case-1', 'case-2']);
  });

  it('가방과 그 안의 장비를 함께 골라도 가방 안 구조가 그대로 옮겨진다', async () => {
    await openBags();
    await app.press('lamp-1');
    // 랜턴이 이미 들어 있는 파우치는 넣을 곳이 아니라서, 누르면 함께 골라진다
    await app.press('pouch-1');
    await app.press('밖으로 꺼내기');
    await app.press('저장');
    expect(saved()).toEqual(['g1', 'g2<g3', 'g3', 'g4', 'g5<g4', 'g6']);
  });

  it('밖에 있는 장비를 모두 골라 한 번에 넣고, 뺄 것만 다시 눌러 뺀다', async () => {
    await openBags();
    await app.press('모두 고르기');
    expect(app.has('tent-1 외 1개')).toBe(true);
    await app.press('chair-1');
    await app.press('bag-1');
    await app.press('저장');
    expect(saved()).toEqual(['g1<g3', 'g2<g3', 'g3', 'g4<g3', 'g5<g4', 'g6']);
  });

  it('다 비우면 비어 있다고 나온다', async () => {
    await openBags();
    await app.press('lamp-1');
    await app.press('밖으로 꺼내기');
    expect(app.has('비어 있습니다.')).toBe(true);
  });

  it('뒤로 가면 고르던 목록이 그대로 있고, 옮긴 것도 남는다', async () => {
    await openBags();
    await app.press('tent-1');
    await app.press('bag-1');
    await app.back();
    expect(['장비 고르기', '고른 장비 6개 · 4.5kg'].map(app.has)).toEqual([true, true]);
    await app.press('chair-1');
    await app.press('다음');
    expect(rows().slice(2, 5)).toEqual(['bag-1', '4개 · 3.6kg', 'tarp-1']);
    expect(app.has('chair-1')).toBe(false);
    await app.press('icon:arrow-left', -1);
    await app.back();
    expect(app.has('저장하지 않고 나갈까요?')).toBe(true);
  });

  it('템플릿도 가방에 담아 저장한다', async () => {
    await openTemplate();
    await app.press('bag-1');
    await app.press('다음');
    await app.press('모두 고르기');
    await app.press('bag-1');
    await app.press('저장');
    expect(fake.read(`${U}/templates/t1/items`)).toHaveLength(1);
    expect([...fake.read(`${U}/templates/t1/gearIds`)].sort()).toEqual(['g1', 'g1', 'g2', 'g3']);
  });
});
