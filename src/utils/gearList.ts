import {brandSearchText} from '../data/gearPresets';
import {Gear, Plan} from '../types';
import {getAllGearIdsFromPlanItems} from './gearHierarchy';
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
