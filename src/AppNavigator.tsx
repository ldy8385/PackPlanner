import React, { useEffect, useState } from 'react';
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

import AdBanner from './components/AdBanner';
import StackLayer from './components/StackLayer';
import StartGuide from './components/StartGuide';
import TabBar, { Tab } from './components/TabBar';
import { useAuth } from './contexts/AuthContext';
import { useDialog } from './contexts/DialogContext';
import { useThemeMode } from './contexts/ThemeContext';
import { useBackHandler } from './hooks/useBackHandler';
import { useIntroSeen } from './hooks/useIntroSeen';
import { useReminders } from './hooks/useReminders';
import { useStartGuide } from './hooks/useStartGuide';
import { useUserData } from './hooks/useUserData';
import AddGearScreen from './screens/AddGearScreen';
import AfterTripScreen from './screens/AfterTripScreen';
import CampScreen from './screens/CampScreen';
import CreateGearScreen from './screens/CreateGearScreen';
import CreateTemplateScreen from './screens/CreateTemplateScreen';
import GearDetailScreen from './screens/GearDetailScreen';
import GearScreen from './screens/GearScreen';
import GearSelectScreen from './screens/GearSelectScreen';
import InquiryScreen from './screens/InquiryScreen';
import IntroScreen from './screens/IntroScreen';
import LegalScreen, { LegalDocument } from './screens/LegalScreen';
import LoginScreen from './screens/LoginScreen';
import MyPageScreen from './screens/MyPageScreen';
import PackUpScreen from './screens/PackUpScreen';
import PackingScreen from './screens/PackingScreen';
import PastTripsScreen from './screens/PastTripsScreen';
import TripFormScreen from './screens/TripFormScreen';
import TripScreen from './screens/TripScreen';
import { CONTACT_EMAIL, hasServer } from './config/server';
import { Gear, GearTemplate, Plan, PlanItem } from './types';
import { firestoreService } from './utils/firestore';
import { addMissingItems, toggleChecked } from './utils/gearHierarchy';
import { getPlansWithGear } from './utils/gearList';
import { getMissedItems, PackingSource, withoutUnused } from './utils/packingSources';
import { storage } from './utils/storage';
import { isPastTrip, splitTrips } from './utils/trips';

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
  | { name: 'mypage' | 'intro' }
  | { name: 'legal'; document: LegalDocument }
  | { name: 'inquiry'; product?: string };

