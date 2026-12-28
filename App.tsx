import './src/i18n';
import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import crashlytics from '@react-native-firebase/crashlytics';
import {
  View,
  StyleSheet,
  BackHandler,
  Linking,
} from 'react-native';
import {
  Provider as PaperProvider,
  useTheme,
  DefaultTheme,
  MD3DarkTheme,
  Text,
  ActivityIndicator,
} from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LoginScreen from './src/screens/LoginScreen';
import CampScreen from './src/screens/CampScreen';
import TripScreen from './src/screens/TripScreen';
import PackingScreen from './src/screens/PackingScreen';
import PackUpScreen from './src/screens/PackUpScreen';
import GearSelectScreen from './src/screens/GearSelectScreen';
import InquiryScreen from './src/screens/InquiryScreen';
import GearDetailScreen from './src/screens/GearDetailScreen';
import GearScreen from './src/screens/GearScreen';
import TripFormScreen from './src/screens/TripFormScreen';
import PastTripsScreen from './src/screens/PastTripsScreen';
import CreateTemplateScreen from './src/screens/CreateTemplateScreen';
import AddGearScreen from './src/screens/AddGearScreen';
import AfterTripScreen from './src/screens/AfterTripScreen';
import CreateGearScreen from './src/screens/CreateGearScreen';
import MyPageScreen from './src/screens/MyPageScreen';
import AdBanner from './src/components/AdBanner';
import StackLayer from './src/components/StackLayer';
import TabBar, { Tab } from './src/components/TabBar';

import { Plan, Gear, GearTemplate, PlanItem } from './src/types';
import { ThemeProvider, useThemeMode } from './src/contexts/ThemeContext';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { useBackHandler } from './src/hooks/useBackHandler';
import { useReminders } from './src/hooks/useReminders';
import { DialogProvider, useDialog } from './src/contexts/DialogContext';
import { firestoreService, getPhotoUrls } from './src/utils/firestore';
import { loadSavedCatalog } from './src/utils/catalogSync';
import { getMissedItems, PackingSource, withoutUnused } from './src/utils/packingSources';
import { isPastTrip, splitTrips } from './src/utils/trips';
import {
  addMissingItems,
  getAllGearIdsFromPlanItems,
  hydratePlanItemGears,
  restorePlanItemHierarchy,
  toggleChecked,
} from './src/utils/gearHierarchy';

// Material Design 3 테마
// Modern Clean 테마 (Indigo & Emerald & Stone)
const lightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#4F46E5', // Indigo 600
    onPrimary: '#FFFFFF',
    primaryContainer: '#E0E7FF', // Indigo 100
    onPrimaryContainer: '#3730A3', // Indigo 800
    secondary: '#10B981', // Emerald 500
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D1FAE5', // Emerald 100
    onSecondaryContainer: '#065F46', // Emerald 800
    tertiary: '#F59E0B', // Amber 500 (Accents)
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FEF3C7', // Amber 100
    onTertiaryContainer: '#92400E', // Amber 800
    background: '#F9FAFB', // Gray 50 (Cleaner background)
    onBackground: '#111827', // Gray 900
    surface: '#FFFFFF',
    onSurface: '#1F2937', // Gray 800
    surfaceVariant: '#F3F4F6', // Gray 100
    onSurfaceVariant: '#4B5563', // Gray 600
    outline: '#9CA3AF', // Gray 400
    outlineVariant: '#E5E7EB', // Gray 200
    error: '#EF4444', // Red 500
    onError: '#FFFFFF',
    errorContainer: '#FEE2E2', // Red 100
    onErrorContainer: '#991B1B', // Red 800
    elevation: {
      level0: 'transparent',
      level1: '#FFFFFF', // Clean cards
      level2: '#F9FAFB',
      level3: '#F3F4F6',
      level4: '#E5E7EB',
      level5: '#D1D5DB',
    },
  },
  roundness: 3,
};

