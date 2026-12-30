/* eslint-env jest */
jest.mock('@react-native-firebase/database', () => require('./fakeFirebase').database);
jest.mock('@react-native-firebase/storage', () => require('./fakeFirebase').storage);
jest.mock('@react-native-firebase/auth', () => require('./fakeFirebase').auth);
jest.mock('@react-native-firebase/crashlytics', () => () => ({ recordError: () => {} }));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: () => {},
    hasPlayServices: async () => true,
    signIn: async () => ({ type: 'success', data: { idToken: 'token' } }),
    signInSilently: async () => ({ type: 'success', data: { idToken: 'token' } }),
    revokeAccess: async () => {},
  },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: ({ name }) =>
    require('react').createElement(require('react-native').Text, null, `icon:${name}`),
}));
jest.mock('react-native-google-mobile-ads', () => ({
  BannerAd: () => null,
  BannerAdSize: {},
  TestIds: {},
}));
jest.mock('react-native-fast-image', () => {
  const { Image } = require('react-native');
  const FastImage = props => require('react').createElement(Image, { source: props.source });
  FastImage.priority = {};
  FastImage.resizeMode = {};
  return FastImage;
});
require('react-native').NativeModules.Reminders = {
  replaceAll: jest.fn(),
  isAllowed: jest.fn(async () => true),
};
jest.mock('react-native-date-picker', () => () => null);
jest.mock('react-native-webview', () => ({ WebView: () => null }));
jest.mock('react-native-image-picker', () => ({ launchImageLibrary: jest.fn() }));
jest.mock('react-native-share', () => ({ open: jest.fn() }));
jest.mock('react-native-view-shot', () => ({
  __esModule: true,
  default: require('react').forwardRef(({ children }, _ref) => children),
  captureRef: jest.fn(async () => '/tmp/share.png'),
}));
jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: require('react-native').View,
    SafeAreaInsetsContext: require('react').createContext(insets),
    useSafeAreaInsets: () => insets,
  };
});
// 진짜 서버에서 제품 목록을 받으면 아직 올리지 않은 목록을 덮는다. 받는 것을 보는 시험은 따로 넣는다
global.fetch = async () => { throw new Error('offline'); };
