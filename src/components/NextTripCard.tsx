import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, ProgressBar, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { useWeather } from '../hooks/useWeather';
import { formatDateRange, getDday, toDateKey } from '../utils/date';
import { countAllItems, groupByBag, splitForPackUp } from '../utils/gearHierarchy';
import { joinNames } from '../utils/names';
import { isPackUpTime } from '../utils/trips';

const NAMES_SHOWN = 3;
const SOFT = 'rgba(255, 255, 255, 0.8)';

interface NextTripCardProps {
  plan: Plan;
  onOpen: () => void;
  onPack: () => void;
  onPackUp: () => void;
  onChooseGear: () => void;
  onBringList?: () => void;
}

/** 첫 화면 맨 위의 카드. 다음 캠핑까지 남은 날과 남은 짐을 보여 준다. */
const NextTripCard: React.FC<NextTripCardProps> = ({ plan, onOpen, onPack, onPackUp, onChooseGear, onBringList }) => {
  const { colors, dark } = useTheme();
  const { t, i18n } = useTranslation();
  const { status, days } = useWeather(plan);
  // 캠핑 중이면 오늘, 아니면 떠나는 날의 날씨
  const forecast = (days.find(d => d.date === toDateKey(new Date())) || days[0])?.forecast;
  const gear = countAllItems(plan.items);
  const hasGear = gear.total > 0;
  const isPackUp = isPackUpTime(plan);
  const packUp = splitForPackUp(plan.items);
  const left = isPackUp ? packUp.left : groupByBag(plan.items, true).flat();
  const checked = isPackUp ? packUp.packed.length : gear.checked;
  const total = left.length + checked;
  // 철수를 시작하기 전에는 안 챙겼다고 하지 않고 가져온 개수만 알려 준다
  const isPackUpAhead = isPackUp && checked === 0;
  const [icon, label, onPress]: [string, string, () => void] =
    hasGear
      ? isPackUp
        ? ['clipboard-check-outline', 'packUp.start', onPackUp]
        : ['bag-personal-outline', 'pack.seeGear', onPack]
      : onBringList
      ? ['history', 'camp.bringList', onBringList]
      : ['pencil-outline', 'pack.chooseGear', onChooseGear];
  const cardColor = dark ? colors.primaryContainer : colors.primary;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: cardColor }]}
      activeOpacity={0.9}
      accessibilityRole="button"
      onPress={onOpen}>
      <View style={styles.top}>
        <View style={styles.title}>
          <Text variant="titleLarge" numberOfLines={2} style={styles.name}>
            {plan.name}
          </Text>
          <Text variant="bodyMedium" style={styles.soft}>
            {formatDateRange(plan.startDate, plan.endDate, i18n.language)}
          </Text>
        </View>
        <Text variant="headlineMedium" style={styles.dday}>
          {getDday(plan.startDate)}
        </Text>
      </View>

      {/* 받는 동안에도 줄을 비워 두어 아래 단추가 움직이지 않게 한다 */}
      {(forecast || status === 'loading') && (
        <View style={styles.weather}>
          <Icon name="thermometer" size={20} color={SOFT} />
          <Text variant="bodyMedium" style={styles.white}>
            {forecast ? t('camp.weather', { ...forecast }) : t('plan.weatherLoading')}
          </Text>
        </View>
      )}

      {hasGear && (
        <>
          <View style={styles.packing}>
            <Text variant="titleMedium" style={styles.name}>
              {isPackUpAhead
                ? t('packUp.brought', { count: total })
                : left.length > 0
                ? t(isPackUp ? 'packUp.left' : 'pack.left', { count: left.length })
                : t('pack.allPacked')}
            </Text>
            {!isPackUpAhead && (
              <Text variant="bodyMedium" style={styles.soft}>
                {t('camp.packedOf', { total, checked })}
              </Text>
            )}
          </View>
          <ProgressBar progress={checked / total} color="#FFFFFF" style={styles.progress} />
          {left.length > 0 && (
            <Text variant="bodyMedium" numberOfLines={1} style={styles.soft}>
              {joinNames(left.map(({ item }) => item.gear.name), NAMES_SHOWN, t)}
            </Text>
          )}
        </>
      )}

      <Button
        mode="contained"
        icon={icon}
        buttonColor="#FFFFFF"
        textColor={cardColor}
        style={styles.button}
        contentStyle={styles.buttonContent}
        labelStyle={styles.buttonLabel}
        onPress={onPress}>
        {t(label)}
      </Button>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 20 },
  top: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, marginRight: 12 },
  name: { color: '#FFFFFF', fontWeight: '700' },
  white: { color: '#FFFFFF' },
  soft: { color: SOFT },
  dday: { color: '#FFFFFF', fontWeight: '700' },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  packing: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18 },
  progress: { height: 6, borderRadius: 3, marginVertical: 10, backgroundColor: 'rgba(255, 255, 255, 0.3)' },
  button: { borderRadius: 14, marginTop: 18 },
  buttonContent: { height: 52 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
});

export default NextTripCard;
