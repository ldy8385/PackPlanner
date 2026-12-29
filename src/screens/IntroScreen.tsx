import React, { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, View, useColorScheme, useWindowDimensions } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import GoogleLogin from '../components/GoogleLogin';
import { createIntroSample } from '../data/introSample';
import { useBackHandler } from '../hooks/useBackHandler';
import { darkTheme, lightTheme } from '../theme';
import CampScreen from './CampScreen';
import PackBagsScreen from './PackBagsScreen';
import TripFormScreen from './TripFormScreen';

const LAST = 2;
const MARGIN = 24;
const BORDER = 5;
/** 작게 그리기 전 화면의 크기 */
const SCREEN = { width: 411, height: 900 };

const nothing = () => {};

interface IntroScreenProps {
  /** 마지막 장까지 보았다 */
  onSeen?: () => void;
  /** 마이페이지에서 다시 볼 때 준다. 없으면 마지막 장에서 로그인한다 */
  onClose?: () => void;
}

/** 어떤 앱인지 실제 화면을 작게 그려 세 장으로 보여 준다. */
const IntroScreen: React.FC<IntroScreenProps> = ({ onSeen, onClose }) => {
  const { colors, dark } = useTheme();
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const isSystemDark = useColorScheme() === 'dark';
  const pager = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const sample = useMemo(() => createIntroSample(i18n.language), [i18n.language]);

  const go = (to: number) => {
    setPage(to);
    pager.current?.scrollTo({ x: to * width });
  };
  const goBack = () => go(page - 1);
  useBackHandler(() => {
    if (page === 0) return false;
    goBack();
    return true;
  });

  useEffect(() => {
    if (page === LAST) onSeen?.();
    // 마지막 장에 왔을 때 한 번만 알린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const backdrop = dark ? colors.primaryContainer : colors.primary;
  // 시계 줄도 바탕과 같은 색으로 이어지게 하고, 나갈 때 휴대폰 설정에 맞는 색으로 돌려놓는다
  useEffect(() => {
    StatusBar.setBarStyle('light-content');
    StatusBar.setBackgroundColor(backdrop);
    return () => {
      StatusBar.setBarStyle(isSystemDark ? 'light-content' : 'dark-content');
      StatusBar.setBackgroundColor(isSystemDark ? darkTheme.colors.background : lightTheme.colors.background);
    };
  }, [backdrop, isSystemDark]);

  const phoneWidth = Math.min(width - 100, 320);
  const renderCard = (title: string, screen: ReactNode) => (
    <View style={{ width }}>
      <View
        style={[styles.phone, { width: phoneWidth, backgroundColor: colors.background }]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <View style={[styles.screen, { transform: [{ scale: (phoneWidth - BORDER * 2) / SCREEN.width }] }]}>
          {screen}
        </View>
      </View>
      <View style={[styles.sheet, { backgroundColor: colors.background }]}>
        <Text variant="headlineMedium" style={[styles.title, { color: colors.onSurface }]}>
          {title}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: backdrop }]}>
      <View style={[styles.statusBar, { backgroundColor: backdrop }]} />
      <View style={styles.top}>
        {page < LAST && (
          <Button mode="text" textColor={dark ? colors.onPrimaryContainer : colors.onPrimary} onPress={onClose || (() => go(LAST))}>
            {t(onClose ? 'common.close' : 'intro.skip')}
          </Button>
        )}
      </View>
      <ScrollView
        ref={pager}
        style={styles.container}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {renderCard(
          t('intro.trips'),
          <CampScreen
            plans={sample.plans}
            onOpenTrip={nothing}
            onPack={nothing}
            onPackUp={nothing}
            onChooseGear={nothing}
            onCreate={nothing}
            onRepeat={nothing}
            onReview={nothing}
            hasTemplates={false}
            hasGears
            onShowPast={nothing}
            onShowGears={nothing}
            onOpenMyPage={nothing}
          />,
        )}
        {renderCard(
          t('intro.bags'),
          <PackBagsScreen items={sample.bags} onChange={nothing} onSave={nothing} onBack={nothing} />,
        )}
        {renderCard(
          t('intro.reuse'),
          // 적던 것을 지키려고 뒤로 가기를 먼저 받는 화면이다. 첫 장에서는 그리지 않아야 첫 장에서 나갈 수 있다
          page > 0 && (
            <TripFormScreen
              repeating={sample.lastTrip}
              plans={sample.plans}
              templates={[]}
              gears={sample.gears}
              onBrowse={nothing}
              onSave={nothing}
              onCancel={goBack}
            />
          ),
        )}
      </ScrollView>
      <View style={[styles.dots, { backgroundColor: colors.background }]}>
        {[0, 1, LAST].map(i => (
          <View
            key={i}
            style={[styles.dot, { backgroundColor: colors.outlineVariant }, i === page && [styles.here, { backgroundColor: colors.primary }]]}
          />
        ))}
      </View>
      <View style={[styles.bottom, { backgroundColor: colors.background }]}>
        {page === LAST && !onClose ? (
          <GoogleLogin />
        ) : (
          <Button
            mode="contained"
            style={styles.next}
            contentStyle={styles.nextContent}
            labelStyle={styles.nextLabel}
            onPress={page === LAST ? onClose : () => go(page + 1)}>
            {t(page === LAST ? 'common.close' : 'intro.next')}
          </Button>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  /** 화면 위로 벗어나 시계 줄 뒤를 채운다 */
  statusBar: { position: 'absolute', top: -100, left: 0, right: 0, height: 100 },
  top: { height: 48, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 12 },
  phone: {
    flex: 1,
    alignSelf: 'center',
    marginTop: 4,
    // 아래 판의 둥근 모서리 뒤까지 이어지게 한다
    marginBottom: -28,
    borderColor: '#1E1B4B',
    borderWidth: BORDER,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  screen: { ...SCREEN, transformOrigin: 'top left' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 32, paddingHorizontal: MARGIN },
  title: { fontWeight: '800', textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, paddingVertical: 24 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  here: { width: 22 },
  // 마지막 장에서 로그인 단추로 바뀌어도 위쪽이 움직이지 않게 자리를 맞춰 둔다
  bottom: { minHeight: 120, paddingHorizontal: MARGIN },
  next: { borderRadius: 14 },
  nextContent: { height: 56 },
  nextLabel: { fontSize: 16, fontWeight: '700' },
});

export default IntroScreen;
