import React, { ReactNode } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import NextTripCard from '../components/NextTripCard';
import { formatDateRange } from '../utils/date';
import { countAllItems, formatWeight } from '../utils/gearHierarchy';
import { isReviewDue, splitTrips } from '../utils/trips';

const PAST_SHOWN = 3;

interface CampScreenProps {
  plans: Plan[];
  /** 처음 쓰는 사람에게 보여 줄 시작하기 목록 */
  guide?: ReactNode;
  onOpenTrip: (plan: Plan) => void;
  onPack: (plan: Plan) => void;
  onPackUp: (plan: Plan) => void;
  onChooseGear: (plan: Plan) => void;
  onCreate: () => void;
  onRepeat: (plan: Plan) => void;
  /** 안 쓴 장비와 아쉬웠던 것을 적는다 */
  onReview: (plan: Plan) => void;
  /** 가져올 지난 캠핑이나 템플릿이 있을 때만 준다 */
  onBringList?: (plan: Plan) => void;
  hasTemplates: boolean;
  hasGears: boolean;
  onShowPast: () => void;
  onShowGears: () => void;
  onOpenMyPage: () => void;
}

/** 앱을 열면 처음 보는 화면. 다음 캠핑에서 지금 할 일이 맨 위에 온다. */
const CampScreen: React.FC<CampScreenProps> = ({
  plans,
  guide,
  onOpenTrip,
  onPack,
  onPackUp,
  onChooseGear,
  onCreate,
  onRepeat,
  onReview,
  onBringList,
  hasTemplates,
  hasGears,
  onShowPast,
  onShowGears,
  onOpenMyPage,
}) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { next, later, past } = splitTrips(plans);

  const describe = (plan: Plan) => {
    const { total, weight } = countAllItems(plan.items);
    return [
      formatDateRange(plan.startDate, plan.endDate, i18n.language),
      total > 0 ? t('camp.gearSummary', { count: total, weight: formatWeight(weight) }) : t('camp.noGear'),
    ].join(', ');
  };

  const renderNotice = (icon: string, title: string, note: string, action: string, onPress: () => void) => (
    <View style={[styles.notice, { backgroundColor: colors.surfaceVariant }]}>
      <Icon name={icon} size={24} color={colors.onSurfaceVariant} />
      <View style={styles.rowText}>
        <Text variant="titleSmall" style={[styles.semibold, { color: colors.onSurface }]}>
          {title}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {note}
        </Text>
      </View>
      <Button mode="outlined" compact buttonColor={colors.surface} style={styles.pill} onPress={onPress}>
        {action}
      </Button>
    </View>
  );

  const renderTrips = (title: string, trips: Plan[], renderAction: (plan: Plan) => ReactNode, onSeeAll?: () => void) =>
    trips.length > 0 && (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium" style={[styles.bold, { color: colors.onSurface }]}>
            {title}
          </Text>
          {onSeeAll && (
            <Button mode="text" compact style={styles.seeAll} onPress={onSeeAll}>
              {t('camp.seeAll')}
            </Button>
          )}
        </View>
        {trips.map(plan => (
          <TouchableOpacity
            key={plan.id}
            style={[styles.row, { borderBottomColor: colors.outlineVariant }]}
            activeOpacity={0.6}
            accessibilityRole="button"
            onPress={() => onOpenTrip(plan)}>
            <View style={styles.rowText}>
              <Text variant="titleMedium" style={[styles.semibold, { color: colors.onSurface }]}>
                {plan.name}
              </Text>
              <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                {describe(plan)}
              </Text>
            </View>
            {renderAction(plan)}
          </TouchableOpacity>
        ))}
      </View>
    );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={[styles.headerTitle, { color: colors.onSurface }]}>
            {t('camp.title')}
          </Text>
          <IconButton
            icon="account-outline"
            size={24}
            iconColor={colors.onSurfaceVariant}
            containerColor={colors.surfaceVariant}
            accessibilityLabel={t('mypage.title')}
            onPress={onOpenMyPage}
          />
        </View>

        {next ? (
          <NextTripCard
            plan={next}
            onOpen={() => onOpenTrip(next)}
            onPack={() => onPack(next)}
            onPackUp={() => onPackUp(next)}
            onChooseGear={() => onChooseGear(next)}
            onBringList={onBringList && (() => onBringList(next))}
          />
        ) : guide && plans.length === 0 ? null : (
          <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.primaryContainer }]}>
              <Icon name="tent" size={44} color={colors.onPrimaryContainer} />
            </View>
            <Text variant="titleLarge" style={[styles.bold, { color: colors.onSurface }]}>
              {t('camp.emptyTitle')}
            </Text>
            <Text variant="bodyLarge" style={[styles.emptyBody, { color: colors.onSurfaceVariant }]}>
              {t('camp.emptyBody')}
            </Text>
            <Button
              mode="contained"
              style={styles.emptyButton}
              contentStyle={styles.emptyButtonContent}
              labelStyle={styles.emptyButtonLabel}
              onPress={onCreate}>
              {t(past.length > 0 ? 'camp.createTrip' : 'camp.createFirst')}
            </Button>
          </View>
        )}

        {guide && <View style={plans.length > 0 && styles.guide}>{guide}</View>}

        {plans.length === 0 &&
          !guide &&
          hasGears &&
          renderNotice(
            'bag-personal-outline',
            t('camp.defaultGear'),
            t('camp.defaultGearNote'),
            t('pack.seeGear'),
            onShowGears,
          )}
        {past.length > 0 &&
          isReviewDue(past[0]) &&
          renderNotice(
            'tent',
            t('after.promptTitle', { name: past[0].name }),
            t('after.promptNote'),
            t('after.promptAction'),
            () => onReview(past[0]),
          )}

        {renderTrips(
          t('camp.later'),
          later,
          plan =>
            plan.items.length === 0 &&
            onBringList && (
              <Button
                mode="contained-tonal"
                compact
                buttonColor={colors.primaryContainer}
                textColor={colors.onPrimaryContainer}
                style={styles.pill}
                contentStyle={styles.pillContent}
                onPress={() => onBringList(plan)}>
                {t('camp.bringList')}
              </Button>
            ),
        )}
        {renderTrips(
          t('camp.past'),
          past.slice(0, PAST_SHOWN),
          plan =>
            plan.items.length > 0 && (
              <Button
                mode="outlined"
                compact
                icon="restore"
                textColor={colors.onSurface}
                style={[styles.pill, { borderColor: colors.outlineVariant }]}
                contentStyle={styles.pillContent}
                onPress={() => onRepeat(plan)}>
                {t('camp.again')}
              </Button>
            ),
          onShowPast,
        )}
        {past.length === 0 && hasTemplates && (
          <Button mode="text" style={styles.templates} onPress={onShowPast}>
            {t('pastTrips.title')}
          </Button>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  headerTitle: { fontWeight: '800' },
  bold: { fontWeight: '700' },
  semibold: { fontWeight: '600' },
  empty: { alignItems: 'center', borderWidth: 1, borderRadius: 24, paddingHorizontal: 20, paddingTop: 36, paddingBottom: 20 },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyBody: { textAlign: 'center', marginTop: 10 },
  emptyButton: { alignSelf: 'stretch', borderRadius: 14, marginTop: 20 },
  emptyButtonContent: { height: 54 },
  emptyButtonLabel: { fontSize: 16, fontWeight: '700' },
  guide: { marginTop: 20 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 14, marginTop: 20 },
  pill: { borderRadius: 22 },
  pillContent: { height: 42, paddingHorizontal: 4 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
  // 글자 단추의 안쪽 여백만큼 당겨 옆 줄과 끝을 맞춘다
  seeAll: { marginRight: -8 },
  templates: { alignSelf: 'flex-start', marginTop: 16, marginLeft: -12 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingVertical: 14 },
  rowText: { flex: 1 },
});

export default CampScreen;
