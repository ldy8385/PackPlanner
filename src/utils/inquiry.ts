import { Platform } from 'react-native';
import { Inquiry } from '../types';

export const INQUIRY_TYPES: Inquiry['type'][] = ['bug', 'idea', 'gear', 'other'];

export const isEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text);

/** 오류를 되짚는 데 필요한 앱과 휴대폰 정보 */
export const getDeviceInfo = (): Pick<Inquiry, 'appVersion' | 'os' | 'device'> => {
  const { Release, Manufacturer, Model } = Platform.constants as {
    Release?: string;
    Manufacturer?: string;
    Model?: string;
  };
  return {
    appVersion: require('../../package.json').version,
    os: `${Platform.OS} ${Release ?? Platform.Version}`,
    device: [Manufacturer, Model].filter(Boolean).join(' '),
  };
};
