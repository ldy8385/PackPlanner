import { Gear, Plan } from '../types';
import { countAllItems } from './gearHierarchy';

export type GuideStep = 'addGear' | 'createTrip' | 'chooseGear' | 'checkGear';

/** 시작하기 목록의 네 가지 일을 했는지. 가입할 때 넣어 준 장비는 내 장비로 치지 않는다. */
export const getGuideSteps = (gears: Gear[], plans: Plan[]): { key: GuideStep; done: boolean }[] => {
  const counts = plans.map(plan => countAllItems(plan.items));
  return [
    { key: 'addGear', done: gears.some(gear => !gear.isDefault) },
    { key: 'createTrip', done: plans.length > 0 },
    { key: 'chooseGear', done: counts.some(({ total }) => total > 0) },
    { key: 'checkGear', done: counts.some(({ checked }) => checked > 0) },
  ];
};