/** 어느 화면을 보여 줄지 정하고, 화면에서 한 일을 자료에 잇는다. */
const AppNavigator = () => {
  const { themeMode, setThemeMode } = useThemeMode();
  const { user, isLoading: isAuthLoading } = useAuth();
  const { t } = useTranslation();
  const { showConfirm } = useDialog();
  const theme = useTheme();
  const {
    plans,
    gears,
    templates,
    isLoading,
    isUploading,
    isLoaded,
    addPlan,
    changePlan,
    deletePlan,
    saveGear,
    saveGearWithPhoto,
    deleteGear,
    saveTemplate,
    deleteTemplate,
    resetData,
  } = useUserData();
  const [reminder, setReminder] = useReminders(plans, user ? isLoaded : !isAuthLoading);
  const introSeen = useIntroSeen(!!user);
  const guide = useStartGuide(user?.uid, isLoaded, gears, plans);
  const [activeTab, setActiveTab] = useState<Tab>('camp');
  const [routes, setRoutes] = useState<Route[]>([]);
  const open = (route: Route) => setRoutes(prev => [...prev, route]);
  const goBack = () => setRoutes(prev => prev.slice(0, -1));

  // 로그아웃하면 다음 사람이 첫 화면부터 보게 한다
  useEffect(() => {
    if (user) return;
    setRoutes([]);
    setActiveTab('camp');
  }, [user]);

  // 출발 전 알림을 누르고 들어오면 그 캠핑의 장비 보기를 연다. 적던 화면이 있으면 그 위에 얹는다
  const [tappedPlanId, setTappedPlanId] = useState<string>();
  useEffect(() => {
    const read = (url: string | null) => setTappedPlanId(url?.match(/^packplanner:\/\/trip\/(.+)$/)?.[1]);
    Linking.getInitialURL().then(read);
    const subscription = Linking.addEventListener('url', ({ url }) => read(url));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!tappedPlanId || !isLoaded) return;
    setTappedPlanId(undefined);
    const plan = plans.find(p => p.id === tappedPlanId);
    if (!plan) return;
    open({ name: 'trip', planId: plan.id });
    if (plan.items.length > 0 && !isPastTrip(plan)) open({ name: 'pack', planId: plan.id });
  }, [tappedPlanId, isLoaded, plans]);

  // 장비 삭제 전에 묻는다. 담은 계획이 있으면 함께 알려준다
  const confirmDeleteGear = (gear: Gear) => {
    const affectedPlans = getPlansWithGear(gear.id, plans);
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
        deleteGear(gear.id);
        goBack();
      },
    });
  };

  // 뒤로가기 버튼 처리 (열린 화면이 먼저 처리하고, 남은 것만 여기로 온다)
  useBackHandler(() => {
    if (activeTab !== 'camp') {
      setActiveTab('camp');
      return true;
    }
    // 브라우저에서는 묻지 않고 앞 페이지로 보낸다
    if (Platform.OS === 'web') return false;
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
    if (isLoading || isAuthLoading || introSeen === undefined) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>{t('common.loading')}</Text>
        </View>
      );
    }

    // 로그인 화면. 처음 설치한 기기에서는 소개 카드의 마지막 장에서 로그인한다
    if (!user) {
      return introSeen ? <LoginScreen /> : <IntroScreen onSeen={storage.saveIntroSeen} />;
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
          newGears.forEach(saveGear);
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
    const { next } = splitTrips(plans);
    return (
      <CampScreen
        plans={plans}
        guide={
          guide.steps && (
            <StartGuide
              steps={guide.steps}
              actions={{
                addGear: () => open({ name: 'addGear' }),
                createTrip: () => open({ name: 'newTrip' }),
                chooseGear: next && (() => open({ name: 'chooseGear', planId: next.id })),
                checkGear: next && next.items.length > 0 ? () => open({ name: 'pack', planId: next.id }) : undefined,
              }}
              onDismiss={guide.dismiss}
            />
          )
        }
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

  /** 제품 찾기에서 부르면 찾던 말이 온다 */
  const inquire = (product?: string) => {
    if (hasServer) {
      open({ name: 'inquiry', product });
      return;
    }
    const isGear = product !== undefined;
    const subject = [t(isGear ? 'inquiry.mailGearSubject' : 'inquiry.mailSubject'), product].filter(Boolean).join(': ');
    showConfirm({
      title: t(isGear ? 'inquiry.gear' : 'inquiry.title'),
      message: `${t(isGear ? 'inquiry.mailGearGuide' : 'inquiry.mailGuide')}\n\n${CONTACT_EMAIL}`,
      icon: 'info',
      confirmText: t('inquiry.mailWrite'),
      cancelText: t('common.close'),
      onConfirm: () => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`),
    });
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
            onResetData={resetData}
            onShowIntro={() => open({ name: 'intro' })}
            onInquire={() => inquire()}
            onOpenLegal={document => open({ name: 'legal', document })}
            onBack={goBack}
          />
        );
      case 'intro':
        return <IntroScreen onClose={goBack} />;
      case 'legal':
        return <LegalScreen document={route.document} onBack={goBack} />;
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
            onSave={(plan, newGears) => {
              newGears.forEach(saveGear);
              addPlan(plan);
              setRoutes([{ name: 'trip', planId: plan.id }]);
            }}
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
            onDeleteTemplate={deleteTemplate}
            onBack={goBack}
          />
        );
      case 'editTemplate':
        return (
          <CreateTemplateScreen
            gears={gears}
            editingTemplate={route.template}
            onSave={template => {
              saveTemplate(template);
              goBack();
            }}
            onCancel={goBack}
          />
        );
      case 'templateGear':
        return (
          <GearSelectScreen
            gears={gears}
            selectedItems={route.template.items}
            selectedGearIds={route.template.gearIds}
            onSave={(gearIds, items) => {
              saveTemplate({ ...route.template, gearIds, items, updatedAt: new Date() });
              goBack();
            }}
            onCancel={goBack}
          />
        );
      case 'addGear':
        return (
          <AddGearScreen
            gears={gears}
            onAdd={saveGear}
            onRemove={deleteGear}
            onWrite={() => open({ name: 'editGear' })}
            onRequest={inquire}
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
            onSave={async (gear, localImageUri) => {
              if (await saveGearWithPhoto(gear, localImageUri)) goBack();
            }}
            onCancel={goBack}
            editingGear={route.gear}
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
              deletePlan(plan);
            }}
            onBack={goBack}
          />
        );
      case 'pack':
        return (
          <PackingScreen
            plan={plan}
            onToggle={itemId => changePlan(plan.id, p => ({ ...p, items: toggleChecked(p.items, itemId) }))}
            onChooseGear={() => open({ name: 'chooseGear', planId: plan.id })}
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
            onSave={changed => {
              changePlan(plan.id, () => changed);
              goBack();
            }}
            onCancel={goBack}
          />
        );
    }
  };

  return (
    <>
      {renderScreen()}
      {isUploading && (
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

export default AppNavigator;
