import AsyncStorage from '@react-native-async-storage/async-storage';
import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import source from '../docs/products-v1.json';
import { getCatalog, getManufacturerName, searchProducts } from '../src/data/catalog';
import { GearCategory } from '../src/types';

const U = 'users/u1';
const { brands: allBrands, products } = getCatalog();
const nameOf = key => getManufacturerName(key, 'ko');
const search = query => searchProducts(getCatalog(), query);
const find = query => search(query).map(p => p.ko);

describe('제품 목록', () => {
  // 푸시하면 깔려 있는 앱에 바로 나간다. 앱은 잘못 적은 줄을 말없이 빼므로 여기서 잡는다
  it('모든 줄의 이름, 분류, 무게가 올바르다', () => {
    const rows = source.brands.flatMap(b => b.products || []);
    const bad = rows.filter(([ko, en, category, weight = 0, ...rest]) =>
      !ko?.trim() || !en?.trim() || rest.length > 0 ||
      !Object.values(GearCategory).includes(category) ||
      !Number.isInteger(weight) || weight < 0 || weight > 80000);
    expect(bad).toEqual([]);
    expect(products).toHaveLength(rows.length);
  });

  it('모든 브랜드에 이름이 있고 한 번씩만 나온다', () => {
    expect(allBrands).toHaveLength(source.brands.length);
    expect(new Set(allBrands.map(b => b.key)).size).toBe(allBrands.length);
  });

  it('같은 제품이 두 번 나오지 않는다', () => {
    const count = key => new Set(products.map(key)).size;
    expect(count(p => p.id)).toBe(products.length);
    expect(count(p => `${p.brand}:${p.ko}`)).toBe(products.length);
  });

  it('한글, 영문, 띄어쓰기와 관계없이 찾는다', () => {
    expect(find('체어 제로')).toContain('체어제로');
    expect(find('chairzero')).toContain('체어제로');
    expect(find('헬리녹스 제로')).toContain('체어제로');
    expect(find('니모 텐서')).toContain('텐서 트레일 레귤러');
    expect(find('어썸홀리데이 게브')).toEqual(['게브 에어', '게브 에어 와이드']);
    expect(find('엑스패드 6.5r')).toContain('울트라 6.5R M');
    expect(find('nemo 체어')).not.toContain('체어제로');
    expect(find('없는제품')).toEqual([]);
  });

  it('이너가 두 벌 오는 텐트는 이너마다 따로 나온다', () => {
    const weights = query => Object.fromEntries(search(query).map(p => [p.ko, p.weight]));
    expect(weights('어썸홀리데이 래디언스')).toEqual({
      '래디언스 2P UL (솔리드 이너)': 1985,
      '래디언스 2P UL (메쉬 이너)': 1940,
    });
    expect(weights('어썸홀리데이 스위프트')).toEqual({
      '스위프트 UL 2 (솔리드 이너)': 1500,
      '스위프트 UL 2 (메쉬 이너)': 1415,
    });
    expect(weights('어썸홀리데이 문헤일로')).toEqual({
      '문헤일로 (솔리드 스킨)': 2635,
      '문헤일로 (메쉬 스킨)': 2690,
    });
  });
});

