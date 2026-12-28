import type {TFunction} from 'i18next';
import {brandSearchText, getManufacturerName} from '../data/catalog';
import {Gear, Plan} from '../types';
import {flattenPlanItems, getAllGearIdsFromPlanItems, getTotalGearWeight} from './gearHierarchy';
import {matchesWords} from './search';
import {splitTrips} from './trips';

export type GearSort = 'heavy' | 'name' | 'recent';

/** 장비는 더한 차례대로 들어 있다 */
export const sortGears = (gears: Gear[], sort: GearSort): Gear[] => {
  switch (sort) {
    case 'heavy':
      return [...gears].sort((a, b) => b.weight - a.weight);
    case 'name':
      return [...gears].sort((a, b) => a.name.localeCompare(b.name));
    case 'recent':
      return [...gears].reverse();
  }
};

export const searchGears = (gears: Gear[], query: string): Gear[] =>
  gears.filter(({name, manufacturer, tags}) =>
    matchesWords(query, name, manufacturer ? brandSearchText(manufacturer) : '', ...(tags || [])),
  );

/** 안 가져간 장비를 찾을 때 돌아보는 캠핑 수 */
export const IDLE_TRIPS = 5;

/** 새 장비의 번호는 더한 시각이다. 예전 기본 장비처럼 아닌 것은 오래된 장비로 본다. */
const getAddedAt = ({id}: Gear): number => (/^\d{13}$/.test(id) ? Number(id) : 0);

/** 최근 캠핑 다섯 번에 한 번도 안 담은 장비. 다섯 번을 못 채웠거나 그 사이에 더한 장비는 뺀다. */
export const getIdleGears = (gears: Gear[], plans: Plan[]): Gear[] => {
  const recent = splitTrips(plans).past.filter(p => p.items.length > 0).slice(0, IDLE_TRIPS);
  if (recent.length < IDLE_TRIPS) return [];
  const since = Math.min(...recent.map(p => p.startDate.getTime()));
  const taken = new Set(recent.flatMap(p => getAllGearIdsFromPlanItems(p.items)));
  return gears.filter(g => !taken.has(g.id) && getAddedAt(g) < since);
};

/** '헬리녹스, 타프, 2개, #겨울'처럼 이름 아래에 적는 설명 */
export const describeGear = ({manufacturer, category, quantity, tags}: Gear, t: TFunction, language: string): string =>
  [
    manufacturer && getManufacturerName(manufacturer, language),
    t(`gearCategory.${category}`),
    quantity && quantity > 1 && t('gear.quantity', {count: quantity}),
    ...(tags || []).map(tag => `#${tag}`),
  ]
    .filter(Boolean)
    .join(', ');

/** 장비에 적어 둔 태그를 한 번씩만 가나다순으로 */
export const getUsedTags = (gears: Gear[]): string[] => [...new Set(gears.flatMap(({tags}) => tags || []))].sort();

/** 가진 개수까지 곱한 무게가 내 장비 전체에서 차지하는 비율(%) */
export const getWeightShare = (gear: Gear, gears: Gear[]): number =>
  (getTotalGearWeight([gear]) / (getTotalGearWeight(gears) || 1)) * 100;

export const getPlansWithGear = (gearId: string, plans: Plan[]): Plan[] =>
  plans.filter(p => getAllGearIdsFromPlanItems(p.items).includes(gearId));

/** 이 장비를 담은 캠핑. 다가오는 것은 가까운 날짜부터, 다녀온 것은 최근 순이다. */
export const getGearTrips = (gearId: string, plans: Plan[]): {upcoming: Plan[]; past: Plan[]} => {
  const {next, later, past} = splitTrips(getPlansWithGear(gearId, plans));
  return {upcoming: next ? [next, ...later] : [], past};
};

/** 이 장비를 넣은 가방. 가방에 넣지 않았으면 없다. */
export const findBagOf = (gearId: string, {items}: Plan): Gear | undefined =>
  flattenPlanItems(items).find(item => item.children?.some(child => child.gearId === gearId))?.gear;
