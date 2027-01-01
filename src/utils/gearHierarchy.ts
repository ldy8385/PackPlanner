import {PlanItem, Gear, GearCategory, GearTemplate} from '../types';

/** 1kg 이상은 kg, 그보다 가벼우면 g 으로 보여준다. */
export const formatWeight = (grams: number): string => {
  const rounded = Math.round(grams);
  return rounded >= 1000 ? `${(rounded / 1000).toFixed(1)}kg` : `${rounded}g`;
};

/** 장비 하나의 무게. 무게를 모르는 장비(0)는 비워 둔다. */
export const formatGearWeight = ({ weight }: Pick<Gear, 'weight'>): string => (weight ? formatWeight(weight) : '');

/** 1530 을 '1,530'처럼 세 자리씩 끊는다 */
export const groupDigits = (value: number | string): string => String(value).replace(/\B(?=(\d{3})+$)/g, ',');

/** 가진 개수까지 곱한 총 무게 */
export const getTotalGearWeight = (gears: Gear[]): number =>
  gears.reduce((sum, g) => sum + g.weight * (g.quantity || 1), 0);

/** 템플릿 무게. 같은 장비를 여러 개 담으면 gearIds 에 그만큼 들어 있다. */
export const getTemplateWeight = (gearIds: string[], gears: Gear[]): number => {
  const weights = new Map(gears.map(g => [g.id, g.weight]));
  return gearIds.reduce((sum, id) => sum + (weights.get(id) || 0), 0);
};

export const getCategoryIcon = (category: GearCategory): string => {
  const iconMap: { [key: string]: string } = {
    [GearCategory.TENT]: 'tent',
    [GearCategory.TARP]: 'texture',
    [GearCategory.SLEEPING_BAG]: 'sleep',
    [GearCategory.PILLOW]: 'panorama-wide-angle-outline',
    [GearCategory.MAT]: 'bed',
    [GearCategory.COOKING]: 'silverware-fork-knife',
    [GearCategory.LIGHTING]: 'lamp',
    [GearCategory.BATTERY]: 'battery',
    [GearCategory.CAMERA]: 'camera',
    [GearCategory.POUCH]: 'package-variant-closed',
    [GearCategory.CHAIR]: 'chair-rolling',
    [GearCategory.TABLE]: 'table-furniture',
    [GearCategory.SOUND]: 'speaker',
    [GearCategory.FURNITURE]: 'sofa',
    [GearCategory.CLOTHING]: 'tshirt-v',
    [GearCategory.ACCESSORIES]: 'toolbox',
    [GearCategory.TOOLS]: 'wrench',
    [GearCategory.CARE]: 'shower',
    [GearCategory.DOWN]: 'feather',
    [GearCategory.BOOTY]: 'shoe-cleat',
    [GearCategory.FOOD]: 'food-apple',
    [GearCategory.BOTTLE]: 'bottle-tonic-outline',
    [GearCategory.TABLEWARE]: 'silverware-fork-knife',
    [GearCategory.HIKING_STICK]: 'hiking',
    [GearCategory.BAG]: 'bag-personal',
    [GearCategory.ETC]: 'package-variant',
  };
  return iconMap[category] || 'package-variant';
};

/** 늘 다른 장비를 넣을 수 있는 분류 */
export const holdsGear = (category: GearCategory): boolean =>
  category === GearCategory.BAG || category === GearCategory.POUCH;

/** 새 장비의 번호는 더한 시각이다. 이미 쓴 번호면 하나씩 올린다. */
export const createGearId = (gears: Gear[]): string => {
  let id = Date.now();
  while (gears.some(g => g.id === String(id))) id++;
  return String(id);
};

/**
 * PlanItem 계층의 총 아이템 수, 체크 수, 무게 집계
 */
export const countAllItems = (
  items: PlanItem[],
): {total: number; checked: number; weight: number} => {
  let total = 0,
    checked = 0,
    weight = 0;
  const traverse = (list: PlanItem[]) => {
    list.forEach(i => {
      total++;
      if (i.isChecked) checked++;
      weight += i.gear.weight * i.quantity;
      if (i.children) traverse(i.children);
    });
  };
  traverse(items);
  return {total, checked, weight};
};

