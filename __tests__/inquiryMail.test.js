import { Linking } from 'react-native';
import { seedApp } from '../jest/seededApp';

// 로그인이 없는 웹 버전
jest.mock('../src/config/server', () => ({ ...jest.requireActual('../src/config/server'), hasServer: false }));

const screens = seedApp();
const MAIL = 'mailto:ldy8385ldy@gmail.com?subject=';

describe('서버가 없는 곳의 문의', () => {
  let openURL;
  beforeEach(() => {
    openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  });
  afterEach(() => openURL.mockRestore());

  it('마이페이지에서 주소를 알려 주고 이메일을 연다', async () => {
    const app = await screens.open('icon:account-outline', '문의하기');
    expect(app.has('아래 주소로 이메일을 보내 주세요.\n\nldy8385ldy@gmail.com')).toBe(true);
    expect(openURL).not.toHaveBeenCalled();
    await app.press('이메일 쓰기');
    expect(openURL).toHaveBeenCalledWith(MAIL + encodeURIComponent('[PackPlanner] 문의'));
  });

  it('없는 제품은 찾던 말을 제목에 넣는다', async () => {
    const app = await screens.openGears();
    await app.press('장비 더하기');
    await app.type('브랜드나 제품 이름', '없는텐트 & 3');
    await app.press('추가 요청하기');
    await app.press('이메일 쓰기');
    expect(openURL).toHaveBeenCalledWith(MAIL + encodeURIComponent('[PackPlanner] 장비 추가 요청: 없는텐트 & 3'));
  });
});
