import React, { useState } from 'react';
import { ActivityIndicator, Dimensions, Linking, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import ActionMenu from '../components/ActionMenu';
import AfterTripCard from '../components/AfterTripCard';
import KakaoMap from '../components/KakaoMap';
import PackingCard from '../components/PackingCard';
import PlanShareImage from '../components/PlanShareImage';
import ScreenHeader from '../components/ScreenHeader';
import TripMemo from '../components/TripMemo';
import TripPhotos from '../components/TripPhotos';
import TripWeather from '../components/TripWeather';
import { useDialog } from '../contexts/DialogContext';
import { useSharePlanImage } from '../hooks/useSharePlanImage';
import { getCalendarUrl } from '../utils/calendar';
import { formatDateRange } from '../utils/date';
import { getSubAddress } from '../utils/place';
import { isPackUpTime, isPastTrip, isUnderway } from '../utils/trips';

interface TripScreenProps {
  plan: Plan;
  onChange: (change: (plan: Plan) => Plan) => void;
  onPack: () => void;
  /** 가져온 장비를 두고 오지 않게 확인한다 */
  onPackUp: () => void;
  onChooseGear: () => void;
  onBringList?: () => void;
  /** 안 쓴 장비와 아쉬웠던 것을 적는다 */
  onReview: () => void;
  onRepeat: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onBack: () => void;
}

/** 캠핑 하나의 날짜, 장소, 짐, 날씨, 메모, 사진을 모아 보는 화면 */
const TripScreen: React.FC<TripScreenProps> = ({
  plan,
  onChange,
  onPack,
  onPackUp,
  onChooseGear,
  onBringList,
  onReview,
  onRepeat,
  onEdit,
  onDelete,
  onBack,
}) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { showConfirm } = useDialog();
  const { viewShotRef, isGenerating, sharePlanAsImage } = useSharePlanImage();
  const [showFullMap, setShowFullMap] = useState(false);
  const { location } = plan;
  const address = getSubAddress(location);
  const isPast = isPastTrip(plan);
  const hasGear = plan.items.length > 0;
  const pack = { icon: 'bag-personal-outline', label: t('pack.seeGear'), onPress: onPack };
  const packUp = { icon: 'clipboard-check-outline', label: t('packUp.start'), onPress: onPackUp };
  const again = { icon: 'restore', label: t('camp.again'), onPress: onRepeat };
  const main = isPast ? again : isPackUpTime(plan) ? packUp : pack;

  const confirmDelete = () =>
    showConfirm({
      title: t('trip.deleteTitle'),
      message: t('trip.deleteMessage', { name: plan.name }),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: onDelete,
    });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={plan.name} onBack={onBack}>
        <ActionMenu
          actions={[
            // 캠핑 중에는 아래 단추에 없는 쪽을 여기에 둔다
            ...(hasGear && isUnderway(plan) ? [main === packUp ? pack : packUp] : []),
            ...(isPast && hasGear
              ? [{ icon: 'bag-personal-outline', label: t('pack.chooseGear'), onPress: onChooseGear }]
              : []),
            { icon: 'share-variant-outline', label: t('trip.share'), onPress: () => sharePlanAsImage(plan) },
            {
              icon: 'calendar-export',
              label: t('trip.addToCalendar'),
              onPress: () => Linking.openURL(getCalendarUrl(plan)),
            },
            { icon: 'pencil-outline', label: t('trip.edit'), onPress: onEdit },
            { icon: 'delete-outline', label: t('trip.delete'), danger: true, onPress: confirmDelete },
          ]}
        />
      </ScreenHeader>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoRow}>
          <Icon name="calendar-month-outline" size={22} color={colors.primary} />
          <Text variant="bodyLarge" style={[styles.info, { color: colors.onSurface }]}>
            {formatDateRange(plan.startDate, plan.endDate, i18n.language, true)}
          </Text>
        </View>
        {!!plan.destination && (
          <View style={styles.infoRow}>
            <Icon name="map-marker-outline" size={22} color={colors.primary} />
            <View style={styles.info}>
              <Text variant="bodyLarge" style={{ color: colors.onSurface }}>
                {plan.destination}
              </Text>
              {!!address && (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {address}
                </Text>
              )}
            </View>
          </View>
        )}

        <View style={styles.card}>
          {isPast && hasGear ? (
            <AfterTripCard plan={plan} onSeeGear={onPack} onReview={onReview} />
          ) : (
            <PackingCard items={plan.items} onChooseGear={onChooseGear} onBringList={onBringList} />
          )}
        </View>

        {location && (
          <TouchableOpacity
            style={[styles.map, { borderColor: colors.outlineVariant }]}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t('plan.map')}
            onPress={() => setShowFullMap(true)}>
            <KakaoMap latitude={location.latitude} longitude={location.longitude} height={140} />
          </TouchableOpacity>
        )}
        {!isPast && <TripWeather plan={plan} />}

        <TripMemo memo={plan.description} onPress={onEdit} />
        <TripPhotos plan={plan} onChange={onChange} />
      </ScrollView>

      {hasGear && (
        <View style={styles.footer}>
          <Button
            mode="contained"
            icon={main.icon}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
            onPress={main.onPress}>
            {main.label}
          </Button>
        </View>
      )}

      {/* 이미지로 공유할 때 찍는, 화면 밖에 둔 그림 */}
      <PlanShareImage plan={plan} viewShotRef={viewShotRef} />
      {isGenerating && (
        <View style={styles.generating}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text variant="bodyMedium" style={styles.generatingText}>
            {t('plan.generatingImage')}
          </Text>
        </View>
      )}

      {location && showFullMap && (
        <Modal visible animationType="fade" onRequestClose={() => setShowFullMap(false)}>
          <View style={[styles.container, { backgroundColor: colors.background }]}>
            <ScreenHeader title={location.name} icon="close" onBack={() => setShowFullMap(false)} />
            <KakaoMap
              latitude={location.latitude}
              longitude={location.longitude}
              height={Dimensions.get('window').height - 60}
              interactive
            />
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 },
  info: { flex: 1, marginLeft: 12 },
  card: { marginVertical: 14 },
  map: { borderWidth: 1, borderRadius: 16, overflow: 'hidden', marginBottom: 14 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
  generating: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  generatingText: { marginTop: 12, color: '#FFFFFF' },
});

export default TripScreen;