describe('장비 더하기', () => {
  const SEARCH = '브랜드나 제품 이름';
  let app;
  const added = () => Object.values(fake.read(`${U}/gears`)).filter(g => g.id !== 'g1');
  beforeEach(async () => {
    fake.reset();
    fake.write(`${U}/gears/g1`, { id: 'g1', name: 'gear-1', category: 'TENT', weight: 1000, tags: [] });
    fake.signIn('u1');
    app = await launch();
    await app.press('장비', -1);
    await app.press('장비 더하기');
  });
  afterEach(() => app.close());

  it('무게 안내는 처음 열 때만 저절로 나오고, 그 뒤에는 제목 옆 단추로 연다', async () => {
    const reopen = async () => {
      await app.press('icon:close');
      await app.press('장비 더하기');
    };
    await AsyncStorage.clear();
    await reopen();
    expect(app.has('무게 안내')).toBe(true);
    await app.press('확인');
    expect(app.has('무게 안내')).toBe(false);
    await reopen();
    expect(app.has('무게 안내')).toBe(false);
    await app.press('icon:information-outline');
    expect(app.has('무게 안내')).toBe(true);
  });

  it('누르는 대로 이름, 제조사, 분류, 무게가 저장되고 여러 개를 이어 더한다', async () => {
    await app.type(SEARCH, '헬리녹스 체어제로');
    await app.press('체어제로');
    expect(app.has('더했음')).toBe(true);
    await app.type(SEARCH, '니모 텐서 트레일 레귤러');
    await app.press('텐서 트레일 레귤러');
    expect(added()).toEqual([
      expect.objectContaining({ name: '체어제로', manufacturer: 'helinox', category: 'CHAIR', weight: 531 }),
      expect.objectContaining({ name: '텐서 트레일 레귤러', manufacturer: 'nemo', category: 'MAT' }),
    ]);
    await app.press('2개 더하고 닫기');
    expect(['gear-1', '체어제로', '텐서 트레일 레귤러'].filter(s => !app.has(s))).toEqual([]);
    expect(app.has('더했음')).toBe(false);
  });

  it('한 번 더 누르면 도로 빠진다', async () => {
    await app.type(SEARCH, '헬리녹스 체어제로');
    await app.press('체어제로');
    await app.press('체어제로');
    expect(added()).toEqual([]);
    expect(app.has('더했음')).toBe(false);
    expect(app.texts().some(s => s.endsWith('더하고 닫기'))).toBe(false);
  });

  it('무게를 모르는 제품은 무게 자리를 비워 두고 더한다', async () => {
    await app.type(SEARCH, '말라코프스키 울트라라이트 3 500 L');
    expect(app.has('말라코프스키, 침낭')).toBe(true);
    await app.press('울트라라이트 3 500 L');
    expect(added()).toEqual([expect.objectContaining({ name: '울트라라이트 3 500 L', weight: 0 })]);
  });

  it('배낭은 다른 장비를 넣을 수 있게 저장된다', async () => {
    const bag = products.find(p => p.category === 'BAG');
    await app.type(SEARCH, `${nameOf(bag.brand)} ${bag.ko}`);
    await app.press(bag.ko);
    expect(added()[0]).toMatchObject({ name: bag.ko, container: true });
  });

  it('브랜드 단추는 가나다순이고 영문 이름은 그 뒤에 온다', () => {
    const brands = [...new Set(products.map(p => p.brand))].map(nameOf);
    const shown = app.texts().filter(s => brands.includes(s));
    const latin = shown.findIndex(s => /^[a-z]/i.test(s));
    expect(shown).toHaveLength(brands.length);
    // 한글은 글자 번호 순서가 곧 가나다순이다
    expect(shown.slice(0, latin)).toEqual(shown.slice(0, latin).sort());
    expect(shown.slice(latin)).toEqual(['cayl', 'GSI', 'HMG', 'JR기어', 'MSR', 'NEMO', 'PHD', 'Rab', 'SOTO', 'TFS', 'ULA']);
  });

  it('제품 이름을 적어도 브랜드 단추와 목록 단추가 그대로 있고, 누르면 그 브랜드로 바뀐다', async () => {
    await app.type(SEARCH, '체어제로');
    expect(['타프텐트', 'NEMO', 'icon:menu'].filter(s => !app.has(s))).toEqual([]);
    await app.press('타프텐트');
    const rows = app.texts().filter(s => /, [\d.]+k?g$/.test(s));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter(s => !s.startsWith('타프텐트, '))).toEqual([]);
    expect(app.has('NEMO')).toBe(true);
  });

  it('브랜드를 누르면 그 브랜드 제품만 나온다', async () => {
    await app.press('헬리녹스');
    const rows = app.texts().filter(s => /, [\d.]+k?g$/.test(s));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter(s => !s.startsWith('헬리녹스, '))).toEqual([]);
  });

  it('브랜드 목록 창에는 제품이 있는 브랜드만 나오고, 고르면 창이 닫히고 그 브랜드 제품만 나온다', async () => {
    await app.press('icon:menu');
    expect(app.has('브랜드 선택')).toBe(true);
    expect(app.has('초기화')).toBe(false);
    await app.type('브랜드 검색...', '아이캠퍼');
    expect(app.has('아이캠퍼')).toBe(false);
    await app.type('브랜드 검색...', 'tarptent');
    await app.press('타프텐트', -1);
    expect(app.has('브랜드 선택')).toBe(false);
    const rows = app.texts().filter(s => /, [\d.]+k?g$/.test(s));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter(s => !s.startsWith('타프텐트, '))).toEqual([]);
  });

  it('고른 브랜드와 글자가 겹치는 다른 브랜드 제품은 나오지 않고, 이어서 적으면 다시 전체에서 찾는다', async () => {
    const makers = () => app.texts().filter(s => /, [\d.]+k?g$/.test(s)).map(s => s.split(', ')[0]);
    await app.press('ULA');
    expect(new Set(makers())).toEqual(new Set(['ULA']));
    await app.type(SEARCH, '체어제로');
    expect(makers()).toContain('헬리녹스');
  });

  it('찾는 제품이 없으면 이름과 무게만 적어 더하고, 분류는 기타가 된다', async () => {
    await app.type(SEARCH, '없는제품');
    expect(app.has('찾는 제품이 없나요?')).toBe(true);
    await app.press('직접 적기');
    await app.type('예: 등산화', '손수건');
    await app.type('예: 570', '30');
    await app.press('저장');
    expect(added()).toEqual([expect.objectContaining({ name: '손수건', category: 'ETC', weight: 30 })]);
    await app.press('1개 더하고 닫기');
    expect(app.has('손수건')).toBe(true);
  });

  it('아무것도 안 더했으면 묻지 않고 닫힌다', async () => {
    await app.type(SEARCH, '헬리녹스');
    await app.press('icon:close');
    expect(app.has('gear-1')).toBe(true);
    expect(added()).toEqual([]);
  });

  it('장비를 고칠 때는 제품 찾기가 나오지 않는다', async () => {
    await app.back();
    await app.press('gear-1');
    await app.press('icon:pencil-outline');
    expect(app.has('장비 고치기')).toBe(true);
    expect(app.has('직접 적기')).toBe(false);
  });
});
