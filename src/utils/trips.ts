import {Location, Plan} from '../types';
import {sortPlansByDate, toDateKey} from './date';
import {countAllItems} from './gearHierarchy';

interface TripDates {
  startDate: Date;
  endDate: Date;
  isPackedUp?: boolean;
}

/** 끝나는 날이 지났거나 철수를 끝낸 캠핑 */
export const isPastTrip = ({endDate, isPackedUp}: TripDates, now: Date = new Date()): boolean =>
  !!isPackedUp || toDateKey(endDate) < toDateKey(now);

/** 오늘이 캠핑 날짜 안에 있는지 */
export const isUnderway = ({startDate, endDate}: TripDates, now: Date = new Date()): boolean =>
  toDateKey(startDate) <= toDateKey(now) && toDateKey(now) <= toDateKey(endDate);

/**
 * 캠핑 중에 장비 보기 대신 철수 확인을 권할 때인지. 마지막 날이거나 짐을 다 쌌으면 그렇다.
 * 다만 떠나는 날에는 막 짐을 싸는 중일 수 있어, 당일치기 짐을 다 쌌을 때만 권한다.
 */
export const isPackUpTime = (plan: Plan, now: Date = new Date()): boolean => {
  if (!isUnderway(plan, now)) return false;
  const today = toDateKey(now);
  const isLastDay = toDateKey(plan.endDate) === today;
  const {total, checked} = countAllItems(plan.items);
  const isPacked = checked === total;
  return toDateKey(plan.startDate) === today ? isLastDay && isPacked : isLastDay || isPacked;
};

/** 아직 다녀오지 않은 것 중 가장 가까운 캠핑이 '다음', 나머지는 '그다음'이다. */
export const splitTrips = <T extends TripDates>(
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
