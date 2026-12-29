import fake from '../jest/fakeFirebase';
import { U, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;
const openPlan = async () => { app = await screens.openPlan(); };

describe('장소', () => {
  const NAME = '선자령 정상';
  const ADDRESS = '강원 평창군 대관령면 횡계리 산 1';
  const MOVED = '강원 강릉시 성산면 보광리 2';
  const saved = () => fake.read(`${U}/plans/p1`);
  const editPlan = async () => {
    await openPlan();
    await app.menu('캠핑 고치기');
  };
  const pickPlace = async () => {
    await app.press('Seoul');
    await app.type('장소 검색...', '선자령');
    await app.wait(350);
    await app.press(NAME);
  };

  beforeEach(() => {
    global.fetch = jest.fn(async url => {
      if (!url.includes('dapi.kakao.com')) { throw new Error('offline'); }
      const documents = url.includes('coord2address')
        ? [{ address: { address_name: MOVED } }]
        : url.includes('search/address') ? []
        : [{ id: '1', place_name: NAME, address_name: ADDRESS, x: '128.75', y: '37.72' }];
      return { json: async () => ({ documents }) };
    });
  });

  it('검색해서 고르면 이름과 주소를 함께 저장하고, 상세에도 둘 다 나온다', async () => {
    await editPlan();
    await pickPlace();
    // 고른 곳으로 지도가 움직이고 멈추면서 좌표가 조금 어긋나 돌아온다
    await app.moveMap(37.72004, 128.75003);
    await app.press('선택');
    await app.press('저장');
    expect(saved().destination).toBe(NAME);
    expect(saved().location).toEqual({ name: NAME, address: ADDRESS, latitude: 37.72, longitude: 128.75 });
    if (!app.has('장비 고르기')) { await app.press('plan-p1'); }
    expect([NAME, ADDRESS].map(app.has)).toEqual([true, true]);
  });

  it('고른 뒤 지도를 다른 곳으로 옮기면 옮긴 곳의 주소가 저장된다', async () => {
    await editPlan();
    await pickPlace();
    await app.moveMap(37.75, 128.8);
    await app.press('선택');
    await app.press('저장');
    expect(saved().location).toEqual({ name: MOVED, address: MOVED, latitude: 37.75, longitude: 128.8 });
  });

  it('이름 자리에 주소가 들어 있는 예전 계획은 주소가 한 번만 나오고, 저장해도 그대로다', async () => {
    const location = { name: ADDRESS, address: ADDRESS, latitude: 37.72, longitude: 128.75 };
    fake.write(`${U}/plans/p1/destination`, ADDRESS);
    fake.write(`${U}/plans/p1/location`, location);
    await openPlan();
    const count = () => app.texts().filter(s => s === ADDRESS).length;
    // 상세에 하나, 같은 화면에 숨겨 둔 공유 이미지 지도에 하나
    expect(count()).toBe(2);
    await app.menu('캠핑 고치기');
    expect(count()).toBe(1);
    await app.press('저장');
    expect(saved().destination).toBe(ADDRESS);
    expect(saved().location).toEqual(location);
  });

  it('고른 뒤에는 검색 목록이 다시 펼쳐지지 않고, 글자를 고치면 다시 찾는다', async () => {
    await editPlan();
    await pickPlace();
    await app.wait(400);
    // 아래쪽 안내에 하나만 있고 목록에는 없다
    expect(app.texts().filter(s => s === NAME)).toHaveLength(1);
    await app.type('장소 검색...', '선자');
    await app.wait(400);
    expect(app.texts().filter(s => s === NAME)).toHaveLength(2);
  });

  describe('주소로 찾기', () => {
    const LOT = '경기 가평군 북면 백둔리 123-4';
    const LOT_FOUND = [{ address_name: LOT, address_type: 'REGION_ADDR', x: '127.45', y: '37.89' }];
    const PLACE_FOUND = [{ id: '1', place_name: NAME, address_name: ADDRESS, x: '128.75', y: '37.72' }];
    const FAILED = '장소를 검색하지 못했습니다.\n잠시 후 다시 검색해 주세요.';
    // documents 가 없으면 카카오가 요청을 거절한 것이다
    const searchLot = async ({ places, addresses }) => {
      global.fetch = jest.fn(async url => ({
        json: async () => ({ documents: url.includes('search/address') ? addresses : places }),
      }));
      await editPlan();
      await app.press('Seoul');
      await app.type('장소 검색...', '백둔리 123-4');
      await app.wait(350);
    };

    it('등록된 장소가 없는 주소도 나오고, 고르면 저장된다', async () => {
      await searchLot({ places: [], addresses: LOT_FOUND });
      // 이름과 주소가 같으니 한 번만 보여 준다
      expect(app.texts().filter(s => s === LOT)).toHaveLength(1);
      await app.press(LOT);
      await app.press('선택');
      await app.press('저장');
      expect(saved().destination).toBe(LOT);
      expect(saved().location).toEqual({ name: LOT, address: LOT, latitude: 37.89, longitude: 127.45 });
    });

    it('주소를 장소보다 위에 보여 준다', async () => {
      await searchLot({ places: PLACE_FOUND, addresses: LOT_FOUND });
      expect(app.texts().filter(s => [LOT, NAME].includes(s))).toEqual([LOT, NAME]);
    });

    it('번지 없이 동네 이름만 넣으면 주소는 세 개까지만 나온다', async () => {
      const towns = ['서울 관악구', '경기 과천시', '경기 안산시 단원구', '전북 익산시'].map(city => `${city} 중앙동`);
      const addresses = towns.map(address_name => ({ address_name, address_type: 'REGION', x: '127', y: '37' }));
      await searchLot({ places: PLACE_FOUND, addresses });
      expect(app.texts().filter(s => [...towns, NAME].includes(s))).toEqual([...towns.slice(0, 3), NAME]);
    });

    it('한쪽 요청만 실패하면 다른 쪽에서 찾은 것을 보여 준다', async () => {
      await searchLot({ places: PLACE_FOUND });
      expect([NAME, FAILED].map(app.has)).toEqual([true, false]);
    });

    it('한쪽 요청이 실패했고 다른 쪽에서도 못 찾았으면 실패했다고 알린다', async () => {
      await searchLot({ places: [] });
      expect(app.has(FAILED)).toBe(true);
    });
  });

  it('검색이 실패한 것과 결과가 없는 것을 구분해서 알려 준다', async () => {
    const FAILED = '장소를 검색하지 못했습니다.\n잠시 후 다시 검색해 주세요.';
    const NONE = '결과를 찾을 수 없습니다';
    const search = async reply => {
      global.fetch = jest.fn(reply);
      await app.type('장소 검색...', `선자령${Math.random()}`);
      await app.wait(400);
      return [FAILED, NONE].map(app.has);
    };
    await editPlan();
    await app.press('Seoul');
    expect(await search(async () => ({ json: async () => ({ errorType: 'ApiError' }) }))).toEqual([true, false]);
    expect(await search(async () => ({ json: async () => ({ documents: [] }) }))).toEqual([false, true]);
    expect(await search(async () => { throw new Error('offline'); })).toEqual([true, false]);
  });

  it('저장한 장소를 다시 열면 지도가 그곳에서 시작하고, 그대로 고르면 바뀌는 것이 없다', async () => {
    const location = { name: NAME, address: ADDRESS, latitude: 37.72, longitude: 128.75 };
    fake.write(`${U}/plans/p1/destination`, NAME);
    fake.write(`${U}/plans/p1/location`, location);
    await editPlan();
    await app.press(NAME);
    await app.wait(400);
    expect(app.mapCenter()).toEqual([37.72, 128.75]);
    // 뒤의 수정 화면과 아래쪽 안내에만 있고, 목록이 지도를 가리지 않는다
    expect(app.texts().filter(s => s === NAME)).toHaveLength(2);
    await app.press('선택');
    await app.press('저장');
    expect(saved().location).toEqual(location);
  });

  describe('주소가 없는 곳', () => {
    const VILLAGE = '인천광역시 옹진군 덕적면 굴업리';
    // 바닷가나 매립지는 마을 이름만, 해외는 그것도 오지 않는다
    const reply = areas => {
      global.fetch = jest.fn(async url => ({
        json: async () => (url.includes('coord2regioncode') ? { documents: areas } : { documents: [] }),
      }));
    };

    it('번지가 없으면 마을 이름을 넣는다', async () => {
      reply([{ region_type: 'B', address_name: VILLAGE }, { region_type: 'H', address_name: '인천광역시 옹진군 덕적면' }]);
      await editPlan();
      await app.press('Seoul');
      await app.moveMap(37.187, 125.985);
      await app.press('선택');
      await app.press('저장');
      expect(saved().location).toEqual({ name: VILLAGE, address: VILLAGE, latitude: 37.187, longitude: 125.985 });
    });
  });

  it('지도를 옮긴 뒤 주소를 찾는 동안에는 고를 수 없어, 옮기기 전 주소가 저장되지 않는다', async () => {
    let answer;
    const { fetch } = global;
    await editPlan();
    await pickPlace();
    global.fetch = jest.fn(url => new Promise(done => { answer = () => done(fetch(url)); }));
    await app.moveMap(37.75, 128.8);
    expect([app.has(ADDRESS), app.has('주소 확인 중...'), app.canPress('선택')]).toEqual([false, true, false]);
    answer();
    await app.wait(50);
    expect([app.has(MOVED), app.canPress('선택')]).toEqual([true, true]);
  });

  it('장소가 없으면 지도는 서울에서 시작한다', async () => {
    await editPlan();
    await app.press('Seoul');
    expect(app.mapCenter()).toEqual([37.5665, 126.978]);
  });
});

it('달력은 고른 시작일이 있는 달로 열린다', async () => {
  const start = new Date(2027, 1, 10, 12).toISOString();
  fake.write(`${U}/plans/p1`, plan('p1', start, start));
  await openPlan();
  await app.menu('캠핑 고치기');
  await app.press('2월 10일 수요일');
  expect(['2월', '2027'].map(app.has)).toEqual([true, true]);
  expect(app.has('12월')).toBe(false);
});

it('한국어에서는 달력의 달과 요일도 한국어로 나온다', async () => {
  await openPlan();
  await app.menu('캠핑 고치기');
  await app.press('12월 31일 목요일');
  expect(['12월', '일', '월', '토'].map(app.has)).toEqual([true, true, true, true]);
  expect(['December', 'Sun', 'Sat'].map(app.has)).toEqual([false, false, false]);
  await app.press('12월');
  expect(app.has('월 선택 · 2026')).toBe(true);
  await app.press('2월');
  await app.press('2026');
  expect(app.has('연도 선택')).toBe(true);
});
