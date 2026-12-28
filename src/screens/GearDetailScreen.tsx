import React, { ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, Plan } from '../types';
import ActionMenu from '../components/ActionMenu';
import PhotoViewer from '../components/PhotoViewer';
import ScreenHeader from '../components/ScreenHeader';
import { getManufacturerName } from '../data/catalog';
import { formatDateRange } from '../utils/date';
import { formatGearWeight, getCategoryIcon, groupDigits } from '../utils/gearHierarchy';
import { describeGear, findBagOf, getGearTrips, getWeightShare } from '../utils/gearList';

const SOFT = 'rgba(255, 255, 255, 0.85)';

interface GearDetailScreenProps {
  gear: Gear;
  gears: Gear[];
  plans: Plan[];
  onEdit: () => void;
  onDelete: () => void;
  onBack: () => void;
}

/** 장비 하나의 무게와, 가져갔거나 가져갈 캠핑을 모아 보는 화면 */
const GearDetailScreen: React.FC<GearDetailScreenProps> = ({ gear, gears, plans, onEdit, onDelete, onBack }) => {
  const { colors, dark } = useTheme();
  const { t, i18n } = useTranslation();
  const [isViewing, setIsViewing] = useState(false);
  const { name, category, manufacturer, weight, quantity = 1, tags, container, description, imageUrl } = gear;
  const { upcoming, past } = getGearTrips(gear.id, plans);
  // '1.1kg'을 숫자와 단위로 나눠 숫자만 크게 적는다
  const [, amount, unit] = formatGearWeight(gear).match(/^([\d.]+)(\D+)$/) || [];
  const share = getWeightShare(gear, gears);
  const details = [
    [t('createGear.category'), t(`gearCategory.${category}`)],
    [t('createGear.manufacturer'), getManufacturerName(manufacturer, i18n.language)],
    // 카드에는 줄여 적으므로 여기에는 적은 그대로 보여 준다
    ...(weight > 0 ? [[t('createGear.weight'), `${groupDigits(weight)}g`]] : []),
    [t('createGear.quantity'), t('gear.count', { count: quantity })],
    [t('createGear.tags'), (tags || []).map(tag => `#${tag}`).join(', ')],
    [t('createGear.holdsGear'), t(container ? 'gear.canHold' : 'gear.cannotHold')],
  ];

  const renderTitle = (title: string, note?: string) => (
    <View style={styles.sectionTitle}>
      <Text variant="titleMedium" style={[styles.bold, { color: colors.onSurface }]}>
        {title}
      </Text>
      {!!note && (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {note}
        </Text>
      )}
    </View>
  );

  const renderTrip = (plan: Plan, note?: string, mark?: ReactNode) => (
    <View key={plan.id} style={[styles.trip, { borderBottomColor: colors.outlineVariant }]}>
      <View style={styles.tripInfo}>
        <Text variant="bodyLarge" style={[styles.tripName, { color: colors.onSurface }]}>
          {plan.name}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {[formatDateRange(plan.startDate, plan.endDate, i18n.language), note].filter(Boolean).join(', ')}
        </Text>
      </View>
      {mark}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title="" onBack={onBack}>
        <IconButton
          icon="pencil-outline"
          iconColor={colors.onSurface}
          accessibilityLabel={t('createGear.editGear')}
          onPress={onEdit}
        />
        <ActionMenu
          actions={[{ icon: 'delete-outline', label: t('gear.deleteGear'), danger: true, onPress: onDelete }]}
        />
      </ScreenHeader>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.card,
            { backgroundColor: dark ? colors.primaryContainer : colors.primary },
            !!imageUrl && styles.photoCard,
          ]}>
          {!!imageUrl && (
            <>
              <FastImage
                source={{ uri: imageUrl }}
                style={StyleSheet.absoluteFill}
                resizeMode={FastImage.resizeMode.cover}
              />
              {/* 밝은 사진에서도 흰 글자가 읽히도록 어둡게 덮는다 */}
              <View style={[StyleSheet.absoluteFill, styles.dim]} />
            </>
          )}
          <View style={styles.cardTop}>
            <View style={styles.cardTitle}>
              <Text variant="titleLarge" style={styles.white}>
                {name}
              </Text>
              <Text variant="bodyMedium" style={styles.soft}>
                {describeGear(gear, t, i18n.language)}
              </Text>
            </View>
            <Icon name={getCategoryIcon(category)} size={28} color="#FFFFFF" />
          </View>
          <View style={styles.cardBottom}>
            <View style={styles.weight}>
              {!!amount && (
                <>
                  <View style={styles.amountRow}>
                    <Text style={styles.amount}>{amount}</Text>
                    <Text style={styles.unit}>{unit}</Text>
                  </View>
                  <Text variant="bodyMedium" style={styles.soft}>
                    {share < 1 ? t('gear.weightShareTiny') : t('gear.weightShare', { percent: Math.round(share) })}
                  </Text>
                </>
              )}
            </View>
            {!!imageUrl && (
              <TouchableOpacity style={styles.viewPhoto} accessibilityRole="button" onPress={() => setIsViewing(true)}>
                <Icon name="arrow-expand" size={16} color="#FFFFFF" />
                <Text variant="labelLarge" style={styles.white}>
                  {t('gear.viewPhoto')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {upcoming.length > 0 && renderTitle(t('gear.nextTrips'))}
        {upcoming.map(plan => {
          const bag = findBagOf(gear.id, plan);
          return renderTrip(plan, bag && t('gear.inBag', { bag: bag.name }));
        })}

        {past.length > 0 && renderTitle(t('camp.past'), t('gear.takenTimes', { count: past.length }))}
        {past.map(plan =>
          renderTrip(
            plan,
            undefined,
            plan.unusedGearIds?.includes(gear.id) && (
              <Text
                variant="labelMedium"
                style={[styles.unused, { backgroundColor: colors.tertiaryContainer, color: colors.onTertiaryContainer }]}>
                {t('gear.unused')}
              </Text>
            ),
          ),
        )}

        {renderTitle(t('gear.details'))}
        {details.map(([label, value]) => (
          <View key={label} style={[styles.detail, { borderBottomColor: colors.outlineVariant }]}>
            <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
              {label}
            </Text>
            <Text
              variant="bodyLarge"
              style={[styles.detailValue, { color: value ? colors.onSurface : colors.onSurfaceVariant }]}>
              {value || t('createGear.none')}
            </Text>
          </View>
        ))}

        {!!description && (
          <>
            {renderTitle(t('plan.memo'))}
            <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
              {description}
            </Text>
          </>
        )}
      </ScrollView>

      {isViewing && !!imageUrl && <PhotoViewer uri={imageUrl} onClose={() => setIsViewing(false)} />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  card: { borderRadius: 24, padding: 20, overflow: 'hidden' },
  photoCard: { minHeight: 240, justifyContent: 'space-between' },
  dim: { backgroundColor: 'rgba(17, 24, 39, 0.6)' },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  cardTitle: { flex: 1, marginRight: 12, gap: 2 },
  cardBottom: { flexDirection: 'row', alignItems: 'flex-end' },
  white: { color: '#FFFFFF', fontWeight: '700' },
  soft: { color: SOFT },
  weight: { flex: 1, marginRight: 12 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 16 },
  amount: { color: '#FFFFFF', fontSize: 56, lineHeight: 68, fontWeight: '700' },
  unit: { color: '#FFFFFF', fontSize: 24, fontWeight: '700', marginLeft: 4 },
  viewPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    marginRight: -6,
    marginBottom: -6,
    borderRadius: 22,
    backgroundColor: 'rgba(17, 24, 39, 0.6)',
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26, marginBottom: 4 },
  bold: { fontWeight: '700' },
  trip: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 10, borderBottomWidth: 1 },
  tripInfo: { flex: 1, marginRight: 12 },
  tripName: { fontWeight: '500' },
  detail: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 14, borderBottomWidth: 1 },
  detailValue: { flexShrink: 1, textAlign: 'right', fontWeight: '500' },
  unused: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, overflow: 'hidden', fontWeight: '700' },
});

export default GearDetailScreen;
