import { Gear, GearCategory, Plan, PlanItem, PlanType } from '../types';

type Name = [ko: string, en: string];

const GEARS: Record<string, [Name, GearCategory, number]> = {
  pack: [['60L 배낭', '60L backpack'], GearCategory.BAG, 1600],
  sleep: [['우모 침낭', 'Down bag'], GearCategory.SLEEPING_BAG, 1100],
  mat: [['에어매트', 'Air mat'], GearCategory.MAT, 480],
  jacket: [['우모복 상의', 'Down jacket'], GearCategory.DOWN, 380],
  sack: [['디팩', 'Gear sack'], GearCategory.POUCH, 120],
  lantern: [['충전식 랜턴', 'Lantern'], GearCategory.LIGHTING, 230],
  pouch: [['전자기기 파우치', 'Tech pouch'], GearCategory.POUCH, 90],
  battery: [['보조배터리', 'Power bank'], GearCategory.BATTERY, 350],
  headlamp: [['헤드랜턴', 'Headlamp'], GearCategory.LIGHTING, 85],
  kitchen: [['취사 파우치', 'Kitchen pouch'], GearCategory.POUCH, 110],
  gas: [['이소가스', 'Fuel canister'], GearCategory.COOKING, 230],
  cup: [['시에라컵', 'Sierra cup'], GearCategory.TABLEWARE, 90],
  tent: [['2인용 텐트', '2P tent'], GearCategory.TENT, 1900],
  burner: [['접이식 버너', 'Stove'], GearCategory.COOKING, 270],
  pot: [['코펠 세트', 'Cook set'], GearCategory.COOKING, 620],
  chair: [['경량 의자', 'Light chair'], GearCategory.CHAIR, 940],
  pillow: [['에어 베개', 'Air pillow'], GearCategory.PILLOW, 90],
};

/** 소개 카드 속 작은 화면에 넣는 예시. 어디에도 저장하지 않는다 */
export const createIntroSample = (language: string) => {
  const say = ([ko, en]: Name) => (language === 'ko' ? ko : en);
  const gear = (id: string): Gear => {
    const [name, category, weight] = GEARS[id];
    return { id, name: say(name), category, weight, tags: [] };
  };
  const put = (id: string, isChecked = false, children?: PlanItem[]): PlanItem => ({
    id,
    gearId: id,
    gear: gear(id),
    isChecked,
    quantity: 1,
    children,
  });
  const inDays = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  };
  const trip = (id: string, name: Name, start: number, type: PlanType, items: PlanItem[], notes?: Partial<Plan>): Plan => ({
    id,
    name: say(name),
    startDate: inDays(start),
    endDate: inDays(start + 1),
    destination: '',
    type,
    createdAt: inDays(start),
    items,
    isCompleted: false,
    ...notes,
  });

  const bags = [
    put('pack', false, [
      put('sleep', true),
      put('mat', true),
      put('jacket', true),
      put('sack', false, [put('lantern'), put('pouch', true, [put('battery', true), put('headlamp', true)])]),
      put('kitchen', true, [put('gas', true), put('cup', true)]),
    ]),
    put('tent', true),
    put('burner'),
    put('pot', true),
    put('chair', true),
  ];
  const done = { isPackedUp: true, isReviewed: true };
  const list = (...ids: string[]) => ids.map(id => put(id, true));
  const lastTrip = trip(
    'last',
    ['민둥산 백패킹', 'Mindungsan backpacking'],
    -45,
    PlanType.BACKPACKING,
    list('pack', 'sleep', 'mat', 'jacket', 'lantern', 'pillow', 'tent', 'burner', 'pot', 'chair'),
    { ...done, unusedGearIds: ['chair', 'pillow'], missed: [say(['핫팩', 'hand warmers']), say(['장갑', 'gloves'])] },
  );
  return {
    gears: Object.keys(GEARS).map(gear),
    bags,
    lastTrip,
    plans: [
      trip('next', ['선자령 백패킹', 'Seonjaryeong backpacking'], 3, PlanType.BACKPACKING, bags),
      trip('later', ['인제 오토캠핑', 'Inje car camping'], 25, PlanType.AUTO_CAMPING, list('tent', 'pot', 'burner', 'chair')),
      lastTrip,
      trip('older', ['가평 오토캠핑', 'Gapyeong car camping'], -87, PlanType.AUTO_CAMPING, list('tent', 'pot', 'burner'), done),
    ],
  };
};
