import {Location, Plan} from '../types';
import {sortPlansByDate, toDateKey} from './date';

/** 끝나는 날이 지난 캠핑 */
export const isPastTrip = ({endDate}: {endDate: Date}, now: Date = new Date()): boolean =>
  toDateKey(endDate) < toDateKey(now);

/** 끝나는 날이 오늘이거나 그 뒤인 것 중 가장 가까운 캠핑이 '다음', 나머지는 '그다음'이다. */
export const splitTrips = <T extends {startDate: Date; endDate: Date}>(
  trips: T[],
  now: Date = new Date(),
): {next?: T; later: T[]; past: T[]} => {
  const sorted = sortPlansByDate(trips, now);
  const [next, ...later] = sorted.filter(p => !isPastTrip(p, now));
  return {next, later, past: sorted.filter(p => isPastTrip(p, now))};
};

const REVIEW_DAYS = 14;

/** 다녀온 지 두 주 안이고 아직 기록하지 않은 캠핑인지. 짐이 없던 캠핑은 적을 것이 없다. */
export const isReviewDue = ({endDate, items, isReviewed}: Plan, now: Date = new Date()): boolean => {
  const since = new Date(now);
  since.setDate(since.getDate() - REVIEW_DAYS);
  return !isReviewed && items.length > 0 && toDateKey(endDate) >= toDateKey(since);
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