export interface CategoryWeight {
  category: GearCategory;
  weight: number;
  /** 무거운 순. 같은 장비를 여러 개 담았으면 한 줄로 묶는다. */
  gears: {gear: Gear; count: number; weight: number}[];
}

/** 가방 안까지 분류별로 더한 무게. 무거운 분류부터이고, 무게를 모르는 장비는 빼고 개수만 센다. */
export const getCategoryWeights = (items: PlanItem[]): {categories: CategoryWeight[]; unknown: number} => {
  const categories = new Map<GearCategory, CategoryWeight>();
  let unknown = 0;
  flattenPlanItems(items).forEach(({gear, quantity}) => {
    if (!gear.weight) {
      unknown += quantity;
      return;
    }
    const weight = gear.weight * quantity;
    const group = categories.get(gear.category) || {category: gear.category, weight: 0, gears: []};
    const row = group.gears.find(g => g.gear.id === gear.id);
    if (row) {
      row.count += quantity;
      row.weight += weight;
    } else {
      group.gears.push({gear, count: quantity, weight});
    }
    group.weight += weight;
    categories.set(gear.category, group);
  });
  const sorted = [...categories.values()].sort((a, b) => b.weight - a.weight);
  sorted.forEach(({gears}) => gears.sort((a, b) => b.weight - a.weight));
  return {categories: sorted, unknown};
};

/** 담은 장비를 한 번씩만 늘어놓는다 */
export const listPlanGears = (items: PlanItem[]): Gear[] => [
  ...new Map(flattenPlanItems(items).map(item => [item.gearId, item.gear])).values(),
];

/** 들어 있으면 빼고 없으면 넣은 새 Set */
export const toggleId = (ids: Set<string>, id: string): Set<string> => {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
};

/** 장비 하나를 계획에 담을 때 쓰는 새 항목 */
export const createPlanItem = (gear: Gear): PlanItem => ({
  id: `${Date.now()}_${gear.id}_${Math.random().toString(36).slice(2, 11)}`,
  gearId: gear.id,
  gear,
  isChecked: false,
  quantity: 1,
});

/** 하나를 뺀다. 가방을 빼면 안에 있던 장비는 그 자리에 남는다. */
export const removePlanItem = (items: PlanItem[], itemId: string): PlanItem[] =>
  items.flatMap(item => {
    if (item.id === itemId) {
      return item.children || [];
    }
    const children = item.children && removePlanItem(item.children, itemId);
    return [{...item, children: children?.length ? children : undefined}];
  });

/** 이 장비를 모두 뺀다. 가방이면 안에 있던 장비는 그 자리에 남는다. */
export const removeGearFromItems = (items: PlanItem[], gearId: string): PlanItem[] =>
  flattenPlanItems(items)
    .filter(item => item.gearId === gearId)
    .reduce((rest, item) => removePlanItem(rest, item.id), items);

/** 짐 쌀 때나 철수할 때 챙긴 표시를 바꾼다. 가방을 챙겨도 안의 장비는 따로 확인한다. */
export const toggleChecked = (
  items: PlanItem[],
  itemId: string,
  mark: 'isChecked' | 'isReturned' = 'isChecked',
): PlanItem[] =>
  items.map(item =>
    item.id === itemId
      ? {...item, [mark]: !item[mark]}
      : item.children
      ? {...item, children: toggleChecked(item.children, itemId, mark)}
      : item,
  );

export interface PackingRow {
  item: PlanItem;
  /** 함께 보이는 가방 아래로만 들여 쓴다 */
  depth: number;
  container?: PlanItem;
}

