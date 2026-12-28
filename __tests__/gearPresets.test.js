import { launch } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { gearPresets, searchPresets } from '../src/data/gearPresets';
import { manufacturerMap } from '../src/data/mockData';
import { GearCategory } from '../src/types';

const U = 'users/u1';
const brandNames = key => `${manufacturerMap.get(key).ko} ${manufacturerMap.get(key).en}`;
const find = (query, brand = null) => searchPresets(query, brand, brandNames).map(p => p.ko);

describe('제품 목록', () => {
  it('모든 제품의 제조사, 카테고리, 무게, 이름이 올바르다', () => {
    const bad = gearPresets.filter(p =>
      !manufacturerMap.has(p.brand) ||
      !Object.values(GearCategory).includes(p.category) ||
      !Number.isInteger(p.weight) || p.weight < 10 || p.weight > 40000 ||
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
    expect(find('6.5r', 'exped')).toContain('울트라 6.5R M');
    expect(find('체어', 'nemo')).not.toContain('체어제로');
    expect(find('없는제품')).toEqual([]);
  });
});

describe('제품에서 찾기', () => {
  let app;
  beforeEach(async () => {
    fake.reset();
    fake.write(`${U}/gears/g1`, { id: 'g1', name: 'gear-1', category: 'TENT', weight: 1000, tags: [] });
    fake.signIn('u1');
    app = await launch();
    await app.press('장비', -1);
  });
  afterEach(() => app.close());

  it('고른 제품의 이름, 제조사, 카테고리, 무게가 저장된다', async () => {
    await app.press('icon:plus');
    await app.press('제품에서 찾기');
    await app.type('브랜드나 제품 이름', '헬리녹스 체어제로');
    await app.press('체어제로');
    expect(app.has('제품 찾기')).toBe(false);
    await app.press('장비 저장');
    const saved = Object.values(fake.read(`${U}/gears`)).find(g => g.id !== 'g1');
    expect(saved).toMatchObject({ name: '체어제로', manufacturer: 'helinox', category: 'CHAIR', weight: 531 });
  });

  it('찾는 제품이 없으면 직접 입력하라고 알려 준다', async () => {
    await app.press('icon:plus');
    await app.press('제품에서 찾기');
    await app.type('브랜드나 제품 이름', '없는제품');
    expect(app.has('찾는 제품이 없으면 직접 입력해 주세요.')).toBe(true);
  });

  it('장비를 수정할 때는 나오지 않는다', async () => {
    await app.press('gear-1');
    expect(app.has('장비 고치기')).toBe(true);
    expect(app.has('제품에서 찾기')).toBe(false);
  });
});