// 다크 테마
const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#818CF8', // Indigo 400
    onPrimary: '#1E1B4B', // Indigo 950
    primaryContainer: '#3730A3', // Indigo 800
    onPrimaryContainer: '#E0E7FF', // Indigo 100
    secondary: '#34D399', // Emerald 400
    onSecondary: '#022C22', // Emerald 950
    secondaryContainer: '#065F46', // Emerald 800
    onSecondaryContainer: '#D1FAE5', // Emerald 100
    tertiary: '#FBBF24', // Amber 400
    onTertiary: '#451A03', // Amber 950
    tertiaryContainer: '#92400E', // Amber 800
    onTertiaryContainer: '#FEF3C7', // Amber 100
    background: '#111827', // Gray 900
    onBackground: '#F9FAFB', // Gray 50
    surface: '#1F2937', // Gray 800
    onSurface: '#F3F4F6', // Gray 100
    surfaceVariant: '#374151', // Gray 700
    onSurfaceVariant: '#D1D5DB', // Gray 300
    outline: '#6B7280', // Gray 500
    outlineVariant: '#4B5563', // Gray 600
    error: '#F87171', // Red 400
    onError: '#450A0A', // Red 950
    errorContainer: '#991B1B', // Red 800
    onErrorContainer: '#FEE2E2', // Red 100
    elevation: {
      level0: 'transparent',
      level1: '#1F2937', // Gray 800
      level2: '#374151', // Gray 700
      level3: '#4B5563', // Gray 600
      level4: '#6B7280', // Gray 500
      level5: '#9CA3AF', // Gray 400
    },
  },
  roundness: 3,
};

/** 탭 위에 차례로 열리는 화면. 뒤로 가면 맨 위 것부터 닫힌다. */
type Route =
  | { name: 'trip' | 'pack' | 'packUp' | 'review' | 'chooseGear' | 'editTrip'; planId: string }
  | { name: 'newTrip'; repeating?: Plan }
  | { name: 'pastTrips'; onPick?: (source: PackingSource) => void }
  | { name: 'editTemplate'; template?: GearTemplate }
  | { name: 'templateGear'; template: GearTemplate }
  | { name: 'addGear' }
  | { name: 'gear'; gearId: string }
  | { name: 'editGear'; gear?: Gear }
  | { name: 'mypage' }
  | { name: 'inquiry'; product?: string };

