import { findAddress } from '../src/utils/kakao';

const LOT = '강원특별자치도 강릉시 성산면 보광리 산 544';
const VILLAGE = '인천광역시 옹진군 덕적면 굴업리';

describe('좌표로 주소 찾기', () => {
  // 카카오가 주는 답. 해외 좌표에 마을 이름을 물으면 documents 없이 오류가 온다
  const reply = (spots, areas) => {
    global.fetch = jest.fn(async url => ({
      json: async () => ({ documents: url.includes('coord2regioncode') ? areas : spots }),
    }));
  };

  it.each([
    ['번지가 있으면 주소', [{ road_address: null, address: { address_name: LOT } }], [], LOT, 1],
    ['길 이름 주소가 있으면 그것', [{ road_address: { address_name: '세종대로 110' }, address: { address_name: LOT } }], [], '세종대로 110', 1],
    ['번지가 없으면 마을 이름', [], [{ address_name: VILLAGE }, { address_name: '인천광역시 옹진군 덕적면' }], VILLAGE, 2],
    ['해외면 빈 글자', [], undefined, '', 2],
    ['요청이 거절되면 더 묻지 않고 빈 글자', undefined, [{ address_name: VILLAGE }], '', 1],
  ])('%s', async (_, spots, areas, expected, asked) => {
    reply(spots, areas);
    expect(await findAddress(37.187, 125.985)).toBe(expected);
    expect(global.fetch).toHaveBeenCalledTimes(asked);
  });

  it('답이 오지 않으면 5초 뒤에 그만둔다', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn((_, { signal }) => new Promise((_done, fail) => {
      signal.addEventListener('abort', () => fail(new Error('aborted')));
    }));
    const found = findAddress(37.187, 125.985);
    jest.advanceTimersByTime(5000);
    jest.useRealTimers();
    expect(await found).toBe('');
  });
});
