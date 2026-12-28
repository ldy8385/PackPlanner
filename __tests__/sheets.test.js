/* eslint-env jest */
import fake from '../jest/fakeFirebase';
import { U, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const saved = () => fake.read(`${U}/gears/g2`);
const openEdit = async () => {
  app = await screens.openGears();
  await app.press('tarp-1');
  await app.press('icon:pencil-outline');
};

describe('제조사 고르기', () => {
  const SEARCH = '브랜드 검색...';
  const openMakers = async () => {
    await openEdit();
    await app.press('제조사');
  };

  it('고르면 창이 닫히고 저장된다', async () => {
    await openMakers();
    await app.type(SEARCH, '헬리녹스');
    await app.press('헬리녹스');
    expect(app.has('브랜드 선택')).toBe(false);
    await app.press('저장');
    expect(saved().manufacturer).toBe('helinox');
  });

  it('초기화를 누르면 고른 제조사가 빠진다', async () => {
    fake.write(`${U}/gears/g2/manufacturer`, 'helinox');
    await openMakers();
    await app.press('초기화');
    expect(app.has('브랜드 선택')).toBe(false);
    await app.press('저장');
    expect(saved().manufacturer).toBeUndefined();
  });

  it.each([
    ['한글 이름', '헬리', '헬리녹스'],
    ['영문 이름', 'helinox', '헬리녹스'],
    ['띄어쓰기가 다른 영문 이름', 'seato summit', '씨투써밋'],
    ['다른 표기', '서머레스트', '써머레스트'],
  ])('%s으로 찾는다', async (_, query, name) => {
    await openMakers();
    await app.type(SEARCH, query);
    expect(app.has(name)).toBe(true);
    expect(app.has('콜맨')).toBe(false);
  });

  it('한글 첫소리, 영문, 숫자 순서로 묶는다', async () => {
    await openMakers();
    await app.type(SEARCH, 'ul');
    const shown = app.texts();
    expect(shown.slice(shown.indexOf('ㅋ'), shown.indexOf('초기화'))).toEqual(
      ['ㅋ', '큐물러스', 'ㅌ', '툴레', 'U', 'ULA', '#'],
    );
  });
});

it('분류를 고르면 창이 닫히고 저장된다', async () => {
  await openEdit();
  await app.press('분류');
  await app.press('취사도구');
  expect(app.has('분류 고르기')).toBe(false);
  await app.press('저장');
  expect(saved().category).toBe('COOKING');
});

it('약관과 개인정보처리방침을 보고 뒤로 가면 마이페이지로 돌아온다', async () => {
  app = await screens.open('icon:account-outline');
  for (const [title, first] of [['이용약관', '제1조'], ['개인정보처리방침', '1.']]) {
    await app.press(title);
    expect(app.texts().some(text => text.includes(first))).toBe(true);
    expect(app.has('데이터 관리')).toBe(false);
    await app.back();
    expect(app.has('데이터 관리')).toBe(true);
  }
});
