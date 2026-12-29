export interface Manufacturer {
  key: string;
  ko: string;
  en: string;
}

export interface Gear {
  id: string;
  name: string;
  manufacturer?: string;
  category: GearCategory;
  weight: number;
  description?: string;
  imageUrl?: string;
  tags: string[];
  container?: boolean; // 수납 가능 여부 (다른 장비를 넣을 수 있는지)
  quantity?: number; // 수량 (기본값: 1)
  isDefault?: boolean; // 가입할 때 넣어 준 장비
}

export enum GearCategory {
  TENT = 'TENT',
  TARP = 'TARP',
  SLEEPING_BAG = 'SLEEPING_BAG',
  PILLOW = 'PILLOW',
  MAT = 'MAT',
  COOKING = 'COOKING',
  LIGHTING = 'LIGHTING',
  BATTERY = 'BATTERY',
  CAMERA = 'CAMERA',
  POUCH = 'POUCH',
  CHAIR = 'CHAIR',
  TABLE = 'TABLE',
  SOUND = 'SOUND',
  FURNITURE = 'FURNITURE',
  CLOTHING = 'CLOTHING',
  ACCESSORIES = 'ACCESSORIES',
  TOOLS = 'TOOLS',
  CARE = 'CARE',
  DOWN = 'DOWN',
  BOOTY = 'BOOTY',
  FOOD = 'FOOD',
  BOTTLE = 'BOTTLE',
  TABLEWARE = 'TABLEWARE',
  HIKING_STICK = 'HIKING_STICK',
  BAG = 'BAG',
  ETC = 'ETC',
}

export enum PlanType {
  AUTO_CAMPING = 'AUTO_CAMPING',
  MOTO_CAMPING = 'MOTO_CAMPING',
  BIKE_CAMPING = 'BIKE_CAMPING',
  BACKPACKING = 'BACKPACKING',
}

export interface Location {
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  placeId?: string;
}

export const PLAN_MAX_PHOTOS = 10;

export interface Plan {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  destination: string;
  location?: Location;
  type: PlanType;
  description?: string;
  photos?: string[];
  createdAt: Date;
  items: PlanItem[];
  isCompleted: boolean;
  /** 철수 확인을 끝냈다. 끝나는 날이 남았어도 다녀온 캠핑으로 본다. */
  isPackedUp?: boolean;
  /** 다녀와서 적은 기록. 1.2.0 까지 만든 캠핑에는 없다. */
  unusedGearIds?: string[];
  /** 없어서 아쉬웠던 것의 이름 */
  missed?: string[];
  /** 기록을 저장했거나 건너뛰었다 */
  isReviewed?: boolean;
}

export interface PlanItem {
  id: string;
  gearId: string;
  gear: Gear;
  isChecked: boolean;
  /** 철수할 때 챙겼다. 1.2.0 까지 만든 캠핑에는 없다. */
  isReturned?: boolean;
  quantity: number;
  children?: PlanItem[]; // 자식 장비 (계층 구조)
  parentId?: string; // 부모 장비 ID
  expanded?: boolean; // UI에서 펼침/접힘 상태
}

export interface GearTemplate {
  id: string;
  name: string;
  description?: string;
  gearIds: string[];
  items?: PlanItem[];
  createdAt: Date;
  updatedAt: Date;
}

/** 사용자가 앱에서 보낸 문의 */
export interface Inquiry {
  type: 'bug' | 'idea' | 'gear' | 'other';
  /** 장비 추가 요청일 때 브랜드와 제품 이름 */
  product?: string;
  message?: string;
  /** 답장 받을 주소 */
  email?: string;
  appVersion: string;
  os: string;
  device: string;
  language: string;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  photoURL?: string;
}