/** 가방별로 묶고 가방에 안 넣는 장비는 맨 뒤에 한 묶음으로 둔다. 남은 것만 볼 때는 챙긴 장비를 뺀다. */
export const groupByBag = (items: PlanItem[], onlyLeft = false): PackingRow[][] => {
  const collect = (list: PlanItem[], depth: number, container?: PlanItem): PackingRow[] =>
    list.flatMap(item => {
      const isHidden = onlyLeft && item.isChecked;
      const inside = collect(item.children || [], isHidden ? depth : depth + 1, item);
      return isHidden ? inside : [{item, depth, container}, ...inside];
    });
  const bags = items.filter(i => i.children?.length);
  const loose = items.filter(i => !i.children?.length);
  return [...bags.map(bag => collect([bag], 0)), collect(loose, 0)].filter(rows => rows.length > 0);
};

/**
 * 철수할 때 확인할 장비를 아직 안 챙긴 것과 챙긴 것으로 나눈다. 짐 쌀 때 챙겼다고 표시하지
 * 않은 장비는 집에 두고 온 것으로 보고 뺀다. 하나도 표시하지 않았으면 모두 가져온 것으로 본다.
 */
export const splitForPackUp = (
  items: PlanItem[],
): {left: PackingRow[]; packed: PackingRow[]; skipped: PackingRow[]} => {
  const toRows = (list: PlanItem[], container?: PlanItem): PackingRow[] =>
    list.flatMap(item => [{item, depth: 0, container}, ...toRows(item.children || [], item)]);
  const all = toRows(items);
  const checked = all.filter(({item}) => item.isChecked);
  const brought = checked.length > 0 ? checked : all;
  return {
    left: brought.filter(({item}) => !item.isReturned),
    packed: brought.filter(({item}) => item.isReturned),
    skipped: all.filter(row => !brought.includes(row)),
  };
};

interface WantedItem {
  gearId: string;
  children?: WantedItem[];
}

/** 템플릿에 담긴 것. 예전 템플릿에는 가방 구조 없이 장비 번호만 있다. */
export const getTemplateItems = ({items, gearIds}: GearTemplate): WantedItem[] =>
  items?.length ? items : gearIds.map(gearId => ({gearId}));

/**
 * 템플릿에서 아직 안 담은 장비만 더한다. 이미 담은 가방에는 이어서 넣고,
 * 가진 개수보다 많이 담지 않는다.
 */
export const addMissingItems = (
  items: PlanItem[],
  wanted: WantedItem[],
  gears: Gear[],
): PlanItem[] => {
  const packed = flattenPlanItems(items);
  const unmatched = [...packed];
  const counts = new Map<string, number>();
  packed.forEach(i => counts.set(i.gearId, (counts.get(i.gearId) || 0) + 1));

  let result = items;
  const add = (list: WantedItem[], parentId: string | null) =>
    list.forEach(({gearId, children}) => {
      const gear = gears.find(g => g.id === gearId);
      const count = counts.get(gearId) || 0;
      const same = unmatched.findIndex(i => i.gearId === gearId);
      let itemId: string | null = null;
      if (same >= 0) {
        itemId = unmatched.splice(same, 1)[0].id;
      } else if (gear && count < (gear.quantity || 1)) {
        const item = createPlanItem(gear);
        itemId = item.id;
        counts.set(gearId, count + 1);
        result = parentId
          ? addChildPlanItem(result, parentId, item)
          : [...result, item];
      }
      add(children || [], gear?.container && itemId ? itemId : parentId);
    });
  add(wanted, null);
  return result;
};

/**
 * PlanItem 배열에 gear 데이터를 주입 (gearId → Gear 매핑)
 * gear가 삭제된 아이템은 제외됨
 */
export const hydratePlanItemGears = (
  items: PlanItem[],
  gearMap: Map<string, Gear>,
): PlanItem[] => {
  const result: PlanItem[] = [];
  for (const item of items) {
    const gear = gearMap.get(item.gearId);
    if (!gear) continue;
    result.push({
      ...item,
      gear,
      children: item.children
        ? hydratePlanItemGears(item.children, gearMap)
        : undefined,
    });
  }
  return result;
};

