import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const openGears = async () => { app = await screens.openGears(); };

describe('장비 삭제', () => {
  it('묻고 나서 지우며, 가방 안에 담긴 계획도 알려준다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.menu('장비 지우기');
    expect(fake.read(`${U}/gears/g2`)).toBeTruthy();
    expect(app.texts().some(s => s.includes('plan-p1'))).toBe(true);
    await app.press('취소', -1);
    expect(app.has('내 장비 전체 무게의 16%')).toBe(true);
    await app.menu('장비 지우기');
    await app.press('지우기', -1);
    expect(fake.read(`${U}/gears/g2`)).toBeFalsy();
    expect(app.has('2개 4.5kg')).toBe(true);
  });
});

const GEARS = ['tent-1', 'tarp-1', 'bag-1', 'cup-1'];
const names = () => app.texts().filter(s => GEARS.includes(s));

describe('장비 찾기', () => {
  beforeEach(() => {
    fake.write(`${U}/gears/g2/manufacturer`, 'helinox');
    fake.write(`${U}/gears/g3/tags`, ['겨울 산행']);
  });

  it.each([
    ['이름', 'TENT', ['tent-1']],
    ['한글 제조사', '헬리녹스', ['tarp-1']],
    ['영문 제조사', 'helinox tarp', ['tarp-1']],
    ['띄어쓰기가 다른 태그', '#겨울산행', ['bag-1']],
  ])('%s', async (_, query, found) => {
    await openGears();
    await app.type('이름, 제조사, 태그로 찾기', query);
    expect(names()).toEqual(found);
  });

  it('없으면 없다고 알리고, 검색어를 지우면 모두 나온다', async () => {
    await openGears();
    await app.type('이름, 제조사, 태그로 찾기', '없는장비');
    expect(app.has('찾는 장비가 없습니다.')).toBe(true);
    await app.press('icon:close-circle-outline');
    expect(names()).toHaveLength(3);
  });

  it('장비가 하나도 없으면 더하는 방법을 알려 준다', async () => {
    fake.write(`${U}/gears`, null);
    await openGears();
    expect(app.texts().some(s => s.startsWith('아직 장비가 없습니다.'))).toBe(true);
  });
});

describe('분류와 정렬', () => {
  it('가진 분류만 개수와 함께 나오고, 장비를 열었다 닫아도 고른 분류가 남는다', async () => {
    await openGears();
    await app.press('모든 분류');
    expect(app.has('침낭')).toBe(false);
    expect(app.texts().filter(s => /^\d개$/.test(s))).toEqual(['3개', '1개', '1개', '1개']);
    await app.press('타프');
    expect(names()).toEqual(['tarp-1']);
    expect(app.has('1개 830g')).toBe(true);
    await app.press('tarp-1');
    await app.back();
    expect(names()).toEqual(['tarp-1']);
    await app.press('타프');
    await app.press('모든 분류');
    expect(names()).toHaveLength(3);
  });

  it('무거운 순으로 나오고, 이름 순과 최근에 더한 순으로 바꿀 수 있다', async () => {
    fake.write(`${U}/gears/g4`, { id: 'g4', name: 'cup-1', category: 'TABLEWARE', weight: 900, tags: [] });
    await openGears();
    expect(names()).toEqual(['bag-1', 'tent-1', 'cup-1', 'tarp-1']);
    await app.press('무거운 순');
    await app.press('이름 순');
    expect(names()).toEqual(['bag-1', 'cup-1', 'tarp-1', 'tent-1']);
    await app.press('이름 순');
    await app.press('최근에 더한 순');
    expect(names()).toEqual(['cup-1', 'bag-1', 'tarp-1', 'tent-1']);
  });
});

describe('안 가져간 장비', () => {
  const NOTICE = '최근 캠핑 5번 동안\n안 가져간 장비가 1개 있습니다.';
  // 가방에 타프를 넣어 달마다 한 번씩 다녀왔다
  const goCamping = months =>
    fake.write(`${U}/plans`, Object.fromEntries(months.map(m => [`t${m}`,
      plan(`t${m}`, at(m, 1), at(m, 2), [item(`${m}-bag`, 'g3'), item(`${m}-tarp`, 'g2', { parentId: `${m}-bag` })])])));

  it('최근 다섯 번에 한 번도 안 담은 장비를 알리고, 누르면 그것만 보여 준다', async () => {
    goCamping([7, 8, 9, 10, 11]);
    await openGears();
    await app.press(NOTICE);
    expect(names()).toEqual(['tent-1']);
    expect(app.has(NOTICE)).toBe(false);
    await app.press('안 가져간 장비');
    await app.press('모든 분류');
    expect(names()).toHaveLength(3);
  });

  it('캠핑을 다섯 번 다녀오기 전에는 알리지 않는다', async () => {
    goCamping([8, 9, 10, 11]);
    await openGears();
    expect(app.texts().some(s => s.includes('안 가져간'))).toBe(false);
  });

  it('그 사이에 새로 더한 장비는 세지 않는다', async () => {
    goCamping([7, 8, 9, 10, 11]);
    const id = String(new Date(2026, 9, 15).getTime());
    fake.write(`${U}/gears/${id}`, { id, name: 'cup-1', category: 'TABLEWARE', weight: 100, tags: [] });
    await openGears();
    expect(app.has(NOTICE)).toBe(true);
  });
});

describe('무게', () => {
  it('1kg 이상은 kg, 미만은 g 으로 나오고 총합은 개수를 곱한다', async () => {
    await openGears();
    // 1000g 3개 + 830g + 1500g
    ['3개 5.3kg', '1.0kg', '830g', '1.5kg'].forEach(w => expect(app.has(w)).toBe(true));
  });

  it('템플릿은 담은 개수만큼 더한다', async () => {
    app = await screens.open('지난 캠핑과 템플릿');
    expect(app.has('3개 2.8kg')).toBe(true);
    await app.press('tpl-1');
    expect(app.has('고른 장비 3개 · 2.8kg')).toBe(true);
  });
});

describe('무게를 모르는 장비', () => {
  const noWeight = () => app.texts().filter(s => /(^|[^\d.])0g/.test(s));

  it('무게를 비워 저장할 수 있고, 다시 열어 이름만 고쳐도 저장된다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.press('icon:pencil-outline');
    await app.type('예: 570', '');
    await app.press('저장');
    expect(fake.read(`${U}/gears/g2`)).toMatchObject({ name: 'tarp-1', weight: 0 });
    await app.press('icon:pencil-outline');
    await app.type('예: 등산화', 'tarp-2');
    await app.press('저장');
    expect(fake.read(`${U}/gears/g2`)).toMatchObject({ name: 'tarp-2', weight: 0 });
  });

  it('숫자가 아닌 무게는 저장하지 않는다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.press('icon:pencil-outline');
    await app.type('예: 570', '.');
    await app.press('저장');
    expect(app.has('올바른 무게를 입력해주세요.')).toBe(true);
    expect(fake.read(`${U}/gears/g2`).weight).toBe(830);
  });

  it('장비 목록과 장비 고르기에서 무게 자리를 비워 둔다', async () => {
    fake.write(`${U}/gears/g2/weight`, 0);
    await openGears();
    expect(app.has('tarp-1')).toBe(true);
    expect(noWeight()).toEqual([]);
    await app.close();
    app = await screens.open('지난 캠핑과 템플릿');
    await app.press('tpl-1');
    expect(app.has('tarp-1')).toBe(true);
    expect(noWeight()).toEqual([]);
  });
});