const AppContent = () => {
  const { themeMode, setThemeMode } = useThemeMode();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { t } = useTranslation();
  const { showAlert, showConfirm } = useDialog();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('camp');
  const [routes, setRoutes] = useState<Route[]>([]);
  const open = (route: Route) => setRoutes(prev => [...prev, route]);
  const goBack = () => setRoutes(prev => prev.slice(0, -1));
  const [plans, setPlans] = useState<Plan[]>([]);
  const [gears, setGears] = useState<Gear[]>([]);
  const [templates, setTemplates] = useState<GearTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  /** 자료를 다 불러온 사용자. 못 불러왔으면 없다 */
  const [loadedUserId, setLoadedUserId] = useState<string>();
  const [reminder, setReminder] = useReminders(plans, user ? loadedUserId === user.uid : !isAuthLoading);

  // gears에서 태그 실시간 추출 (useMemo로 캐싱)
  const tags = useMemo(() => {
    const tagSet = new Set<string>();
    gears.forEach(gear => {
      (gear.tags || []).forEach(tag => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [gears]);

  // gear 변경 시 plans 내 gear 참조를 최신으로 갱신
  const gearsLoadedRef = React.useRef(false);
  useEffect(() => {
    if (gears.length === 0) {
      gearsLoadedRef.current = false;
      return;
    }
    // 초기 로드는 loadData에서 처리하므로 스킵
    if (!gearsLoadedRef.current) {
      gearsLoadedRef.current = true;
      return;
    }
    const gearMap = new Map(gears.map(g => [g.id, g]));
    setPlans(prev => {
      if (prev.length === 0) return prev;
      return prev.map(plan => ({
        ...plan,
        items: hydratePlanItemGears(plan.items, gearMap),
      }));
    });
  }, [gears]);

  // 로그인 후 Firestore에서 데이터 로드
  useEffect(() => {
    if (!user) {
      setPlans([]);
      setGears([]);
      setTemplates([]);
      setRoutes([]);
      setActiveTab('camp');
      setLoadedUserId(undefined);
      setIsLoading(false);
      return;
    }
    loadData(user.uid);
  }, [user]);

  // 데이터 로드
  const loadData = async (userId: string) => {
    try {
      setIsLoading(true);
      const [savedPlans, savedGears, savedTemplates] = await Promise.all([
        firestoreService.loadPlans(userId),
        firestoreService.loadGears(userId),
        firestoreService.loadTemplates(userId),
      ]);
      // 신규 유저: 장비가 없으면 기본 장비 복사
      let finalGears = savedGears;
      if (savedGears.length === 0) {
        // 기본 장비를 못 받아도 내 자료는 보여 준다
        const defaults = await firestoreService.copyDefaultGears(userId).catch(error => {
          crashlytics().recordError(error instanceof Error ? error : new Error(String(error)));
          return [];
        });
        if (defaults.length > 0) {
          finalGears = defaults;
        }
      }
      // gear 데이터 주입 + 계층 구조 복원
      const gearMap = new Map(finalGears.map(g => [g.id, g]));
      const hydratedPlans = savedPlans.map(plan => ({
        ...plan,
        items: restorePlanItemHierarchy(
          hydratePlanItemGears(plan.items, gearMap),
        ),
      }));
      setPlans(hydratedPlans);
      setGears(finalGears);
      setTemplates(savedTemplates);
      setLoadedUserId(userId);
    } catch (error) {
      console.error('Error loading data:', error);
      crashlytics().recordError(error instanceof Error ? error : new Error(String(error)));
      setPlans([]);
      setGears([]);
      setTemplates([]);
      showConfirm({
        title: t('common.error'),
        message: t('common.loadError'),
        icon: 'error',
        confirmText: t('common.retry'),
        cancelText: t('common.confirm'),
        onConfirm: () => loadData(userId),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 출발 전 알림을 누르고 들어오면 그 캠핑의 짐 싸기를 연다. 적던 화면이 있으면 그 위에 얹는다
  const [tappedPlanId, setTappedPlanId] = useState<string>();
  useEffect(() => {
    const read = (url: string | null) => setTappedPlanId(url?.match(/^packplanner:\/\/trip\/(.+)$/)?.[1]);
    Linking.getInitialURL().then(read);
    const subscription = Linking.addEventListener('url', ({ url }) => read(url));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!tappedPlanId || !loadedUserId) return;
    setTappedPlanId(undefined);
    const plan = plans.find(p => p.id === tappedPlanId);
    if (!plan) return;
    open({ name: 'trip', planId: plan.id });
    if (plan.items.length > 0 && !isPastTrip(plan)) open({ name: 'pack', planId: plan.id });
  }, [tappedPlanId, loadedUserId, plans]);

  const reportSaveError = (error: unknown) => {
    console.warn('Error saving data:', error);
    crashlytics().recordError(error instanceof Error ? error : new Error(String(error)));
    showAlert({
      title: t('common.error'),
      message: t('common.saveError'),
      icon: 'error',
      confirmText: t('common.confirm'),
    });
  };

  // 쓰기는 기기에 바로 반영되고 연결되면 서버로 전송된다.
  // 오프라인에서는 서버 응답이 오지 않으므로 기다리지 않고, 거절된 경우만 알린다.
  const saveInBackground = (write: Promise<void>) => {
    write.catch(reportSaveError);
  };

  // 계획 하나를 고쳐 저장한다. 사진을 올리는 사이 바뀐 내용을 잃지 않도록 늘 지금의 계획을 고친다
  const plansRef = React.useRef(plans);
  plansRef.current = plans;
  const changePlan = (planId: string, change: (plan: Plan) => Plan) => {
    const plan = plansRef.current.find(p => p.id === planId);
    if (!plan) return;
    const changed = change(plan);
    plansRef.current = plansRef.current.map(p => (p.id === planId ? changed : p));
    setPlans(plansRef.current);
    if (user) {
      saveInBackground(firestoreService.savePlan(user.uid, changed));
    }
  };

  // 계획 삭제 (사진 파일도 삭제)
  const handleDeletePlan = (plan: Plan) => {
    setPlans(plans.filter(p => p.id !== plan.id));
    if (user) {
      saveInBackground(firestoreService.deletePlan(user.uid, plan.id));
      getPhotoUrls([plan], []).forEach(firestoreService.deletePhotoByUrl);
    }
  };

  // Gear 삭제 및 연결된 계획에서도 제거
  const handleDeleteGear = (
    gearId: string,
    affectedPlanIds: string[],
  ) => {
    // 1. 장비 삭제 (Storage 이미지도 삭제)
    const deletingGear = gears.find(gear => gear.id === gearId);
    setGears(prev => prev.filter(gear => gear.id !== gearId));
    if (user) {
      saveInBackground(firestoreService.deleteGear(user.uid, gearId));
      if (deletingGear?.imageUrl) {
        firestoreService.deleteGearImage(user.uid, gearId);
      }
    }

    // 2. 연결된 계획에서 해당 장비 제거 (PlanItem 계층 구조 유지하며 제거)
    if (affectedPlanIds.length > 0) {
      const removeItemsFromPlan = (items: PlanItem[]): PlanItem[] => {
        return items
          .map(item => {
            if (item.gearId === gearId) {
              return item.children || null;
            }
            if (item.children) {
              const updatedChildren = removeItemsFromPlan(item.children);
              const filteredChildren = updatedChildren.filter(
                (i): i is PlanItem => i !== null,
              );
              if (filteredChildren.length === 0) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { children: _, ...rest } = item;
                return rest;
              }
              return { ...item, children: filteredChildren };
            }
            return item;
          })
          .flat()
          .filter((i): i is PlanItem => i !== null);
      };

      const updatedPlans = plans.map(plan => {
        if (affectedPlanIds.includes(plan.id)) {
          return {
            ...plan,
            items: removeItemsFromPlan(plan.items),
          };
        }
        return plan;
      });
      setPlans(updatedPlans);
      if (user) {
        const affectedPlans = updatedPlans.filter(p => affectedPlanIds.includes(p.id));
        saveInBackground(firestoreService.savePlans(user.uid, affectedPlans));
      }
    }
  };

  // 장비 삭제 전에 묻는다. 담은 계획이 있으면 함께 알려준다
  const confirmDeleteGear = (gear: Gear) => {
    const affectedPlans = plans.filter(p =>
      getAllGearIdsFromPlanItems(p.items).includes(gear.id),
    );
    showConfirm({
      title: t('gear.deleteGearTitle'),
      message:
        t('gear.deleteGearMessage', { name: gear.name }) +
        (affectedPlans.length > 0
          ? t('gear.deleteGearPlans', {
              count: affectedPlans.length,
              plans: affectedPlans.map(p => p.name).join(', '),
            })
          : ''),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: () => {
        handleDeleteGear(gear.id, affectedPlans.map(p => p.id));
        goBack();
      },
    });
  };

  // 템플릿을 새로 만들거나 고친다
  const handleSaveTemplate = (template: GearTemplate) => {
    const isNew = !templates.some(saved => saved.id === template.id);
    setTemplates(isNew ? [...templates, template] : templates.map(saved => (saved.id === template.id ? template : saved)));
    if (user) {
      saveInBackground(firestoreService.saveTemplate(user.uid, template));
    }
    goBack();
  };

  const handleDeleteTemplate = (templateId: string) => {
    setTemplates(templates.filter(template => template.id !== templateId));
    if (user) {
      saveInBackground(firestoreService.deleteTemplate(user.uid, templateId));
    }
  };

  // 새 계획 생성
  const handleCreatePlan = (newPlan: Plan, newGears: Gear[]) => {
    newGears.forEach(addGear);
    setPlans([...plans, newPlan]);
    if (user) {
      saveInBackground(firestoreService.savePlan(user.uid, newPlan));
    }
    setRoutes([{ name: 'trip', planId: newPlan.id }]);
  };

  // 계획 수정
  const handleUpdatePlan = (updatedPlan: Plan) => {
    changePlan(updatedPlan.id, () => updatedPlan);
    goBack();
  };

  // 사진은 연결이 있어야 올릴 수 있다. 실패하면 알리고 null 을 돌려준다.
  const uploadGearImage = async (gear: Gear, localImageUri?: string): Promise<Gear | null> => {
    if (!user || !localImageUri) return gear;
    setIsSaving(true);
    try {
      const imageUrl = await firestoreService.uploadGearImage(user.uid, gear.id, localImageUri);
      return { ...gear, imageUrl };
    } catch (error) {
      reportSaveError(error);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  // 새 장비 생성
  const addGear = (gear: Gear) => {
    setGears(prev => [...prev, gear]);
    if (user) {
      saveInBackground(firestoreService.saveGear(user.uid, gear));
    }
  };

  const handleCreateGear = async (newGear: Gear, localImageUri?: string) => {
    const gear = await uploadGearImage(newGear, localImageUri);
    if (!gear) return;
    addGear(gear);
    goBack();
  };

  // 장비 수정
  const handleUpdateGear = async (updatedGear: Gear, localImageUri?: string) => {
    const gear = await uploadGearImage(updatedGear, localImageUri);
    if (!gear) return;
    // 이미지 삭제된 경우 (기존에 있었는데 없어짐)
    const before = gears.find(g => g.id === gear.id);
    if (user && !gear.imageUrl && before?.imageUrl) {
      firestoreService.deleteGearImage(user.uid, gear.id);
    }
    setGears(gears.map(g => (g.id === gear.id ? gear : g)));
    if (user) {
      saveInBackground(firestoreService.saveGear(user.uid, gear));
    }
    goBack();
  };

  // 데이터 초기화: 화면에 남은 내용이 다시 저장되지 않도록 함께 비운다
  const handleResetData = () => {
    if (!user) return;
    saveInBackground(firestoreService.removeUserData(user.uid));
    firestoreService.deleteAllPhotos(user.uid, getPhotoUrls(plans, gears));
    setPlans([]);
    setGears([]);
    setTemplates([]);
  };

  // 뒤로가기 버튼 처리 (열린 화면이 먼저 처리하고, 남은 것만 여기로 온다)
  useBackHandler(() => {
    if (activeTab !== 'camp') {
      setActiveTab('camp');
      return true;
    }
    showConfirm({
      title: t('app.exitTitle'),
      message: t('app.exitMessage'),
      icon: 'warning',
      confirmText: t('app.exit'),
      cancelText: t('common.cancel'),
      onConfirm: () => BackHandler.exitApp(),
    });
    return true;
  });

  // 현재 화면 렌더링
  const renderScreen = () => {
    // 로딩 중
    if (isLoading || isAuthLoading) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>{t('common.loading')}</Text>
        </View>
      );
    }

    // 로그인 화면
    if (!user) {
      return <LoginScreen />;
    }

    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <StackLayer hidden={routes.length > 0}>
          <View style={styles.content}>{renderTab()}</View>
          {activeTab === 'camp' && <AdBanner covered={routes.length > 0} />}
          <TabBar
            active={activeTab}
            onChange={setActiveTab}
            onAdd={() => open({ name: activeTab === 'camp' ? 'newTrip' : 'addGear' })}
          />
        </StackLayer>
        {routes.map((route, i) => (
          <StackLayer key={`${i}-${route.name}`} hidden={i < routes.length - 1} onBack={goBack}>
            {renderRoute(route)}
          </StackLayer>
        ))}
      </View>
    );
  };

  const canBringList = templates.length > 0 || splitTrips(plans).past.some(p => p.items.length > 0);
  // 지난 캠핑이나 템플릿에서 고른 짐을 캠핑에 넣고 그 캠핑을 연다
  const bringList = ({ id }: Plan) =>
    open({
      name: 'pastTrips',
      onPick: source => {
        const bring = (items: PlanItem[], newGears: Gear[] = []) => {
          newGears.forEach(addGear);
          changePlan(id, plan => ({ ...plan, items: addMissingItems(plan.items, items, [...gears, ...newGears]) }));
          setRoutes([{ name: 'trip', planId: id }]);
        };
        const { items, unusedItemIds, missed } = source;
        if (unusedItemIds.length === 0 && missed.length === 0) {
          bring(items);
          return;
        }
        showConfirm({
          title: t('camp.applyNotesTitle'),
          message: [
            unusedItemIds.length > 0 && t('camp.leaveOutUnused', { count: unusedItemIds.length }),
            missed.length > 0 && t('camp.bringMissed', { names: missed.join(', ') }),
          ].filter(Boolean).join('\n'),
          icon: 'info',
          confirmText: t('camp.applyNotes'),
          cancelText: t('camp.bringAsIs'),
          onConfirm: () => {
            const added = getMissedItems(source, gears);
            bring([...withoutUnused(source), ...added.items], added.newGears);
          },
          onCancel: () => bring(items),
        });
      },
    });

  const browseSources = (onPick: (source: PackingSource) => void) =>
    open({
      name: 'pastTrips',
      onPick: source => {
        onPick(source);
        goBack();
      },
    });

  const renderTab = () => {
    if (activeTab === 'gear') {
      return (
        <GearScreen
          gears={gears}
          plans={plans}
          onOpenGear={gear => open({ name: 'gear', gearId: gear.id })}
        />
      );
    }
    return (
      <CampScreen
        plans={plans}
        onOpenTrip={plan => open({ name: 'trip', planId: plan.id })}
        onPack={plan => open({ name: 'pack', planId: plan.id })}
        onPackUp={plan => open({ name: 'packUp', planId: plan.id })}
        onChooseGear={plan => open({ name: 'chooseGear', planId: plan.id })}
        onCreate={() => open({ name: 'newTrip' })}
        onRepeat={plan => open({ name: 'newTrip', repeating: plan })}
        onReview={plan => open({ name: 'review', planId: plan.id })}
        onBringList={canBringList ? bringList : undefined}
        hasTemplates={templates.length > 0}
        hasGears={gears.length > 0}
        onShowPast={() => open({ name: 'pastTrips' })}
        onShowGears={() => setActiveTab('gear')}
        onOpenMyPage={() => open({ name: 'mypage' })}
      />
    );
  };

  const renderRoute = (route: Route) => {
    switch (route.name) {
      case 'mypage':
        return (
          <MyPageScreen
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            reminder={reminder}
            onChangeReminder={setReminder}
            onResetData={handleResetData}
            onInquire={() => open({ name: 'inquiry' })}
            onBack={goBack}
          />
        );
      case 'inquiry':
        return (
          <InquiryScreen
            product={route.product}
            onSend={async inquiry => (user ? firestoreService.sendInquiry(user.uid, inquiry) : false)}
            onClose={goBack}
          />
        );
      case 'newTrip':
        return (
          <TripFormScreen
            repeating={route.repeating}
            plans={plans}
            templates={templates}
            gears={gears}
            onBrowse={browseSources}
            onSave={handleCreatePlan}
            onCancel={goBack}
          />
        );
      case 'pastTrips':
        return (
          <PastTripsScreen
            plans={plans}
            templates={templates}
            gears={gears}
            onPick={route.onPick}
            onOpenTrip={plan => open({ name: 'trip', planId: plan.id })}
            onEditTemplateGear={template => open({ name: 'templateGear', template })}
            onEditTemplate={template => open({ name: 'editTemplate', template })}
            onDeleteTemplate={handleDeleteTemplate}
            onBack={goBack}
          />
        );
      case 'editTemplate':
        return (
          <CreateTemplateScreen
            gears={gears}
            editingTemplate={route.template}
            onSave={handleSaveTemplate}
            onCancel={goBack}
          />
        );
      case 'templateGear':
        return (
          <GearSelectScreen
            gears={gears}
            selectedItems={route.template.items}
            selectedGearIds={route.template.gearIds}
            onSave={(gearIds, items) =>
              handleSaveTemplate({ ...route.template, gearIds, items, updatedAt: new Date() })
            }
            onCancel={goBack}
          />
        );
      case 'addGear':
        return (
          <AddGearScreen
            gears={gears}
            onAdd={addGear}
            onRemove={gearId => handleDeleteGear(gearId, [])}
            onWrite={() => open({ name: 'editGear' })}
            onRequest={product => open({ name: 'inquiry', product })}
            onClose={goBack}
          />
        );
      case 'gear': {
        const gear = gears.find(g => g.id === route.gearId);
        return gear ? (
          <GearDetailScreen
            gear={gear}
            gears={gears}
            plans={plans}
            onEdit={() => open({ name: 'editGear', gear })}
            onDelete={() => confirmDeleteGear(gear)}
            onBack={goBack}
          />
        ) : null;
      }
      case 'editGear':
        return (
          <CreateGearScreen
            gears={gears}
            onSave={route.gear ? handleUpdateGear : handleCreateGear}
            onCancel={goBack}
            editingGear={route.gear}
            tags={tags}
          />
        );
    }

    const plan = plans.find(p => p.id === route.planId);
    if (!plan) return null;
    switch (route.name) {
      case 'trip':
        return (
          <TripScreen
            plan={plan}
            onChange={change => changePlan(plan.id, change)}
            onPack={() => open({ name: 'pack', planId: plan.id })}
            onPackUp={() => open({ name: 'packUp', planId: plan.id })}
            onChooseGear={() => open({ name: 'chooseGear', planId: plan.id })}
            onBringList={canBringList ? () => bringList(plan) : undefined}
            onReview={() => open({ name: 'review', planId: plan.id })}
            onRepeat={() => open({ name: 'newTrip', repeating: plan })}
            onEdit={() => open({ name: 'editTrip', planId: plan.id })}
            onDelete={() => {
              goBack();
              handleDeletePlan(plan);
            }}
            onBack={goBack}
          />
        );
      case 'pack':
        return (
          <PackingScreen
            plan={plan}
            onToggle={itemId => changePlan(plan.id, p => ({ ...p, items: toggleChecked(p.items, itemId) }))}
            onAddGear={() => open({ name: 'chooseGear', planId: plan.id })}
            onBack={goBack}
          />
        );
      case 'packUp':
        return (
          <PackUpScreen
            plan={plan}
            onToggle={itemId =>
              changePlan(plan.id, p => ({ ...p, items: toggleChecked(p.items, itemId, 'isReturned') }))
            }
            onFinish={() => {
              changePlan(plan.id, p => ({ ...p, isPackedUp: true }));
              // 바로 이어서 안 쓴 장비를 묻는다
              setRoutes(prev => [...prev.slice(0, -1), { name: 'review', planId: plan.id }]);
            }}
            onBack={goBack}
          />
        );
      case 'review': {
        const review = (notes: Partial<Plan>) => {
          changePlan(plan.id, p => ({ ...p, ...notes, isReviewed: true }));
          goBack();
        };
        return (
          <AfterTripScreen
            plan={plan}
            onChange={change => changePlan(plan.id, change)}
            onSave={review}
            onSkip={() => review({})}
            onEditMemo={() => open({ name: 'editTrip', planId: plan.id })}
            onClose={goBack}
          />
        );
      }
      case 'chooseGear':
        return (
          <GearSelectScreen
            gears={gears}
            selectedItems={plan.items}
            templates={templates}
            onSave={(_gearIds, items) => {
              changePlan(plan.id, p => ({ ...p, items }));
              goBack();
            }}
            onCancel={goBack}
          />
        );
      case 'editTrip':
        return (
          <TripFormScreen
            editing={plan}
            plans={plans}
            templates={templates}
            gears={gears}
            onBrowse={browseSources}
            onSave={handleUpdatePlan}
            onCancel={goBack}
          />
        );
    }
  };

  return (
    <>
      {renderScreen()}
      {isSaving && (
        <View style={styles.savingOverlay}>
          <View style={[styles.savingBox, { backgroundColor: theme.colors.surface }]}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={[styles.savingText, { color: theme.colors.onSurface }]}>
              {t('common.saving')}
            </Text>
          </View>
        </View>
      )}
    </>
  );
};

/** 묻는 창까지 앱의 색을 쓰도록 모든 화면을 감싼다 */
const ThemedApp = () => {
  const { isDarkMode } = useThemeMode();
  return (
    <SafeAreaProvider>
      <PaperProvider theme={isDarkMode ? darkTheme : lightTheme}>
        <DialogProvider>
          <AppContent />
        </DialogProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
};

const App = () => {
  useEffect(() => {
    loadSavedCatalog();
  }, []);
  return (
    <AuthProvider>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </AuthProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
  },
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  savingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  savingText: {
    fontSize: 15,
    fontWeight: '500',
  },
});

export default App;
