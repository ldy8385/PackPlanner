import fake from '../jest/fakeFirebase';
import { seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const openFromMyPage = async () => {
  app = await screens.open('icon:account-outline', '문의하기');
};
const saved = () => Object.values(fake.read('inquiries/u1') || {});
const BUG = '어느 화면에서 무엇을 할 때 생겼나요?';
const IDEA = '불편한 점이나 있었으면 하는 기능을 적어 주세요.';
const GEAR = '무게나 제품 주소를 알면 적어 주세요.';
const EMAIL = '답장이 필요할 때만 적어 주세요.';
const PRODUCT = '예: 몽벨 스텔라릿지 2';

describe('문의하기', () => {
  it('유형을 골라 적은 내용을 앱 버전, 기종과 함께 보낸다', async () => {
    await openFromMyPage();
    await app.press('개선 제안');
    await app.type(IDEA, '  무게 합계를 파운드로도 보고 싶어요  ');
    await app.type(EMAIL, 'me@example.com');
    await app.press('보내기');
    expect(app.has('문의를 보냈습니다.')).toBe(true);
    expect(saved()).toEqual([
      {
        type: 'idea',
        message: '무게 합계를 파운드로도 보고 싶어요',
        email: 'me@example.com',
        appVersion: require('../package.json').version,
        os: expect.any(String),
        device: expect.any(String),
        language: 'ko',
        createdAt: new Date().toISOString(),
      },
    ]);
    await app.press('확인');
    // 보낸 뒤에는 저장할지 묻지 않고 마이페이지로 돌아온다
    expect(app.has('보내기')).toBe(false);
    expect(app.has('앱 설정')).toBe(true);
  });

  it('내용이 없으면 보내지 않고, 이메일은 비워도 된다', async () => {
    await openFromMyPage();
    await app.press('보내기');
    await app.type(BUG, '   ');
    await app.press('보내기');
    expect(saved()).toEqual([]);
    await app.type(BUG, '사진이 안 올라가요');
    await app.press('보내기');
    expect(saved()).toHaveLength(1);
    expect(saved()[0]).toMatchObject({ type: 'bug', message: '사진이 안 올라가요' });
    expect(saved()[0]).not.toHaveProperty('email');
    expect(saved()[0]).not.toHaveProperty('product');
  });

  it('이메일이 잘못되면 알려 주고 보내지 않는다', async () => {
    await openFromMyPage();
    await app.type(BUG, '사진이 안 올라가요');
    await app.type(EMAIL, 'me.example.com');
    await app.press('보내기');
    expect(app.has('이메일 주소를 확인해 주세요.')).toBe(true);
    expect(saved()).toEqual([]);
  });

  it('제품 찾기에서 열면 찾던 말이 채워져 있고, 제품 이름만으로 보낼 수 있다', async () => {
    app = await screens.openGears();
    await app.press('장비 더하기');
    await app.type('브랜드나 제품 이름', '없는제품 3000');
    await app.press('추가 요청하기');
    expect(await app.input(PRODUCT)).toBe('없는제품 3000');
    await app.press('보내기');
    expect(saved()).toHaveLength(1);
    expect(saved()[0]).toMatchObject({ type: 'gear', product: '없는제품 3000' });
    expect(saved()[0]).not.toHaveProperty('message');
    await app.press('확인');
    expect(await app.input('브랜드나 제품 이름')).toBe('없는제품 3000');
  });

  it('유형을 바꿔도 적은 내용은 남고, 제품 이름은 장비 요청에만 보낸다', async () => {
    await openFromMyPage();
    await app.press('장비 추가 요청');
    await app.type(PRODUCT, '몽벨 새 텐트');
    await app.type(GEAR, '1.2kg');
    await app.press('기타');
    expect(await app.input('궁금한 점을 적어 주세요.')).toBe('1.2kg');
    await app.press('보내기');
    expect(saved()[0]).toMatchObject({ type: 'other', message: '1.2kg' });
    expect(saved()[0]).not.toHaveProperty('product');
  });

  it('보내지 못하면 알려 주고 적은 글을 남겨 둔다', async () => {
    await openFromMyPage();
    await app.type(BUG, '사진이 안 올라가요');
    fake.state.failWrites = true;
    await app.press('보내기');
    expect(app.has('문의를 보내지 못했습니다. 잠시 후 다시 보내 주세요.')).toBe(true);
    await app.press('확인');
    expect(await app.input(BUG)).toBe('사진이 안 올라가요');
  });

  it('인터넷이 끊겨 있으면 연결된 뒤에 보낸다고 알려 준다', async () => {
    await openFromMyPage();
    await app.type(BUG, '사진이 안 올라가요');
    fake.state.offline = true;
    await app.press('보내기');
    // 기다리는 동안 다시 눌러도 두 번 보내지 않는다
    await app.press('보내기');
    await app.wait(3200);
    expect(app.has('인터넷에 연결되면 보냅니다.')).toBe(true);
    expect(saved()).toHaveLength(1);
  }, 10000);

  it('적다가 나가면 묻는다', async () => {
    await openFromMyPage();
    await app.type(BUG, '사진이');
    await app.back();
    expect(app.has('저장하지 않고 나갈까요?')).toBe(true);
    await app.press('계속하기');
    expect(await app.input(BUG)).toBe('사진이');
  });

  it('계정을 지우면 보낸 문의도 지워지고, 데이터 초기화로는 남는다', async () => {
    fake.write('inquiries/u1/q1', { type: 'bug', message: 'a' });
    fake.write('inquiries/u2/q1', { type: 'bug', message: 'b' });
    app = await screens.open('icon:account-outline', '데이터 관리', '데이터 초기화');
    await app.press('데이터 초기화', -1);
    await app.press('확인');
    expect(saved()).toHaveLength(1);
    await app.press('계정 삭제');
    await app.press('삭제', -1);
    expect(fake.read('inquiries/u1')).toBeUndefined();
    expect(fake.read('inquiries/u2/q1/message')).toBe('b');
  });
});
