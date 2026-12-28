import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';

const U = 'users/u1';
const at = (month, day) => new Date(2026, month - 1, day, 12).toISOString();
const plan = (id, start, end, items = []) => ({
  id, name: `plan-${id}`, startDate: start, endDate: end, createdAt: at(1, 1),
  destination: 'Seoul', type: 'BACKPACKING', isCompleted: false, items,
});
const item = (id, gearId, extra) => ({ id, gearId, isChecked: false, quantity: 1, ...extra });
const LEAVE = '저장하지 않고 나갈까요?';

let app;
beforeEach(() => {
  jest.useFakeTimers({
    now: new Date(2026, 11, 27, 9),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate',
      'clearImmediate', 'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
  fake.reset();
  fake.write(`${U}/gears/g1`, { id: 'g1', name: 'tent-1', category: 'TENT', weight: 1000, tags: [], quantity: 3 });
  fake.write(`${U}/gears/g2`, { id: 'g2', name: 'tarp-1', category: 'TARP', weight: 830, tags: [] });
  fake.write(`${U}/gears/g3`, { id: 'g3', name: 'bag-1', category: 'BAG', weight: 1500, tags: [], container: true });
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [
    item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }),
  ]));
  fake.write(`${U}/templates/t1`, { id: 't1', name: 'tpl-1', gearIds: ['g1', 'g1', 'g2'], createdAt: at(1, 1), updatedAt: at(1, 1) });
  fake.signIn('u1');
  global.fetch = jest.fn(async () => { throw new Error('offline'); });
});
afterEach(async () => {
  await app?.close();
  jest.useRealTimers();
});

const openGears = async () => {
  app = await launch();
  await app.press('장비', -1);
};
const openTemplate = async () => {
  await openGears();
  await app.press('템플릿');
  await app.press('tpl-1');
};
const openPlan = async () => {
  app = await launch();
  await app.press('계획');
  await app.press('plan-p1');
};

describe('저장하지 않은 내용', () => {
  it('장비: 바꾼 뒤 뒤로 가면 묻고, 나가기를 눌러야 닫힌다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.type('예: 등산화', 'changed');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('계속하기');
    expect(app.has('장비 수정')).toBe(true);
    await app.press('icon:arrow-left');
    await app.press('나가기');
    expect(app.has('장비 수정')).toBe(false);
    expect(app.has('tarp-1')).toBe(true);
  });

  it('바꾼 것이 없으면 묻지 않고 바로 닫힌다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.back();
    expect(app.has(LEAVE)).toBe(false);
    expect(app.has('장비 수정')).toBe(false);
  });

  it('계획: 바꾼 뒤 뒤로 가면 묻고, 나가면 보던 계획으로 돌아온다', async () => {
    await openPlan();
    await app.press('icon:pencil');
    await app.type('예: 주말 캠핑', 'changed');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('나가기');
    expect(app.has('장비 관리')).toBe(true);
    expect(app.has('changed')).toBe(false);
  });

  it('짐 담기: 바꾸지 않으면 바로, 바꾸면 묻고 닫는다', async () => {
    await openPlan();
    await app.press('장비 관리');
    await app.back();
    expect(app.has(LEAVE)).toBe(false);
    expect(app.has('장비 관리')).toBe(true);
    await app.press('장비 관리');
    await app.press('icon:plus-circle');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('나가기');
    expect(app.has('장비 관리')).toBe(true);
    expect(app.has('tent-1')).toBe(false);
  });
});

describe('휴대폰 뒤로 가기', () => {
  it('템플릿 수정에서 템플릿 목록으로 돌아간다', async () => {
    await openTemplate();
    await app.back();
    expect(app.has('템플릿 수정')).toBe(false);
    expect(app.has('tpl-1')).toBe(true);
  });

  it('템플릿의 장비 선택에서 템플릿 수정으로 돌아간다', async () => {
    await openTemplate();
    await app.press('장비 선택', -1);
    expect(app.has('패킹 리스트')).toBe(true);
    await app.back();
    expect(app.has('패킹 리스트')).toBe(false);
    expect(app.has('템플릿 수정')).toBe(true);
  });

  it('약관에서 마이페이지로 돌아가고, 한 번 더 누르면 홈이다', async () => {
    app = await launch();
    await app.press('마이');
    await app.press('이용약관');
    await app.back();
    expect(app.has('마이페이지')).toBe(true);
    await app.back();
    expect(app.has('다음 모험을 준비하세요!')).toBe(true);
  });
});

describe('장비 삭제', () => {
  it('묻고 나서 지우며, 가방 안에 담긴 계획도 알려준다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.press('icon:delete-outline');
    expect(fake.read(`${U}/gears/g2`)).toBeTruthy();
    expect(app.texts().some(s => s.includes('plan-p1'))).toBe(true);
    await app.press('취소', -1);
    expect(app.has('장비 수정')).toBe(true);
    await app.press('icon:delete-outline');
    await app.press('삭제', -1);
    expect(fake.read(`${U}/gears/g2`)).toBeFalsy();
    expect(app.has('장비 수정')).toBe(false);
  });
});

it('장비를 열었다 닫아도 고른 분류와 템플릿 탭이 남는다', async () => {
  await openGears();
  await app.press('타프');
  expect(app.has('tent-1')).toBe(false);
  await app.press('tarp-1');
  await app.back();
  expect(app.has('tarp-1')).toBe(true);
  expect(app.has('tent-1')).toBe(false);
});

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

it('짐 담기에서 전부 빼고 저장하면 계획이 빈다', async () => {
  fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [item('i2', 'g2')]));
  await openPlan();
  await app.press('장비 관리');
  await app.longPress('tarp-1');
  await app.press('삭제');
  await app.press('저장');
  expect(app.has('아직 장비가 없습니다.')).toBe(true);
  expect(fake.read(`${U}/plans/p1/items`)).toEqual([]);
});

it('계획은 가까운 날짜부터, 지난 계획은 그 아래 최근 순으로 나온다', async () => {
  fake.write(`${U}/plans`, {
    a: plan('far', at(12, 31).replace('2026', '2027'), at(12, 31).replace('2026', '2027')),
    b: plan('old', at(3, 1), at(3, 2)),
    c: plan('near', at(12, 30), at(12, 31)),
    d: plan('recent', at(12, 1), at(12, 2)),
    e: plan('today', at(12, 26), at(12, 27)),
  });
  app = await launch();
  await app.press('계획');
  const names = () => app.texts().filter(s => s.startsWith('plan-'));
  expect(names()).toEqual(['plan-today', 'plan-near', 'plan-far']);
  await app.press('지난 계획 보기');
  expect(names()).toEqual(['plan-today', 'plan-near', 'plan-far', 'plan-recent', 'plan-old']);
});

describe('무게', () => {
  it('1kg 이상은 kg, 미만은 g 으로 나오고 총합은 개수를 곱한다', async () => {
    await openGears();
    // 1000g 3개 + 830g + 1500g
    ['5.3kg', '1.0kg', '830g', '1.5kg'].forEach(w => expect(app.has(w)).toBe(true));
    await app.press('홈');
    expect(app.has('5.3kg')).toBe(true);
  });

  it('템플릿은 담은 개수만큼 더한다', async () => {
    await openGears();
    await app.press('템플릿');
    expect(app.has('2.8kg')).toBe(true);
    await app.press('tpl-1');
    expect(app.has('2.8kg')).toBe(true);
  });
});
