import { drawBagScene, drawMountainScene } from '../src/components/share/scene';

const labels = {
  title: '선자령 백패킹',
  dates: '1월 1일 ~ 2일',
  outside: '외부패킹',
  emptyBag: '가방 무게',
  count: count => `${count}개`,
  more: count => `외 ${count}개`,
};
let id = 0;
const gear = (name, weight, children, quantity = 1) => ({
  id: String(id++),
  gearId: name,
  gear: { id: name, name, weight, category: 'ETC', tags: [] },
  quantity,
  children,
});
// 줄을 바꿔 쓴 이름도 찾을 수 있게 붙여 읽는다
const read = ({ shapes }) => shapes.filter(s => s.kind === 'text').map(s => s.text).join('').replace(/ /g, '');
const scenes = [['배낭', drawBagScene], ['산', drawMountainScene]];

const backpacking = [
  gear('배낭', 1600, [
    gear('침낭', 1100),
    gear('디팩', 120, [gear('랜턴', 230), gear('전자기기파우치', 90, [gear('보조배터리', 350), gear('헤드랜턴', 85)])]),
  ]),
  gear('텐트', 1900),
];

describe.each(scenes)('%s 그림', (_name, draw) => {
  it('파우치 속까지 모든 장비를 적고, 가방 안팎의 무게를 나눠 보여 준다', () => {
    const text = read(draw({ items: backpacking }, labels));
    ['침낭', '디팩', '랜턴', '전자기기파우치', '보조배터리', '헤드랜턴', '텐트'].forEach(name => expect(text).toContain(name));
    expect(text).toContain('5.5kg');
    expect(text).toContain('8개');
    expect(text).toContain('3.6kg');
    expect(text).toMatch(/외부패킹.*1\.9kg/);
  });

  it('가방 밖 짐이 무거워 가방이 좁게 그려져도 가방 자체의 무게를 적는다', () => {
    const items = [gear('60L 배낭', 1600, [gear('침낭', 1100), gear('옷', 2175)]), gear('텐트', 1900), gear('의자', 2290)];
    expect(read(draw({ items }, labels))).toContain('가방무게1.6kg');
  });

  it('무게를 모르는 장비는 이름만 적고, 모두 모르면 개수를 크게 쓴다', () => {
    const text = read(draw({ items: [gear('배낭', 0, [gear('침낭', 0)]), gear('텐트', 0)] }, labels));
    expect(text).toContain('텐트');
    expect(text).toContain('3개');
    expect(text).not.toMatch(/\d(kg|g)|NaN/);
  });

  it('같은 장비를 여러 개 담았으면 하나로 모은다', () => {
    const pegs = Array.from({ length: 12 }, () => gear('팩', 20));
    const text = read(draw({ items: pegs }, labels));
    expect(text).toContain('팩x12');
    expect(text).toContain('240g');
  });

  it('가방에 넣은 것이 하나도 없으면 외부패킹이라고 쓰지 않는다', () => {
    expect(read(draw({ items: [gear('텐트', 1900), gear('의자', 900)] }, labels))).not.toContain('외부패킹');
  });

  it('장비가 많으면 그림을 길게 해서 이름을 다 적는다', () => {
    const items = [
      gear('배낭', 1600, Array.from({ length: 30 }, (_, i) => gear(`안쪽장비${i}번`, 100 + i * 20))),
      ...Array.from({ length: 20 }, (_, i) => gear(`겉장비${i}번`, 300 + i * 50)),
    ];
    const scene = draw({ items }, labels);
    const text = read(scene);
    expect(scene.height).toBeGreaterThan(1350);
    for (let i = 0; i < 30; i++) expect(text).toContain(`안쪽장비${i}번`);
    for (let i = 0; i < 20; i++) expect(text).toContain(`겉장비${i}번`);
    expect(draw({ items: backpacking }, labels).height).toBe(1350);
  });
});
