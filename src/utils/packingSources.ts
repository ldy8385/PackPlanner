import {Gear, GearCategory, GearTemplate, Plan, PlanItem, PlanType} from '../types';
import {
  addMissingItems,
  createGearId,
  createPlanItem,
  flattenPlanItems,
  getTemplateItems,
  removePlanItem,
} from './gearHierarchy';
import {splitTrips} from './trips';

/** 새 짐 목록을 시작할 수 있는 지난 캠핑이나 템플릿 */
export interface PackingSource {
  id: string;
  kind: 'past' | 'template';
  name: string;
  type?: PlanType;
  /** 챙긴 표시를 비우고, 지금 가진 장비만 담은 새 목록 */
  items: PlanItem[];
  /** 이 목록에서 지난번에 안 쓴 항목의 번호 */
  unusedItemIds: string[];
  /** 지난번에 없어서 아쉬웠고 이 목록에도 없는 것의 이름 */
  missed: string[];
}

const toKey = (name: string) => name.trim().toLowerCase();

export const toPastSource = (plan: Plan, gears: Gear[]): PackingSource => {
  const items = addMissingItems([], plan.items, gears);
  const all = flattenPlanItems(items);
  const names = new Set(all.map(i => toKey(i.gear.name)));
  return {
    id: `past-${plan.id}`,
    kind: 'past',
    name: plan.name,
    type: plan.type,
    items,
    unusedItemIds: all.filter(i => plan.unusedGearIds?.includes(i.gearId)).map(i => i.id),
    missed: (plan.missed || []).filter(name => !names.has(toKey(name))),
  };
};

/** 안 쓴 장비를 뺀 목록. 가방을 빼도 안에 있던 장비는 남는다. */
export const withoutUnused = ({items, unusedItemIds}: PackingSource): PlanItem[] =>
  unusedItemIds.reduce(removePlanItem, items);

/** 아쉬웠던 것을 담을 항목으로 바꾼다. 가진 장비에 없는 이름이면 새 장비를 만든다. */
export const getMissedItems = (
  {missed}: PackingSource,
  gears: Gear[],
): {items: PlanItem[]; newGears: Gear[]} => {
  const newGears: Gear[] = [];
  const items = missed.map(name => {
    const owned = gears.find(g => toKey(g.name) === toKey(name));
    if (owned) return createPlanItem(owned);
    const gear: Gear = {
      id: createGearId([...gears, ...newGears]),
      name,
      category: GearCategory.ETC,
      weight: 0,
      tags: [],
    };
    newGears.push(gear);
    return createPlanItem(gear);
  });
  return {items, newGears};
};

export const toTemplateSource = (template: GearTemplate, gears: Gear[]): PackingSource => ({
  id: `template-${template.id}`,
  kind: 'template',
  name: template.name,
  items: addMissingItems([], getTemplateItems(template), gears),
  unusedItemIds: [],
  missed: [],
});

/** 최근에 다녀온 캠핑과 최근에 고친 템플릿부터. 담을 장비가 없는 것은 뺀다. */
export const getPackingSources = (
  plans: Plan[],
  templates: GearTemplate[],
  gears: Gear[],
): {past: PackingSource[]; templates: PackingSource[]} => {
  const hasGear = ({items}: PackingSource) => items.length > 0;
  return {
    past: splitTrips(plans).past.map(p => toPastSource(p, gears)).filter(hasGear),
    templates: [...templates]
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map(template => toTemplateSource(template, gears))
      .filter(hasGear),
  };
};
