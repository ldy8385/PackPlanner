import {Location} from '../types';
import {sortPlansByDate, toDateKey} from './date';

/** 끝나는 날이 오늘이거나 그 뒤인 것 중 가장 가까운 캠핑이 '다음', 나머지는 '그다음'이다. */
export const splitTrips = <T extends {startDate: Date; endDate: Date}>(
  trips: T[],
  now: Date = new Date(),
): {next?: T; later: T[]; past: T[]} => {
  const today = toDateKey(now);
  const sorted = sortPlansByDate(trips, now);
  const [next, ...later] = sorted.filter(p => toDateKey(p.endDate) >= today);
  return {next, later, past: sorted.filter(p => toDateKey(p.endDate) < today)};
};

/** '민둥산 백패킹'처럼 장소와 방식을 이어 붙인 이름 */
export const suggestTripName = (
  location: Pick<Location, 'name' | 'address'> | null | undefined,
  typeLabel: string,
): string => {
  if (!location) return typeLabel;
  let place = location.name;
  if (place === location.address) {
    // 이름이 없는 곳은 주소에서 번지를 떼고 마을이나 길 이름만 쓴다
    const words = place.split(' ').filter(w => !/^(산|\d[\d-]*)$/.test(w));
    place = words[words.length - 1] || place;
  }
  return `${place} ${typeLabel}`;
};
