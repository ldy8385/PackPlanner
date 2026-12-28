import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import i18n from '../src/i18n';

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
  await i18n.changeLanguage('ko');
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
    await app.press('tent-1');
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
    expect(app.has('짐 담기')).toBe(true);
    await app.back();
    expect(app.has('짐 담기')).toBe(false);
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

describe('짐 담기', () => {
  const openPacking = async () => {
    await openPlan();
    await app.press('장비 관리');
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

describe('영어로 바꾸면 날짜도 영어로 나온다', () => {
  const KOREAN_DATE = /\d+(월|일)/;
  const useLanguage = async name => {
    await app.press('마이');
    await app.press(name);
  };

  it('홈, 계획 목록, 계획 상세, 공유 이미지', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), new Date(2027, 0, 2, 12).toISOString()));
    app = await launch();
    expect(app.has('12월 31일 ~ 1월 2일')).toBe(true);
    await useLanguage('English');
    await app.press('Home');
    expect(app.has('Dec 31 – Jan 2')).toBe(true);
    await app.press('Plans');
    expect(app.has('Dec 31 – Jan 2')).toBe(true);
    await app.press('plan-p1');
    // 상세와, 같은 화면에 숨겨 둔 공유 이미지
    expect(app.texts().filter(s => s === 'Dec 31 – Jan 2')).toHaveLength(2);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });

  it('계획 작성의 날짜 칸', async () => {
    app = await launch();
    await useLanguage('English');
    await app.press('Plans');
    await app.press('plan-p1');
    await app.press('icon:pencil');
    expect(app.has('December 31, 2026')).toBe(true);
    expect(app.texts().filter(s => KOREAN_DATE.test(s))).toEqual([]);
  });
});

