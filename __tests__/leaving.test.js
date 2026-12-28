import { seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const openGears = async () => { app = await screens.openGears(); };
const openPlan = async () => { app = await screens.openPlan(); };
const LEAVE = '저장하지 않고 나갈까요?';

describe('저장하지 않은 내용', () => {
  it('장비: 바꾼 뒤 뒤로 가면 묻고, 나가기를 눌러야 닫힌다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.press('icon:pencil-outline');
    await app.type('예: 등산화', 'changed');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('계속하기');
    expect(app.has('장비 고치기')).toBe(true);
    await app.press('icon:close');
    await app.press('나가기');
    expect(app.has('장비 고치기')).toBe(false);
    expect(app.has('tarp-1')).toBe(true);
  });

  it('바꾼 것이 없으면 묻지 않고 바로 닫힌다', async () => {
    await openGears();
    await app.press('tarp-1');
    await app.press('icon:pencil-outline');
    await app.back();
    expect(app.has(LEAVE)).toBe(false);
    expect(app.has('장비 고치기')).toBe(false);
  });

  it('계획: 바꾼 뒤 뒤로 가면 묻고, 나가면 보던 계획으로 돌아온다', async () => {
    await openPlan();
    await app.menu('캠핑 고치기');
    await app.type('예: 주말 캠핑', 'changed');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('나가기');
    expect(app.has('장비 고르기')).toBe(true);
    expect(app.has('changed')).toBe(false);
  });

  it('장비 고르기: 바꾸지 않으면 바로, 바꾸면 묻고 닫는다', async () => {
    await openPlan();
    await app.press('장비 고르기');
    await app.back();
    expect(app.has(LEAVE)).toBe(false);
    expect(app.has('장비 고르기')).toBe(true);
    await app.press('장비 고르기');
    await app.press('tent-1');
    await app.back();
    expect(app.has(LEAVE)).toBe(true);
    await app.press('나가기');
    expect(app.has('장비 고르기')).toBe(true);
    expect(app.has('tent-1')).toBe(false);
  });
});

describe('휴대폰 뒤로 가기', () => {
  it('템플릿의 장비 고르기에서 템플릿 목록으로 돌아간다', async () => {
    app = await screens.openTemplate();
    expect(app.has('장비 고르기')).toBe(true);
    await app.back();
    expect(app.has('장비 고르기')).toBe(false);
    expect(app.has('tpl-1')).toBe(true);
  });

  it('새 템플릿의 장비 고르기에서 새 템플릿으로 돌아간다', async () => {
    app = await screens.open('지난 캠핑과 템플릿', '새 템플릿 만들기');
    await app.press('장비 고르기', -1);
    expect(['tent-1', '새 템플릿'].map(app.has)).toEqual([true, false]);
    await app.back();
    expect(['tent-1', '새 템플릿'].map(app.has)).toEqual([false, true]);
  });

  it('약관에서 마이페이지로 돌아가고, 한 번 더 누르면 첫 화면이다', async () => {
    app = await screens.open();
    await app.press('icon:account-outline');
    await app.press('이용약관');
    await app.back();
    expect(app.has('마이페이지')).toBe(true);
    await app.back();
    expect(app.has('새 캠핑')).toBe(true);
  });
});