/**
 * PlanItem 계층 구조를 평탄화하여 저장용으로 변환
 * 모든 노드를 1차원 배열로 만들되, parentId 참조를 유지
 */
export const flattenPlanItemHierarchy = (items: PlanItem[]): PlanItem[] => {
  const flatList: PlanItem[] = [];
  const processedIds = new Set<string>();

  const processItem = (item: PlanItem, parentId?: string) => {
    if (processedIds.has(item.id)) {
      return;
    }
    processedIds.add(item.id);

    const {children, ...itemWithoutChildren} = item;
    const flatItem: PlanItem = {
      ...itemWithoutChildren,
      parentId,
    };

    flatList.push(flatItem);

    if (children && children.length > 0) {
      children.forEach(child => processItem(child, item.id));
    }
  };

  items.forEach(item => processItem(item));
  return flatList;
};

/**
 * 평탄화된 PlanItem을 다시 계층 구조로 복원
 */
export const restorePlanItemHierarchy = (flatItems: PlanItem[]): PlanItem[] => {
  const itemMap = new Map<string, PlanItem>();
  const rootItems: PlanItem[] = [];

  // 1단계: 모든 item을 맵에 저장
  flatItems.forEach(item => {
    itemMap.set(item.id, {...item, children: []});
  });

  // 2단계: parentId 기반으로 트리 구조 복원
  flatItems.forEach(item => {
    const processedItem = itemMap.get(item.id)!;

    if (item.parentId) {
      const parent = itemMap.get(item.parentId);
      if (parent && parent.gear.container) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(processedItem);
      } else {
        rootItems.push(processedItem);
      }
    } else {
      rootItems.push(processedItem);
    }
  });

  // 3단계: 빈 children 배열 제거
  const cleanEmptyChildren = (item: PlanItem): PlanItem => {
    if (item.children && item.children.length === 0) {
      delete item.children;
    } else if (item.children) {
      item.children = item.children.map(cleanEmptyChildren);
    }
    return item;
  };

  return rootItems.map(cleanEmptyChildren);
};

/**
 * PlanItem 계층 구조에서 모든 gearId 수집 (자식 포함)
 */
export const getAllGearIdsFromPlanItems = (items: PlanItem[]): string[] => {
  const gearIds: string[] = [];

  const collectIds = (itemList: PlanItem[]) => {
    itemList.forEach(item => {
      gearIds.push(item.gearId);
      if (item.children && item.children.length > 0) {
        collectIds(item.children);
      }
    });
  };

  collectIds(items);
  return gearIds;
};

/**
 * 특정 PlanItem에 자식 PlanItem 추가
 * parentGear가 container여야 함
 */
const addChildPlanItem = (
  items: PlanItem[],
  parentItemId: string,
  childPlanItem: PlanItem,
): PlanItem[] => {
  const addToTree = (itemList: PlanItem[]): PlanItem[] => {
    return itemList.map(item => {
      if (item.id === parentItemId) {
        // parent 찾음 - 자식 추가 (gear가 container인 경우만)
        if (item.gear.container) {
          const existingChildren = item.children || [];
          return {
            ...item,
            children: [...existingChildren, childPlanItem],
          };
        }
        return item;
      }
      if (item.children) {
        return {
          ...item,
          children: addToTree(item.children),
        };
      }
      return item;
    });
  };

  return addToTree(items);
};

/**
 * PlanItem 트리에서 특정 아이템을 다른 부모로 이동
 */
