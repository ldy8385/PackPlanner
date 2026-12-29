import database from '@react-native-firebase/database';
import storage from '@react-native-firebase/storage';
import { Plan, Gear, GearTemplate, Inquiry } from '../types';
import {
  flattenPlanItemHierarchy,
} from './gearHierarchy';

// 오프라인 캐싱 활성화
database().setPersistenceEnabled(true);

const getUserRef = (userId: string, path: string) =>
  database().ref(`users/${userId}/${path}`);

// ===== Plan 변환 =====

const planToDb = (plan: Plan) => {
  const { items, ...rest } = plan;
  const flatItems = flattenPlanItemHierarchy(items);
  return {
    ...rest,
    startDate: plan.startDate.toISOString(),
    endDate: plan.endDate.toISOString(),
    createdAt: plan.createdAt.toISOString(),
    items: flatItems.map(({ children, expanded, gear, ...item }) => item),
  };
};

const planFromDb = (key: string, data: any): Plan => ({
  ...data,
  id: key,
  startDate: new Date(data.startDate),
  endDate: new Date(data.endDate),
  createdAt: new Date(data.createdAt),
  items: data.items || [],
});

// ===== Template 변환 =====

const stripGearFromItems = (items: any[]): any[] =>
  items.map(({ children, expanded, gear, ...item }) => ({
    ...item,
    ...(children ? { children: stripGearFromItems(children) } : {}),
  }));

const templateToDb = (template: GearTemplate) => ({
  ...template,
  items: template.items ? stripGearFromItems(template.items) : undefined,
  createdAt: template.createdAt.toISOString(),
  updatedAt: template.updatedAt.toISOString(),
});

const templateFromDb = (key: string, data: any): GearTemplate => ({
  ...data,
  id: key,
  // 빈 배열은 DB 에 남지 않는다
  gearIds: data.gearIds || [],
  createdAt: new Date(data.createdAt),
  updatedAt: new Date(data.updatedAt),
});

// ===== 헬퍼: snapshot → 배열 =====

const snapshotToArray = <T>(
  snapshot: any,
  fromDb: (key: string, data: any) => T,
): T[] => {
  const results: T[] = [];
  if (snapshot.exists()) {
    snapshot.forEach((child: any) => {
      results.push(fromDb(child.key, child.val()));
      return undefined;
    });
  }
  return results;
};

// ===== DB 서비스 =====

// Storage 경로 헬퍼
const getGearImagePath = (userId: string, gearId: string) =>
  `users/${userId}/gears/${gearId}.jpg`;

