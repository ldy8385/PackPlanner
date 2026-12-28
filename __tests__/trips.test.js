import { formatDateRange } from '../src/utils/date';
import { splitTrips, suggestTripName } from '../src/utils/trips';

const day = (month, d, year = 2026) => new Date(year, month - 1, d, 12);

describe('날짜 범위', () => {
  it.each([
    ['ko', day(11, 14), day(11, 15), '11월 14일 ~ 15일'],
    ['en', day(11, 14), day(11, 15), 'Nov 14 – 15'],
    ['ko', day(12, 31), day(1, 2, 2027), '12월 31일 ~ 1월 2일'],
    ['en', day(12, 31), day(1, 2, 2027), 'Dec 31 – Jan 2'],
    ['ko', day(12, 31), day(12, 31), '12월 31일'],
    ['ko', day(11, 14), day(11, 15, 2027), '11월 14일 ~ 11월 15일'],
  ])('%s: 같은 달이면 뒤의 달을, 하루면 끝나는 날을 뺀다', (language, start, end, expected) => {
    expect(formatDateRange(start, end, language)).toBe(expected);
  });

  it('요일을 넣으면 두 날짜를 다 적는다', () => {
    const range = language => formatDateRange(day(11, 14), day(11, 15), language, true);
    expect(range('ko')).toBe('11월 14일 토요일 ~ 11월 15일 일요일');
    expect(range('en')).toBe('Sat, Nov 14 – Sun, Nov 15');
    expect(formatDateRange(day(11, 14), day(11, 14), 'ko', true)).toBe('11월 14일 토요일');
  });
});

it('캠핑을 다음, 그다음, 다녀온 것으로 나눈다', () => {
  const trip = (id, startDate, endDate) => ({ id, startDate, endDate });
  const trips = [
    trip('far', day(3, 1, 2027), day(3, 2, 2027)),
    trip('old', day(3, 1), day(3, 2)),
    trip('ongoing', day(12, 26), day(12, 27)),
    trip('recent', day(12, 1), day(12, 2)),
    trip('near', day(12, 30), day(12, 31)),
  ];
  const { next, later, past } = splitTrips(trips, new Date(2026, 11, 27, 23));
  expect(next.id).toBe('ongoing');
  expect(later.map(p => p.id)).toEqual(['near', 'far']);
  expect(past.map(p => p.id)).toEqual(['recent', 'old']);
  expect(splitTrips([], day(12, 27))).toEqual({ next: undefined, later: [], past: [] });
});

describe('캠핑 이름 짓기', () => {
  it.each([
    [{ name: '민둥산', address: '강원 정선군 남면 무릉리' }, '민둥산 백패킹'],
    // 지도에서 고른 곳은 이름 자리에도 주소가 있어 마을 이름만 쓴다
    [{ name: '강원 평창군 대관령면 횡계리 산 1-2', address: '강원 평창군 대관령면 횡계리 산 1-2' }, '횡계리 백패킹'],
    [{ name: '서울 중구 세종대로 110', address: '서울 중구 세종대로 110' }, '세종대로 백패킹'],
    [undefined, '백패킹'],
  ])('장소와 방식을 이어 붙인다', (location, expected) => {
    expect(suggestTripName(location, '백패킹')).toBe(expected);
  });
});
