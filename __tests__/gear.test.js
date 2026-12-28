import fake from '../jest/fakeFirebase';
import { U, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;
const openGears = async () => { app = await screens.openGears(); };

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
