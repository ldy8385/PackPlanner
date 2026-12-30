import { Linking } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { launch, settle } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';

const UID = 'u1';
const U = `users/${UID}`;
const at = (d, h = 12) => new Date(2026, 11, d, h).toISOString();
const photo = async name => {
  const path = `${U}/plans/p1/${name}`;
  await fake.storage().ref(path).putFile(`file://${name}`);
  return fake.storage().ref(path).getDownloadURL();
};
const plan = (id, extra) => ({
  id, name: `plan-${id}`, startDate: at(28), endDate: at(29), createdAt: at(1),
  destination: 'Seoul', type: 'BACKPACKING', isCompleted: false,
  items: [{ id: `i-${id}`, gearId: 'g1', isChecked: false, quantity: 1 }], ...extra,
});
const openPlan = async (app, name = 'plan-p1') => {
  await app.press(name);
};
const pickImage = uri =>
  launchImageLibrary.mockImplementation((_, cb) => cb({ assets: [{ uri }] }));

let app;
beforeEach(() => {
  jest.useFakeTimers({
    now: new Date(2026, 11, 27, 9),
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate',
      'clearImmediate', 'nextTick', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
  fake.reset();
  fake.write(`${U}/gears/g1`, { id: 'g1', name: 'gear-1', category: 'TENT', weight: 1000, tags: [] });
  fake.write(`${U}/plans/p1`, plan('p1'));
  fake.signIn(UID);
  global.fetch = jest.fn(async () => { throw new Error('offline'); });
});
afterEach(async () => {
  await app?.close();
  jest.useRealTimers();
});

describe('저장된 데이터', () => {
  it('계획을 수정해도 사진이 남는다', async () => {
    const url = await photo('a.jpg');
    fake.write(`${U}/plans/p1/photos`, [url]);
    app = await launch();
    await openPlan(app);
    await app.menu('캠핑 고치기');
    await app.press('저장');
    expect(fake.read(`${U}/plans/p1/photos`)).toEqual([url]);
  });

  it('삭제한 계획은 앱을 다시 켜도 돌아오지 않고 사진 파일도 지워진다', async () => {
    fake.write(`${U}/plans/p1/photos`, [await photo('a.jpg')]);
    app = await launch();
    await openPlan(app);
    await app.menu('캠핑 지우기');
    await app.press('지우기', -1);
    await app.close();
    app = await launch();
    expect(app.has('plan-p1')).toBe(false);
    expect(fake.state.files).toEqual({});
  });

  it('사진을 지운 뒤 새로 올려도 남은 사진이 바뀌지 않는다', async () => {
    const urls = [await photo('photo_0.jpg'), await photo('photo_1.jpg'), await photo('photo_2.jpg')];
    fake.write(`${U}/plans/p1/photos`, urls);
    app = await launch();
    await openPlan(app);
    const remove = async url => {
      await app.pressImage(url);
      await app.press('icon:delete-outline');
      await app.press('지우기', -1);
    };
    await remove(urls[0]);
    pickImage('file://new.jpg');
    await app.press('icon:plus');
    const saved = fake.read(`${U}/plans/p1/photos`);
    expect(saved.map(fake.fileAt)).toEqual(['file://photo_1.jpg', 'file://photo_2.jpg', 'file://new.jpg']);
    await remove(urls[1]);
    expect(Object.values(fake.state.files).sort()).toEqual(['file://new.jpg', 'file://photo_2.jpg']);
  });

  it('데이터를 초기화하면 화면과 사진도 비고, 이후 저장으로 되살아나지 않는다', async () => {
    fake.write(`${U}/plans/p1/photos`, [await photo('a.jpg')]);
    app = await launch();
    await app.press('icon:account-outline');
    await app.press('데이터 관리');
    await app.press('데이터 초기화');
    await app.press('데이터 초기화', -1);
    await app.press('확인', -1);
    await app.back();
    await app.back();
    expect(app.has('새 캠핑')).toBe(true);
    expect(app.has('plan-p1')).toBe(false);
    expect(fake.read(`${U}/plans`)).toBeUndefined();
    expect(fake.state.files).toEqual({});
  });
});

it('가방 안의 파우치를 삭제해도 파우치에 든 장비는 계획에 남는다', async () => {
  const item = (id, gearId, parentId) => ({ id, gearId, parentId, isChecked: false, quantity: 1 });
  fake.write(`${U}/gears/bag`, { id: 'bag', name: 'bag', category: 'BAG', weight: 1, tags: [], container: true });
  fake.write(`${U}/gears/pouch`, { id: 'pouch', name: 'pouch', category: 'POUCH', weight: 1, tags: [], container: true });
  fake.write(`${U}/plans/p1/items`, [item('a', 'bag'), item('b', 'pouch', 'a'), item('c', 'g1', 'b')]);
  app = await launch();
  await app.press('장비', -1);
  await app.press('pouch');
  await app.menu('장비 지우기');
  await app.press('지우기', -1);
  await app.press('캠핑');
  await openPlan(app);
  expect(app.has('pouch')).toBe(false);
  await app.press('장비 보기');
  expect(app.has('gear-1')).toBe(true);
  await app.press('icon:checkbox-blank-circle-outline'); // 체크하면 계획이 다시 저장된다
  expect(Object.values(fake.read(`${U}/plans/p1/items`)).map(i => i.gearId)).toEqual(['bag', 'g1']);
});

describe('계정 삭제', () => {
  const removeAccount = async () => {
    app = await launch();
    await app.press('icon:account-outline');
    await app.press('계정 삭제');
    await app.press('삭제', -1);
  };

  it('데이터와 사진을 모두 지운다', async () => {
    fake.write(`${U}/plans/p1/photos`, [await photo('a.jpg')]);
    fake.state.files[`${U}/gears/g1.jpg`] = 'file://gear.jpg';
    await removeAccount();
    expect(fake.read(U)).toBeUndefined();
    expect(fake.state.files).toEqual({});
    expect(fake.state.user).toBeNull();
  });

  it('로그인한 지 오래됐으면 다시 인증한 뒤 지운다', async () => {
    fake.state.signedInRecently = false;
    await removeAccount();
    expect(fake.state.user).toBeNull();
  });

  it('다시 인증하지 못하면 데이터를 건드리지 않는다', async () => {
    fake.state.signedInRecently = false;
    fake.state.failReauth = true;
    await removeAccount();
    expect(fake.read(`${U}/plans/p1`)).toBeDefined();
    expect(app.has('계정 삭제에 실패했습니다. 다시 로그인 후 시도해 주세요.')).toBe(true);
  });
});

describe('오프라인과 저장 실패', () => {
  it('오프라인에서 계획을 저장해도 "저장 중"에 멈추지 않는다', async () => {
    app = await launch();
    fake.state.offline = true;
    await openPlan(app);
    await app.menu('캠핑 고치기');
    await app.type('예: 주말 캠핑', 'renamed');
    await app.press('저장');
    expect(app.has('저장 중...')).toBe(false);
    expect(app.has('캠핑 고치기')).toBe(false);
    expect(fake.read(`${U}/plans/p1/name`)).toBe('renamed');
  });

  it('오프라인에서 장비를 저장해도 "저장 중"에 멈추지 않는다', async () => {
    app = await launch();
    fake.state.offline = true;
    await app.press('장비', -1);
    await app.press('gear-1');
    await app.press('icon:pencil-outline');
    await app.press('icon:close'); // 취소 후 다시 열어도 동작
    await app.press('icon:pencil-outline');
    await app.type('예: 등산화', 'gear-x');
    await app.press('저장');
    expect(app.has('저장 중...')).toBe(false);
  });

  it('계획 저장이 거절되면 알려 준다', async () => {
    app = await launch();
    fake.state.failWrites = true;
    await openPlan(app);
    await app.menu('캠핑 고치기');
    await app.press('저장');
    expect(app.texts().some(t => t.startsWith('저장에 실패했습니다.'))).toBe(true);
  });

  it('장비 사진을 올리지 못하면 알려 주고 입력 화면을 닫지 않는다', async () => {
    app = await launch();
    fake.state.failUploads = true;
    await app.press('장비', -1);
    await app.press('gear-1');
    await app.press('icon:pencil-outline');
    pickImage('file://new.jpg');
    await app.press('icon:camera-outline');
    await app.press('저장');
    expect(app.texts().some(t => t.startsWith('저장에 실패했습니다.'))).toBe(true);
    expect(app.has('장비 고치기')).toBe(true);
    expect(app.has('저장 중...')).toBe(false);
  });
});

describe('날짜', () => {
  it.each([
    ['전날 오전', 27, 9, 'D-1'],
    ['전날 밤', 27, 23, 'D-1'],
    ['당일 오전', 28, 9, 'D-Day'],
    ['당일 밤', 28, 23, 'D-Day'],
    ['다음 날 오전', 29, 9, 'D+1'],
  ])('%s의 D-day', async (_, day, hour, expected) => {
    jest.setSystemTime(new Date(2026, 11, day, hour));
    app = await launch();
    expect(app.has(expected)).toBe(true);
  });

  it('일정과 같은 날짜의 날씨를 한국 시간 기준으로 보여 준다', async () => {
    fake.write(`${U}/plans/p1/location`, { name: 'Seoul', latitude: 37.5, longitude: 127 });
    // 날짜마다 기온이 다르게: 한국 날짜 N일은 N도
    const list = [];
    for (let i = 0; i < 40; i++) {
      const d = new Date(Date.UTC(2026, 11, 27, i * 3));
      const day = d.getDate();
      list.push({
        dt: d.getTime() / 1000,
        dt_txt: d.toISOString().slice(0, 19).replace('T', ' '),
        main: { temp: day, humidity: 50 },
        weather: [{ description: 'clear', icon: '01d' }],
      });
    }
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ list }) }));
    app = await launch();
    await openPlan(app);
    await settle();
    const t = app.texts();
    expect(t.filter(x => /\([일월화수목금토]\)/.test(x))).toEqual(['28일 (월)', '29일 (화)']);
    expect(t.filter(x => x.includes('° ~ '))).toEqual(['28° ~ 28°', '29° ~ 29°']);
  });

  it('캘린더로 내보내면 종일 일정이 된다', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    app = await launch();
    await openPlan(app);
    await app.menu('캘린더에 넣기');
    expect(open.mock.calls[0][0]).toContain('dates=20261228/20261230');
  });
});

