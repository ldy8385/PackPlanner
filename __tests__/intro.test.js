import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../src/i18n';
import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { seedApp } from '../jest/seededApp';

const LOGIN = 'Google로 계속하기';
const LOGO = '다음 모험을 준비하세요!';

describe('처음 설치했을 때의 소개 카드', () => {
  let app;
  beforeEach(async () => {
    await AsyncStorage.clear();
    fake.reset();
  });
  afterEach(async () => {
    await app.close();
    await i18n.changeLanguage('ko');
  });

  it('두 장을 넘기면 마지막 장에서 로그인한다', async () => {
    app = await launch();
    expect([app.has('캠핑 전\n남은 짐 확인'), app.has(LOGIN), app.has(LOGO)]).toEqual([true, false, false]);
    await app.press('다음');
    expect(app.has(LOGIN)).toBe(false);
    await app.press('다음');
    expect([app.has(LOGIN), app.has('건너뛰기'), app.has('다음')]).toEqual([true, false, false]);
  });

  it('건너뛰면 바로 마지막 장이 나온다', async () => {
    app = await launch();
    await app.press('건너뛰기');
    expect(app.has(LOGIN)).toBe(true);
  });

  it('마지막 장까지 본 뒤 앱을 다시 켜면 로그인 화면만 나온다', async () => {
    app = await launch();
    await app.press('건너뛰기');
    await app.close();
    app = await launch();
    expect([app.has(LOGO), app.has(LOGIN), app.has('건너뛰기')]).toEqual([true, true, false]);
  });

  it('뒤로 가면 앞 장이 나오고, 첫 장에서는 앱을 끝낼지 묻는다', async () => {
    app = await launch();
    await app.press('다음');
    await app.press('다음');
    await app.back();
    expect([app.has(LOGIN), app.has('다음')]).toEqual([false, true]);
    await app.back();
    expect(app.has('앱 종료')).toBe(false);
    await app.back();
    expect(app.has('앱 종료')).toBe(true);
  });

  it('영어로 쓰면 카드 속 화면의 장비와 캠핑도 영어로 나온다', async () => {
    await i18n.changeLanguage('en');
    app = await launch();
    await app.press('Next');
    expect(app.texts().filter(s => /[가-힣]/.test(s))).toEqual([]);
  });
});

describe('이미 쓰던 사람', () => {
  const screens = seedApp();
  beforeEach(() => AsyncStorage.clear());

  it('로그아웃해도 소개 카드가 나오지 않는다', async () => {
    const app = await screens.open('icon:account-outline', '로그아웃');
    await app.press('로그아웃', -1);
    expect([app.has(LOGO), app.has('건너뛰기')]).toEqual([true, false]);
  });

  it("마이페이지의 '사용 방법'에서 다시 보고 닫는다", async () => {
    const app = await screens.open('icon:account-outline', '사용 방법');
    expect([app.has('건너뛰기'), app.has('닫기')]).toEqual([false, true]);
    await app.press('다음');
    await app.press('다음');
    expect(app.has(LOGIN)).toBe(false);
    await app.press('닫기');
    expect(app.has('마이페이지')).toBe(true);
    await app.press('사용 방법');
    await app.back();
    expect(app.has('마이페이지')).toBe(true);
  });
});
