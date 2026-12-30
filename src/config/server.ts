import { Platform } from 'react-native';

/** 웹 버전에는 아직 로그인이 없다. 계정과 사진처럼 서버가 있어야 하는 것은 이 값으로 감추고, 문의는 이메일로 받는다. */
export const hasServer = Platform.OS !== 'web';

/** 스토어에 공개한 연락처와 같은 주소 */
export const CONTACT_EMAIL = 'ldy8385ldy@gmail.com';
