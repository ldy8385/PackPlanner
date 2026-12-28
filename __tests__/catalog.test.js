/** 제품 목록을 서버에서 받아 쓰는 동작. 앱을 껐다 켜는 것까지 보려고 모듈을 새로 불러온다. */
const mockStore = new Map();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async key => mockStore.get(key) ?? null,
  setItem: async (key, value) => { mockStore.set(key, value); },
  removeItem: async key => { mockStore.delete(key); },
}));
const mockVersion = { version: '1.0.0' };
jest.mock('../package.json', () => mockVersion);

const bundled = require('../docs/products-v1.json');

const SEARCH = '브랜드나 제품 이름';
const NEW_BRAND = { key: 'newbrand', ko: '새브랜드', en: 'NewBrand', products: [['새텐트', 'New Tent', 'TENT', 1234]] };
const withNewBrand = { brands: [...bundled.brands, NEW_BRAND] };
const reply = (body, { status = 200, etag = '"1"' } = {}) => ({
  status,
  headers: { get: name => (name.toLowerCase() === 'etag' ? etag : null) },
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

let app;
/** 앱을 새로 켜고 장비 더하기를 연다. respond 가 없으면 연결이 끊긴 것이다 */
const openAddGear = async respond => {
  await app?.close();
  jest.resetModules();
  const fake = require('../jest/fakeFirebase');
  fake.reset();
  fake.write('users/u1/gears/g1', { id: 'g1', name: 'gear-1', category: 'TENT', weight: 1000, tags: [] });
  fake.signIn('u1');
  global.fetch = jest.fn(async (...args) => {
    if (!respond) throw new Error('offline');
    return respond(...args);
  });
  app = await require('../jest/appDriver').launch();
  await app.press('장비', -1);
  await app.press('장비 더하기');
};
const finds = async (query, name) => {
  await app.type(SEARCH, query);
  return app.has(name);
};

describe('서버의 제품 목록', () => {
  beforeEach(() => {
    mockStore.clear();
    mockVersion.version = '1.0.0';
  });
  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('새로 올린 브랜드와 제품이 앱을 새로 깔지 않아도 나온다', async () => {
    await openAddGear(() => reply(withNewBrand));
    expect(app.has('새브랜드')).toBe(true);
    expect(await finds('새브랜드', '새텐트')).toBe(true);
    expect(app.texts()).toContain('새브랜드, 텐트/쉘터, 1.2kg');
  });

  it('한 번 받은 목록은 연결이 없을 때도 쓰고, 안 바뀌었으면 다시 받지 않는다', async () => {
    await openAddGear(() => reply(withNewBrand));
    await openAddGear();
    expect(await finds('새브랜드', '새텐트')).toBe(true);
    await openAddGear(() => reply('', { status: 304 }));
    expect(global.fetch.mock.calls[0][1].headers).toEqual({ 'If-None-Match': '"1"' });
    expect(await finds('새브랜드', '새텐트')).toBe(true);
  });

  it.each([
    ['없는 쪽', '<html>404</html>', 404],
    ['깨진 파일', '{"brands": [', 200],
    ['모양이 다른 파일', { brands: [{ key: 'x' }, { products: 3 }, null] }, 200],
    ['제품이 뭉텅 빠진 파일', { brands: [NEW_BRAND] }, 200],
  ])('%s 을 받으면 앱에 든 목록을 그대로 쓴다', async (_, body, status) => {
    await openAddGear(() => reply(body, { status }));
    expect(await finds('헬리녹스 체어제로', '체어제로')).toBe(true);
    expect([...mockStore.keys()].filter(key => key.includes('product'))).toEqual([]);
  });

  it('이 앱이 모르는 분류나 잘못 적은 줄은 빼고 나머지를 쓴다', async () => {
    const products = [
      ['드론', 'Drone', 'DRONE', 500],
      ['음수', 'Minus', 'TENT', -1],
      ['이름뿐'],
      ...NEW_BRAND.products,
    ];
    await openAddGear(() => reply({ brands: [...bundled.brands, { ...NEW_BRAND, products }] }));
    await app.type(SEARCH, '새브랜드');
    expect(app.has('새텐트')).toBe(true);
    expect(['드론', '음수', '이름뿐'].filter(app.has)).toEqual([]);
  });

  it('앱을 새 판으로 올리면 예전에 받은 목록은 버린다', async () => {
    await openAddGear(() => reply(withNewBrand));
    mockVersion.version = '1.1.0';
    await openAddGear();
    expect(await finds('새브랜드', '새텐트')).toBe(false);
    expect(await finds('헬리녹스 체어제로', '체어제로')).toBe(true);
  });
});
