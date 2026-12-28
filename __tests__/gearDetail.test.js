import { launchImageLibrary } from 'react-native-image-picker';
import fake from '../jest/fakeFirebase';
import { U, at, item, plan, seedApp } from '../jest/seededApp';

const screens = seedApp();
const PHOTO = 'https://photo/tarp.jpg';
let app;
const openGear = async name => {
  app = await screens.openGears();
  await app.press(name);
};
const openEdit = async name => {
  await openGear(name);
  await app.press('icon:pencil-outline');
};

describe('장비 상세', () => {
  it('장비를 누르면 상세가 나오고, 연필을 눌러 고치면 바뀐 내용이 보인다', async () => {
    fake.write(`${U}/gears/g2/manufacturer`, 'helinox');
    fake.write(`${U}/gears/g2/description`, '팩이 모자람');
    await openGear('tarp-1');
    expect(app.has('장비 고치기')).toBe(false);
    // 1000g 3개, 830g, 1500g 가운데 830g
    ['tarp-1', '헬리녹스, 타프', '830', 'g', '내 장비 전체 무게의 16%', '메모', '팩이 모자람'].forEach(s =>
      expect(app.texts()).toContain(s));
    await app.press('icon:pencil-outline');
    await app.type('예: 등산화', 'tarp-2');
    await app.type('예: 570', '1250');
    await app.press('저장');
    expect(app.has('장비 고치기')).toBe(false);
    ['tarp-2', '1.3', 'kg'].forEach(s => expect(app.texts()).toContain(s));
    await app.back();
    expect(app.has('3개 5.8kg')).toBe(true);
  });

  it('무게를 모르면 무게와 비율을 비워 둔다', async () => {
    fake.write(`${U}/gears/g2/weight`, 0);
    await openGear('tarp-1');
    expect(app.has('tarp-1')).toBe(true);
    expect(app.texts().some(s => /^0$|^k?g$|전체 무게/.test(s))).toBe(false);
  });

  it('아주 가벼우면 0% 대신 1% 미만으로 적는다', async () => {
    fake.write(`${U}/gears/g2/weight`, 5);
    await openGear('tarp-1');
    expect(app.has('내 장비 전체 무게의 1% 미만')).toBe(true);
  });

  it('다음 캠핑에서는 넣은 가방을, 다녀온 캠핑에서는 안 쓴 때를 알려 준다', async () => {
    fake.write(`${U}/plans/p2`, plan('p2', at(10, 3), at(10, 5), [item('a', 'g2')]));
    fake.write(`${U}/plans/p3`, { ...plan('p3', at(11, 14), at(11, 15), [item('b', 'g2')]), unusedGearIds: ['g2'] });
    fake.write(`${U}/plans/p4`, plan('p4', at(11, 20), at(11, 21), [item('c', 'g1')]));
    await openGear('tarp-1');
    ['다음 캠핑', '12월 31일, bag-1에 넣음', '다녀온 캠핑', '2번 가져감'].forEach(s =>
      expect(app.texts()).toContain(s));
    expect(app.texts().filter(s => /^plan-|안 씀/.test(s))).toEqual(['plan-p1', 'plan-p3', '안 씀', 'plan-p2']);
  });

  it('캠핑 아래에 고치기 화면에서 적은 것을 모두 보여 준다', async () => {
    fake.write(`${U}/gears/g3`, {
      id: 'g3', name: 'bag-1', category: 'BAG', weight: 1530, tags: ['겨울', '여름'], manufacturer: 'helinox', quantity: 2, description: '팩이 모자람',
    });
    await openGear('bag-1');
    const texts = app.texts();
    expect(texts.slice(texts.indexOf('다음 캠핑'))).toEqual([
      '다음 캠핑', 'plan-p1', '12월 31일', '상세 정보',
      '분류', '배낭/가방', '제조사', '헬리녹스', '무게', '1,530g', '수량', '2개', '태그', '#겨울, #여름', '수납 가능 여부', '가능',
      '메모', '팩이 모자람',
    ]);
  });

  it('안 적은 것은 없음으로 나오고, 모르는 무게는 뺀다', async () => {
    fake.write(`${U}/gears/g2/weight`, 0);
    await openGear('tarp-1');
    const texts = app.texts();
    expect(texts.slice(texts.indexOf('상세 정보'))).toEqual([
      '상세 정보', '분류', '타프', '제조사', '없음', '수량', '1개', '태그', '없음', '수납 가능 여부', '불가능',
    ]);
  });

  it('가져간 적도 메모도 없으면 무게 카드와 상세 정보만 나온다', async () => {
    await openGear('tent-1');
    expect(app.has('텐트/쉘터, 3개')).toBe(true);
    ['다음 캠핑', '다녀온 캠핑', '메모', '사진 보기'].forEach(s => expect(app.has(s)).toBe(false));
  });

  it('사진이 있으면 카드에 깔고, 사진 보기를 누르면 크게 보여 준다', async () => {
    fake.write(`${U}/gears/g2/imageUrl`, PHOTO);
    await openGear('tarp-1');
    expect(app.images()).toEqual([PHOTO]);
    await app.press('사진 보기');
    expect(app.images()).toEqual([PHOTO, PHOTO]);
    expect(app.has('icon:delete-outline')).toBe(false);
    await app.press('icon:close');
    expect(app.images()).toEqual([PHOTO]);
    expect(app.has('tarp-1')).toBe(true);
  });
});

