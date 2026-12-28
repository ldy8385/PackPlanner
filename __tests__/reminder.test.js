import { Linking, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import fake from '../jest/fakeFirebase';
import i18n from '../src/i18n';
import { at, item, plan, seedApp, U } from '../jest/seededApp';

let mockPicked;
jest.mock('react-native-date-picker', () => ({
  __esModule: true,
  // 시각을 고르고 확인을 누른 것으로 친다
  default: ({ open, onConfirm }) =>
    open ? require('react').createElement(require('react-native').Text, { onPress: () => onConfirm(mockPicked) }, '시각 확인') : null,
}));

const { Reminders } = NativeModules;
/** 휴대폰에 마지막으로 맞춰 둔 알림. 아직 맞춘 적이 없으면 undefined */
const scheduled = () => {
  const call = Reminders.replaceAll.mock.calls.at(-1);
  return call && JSON.parse(call[0]).map(({ at: time, ...rest }) => ({ ...rest, at: new Date(time).toString().slice(0, 21) }));
};
const text = () => scheduled().map(r => `${r.at} ${r.title}: ${r.body}`);

describe('출발 전 알림', () => {
  const { open } = seedApp();
  let app;
  const openSetting = async () => {
    app = await open('icon:account-outline', '출발 전 알림');
    return app;
  };
  const turnOn = async () => {
    await openSetting();
    await app.press('알림 받기');
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    Platform.OS = 'android';
    Object.defineProperty(Platform, 'Version', { value: 34, configurable: true });
    Reminders.isAllowed.mockResolvedValue(true);
    PermissionsAndroid.request = jest.fn(async () => 'granted');
  });

  it('켜기 전에는 아무것도 예약하지 않고 허락도 묻지 않는다', async () => {
    await openSetting();
    expect(scheduled()).toEqual([]);
    expect(PermissionsAndroid.request).not.toHaveBeenCalled();
  });

  it('켜면 하루 전 저녁 8시에 남은 짐을 알린다', async () => {
    await turnOn();
    expect(PermissionsAndroid.request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS');
    expect(text()).toEqual(['Wed Dec 30 2026 20:00 plan-p1: 내일 출발합니다. 아직 2개를 안 챙겼습니다.']);
  });

  it('며칠 전인지와 시각을 고르면 그때로 바뀌고, 앱을 다시 켜도 그대로다', async () => {
    await turnOn();
    await app.press('사흘 전');
    expect(text()).toEqual(['Mon Dec 28 2026 20:00 plan-p1: 사흘 뒤 출발합니다. 아직 2개를 안 챙겼습니다.']);
    mockPicked = new Date(2026, 0, 1, 7, 30);
    await app.press('오후 8:00');
    await app.press('시각 확인');
    await app.press('당일');
    const expected = ['Thu Dec 31 2026 07:30 plan-p1: 오늘 출발합니다. 아직 2개를 안 챙겼습니다.'];
    expect(text()).toEqual(expected);
    await app.close();
    jest.clearAllMocks();
    app = await open('icon:account-outline');
    expect(text()).toEqual(expected);
    expect(app.has('당일 오전 7:30')).toBe(true);
  });

  it('짐을 챙기면 알림의 개수도 줄고, 다 챙기면 그렇게 알린다', async () => {
    await turnOn();
    await app.dismiss();
    await app.back();
    await app.press('장비 보기');
    await app.press('tarp-1');
    expect(text()[0]).toContain('아직 1개를 안 챙겼습니다.');
    await app.press('bag-1');
    expect(text()[0]).toContain('내일 출발합니다. 짐은 다 챙겼습니다.');
  });

  it('이미 지난 때, 철수를 끝낸 캠핑은 빼고, 빈 목록은 비었다고 알린다', async () => {
    fake.write(`${U}/plans/p2`, plan('p2', at(12, 28), at(12, 29)));
    fake.write(`${U}/plans/p3`, plan('p3', at(12, 27), at(12, 28), [item('i1', 'g1')]));
    fake.write(`${U}/plans/p4`, { ...plan('p4', at(12, 30), at(12, 31), [item('i1', 'g1')]), isPackedUp: true });
    await turnOn();
    expect(text()).toEqual([
      'Sun Dec 27 2026 20:00 plan-p2: 내일 출발합니다. 짐 목록이 비어 있습니다.',
      'Wed Dec 30 2026 20:00 plan-p1: 내일 출발합니다. 아직 2개를 안 챙겼습니다.',
    ]);
  });

  it('늦게 울려도 그날 안에만 띄우도록 끝나는 때를 함께 넘긴다', async () => {
    await turnOn();
    expect(new Date(scheduled()[0].until)).toEqual(new Date(2026, 11, 31));
  });

  it('허락하지 않으면 켜지지 않고, 휴대폰 설정을 열 수 있다', async () => {
    Reminders.isAllowed.mockResolvedValue(false);
    Linking.openSettings = jest.fn();
    await turnOn();
    expect(scheduled()).toEqual([]);
    expect(app.has('휴대폰 설정에서 알림이 꺼져 있습니다.')).toBe(true);
    await app.press('설정 열기');
    expect(Linking.openSettings).toHaveBeenCalled();
  });

  it('끄거나 로그아웃하면 예약을 모두 거둔다', async () => {
    await turnOn();
    await app.press('알림 받기');
    expect(scheduled()).toEqual([]);
    await app.press('알림 받기');
    expect(scheduled()).toHaveLength(1);
    await app.dismiss();
    await app.press('로그아웃');
    await app.press('로그아웃', -1);
    expect(scheduled()).toEqual([]);
  });

  it('자료를 불러오지 못했으면 이미 예약한 알림을 건드리지 않는다', async () => {
    await turnOn();
    await app.close();
    jest.clearAllMocks();
    fake.state.deniedPath = `${U}/plans`;
    app = await open();
    expect(scheduled()).toBeUndefined();
  });

  it('영어로 바꾸면 알림도 영어로 온다', async () => {
    await i18n.changeLanguage('en');
    fake.write(`${U}/plans/p2`, plan('p2', at(12, 29), at(12, 29), [item('i1', 'g1')]));
    app = await open('icon:account-outline', 'Departure reminder');
    await app.press('Remind me');
    expect(text()).toEqual([
      'Mon Dec 28 2026 20:00 plan-p2: You leave tomorrow. 1 item still to pack.',
      'Wed Dec 30 2026 20:00 plan-p1: You leave tomorrow. 2 items still to pack.',
    ]);
  });

  describe('알림을 누르면', () => {
    let urlListener;
    beforeEach(() => {
      Linking.addEventListener = jest.fn((_, listener) => {
        urlListener = listener;
        return { remove: () => {} };
      });
    });
    afterEach(() => Linking.getInitialURL.mockResolvedValue(null));

    it('꺼져 있던 앱은 그 캠핑의 장비 보기로 열리고, 뒤로 가면 캠핑이 나온다', async () => {
      Linking.getInitialURL.mockResolvedValue('packplanner://trip/p1');
      app = await open();
      expect(app.has('2개 남음')).toBe(true);
      await app.back();
      expect(app.has('장비 고르기') || app.has('장비 보기')).toBe(true);
    });

    it('적던 화면은 그대로 두고 그 위에 연다', async () => {
      app = await open('plan-p1', 'icon:dots-vertical', '캠핑 고치기');
      await app.type('예: 주말 캠핑', '새 이름');
      await require('react-test-renderer').act(async () => urlListener({ url: 'packplanner://trip/p1' }));
      expect(app.has('2개 남음')).toBe(true);
      await app.back();
      await app.back();
      expect(await app.input('예: 주말 캠핑')).toBe('새 이름');
    });

    it('지운 캠핑이면 그냥 앱이 열린다', async () => {
      Linking.getInitialURL.mockResolvedValue('packplanner://trip/gone');
      app = await open();
      expect(app.has('plan-p1')).toBe(true);
    });
  });

  it('알림 기능이 없는 기기에서는 설정이 보이지 않는다', async () => {
    delete NativeModules.Reminders;
    app = await open('icon:account-outline');
    expect(app.has('출발 전 알림')).toBe(false);
    NativeModules.Reminders = Reminders;
  });
});
