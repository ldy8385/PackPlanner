import { launchImageLibrary } from 'react-native-image-picker';
import { settle } from '../jest/appDriver';
import fake from '../jest/fakeFirebase';
import { U, useSeededApp } from '../jest/seededApp';

const screens = useSeededApp();
let app;

it('사진을 올리는 동안 챙긴 표시가, 다 올린 뒤에도 남는다', async () => {
  app = await screens.openPlan();
  let finishUpload;
  fake.state.uploadGate = new Promise(resolve => { finishUpload = resolve; });
  launchImageLibrary.mockImplementation((_, cb) => cb({ assets: [{ uri: 'file://a.jpg' }] }));
  await app.press('icon:plus');
  await app.press('짐 싸기');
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
  await app.type('계획에 대한 메모를 남겨보세요...', '물은 미리 떠 가기');
  await app.press('계획 저장');
  expect(app.has('물은 미리 떠 가기')).toBe(true);
  expect(fake.read(`${U}/plans/p1/description`)).toBe('물은 미리 떠 가기');
});

it('장소를 정하지 않은 캠핑은 장소 줄이 비어 나오지 않는다', async () => {
  fake.write(`${U}/plans/p1/destination`, '');
  app = await screens.openPlan();
  expect(app.has('icon:map-marker-outline')).toBe(false);
});