// 순번으로 이름을 지으면 중간 사진을 지운 뒤 새 사진이 남은 사진을 덮어쓴다
const newPlanPhotoPath = (userId: string, planId: string) =>
  `users/${userId}/plans/${planId}/photo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;

// 신호가 약한 곳에서 업로드가 몇 분씩 화면을 붙잡지 않게 한다 (기본 10분 / 2분)
const STORAGE_RETRY_MS = 20000;
storage().setMaxUploadRetryTime(STORAGE_RETRY_MS).catch(() => {});
storage().setMaxOperationRetryTime(STORAGE_RETRY_MS).catch(() => {});

const deleteFolder = async (path: string): Promise<void> => {
  try {
    const { items, prefixes } = await storage().ref(path).listAll();
    await Promise.all([
      ...items.map(item => item.delete().catch(() => {})),
      ...prefixes.map(prefix => deleteFolder(prefix.fullPath)),
    ]);
  } catch {}
};

const SEND_WAIT_MS = 3000;

export const getPhotoUrls = (
  plans: Pick<Plan, 'photos'>[],
  gears: Pick<Gear, 'imageUrl'>[],
): string[] => [
  ...plans.flatMap(plan => plan.photos || []),
  ...gears.flatMap(gear => (gear.imageUrl ? [gear.imageUrl] : [])),
];

export const firestoreService = {
  // ----- Gear Image -----
  uploadGearImage: async (userId: string, gearId: string, localUri: string): Promise<string> => {
    const ref = storage().ref(getGearImagePath(userId, gearId));
    await ref.putFile(localUri);
    return ref.getDownloadURL();
  },

  deleteGearImage: async (userId: string, gearId: string): Promise<void> => {
    try {
      await storage().ref(getGearImagePath(userId, gearId)).delete();
    } catch {}
  },

  // ----- Plan Photo -----
  uploadPlanPhoto: async (userId: string, planId: string, localUri: string): Promise<string> => {
    const ref = storage().ref(newPlanPhotoPath(userId, planId));
    await ref.putFile(localUri);
    return ref.getDownloadURL();
  },

  // 예전 사진은 순번과 파일 이름이 어긋나 있을 수 있어 저장된 주소로 지운다
  deletePhotoByUrl: async (url: string): Promise<void> => {
    try {
      await storage().refFromURL(url).delete();
    } catch {}
  },

  // ----- 사용자 전체 데이터 -----
  // 보안 규칙이 목록 조회를 막아도 지워지도록 아는 주소를 먼저 지우고, 남은 파일을 폴더에서 찾는다
  deleteAllPhotos: async (userId: string, urls: string[]): Promise<void> => {
    await Promise.all(urls.map(url => firestoreService.deletePhotoByUrl(url)));
    await deleteFolder(`users/${userId}`);
  },

  removeUserData: async (userId: string): Promise<void> => {
    await database().ref(`users/${userId}`).remove();
  },

  // ----- 문의 -----
  // 끊겨 있으면 기기에 담아 두었다가 연결된 뒤 보낸다. 그때는 답이 오지 않으므로 잠깐만 기다린다
  sendInquiry: (userId: string, inquiry: Inquiry): Promise<boolean> => {
    const sent = database().ref(`inquiries/${userId}/${Date.now()}`).set(inquiry).then(() => true);
    return Promise.race([sent, new Promise<boolean>(resolve => setTimeout(() => resolve(false), SEND_WAIT_MS))]);
  },

  removeInquiries: async (userId: string): Promise<void> => {
    await database().ref(`inquiries/${userId}`).remove();
  },

  // ----- Default Gears -----
  copyDefaultGears: async (userId: string): Promise<Gear[]> => {
    const snapshot = await database().ref('defaults/gears').once('value');
    if (!snapshot.exists()) return [];
    const defaults: Gear[] = [];
    snapshot.forEach((child: any) => {
      const gear = child.val();
      // 번호가 1부터 시작하면 0번 자리가 빈 채로 온다
      if (gear) {
        const newId = Date.now().toString() + Math.random().toString(36).slice(2, 6);
        defaults.push({ ...gear, id: newId, isDefault: true });
      }
      return undefined;
    });
    const updates: Record<string, any> = {};
    defaults.forEach(gear => { updates[gear.id] = gear; });
    await getUserRef(userId, 'gears').update(updates);
    return defaults;
  },

  // ----- Gears -----
  saveGear: async (userId: string, gear: Gear): Promise<void> => {
    await getUserRef(userId, `gears/${gear.id}`).set(gear);
  },

  deleteGear: async (userId: string, gearId: string): Promise<void> => {
    await getUserRef(userId, `gears/${gearId}`).remove();
  },

  loadGears: async (userId: string): Promise<Gear[]> => {
    const snapshot = await getUserRef(userId, 'gears').once('value');
    const results: Gear[] = [];
    if (snapshot.exists()) {
      snapshot.forEach((child: any) => {
        results.push({ ...child.val(), id: child.key });
        return undefined;
      });
    }
    return results;
  },

  // ----- Plans -----
  savePlan: async (userId: string, plan: Plan): Promise<void> => {
    await getUserRef(userId, `plans/${plan.id}`).set(planToDb(plan));
  },

  savePlans: async (userId: string, plans: Plan[]): Promise<void> => {
    const updates: Record<string, any> = {};
    plans.forEach(plan => {
      updates[plan.id] = planToDb(plan);
    });
    await getUserRef(userId, 'plans').update(updates);
  },

  deletePlan: async (userId: string, planId: string): Promise<void> => {
    await getUserRef(userId, `plans/${planId}`).remove();
  },

  loadPlans: async (userId: string): Promise<Plan[]> => {
    const snapshot = await getUserRef(userId, 'plans').once('value');
    return snapshotToArray(snapshot, planFromDb);
  },

  // ----- Templates -----
  saveTemplate: async (userId: string, template: GearTemplate): Promise<void> => {
    await getUserRef(userId, `templates/${template.id}`).set(templateToDb(template));
  },

  deleteTemplate: async (userId: string, templateId: string): Promise<void> => {
    await getUserRef(userId, `templates/${templateId}`).remove();
  },

  loadTemplates: async (userId: string): Promise<GearTemplate[]> => {
    const snapshot = await getUserRef(userId, 'templates').once('value');
    return snapshotToArray(snapshot, templateFromDb);
  },
};
