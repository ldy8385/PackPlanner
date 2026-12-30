import { launchImageLibrary } from 'react-native-image-picker';
import Share from 'react-native-share';
import { settle } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { U, seedApp } from '../jest/seededApp';

const screens = seedApp();
let app;

it('사진을 올리는 동안 챙긴 표시가, 다 올린 뒤에도 남는다', async () => {
  app = await screens.openPlan();
  let finishUpload;
  fake.state.uploadGate = new Promise(resolve => { finishUpload = resolve; });
  launchImageLibrary.mockImplementation((_, cb) => cb({ assets: [{ uri: 'file://a.jpg' }] }));
  await app.press('icon:plus');
  await app.press('장비 보기');
  await app.press('tarp-1');
  finishUpload();
  await settle();
  const saved = fake.read(`${U}/plans/p1`);
  expect(saved.photos).toHaveLength(1);
  expect(Object.values(saved.items).find(i => i.gearId === 'g2').isChecked).toBe(true);
});

it('메모를 누르면 캠핑을 고치는 화면이 열린다', async () => {
  app = await screens.openPlan();
  await app.press('메모');
  await app.type('챙길 일이나 알아 둘 것을 적어 두세요.', '물은 미리 떠 가기');
  await app.press('저장');
  expect(app.has('물은 미리 떠 가기')).toBe(true);
  expect(fake.read(`${U}/plans/p1/description`)).toBe('물은 미리 떠 가기');
});

it('장소를 정하지 않은 캠핑은 장소 줄이 비어 나오지 않는다', async () => {
  fake.write(`${U}/plans/p1/destination`, '');
  app = await screens.openPlan();
  expect(app.has('icon:map-marker-outline')).toBe(false);
});

describe('이미지로 공유', () => {
  it('배낭과 산 가운데 하나를 골라 공유한다', async () => {
    app = await screens.openPlan();
    await app.menu('이미지로 공유');
    expect(app.has('배낭')).toBe(true);
    await app.press('산');
    await app.press('공유하기');
    expect(Share.open).toHaveBeenCalledWith(expect.objectContaining({ url: expect.stringContaining('/tmp/share.png'), type: 'image/png' }));
  });

  it('장비가 없는 캠핑에는 공유할 것이 없으므로 메뉴에 나오지 않는다', async () => {
    fake.write(`${U}/plans/p1/items`, []);
    app = await screens.openPlan();
    await app.press('icon:dots-vertical');
    expect(app.has('캠핑 고치기')).toBe(true);
    expect(app.has('이미지로 공유')).toBe(false);
  });
});
