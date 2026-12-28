import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { gearPresets, searchPresets } from '../src/data/gearPresets';
import { manufacturerMap } from '../src/data/mockData';
import { GearCategory } from '../src/types';

const U = 'users/u1';
const find = query => searchPresets(query).map(p => p.ko);

describe('제품 목록', () => {
  it('모든 제품의 제조사, 카테고리, 무게, 이름이 올바르다', () => {
    const bad = gearPresets.filter(p =>
      !manufacturerMap.has(p.brand) ||
      !Object.values(GearCategory).includes(p.category) ||
      !Number.isInteger(p.weight) || p.weight < 0 || p.weight > 80000 ||
      !p.ko.trim() || !p.en.trim());
    expect(bad).toEqual([]);
  });

  it('같은 제품이 두 번 나오지 않는다', () => {
    const count = key => new Set(gearPresets.map(key)).size;
    expect(count(p => p.id)).toBe(gearPresets.length);
    expect(count(p => `${p.brand}:${p.ko}`)).toBe(gearPresets.length);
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
    const weights = query => Object.fromEntries(searchPresets(query).map(p => [p.ko, p.weight]));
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
    const bag = gearPresets.find(p => p.category === 'BAG');
    await app.type(SEARCH, `${manufacturerMap.get(bag.brand).ko} ${bag.ko}`);
    await app.press(bag.ko);
    expect(added()[0]).toMatchObject({ name: bag.ko, container: true });
  });

  it('브랜드 단추는 가나다순이고 영문 이름은 그 뒤에 온다', () => {
    const brands = [...new Set(gearPresets.map(p => p.brand))].map(b => manufacturerMap.get(b).ko);
    const shown = app.texts().filter(s => brands.includes(s));
    const latin = shown.findIndex(s => /^[a-z]/i.test(s));
    expect(shown).toHaveLength(brands.length);
    // 한글은 글자 번호 순서가 곧 가나다순이다
    expect(shown.slice(0, latin)).toEqual(shown.slice(0, latin).sort());
    expect(shown.slice(latin)).toEqual(['cayl', 'GSI', 'HMG', 'JR기어', 'MSR', 'NEMO', 'PHD', 'Rab', 'SOTO', 'ULA']);
  });

  it('브랜드를 누르면 그 브랜드 제품만 나온다', async () => {
    await app.press('헬리녹스');
    const rows = app.texts().filter(s => /, [\d.]+k?g$/.test(s));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter(s => !s.startsWith('헬리녹스, '))).toEqual([]);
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
