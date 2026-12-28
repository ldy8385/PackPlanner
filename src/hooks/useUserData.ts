import { useEffect, useRef, useState } from 'react';
import crashlytics from '@react-native-firebase/crashlytics';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import { Gear, GearTemplate, Plan } from '../types';
import { firestoreService, getPhotoUrls } from '../utils/firestore';
import {
  holdsGear,
  hydratePlanItemGears,
  removeGearFromItems,
  restorePlanItemHierarchy,
} from '../utils/gearHierarchy';
import { getPlansWithGear } from '../utils/gearList';

const recordError = (error: unknown) =>
  crashlytics().recordError(error instanceof Error ? error : new Error(String(error)));

/** 같은 번호가 있으면 바꾸고, 없으면 뒤에 더한다 */
const put = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some(({ id }) => id === item.id) ? list.map(old => (old.id === item.id ? item : old)) : [...list, item];

/** 로그인한 사용자의 캠핑, 장비, 템플릿. 화면을 바로 바꾸고 서버에는 뒤에서 저장한다. */
export const useUserData = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { showAlert, showConfirm } = useDialog();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [gears, setGears] = useState<Gear[]>([]);
  const [templates, setTemplates] = useState<GearTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  /** 자료를 다 불러온 사용자. 못 불러왔으면 없다 */
  const [loadedUserId, setLoadedUserId] = useState<string>();

  const clear = () => {
    setPlans([]);
    setGears([]);
    setTemplates([]);
  };

  const load = async (userId: string) => {
    try {
      setIsLoading(true);
      const [savedPlans, savedGears, savedTemplates] = await Promise.all([
        firestoreService.loadPlans(userId),
        firestoreService.loadGears(userId),
        firestoreService.loadTemplates(userId),
      ]);
      let userGears = savedGears;
      if (savedGears.length === 0) {
        // 처음 쓰는 사람에게는 기본 장비를 넣어 준다. 못 받아도 내 자료는 보여 준다
        userGears = await firestoreService.copyDefaultGears(userId).catch(error => {
          recordError(error);
          return [];
        });
      }
      // 수납 가능 여부를 끌 수 있던 때 저장한 배낭과 파우치도 가방으로 본다
      userGears = userGears.map(g => (holdsGear(g.category) ? { ...g, container: true } : g));
      const gearMap = new Map(userGears.map(g => [g.id, g]));
      setPlans(
        savedPlans.map(plan => ({
          ...plan,
          items: restorePlanItemHierarchy(hydratePlanItemGears(plan.items, gearMap)),
        })),
      );
      setGears(userGears);
      setTemplates(savedTemplates);
      setLoadedUserId(userId);
    } catch (error) {
      console.error('Error loading data:', error);
      recordError(error);
      clear();
      showConfirm({
        title: t('common.error'),
        message: t('common.loadError'),
        icon: 'error',
        confirmText: t('common.retry'),
        cancelText: t('common.confirm'),
        onConfirm: () => load(userId),
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      load(user.uid);
      return;
    }
    clear();
    setLoadedUserId(undefined);
    setIsLoading(false);
    // load 는 그릴 때마다 새로 만들어지지만, 사용자가 바뀔 때만 다시 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // 장비를 고치면 캠핑에 담긴 그 장비도 새것으로 바꾼다. 처음 불러온 것은 load 가 이미 맞춰 두었다
  const hasLoadedGears = useRef(false);
  useEffect(() => {
    if (gears.length === 0 || !hasLoadedGears.current) {
      hasLoadedGears.current = gears.length > 0;
      return;
    }
    const gearMap = new Map(gears.map(g => [g.id, g]));
    setPlans(prev => prev.map(plan => ({ ...plan, items: hydratePlanItemGears(plan.items, gearMap) })));
  }, [gears]);

  const reportSaveError = (error: unknown) => {
    console.warn('Error saving data:', error);
    recordError(error);
    showAlert({
      title: t('common.error'),
      message: t('common.saveError'),
      icon: 'error',
      confirmText: t('common.confirm'),
    });
  };

  // 쓰기는 기기에 바로 반영되고 연결되면 서버로 전송된다.
  // 오프라인에서는 서버 응답이 오지 않으므로 기다리지 않고, 거절된 경우만 알린다.
  const save = (write: (userId: string) => Promise<void>) => {
    if (user) write(user.uid).catch(reportSaveError);
  };

  const addPlan = (plan: Plan) => {
    setPlans([...plans, plan]);
    save(userId => firestoreService.savePlan(userId, plan));
  };

  // 사진을 올리는 사이 바뀐 내용을 잃지 않도록 늘 지금의 캠핑을 고친다
  const plansRef = useRef(plans);
  plansRef.current = plans;
  const changePlan = (planId: string, change: (plan: Plan) => Plan) => {
    const plan = plansRef.current.find(p => p.id === planId);
    if (!plan) return;
    const changed = change(plan);
    plansRef.current = put(plansRef.current, changed);
    setPlans(plansRef.current);
    save(userId => firestoreService.savePlan(userId, changed));
  };

  const deletePlan = (plan: Plan) => {
    setPlans(plans.filter(p => p.id !== plan.id));
    save(userId => firestoreService.deletePlan(userId, plan.id));
    if (user) getPhotoUrls([plan], []).forEach(firestoreService.deletePhotoByUrl);
  };

  const saveGear = (gear: Gear) => {
    setGears(prev => put(prev, gear));
    save(userId => firestoreService.saveGear(userId, gear));
  };

  /** 사진을 올리고 저장한다. 사진은 연결이 있어야 올라간다. 못 올렸으면 저장하지 않고 false 를 돌려준다. */
  const saveGearWithPhoto = async (gear: Gear, localImageUri?: string): Promise<boolean> => {
    let { imageUrl } = gear;
    if (user && localImageUri) {
      setIsUploading(true);
      try {
        imageUrl = await firestoreService.uploadGearImage(user.uid, gear.id, localImageUri);
      } catch (error) {
        reportSaveError(error);
        return false;
      } finally {
        setIsUploading(false);
      }
    }
    if (user && !imageUrl && gears.find(g => g.id === gear.id)?.imageUrl) {
      firestoreService.deleteGearImage(user.uid, gear.id);
    }
    saveGear({ ...gear, imageUrl });
    return true;
  };

  /** 담아 둔 캠핑에서도 뺀다 */
  const deleteGear = (gearId: string) => {
    const imageUrl = gears.find(g => g.id === gearId)?.imageUrl;
    setGears(prev => prev.filter(g => g.id !== gearId));
    save(userId => firestoreService.deleteGear(userId, gearId));
    if (user && imageUrl) firestoreService.deleteGearImage(user.uid, gearId);

    const changed = getPlansWithGear(gearId, plans).map(plan => ({
      ...plan,
      items: removeGearFromItems(plan.items, gearId),
    }));
    if (changed.length === 0) return;
    setPlans(changed.reduce(put, plans));
    save(userId => firestoreService.savePlans(userId, changed));
  };

  const saveTemplate = (template: GearTemplate) => {
    setTemplates(put(templates, template));
    save(userId => firestoreService.saveTemplate(userId, template));
  };

  const deleteTemplate = (templateId: string) => {
    setTemplates(templates.filter(template => template.id !== templateId));
    save(userId => firestoreService.deleteTemplate(userId, templateId));
  };

  // 화면에 남은 내용이 다시 저장되지 않도록 함께 비운다
  const resetData = () => {
    if (!user) return;
    save(firestoreService.removeUserData);
    firestoreService.deleteAllPhotos(user.uid, getPhotoUrls(plans, gears));
    clear();
  };

  return {
    plans,
    gears,
    templates,
    isLoading,
    /** 장비 사진을 올리는 동안 */
    isUploading,
    isLoaded: !!user && loadedUserId === user.uid,
    addPlan,
    changePlan,
    deletePlan,
    saveGear,
    saveGearWithPhoto,
    deleteGear,
    saveTemplate,
    deleteTemplate,
    resetData,
  };
};
