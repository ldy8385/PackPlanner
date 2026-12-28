import {Gear, GearTemplate, Plan, PlanItem, PlanType} from '../types';
import {addMissingItems, getTemplateItems} from './gearHierarchy';
import {splitTrips} from './trips';

/** 새 짐 목록을 시작할 수 있는 지난 캠핑이나 템플릿 */
export interface PackingSource {
  id: string;
  kind: 'past' | 'template';
  name: string;
  type?: PlanType;
  /** 챙긴 표시를 비우고, 지금 가진 장비만 담은 새 목록 */
  items: PlanItem[];
}

export const toPastSource = (plan: Plan, gears: Gear[]): PackingSource => ({
  id: `past-${plan.id}`,
  kind: 'past',
  name: plan.name,
  type: plan.type,
  items: addMissingItems([], plan.items, gears),
});

export const toTemplateSource = (template: GearTemplate, gears: Gear[]): PackingSource => ({
  id: `template-${template.id}`,
  kind: 'template',
  name: template.name,
  items: addMissingItems([], getTemplateItems(template), gears),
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