describe('장소', () => {
  const NAME = '선자령 정상';
  const ADDRESS = '강원 평창군 대관령면 횡계리 산 1';
  const MOVED = '강원 강릉시 성산면 보광리 2';
  const saved = () => fake.read(`${U}/plans/p1`);
  const editPlan = async () => {
    await openPlan();
    await app.press('icon:pencil');
  };
  const pickPlace = async () => {
    await app.press('목적지 선택');
    await app.type('장소 검색...', '선자령');
    await app.wait(350);
    await app.press(NAME);
  };

  beforeEach(() => {
    global.fetch = jest.fn(async url => {
      if (!url.includes('dapi.kakao.com')) { throw new Error('offline'); }
      const documents = url.includes('coord2address')
        ? [{ address: { address_name: MOVED } }]
        : [{ id: '1', place_name: NAME, address_name: ADDRESS, x: '128.75', y: '37.72' }];
      return { json: async () => ({ documents }) };
    });
  });

  it('검색해서 고르면 이름과 주소를 함께 저장하고, 상세에도 둘 다 나온다', async () => {
    await editPlan();
    await pickPlace();
    // 고른 곳으로 지도가 움직이고 멈추면서 좌표가 조금 어긋나 돌아온다
    await app.moveMap(37.72004, 128.75003);
    await app.press('선택');
    await app.press('계획 저장');
    expect(saved().destination).toBe(NAME);
    expect(saved().location).toEqual({ name: NAME, address: ADDRESS, latitude: 37.72, longitude: 128.75 });
    if (!app.has('장비 목록')) { await app.press('plan-p1'); }
    expect([NAME, ADDRESS].map(app.has)).toEqual([true, true]);
  });

  it('고른 뒤 지도를 다른 곳으로 옮기면 옮긴 곳의 주소가 저장된다', async () => {
    await editPlan();
    await pickPlace();
    await app.moveMap(37.75, 128.8);
    await app.press('선택');
    await app.press('계획 저장');
    expect(saved().location).toEqual({ name: MOVED, address: MOVED, latitude: 37.75, longitude: 128.8 });
  });

  it('이름 자리에 주소가 들어 있는 예전 계획은 주소가 한 번만 나오고, 저장해도 그대로다', async () => {
    const location = { name: ADDRESS, address: ADDRESS, latitude: 37.72, longitude: 128.75 };
    fake.write(`${U}/plans/p1/destination`, ADDRESS);
    fake.write(`${U}/plans/p1/location`, location);
    await openPlan();
    const count = () => app.texts().filter(s => s === ADDRESS).length;
    // 상세에 하나, 같은 화면에 숨겨 둔 공유 이미지 지도에 하나
    expect(count()).toBe(2);
    await app.press('icon:pencil');
    expect(count()).toBe(1);
    await app.press('계획 저장');
    expect(saved().destination).toBe(ADDRESS);
    expect(saved().location).toEqual(location);
  });

  it('고른 뒤에는 검색 목록이 다시 펼쳐지지 않고, 글자를 고치면 다시 찾는다', async () => {
    await editPlan();
    await pickPlace();
    await app.wait(400);
    // 아래쪽 안내에 하나만 있고 목록에는 없다
    expect(app.texts().filter(s => s === NAME)).toHaveLength(1);
    await app.type('장소 검색...', '선자');
    await app.wait(400);
    expect(app.texts().filter(s => s === NAME)).toHaveLength(2);
  });

  it('검색이 실패한 것과 결과가 없는 것을 구분해서 알려 준다', async () => {
    const FAILED = '장소를 검색하지 못했습니다.\n잠시 후 다시 검색해 주세요.';
    const NONE = '결과를 찾을 수 없습니다';
    const search = async reply => {
      global.fetch = jest.fn(reply);
      await app.type('장소 검색...', `선자령${Math.random()}`);
      await app.wait(400);
      return [FAILED, NONE].map(app.has);
    };
    await editPlan();
    await app.press('목적지 선택');
    expect(await search(async () => ({ json: async () => ({ errorType: 'ApiError' }) }))).toEqual([true, false]);
    expect(await search(async () => ({ json: async () => ({ documents: [] }) }))).toEqual([false, true]);
    expect(await search(async () => { throw new Error('offline'); })).toEqual([true, false]);
  });

  it('저장한 장소를 다시 열면 지도가 그곳에서 시작하고, 그대로 고르면 바뀌는 것이 없다', async () => {
    const location = { name: NAME, address: ADDRESS, latitude: 37.72, longitude: 128.75 };
    fake.write(`${U}/plans/p1/destination`, NAME);
    fake.write(`${U}/plans/p1/location`, location);
    await editPlan();
    await app.press(NAME);
    await app.wait(400);
    expect(app.mapCenter()).toEqual([37.72, 128.75]);
    // 뒤의 수정 화면과 아래쪽 안내에만 있고, 목록이 지도를 가리지 않는다
    expect(app.texts().filter(s => s === NAME)).toHaveLength(2);
    await app.press('선택');
    await app.press('계획 저장');
    expect(saved().location).toEqual(location);
  });

  it('장소가 없으면 지도는 서울에서 시작한다', async () => {
    await editPlan();
    await app.press('목적지 선택');
    expect(app.mapCenter()).toEqual([37.5665, 126.978]);
  });
});

it('달력은 고른 시작일이 있는 달로 열린다', async () => {
  const start = new Date(2027, 1, 10, 12).toISOString();
  fake.write(`${U}/plans/p1`, plan('p1', start, start));
  await openPlan();
  await app.press('icon:pencil');
  await app.press('2027년 2월 10일');
  expect(['2월', '2027'].map(app.has)).toEqual([true, true]);
  expect(app.has('12월')).toBe(false);
});

it('한국어에서는 달력의 달과 요일도 한국어로 나온다', async () => {
  await openPlan();
  await app.press('icon:pencil');
  await app.press('2026년 12월 31일');
  expect(['12월', '일', '월', '토'].map(app.has)).toEqual([true, true, true, true]);
  expect(['December', 'Sun', 'Sat'].map(app.has)).toEqual([false, false, false]);
  await app.press('12월');
  expect(app.has('월 선택 · 2026')).toBe(true);
  await app.press('2월');
  await app.press('2026');
  expect(app.has('연도 선택')).toBe(true);
});