const movePlanItem = (
  items: PlanItem[],
  itemIdToMove: string,
  targetParentId: string | null,
): PlanItem[] => {
  // 1. 먼저 이동할 아이템을 찾아서 제거
  let itemToMove: PlanItem | null = null;

  const findAndRemove = (itemList: PlanItem[]): PlanItem[] => {
    return itemList
      .map(item => {
        if (item.id === itemIdToMove) {
          itemToMove = item;
          return null; // 제거
        }
        if (item.children) {
          const updatedChildren = findAndRemove(item.children);
          const filteredChildren = updatedChildren.filter(
            (i): i is PlanItem => i !== null,
          );
          if (filteredChildren.length === 0) {
            const {children: _, ...rest} = item;
            return rest;
          }
          return {...item, children: filteredChildren};
        }
        return item;
      })
      .filter((i): i is PlanItem => i !== null);
  };

  let updatedItems = findAndRemove(items);

  // 2. 타겟 부모에 추가 (또는 루트에 추가)
  if (itemToMove) {
    const itemToMoveCopy: PlanItem = itemToMove;
    if (targetParentId) {
      updatedItems = addChildPlanItem(updatedItems, targetParentId, {
        ...itemToMoveCopy,
        parentId: targetParentId,
      });
    } else {
      // 루트에 추가
      updatedItems.push({...itemToMoveCopy, parentId: undefined});
    }
  }

  return updatedItems;
};

/** 다른 장비를 넣을 수 있거나 이미 담고 있는 것 */
export const isBag = (item: PlanItem): boolean =>
  !!item.gear.container || !!item.children?.length;

/** 고른 것 가운데 가장 바깥 것. 가방을 함께 골랐으면 그 안의 장비는 가방을 따라가므로 뺀다. */
export const pickOutermost = (items: PlanItem[], ids: string[]): string[] => {
  const inside = new Set(
    ids.flatMap(id => {
      const item = findPlanItemById(items, id);
      return item ? getAllChildPlanItemIds(item) : [];
    }),
  );
  return ids.filter(id => !inside.has(id));
};

/** 아직 그 자리에 없는 것만 옮긴다 */
const listMovable = (items: PlanItem[], ids: string[], bagId: string | null): string[] => {
  const already = bagId ? findPlanItemById(items, bagId)?.children : items;
  return pickOutermost(items, ids).filter(id => !already?.some(i => i.id === id));
};

/** 고른 것을 이 가방에(null 이면 가방 밖으로) 옮길 수 있는지. 자기 자신과 자기 안의 가방에는 못 넣는다. */
export const canMoveInto = (items: PlanItem[], ids: string[], bagId: string | null): boolean => {
  if (bagId) {
    const bag = findPlanItemById(items, bagId);
    const isInsidePicked = ids.some(id => {
      const item = findPlanItemById(items, id);
      return id === bagId || (!!item && getAllChildPlanItemIds(item).includes(bagId));
    });
    if (!bag?.gear.container || isInsidePicked) return false;
  }
  return listMovable(items, ids, bagId).length > 0;
};

/** 고른 것을 한 번에 옮긴다. 가방은 안에 든 것까지 통째로 옮긴다. */
export const movePlanItems = (items: PlanItem[], ids: string[], bagId: string | null): PlanItem[] =>
  listMovable(items, ids, bagId).reduce((list, id) => movePlanItem(list, id, bagId), items);

/**
 * 모든 PlanItem을 1차원 배열로 펼치기 (검색/필터링용)
 */
export const flattenPlanItems = (items: PlanItem[]): PlanItem[] => {
  const result: PlanItem[] = [];

  const traverse = (itemList: PlanItem[]) => {
    itemList.forEach(item => {
      result.push(item);
      if (item.children && item.children.length > 0) {
        traverse(item.children);
      }
    });
  };

  traverse(items);
  return result;
};

/**
 * 특정 ID의 PlanItem 찾기
 */
export const findPlanItemById = (
  items: PlanItem[],
  itemId: string,
): PlanItem | undefined => {
  const allItems = flattenPlanItems(items);
  return allItems.find(i => i.id === itemId);
};

/**
 * PlanItem 계층에서 특정 아이템의 모든 자식 ID 수집
 */
const getAllChildPlanItemIds = (item: PlanItem): string[] => {
  const childIds: string[] = [];

  const collectIds = (planItem: PlanItem) => {
    if (planItem.children && planItem.children.length > 0) {
      planItem.children.forEach(child => {
        childIds.push(child.id);
        collectIds(child);
      });
    }
  };

  collectIds(item);
  return childIds;
};