it('캠핑 상세에서 뒤로 가면 첫 화면이고, 한 번 더 누르면 앱을 끌지 묻는다', async () => {
  app = await launch();
  await app.press('plan-p1');
  expect(await app.back()).toBe(true);
  expect(app.has('icon:dots-vertical')).toBe(false);
  expect(await app.back()).toBe(true);
  expect(app.has('앱 종료')).toBe(true);
});

describe('장비가 하나도 없는 사람', () => {
  const ERROR = '데이터를 불러오지 못했습니다.\n네트워크 연결을 확인해주세요.';
  const NOTICE = '기본 장비를 넣어 두었습니다';
  beforeEach(() => {
    fake.write(`${U}/gears`, null);
    fake.write('defaults/gears', [null, { id: '1', name: 'gas-1', category: 'COOKING', weight: 211, tags: [] }]);
  });

  it('처음 켜면 기본 장비를 받는다', async () => {
    fake.write(`${U}/plans`, null);
    app = await launch();
    expect([NOTICE, ERROR].map(app.has)).toEqual([true, false]);
    await app.press('장비 보기');
    expect(app.has('gas-1')).toBe(true);
    expect(Object.values(fake.read(`${U}/gears`)).map(g => g.name)).toEqual(['gas-1']);
  });

  it('기본 장비를 못 받아도 오류 없이 만들어 둔 캠핑이 나온다', async () => {
    fake.state.deniedPath = 'defaults';
    app = await launch();
    expect(['plan-p1', ERROR].map(app.has)).toEqual([true, false]);
  });

  it('기본 장비를 못 받았으면 넣어 두었다고 하지 않는다', async () => {
    fake.state.deniedPath = 'defaults';
    fake.write(`${U}/plans`, null);
    app = await launch();
    expect(['첫 캠핑 만들기', NOTICE, ERROR].map(app.has)).toEqual([true, false, false]);
  });

  it('내 자료를 못 읽으면 그대로 오류를 알린다', async () => {
    fake.state.deniedPath = U;
    app = await launch();
    expect(app.has(ERROR)).toBe(true);
  });
});
