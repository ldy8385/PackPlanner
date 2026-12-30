import { Platform } from 'react-native';

/** 웹 버전에는 아직 로그인이 없다. 계정, 사진, 문의처럼 서버가 있어야 하는 것은 이 값으로 감춘다. */
export const hasServer = Platform.OS !== 'web';