describe('장비 고치기', () => {
  const saved = id => fake.read(`${U}/gears/${id}`);

  it('수량은 하나 아래로 줄지 않고, 눌러서 늘린다', async () => {
    await openEdit('tarp-1');
    await app.press('icon:minus');
    expect(app.has('1')).toBe(true);
    await app.press('icon:plus');
    await app.press('icon:plus');
    await app.press('저장');
    expect(saved('g2').quantity).toBe(3);
  });

  it('무게는 쉼표로 끊어 보여 주고, 적는 동안에는 숫자만 둔다', async () => {
    fake.write(`${U}/gears/g2/weight`, 1100);
    await openEdit('tarp-1');
    expect(await app.input('예: 570')).toBe('1,100');
    expect(await app.input('예: 570', 'onFocus')).toBe('1100');
    await app.type('예: 570', '2350');
    expect(await app.input('예: 570', 'onBlur')).toBe('2,350');
    await app.press('저장');
    expect(fake.read(`${U}/gears/g2/weight`)).toBe(2350);
  });

  it('수납 가능 여부는 줄을 눌러 바꾼다', async () => {
    await openEdit('tarp-1');
    await app.press('수납 가능 여부');
    await app.press('저장');
    expect(saved('g2').container).toBe(true);
  });

  it('배낭과 파우치는 수납 가능 여부가 늘 켜져 있고 바꿀 수 없다', async () => {
    await openEdit('tarp-1');
    expect(app.canPress('수납 가능 여부')).toBe(true);
    await app.press('분류');
    await app.press('파우치/디팩', -1);
    expect(app.canPress('수납 가능 여부')).toBe(false);
    await app.press('저장');
    expect(saved('g2')).toMatchObject({ category: 'POUCH', container: true });
  });

  it('태그는 쓰던 것을 고르거나 새로 적는다', async () => {
    fake.write(`${U}/gears/g3/tags`, ['겨울', '여름']);
    await openEdit('tarp-1');
    await app.press('태그');
    await app.press('#겨울');
    await app.type('새 태그', ' 우중 ');
    await app.press('추가');
    await app.dismiss();
    expect(app.has('#겨울, #우중')).toBe(true);
    await app.press('저장');
    expect(saved('g2').tags).toEqual(['겨울', '우중']);
  });

  it('고른 태그를 다시 누르면 빠진다', async () => {
    fake.write(`${U}/gears/g2/tags`, ['겨울']);
    await openEdit('tarp-1');
    await app.press('태그');
    await app.press('#겨울', -1);
    await app.dismiss();
    await app.press('저장');
    expect(saved('g2').tags || []).toEqual([]);
  });

  it('사진이 없으면 바로 고르고, 있으면 바꾸거나 지울 수 있다', async () => {
    launchImageLibrary.mockImplementation((_, done) => done({ assets: [{ uri: 'file://new.jpg' }] }));
    await openEdit('tarp-1');
    await app.press('icon:camera-outline');
    expect(app.images()).toEqual(['file://new.jpg']);
    await app.press('저장');
    const { imageUrl } = saved('g2');
    expect(app.images()).toEqual([imageUrl]);
    await app.press('icon:pencil-outline');
    await app.press('icon:camera-outline');
    await app.press('사진 지우기');
    expect(app.images()).toEqual([]);
    await app.press('저장');
    expect(saved('g2').imageUrl).toBeUndefined();
    expect(fake.state.files).toEqual({});
  });
});
