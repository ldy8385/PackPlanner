import './src/i18n';
import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import crashlytics from '@react-native-firebase/crashlytics';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
} from 'react-native';
import {
  Provider as PaperProvider,
  DefaultTheme,
  MD3DarkTheme,
  Text,
  ActivityIndicator,
} from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import PlanScreen from './src/screens/PlanScreen';
import GearScreen from './src/screens/GearScreen';
import CreatePlanScreen from './src/screens/CreatePlanScreen';
import CreateGearScreen from './src/screens/CreateGearScreen';
import MyPageScreen from './src/screens/MyPageScreen';

import { Plan, Gear, GearTemplate, PlanItem } from './src/types';
import { ThemeProvider, useThemeMode } from './src/contexts/ThemeContext';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { useBackHandler } from './src/hooks/useBackHandler';
import { DialogProvider, useDialog } from './src/contexts/DialogContext';
import { firestoreService, getPhotoUrls } from './src/utils/firestore';
import {
  getAllGearIdsFromPlanItems,
  hydratePlanItemGears,
  restorePlanItemHierarchy,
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

const AppContent = () => {
  const { isDarkMode, themeMode, setThemeMode } = useThemeMode();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { t } = useTranslation();
  const { showAlert, showConfirm } = useDialog();
  const theme = isDarkMode ? darkTheme : lightTheme;
  const [activeTab, setActiveTab] = useState<'home' | 'plan' | 'gear' | 'mypage'>('home');
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [showCreateGear, setShowCreateGear] = useState(false);
  const [editingGear, setEditingGear] = useState<Gear | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [gears, setGears] = useState<Gear[]>([]);
  const [templates, setTemplates] = useState<GearTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [initialPlanId, setInitialPlanId] = useState<string | null>(null);
  const [initialGearTags, setInitialGearTags] = useState<string[]>([]);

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
        const defaults = await firestoreService.copyDefaultGears(userId);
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

  // Gears 업데이트 및 저장
  const handleUpdateGears = (newGears: Gear[]) => {
    setGears(newGears);
    if (user) {
      saveInBackground(firestoreService.saveGears(user.uid, newGears));
    }
  };

  // Gear 삭제 및 연결된 계획에서도 제거
  const handleDeleteGear = (
    gearId: string,
    affectedPlanIds: string[],
  ) => {
    // 1. 장비 삭제 (Storage 이미지도 삭제)
    const deletingGear = gears.find(gear => gear.id === gearId);
    setGears(gears.filter(gear => gear.id !== gearId));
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
        setEditingGear(null);
      },
    });
  };

  // Templates 업데이트 및 저장
  const handleUpdateTemplates = (newTemplates: GearTemplate[]) => {
    setTemplates(newTemplates);
    if (user) {
      saveInBackground(firestoreService.saveTemplates(user.uid, newTemplates));
    }
  };

  const handleDeleteTemplate = (templateId: string) => {
    setTemplates(templates.filter(template => template.id !== templateId));
    if (user) {
      saveInBackground(firestoreService.deleteTemplate(user.uid, templateId));
    }
  };

  // 새 계획 생성
  const handleCreatePlan = (newPlan: Plan) => {
    setPlans([...plans, newPlan]);
    if (user) {
      saveInBackground(firestoreService.savePlan(user.uid, newPlan));
    }
    setShowCreatePlan(false);
    setActiveTab('plan');
  };

  // 계획 수정
  const handleUpdatePlan = (updatedPlan: Plan) => {
    changePlan(updatedPlan.id, () => updatedPlan);
    setEditingPlan(null);
    setInitialPlanId(updatedPlan.id);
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
  const handleCreateGear = async (newGear: Gear, localImageUri?: string) => {
    const gear = await uploadGearImage(newGear, localImageUri);
    if (!gear) return;
    setGears([...gears, gear]);
    if (user) {
      saveInBackground(firestoreService.saveGear(user.uid, gear));
    }
    setShowCreateGear(false);
  };

  // 장비 수정
  const handleUpdateGear = async (updatedGear: Gear, localImageUri?: string) => {
    const gear = await uploadGearImage(updatedGear, localImageUri);
    if (!gear) return;
    // 이미지 삭제된 경우 (기존에 있었는데 없어짐)
    if (user && !gear.imageUrl && editingGear?.imageUrl) {
      firestoreService.deleteGearImage(user.uid, gear.id);
    }
    setGears(gears.map(g => (g.id === gear.id ? gear : g)));
    if (user) {
      saveInBackground(firestoreService.saveGear(user.uid, gear));
    }
    setEditingGear(null);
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

  // 특정 계획 상세로 이동
  const navigateToPlanDetail = (planId: string) => {
    setInitialPlanId(planId);
    setActiveTab('plan');
  };

  // 뒤로가기 버튼 처리 (안쪽 화면이 먼저 처리하고, 남은 것만 여기로 온다)
  useBackHandler(() => {
    // 1. 계획 상세 화면인 경우 → 계획 목록으로
    if (initialPlanId) {
      setInitialPlanId(null);
      return true;
    }

    // 2. 다른 탭인 경우 → 홈으로 이동
    if (activeTab !== 'home') {
      setActiveTab('home');
      return true;
    }

    // 3. 홈 화면인 경우 → 앱 종료 확인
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

  // 탭 변경 시 initialPlanId 초기화
  useEffect(() => {
    if (activeTab !== 'plan') {
      setInitialPlanId(null);
    }
  }, [activeTab]);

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

    // 새 계획 만들기 화면 또는 계획 수정 화면
    if (showCreatePlan || editingPlan) {
      return (
        <CreatePlanScreen
          onSave={editingPlan ? handleUpdatePlan : handleCreatePlan}
          onCancel={() => {
            setShowCreatePlan(false);
            setEditingPlan(null);
          }}
          editingPlan={editingPlan}
        />
      );
    }

    const isGearEditorOpen = showCreateGear || !!editingGear;

    // 메인 탭 화면
    return (
      <View style={styles.container}>
        <View
          style={[styles.container, { backgroundColor: theme.colors.background }]}
          accessibilityElementsHidden={isGearEditorOpen}
          importantForAccessibility={isGearEditorOpen ? 'no-hide-descendants' : 'auto'}>
          <View style={styles.content}>{renderTabContent()}</View>
          <View style={[styles.tabBar, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant }]}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'home' && styles.tabButtonActive,
              ]}
              onPress={() => setActiveTab('home')}>
              <Icon
                name="home"
                size={24}
                color={activeTab === 'home' ? theme.colors.primary : theme.colors.outline}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'home' ? theme.colors.primary : theme.colors.outline },
                ]}>
                {t('tabs.home')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'plan' && styles.tabButtonActive,
              ]}
              onPress={() => setActiveTab('plan')}>
              <Icon
                name="calendar-check"
                size={24}
                color={activeTab === 'plan' ? theme.colors.primary : theme.colors.outline}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'plan' ? theme.colors.primary : theme.colors.outline },
                ]}>
                {t('tabs.plan')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'gear' && styles.tabButtonActive,
              ]}
              onPress={() => setActiveTab('gear')}>
              <Icon
                name="briefcase"
                size={24}
                color={activeTab === 'gear' ? theme.colors.primary : theme.colors.outline}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'gear' ? theme.colors.primary : theme.colors.outline },
                ]}>
                {t('tabs.gear')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === 'mypage' && styles.tabButtonActive,
              ]}
              onPress={() => setActiveTab('mypage')}>
              <Icon
                name="account"
                size={24}
                color={activeTab === 'mypage' ? theme.colors.primary : theme.colors.outline}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'mypage' ? theme.colors.primary : theme.colors.outline },
                ]}>
                {t('tabs.mypage')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* 장비 추가/수정 화면은 목록 위에 덮어, 닫았을 때 고른 필터와 보던 위치가 남게 한다 */}
        {isGearEditorOpen && (
          <View style={StyleSheet.absoluteFill}>
            <CreateGearScreen
              onSave={editingGear ? handleUpdateGear : handleCreateGear}
              onCancel={() => {
                setShowCreateGear(false);
                setEditingGear(null);
              }}
              onDelete={confirmDeleteGear}
              editingGear={editingGear}
              tags={tags}
            />
          </View>
        )}
      </View>
    );
  };

  // 탭 콘텐츠 렌더링
  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            plans={plans}
            gears={gears}
            onNavigateToPlans={() => setActiveTab('plan')}
            onNavigateToGears={() => {
              setInitialGearTags([]);
              setActiveTab('gear');
            }}
            onCreateNewPlan={() => setShowCreatePlan(true)}
            onNavigateToPlanDetail={navigateToPlanDetail}
            onNavigateToGearsWithTag={(tag: string) => {
              setInitialGearTags([tag]);
              setActiveTab('gear');
            }}
          />
        );
      case 'plan':
        return (
          <PlanScreen
            plans={plans}
            gears={gears}
            templates={templates}
            onChangePlan={changePlan}
            onDeletePlan={handleDeletePlan}
            onClosePlanDetail={() => setInitialPlanId(null)}
            initialPlanId={initialPlanId}
            onEditPlan={plan => {
              // 수정 화면을 닫으면 보던 계획으로 돌아온다
              setInitialPlanId(plan.id);
              setEditingPlan(plan);
            }}
            onCreateNewPlan={() => setShowCreatePlan(true)}
          />
        );
      case 'gear':
        return (
          <GearScreen
            gears={gears}
            onUpdateGears={handleUpdateGears}
            templates={templates}
            onUpdateTemplates={handleUpdateTemplates}
            onDeleteTemplate={handleDeleteTemplate}
            onCreateGear={() => setShowCreateGear(true)}
            onEditGear={(gear: Gear) => setEditingGear(gear)}
            initialSelectedTags={initialGearTags}
          />
        );
      case 'mypage':
        return (
          <MyPageScreen
            themeMode={themeMode}
            onChangeThemeMode={setThemeMode}
            onResetData={handleResetData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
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
      </PaperProvider>
    </SafeAreaProvider>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <ThemeProvider>
        <DialogProvider>
          <AppContent />
        </DialogProvider>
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
  tabBar: {
    flexDirection: 'row',
    height: 65,
    paddingBottom: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabButtonActive: {
    //
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
    letterSpacing: 0.2,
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
