import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
// 배낭 1.5kg 안에 타프 830g, 밖에 1kg 텐트 두 개와 300g 팩, 무게를 모르는 랜턴
const openWeights = async (date = at(12, 31)) => {
  fake.write(`${U}/gears/g4`, { id: 'g4', name: 'peg-1', category: 'TENT', weight: 300, tags: [] });
  fake.write(`${U}/gears/g5`, { id: 'g5', name: 'lamp-1', category: 'LIGHTING', weight: 0, tags: [] });
  fake.write(`${U}/plans/p1`, plan('p1', date, date, [
    item('i3', 'g3'), item('i2', 'g2', { parentId: 'i3' }),
    item('i4', 'g4'), item('i1', 'g1'), item('i6', 'g1'), item('i5', 'g5'),
  ]));
  app = await screens.openPack();
};
/** 창 제목부터 끝까지의 글자 */
const sheet = () => {
  const all = app.texts().filter(s => !s.startsWith('icon:'));
  return all.slice(all.indexOf('분류별 무게'));
};

describe('분류별 무게', () => {
  it('무게를 누르면 가방 안까지 더해 무거운 분류부터 보여 주고, 무게를 모르는 장비는 따로 센다', async () => {
    await openWeights();
    expect(app.has('분류별 무게')).toBe(false);
    await app.press('6개 중 0개 챙김 · 4.6kg');
    expect(sheet()).toEqual([
      '분류별 무게', '모두 4.6kg',
      '텐트/쉘터', '2.3kg', '50%',
      '배낭/가방', '1.5kg', '32%',
      '타프', '830g', '18%',
      '무게를 적지 않은 장비 1개 제외',
    ]);
  });

  it('분류를 누르면 장비가 무거운 순으로 펼쳐지고, 같은 장비는 한 줄로 묶인다', async () => {
    await openWeights();
    await app.press('6개 중 0개 챙김 · 4.6kg');
    await app.press('텐트/쉘터');
    expect(sheet().slice(2, 9)).toEqual(['텐트/쉘터', '2.3kg', '50%', 'tent-1 × 2', '2.0kg', 'peg-1', '300g']);
    await app.press('텐트/쉘터');
    expect(app.has('tent-1 × 2')).toBe(false);
  });

  it('무게를 적은 장비가 없으면 누를 수 없다', async () => {
    fake.write(`${U}/gears/g1/weight`, 0);
    fake.write(`${U}/plans/p1`, plan('p1', at(12, 31), at(12, 31), [item('i1', 'g1')]));
    app = await screens.openPack();
    expect(app.has('1개 중 0개 챙김 · 0g')).toBe(true);
    expect(app.has('icon:chevron-right')).toBe(false);
  });

  it('다녀온 캠핑에서도 볼 수 있다', async () => {
    fake.write(`${U}/plans/p1`, plan('p1', at(11, 1), at(11, 2), [item('i2', 'g2', { isChecked: true })]));
    app = await screens.open('plan-p1', '장비 보기');
    await app.press('1개 중 1개 챙김 · 830g');
    expect(sheet()).toEqual(['분류별 무게', '모두 830g', '타프', '830g', '100%']);
  });
});
