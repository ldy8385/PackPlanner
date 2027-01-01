import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ProgressBar, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { GearCategory, PlanItem } from '../types';
import { formatWeight, getCategoryIcon, getCategoryWeights } from '../utils/gearHierarchy';
import BottomSheet from './BottomSheet';

interface WeightSheetProps {
  visible: boolean;
  items: PlanItem[];
  onClose: () => void;
}

/** 어느 분류가 무거운지 보여 주는 창. 분류를 누르면 그 안의 장비가 펼쳐진다. */
const WeightSheet: React.FC<WeightSheetProps> = ({ visible, items, onClose }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [opened, setOpened] = useState<GearCategory | null>(null);
  const { categories, unknown } = getCategoryWeights(items);
  const total = categories.reduce((sum, { weight }) => sum + weight, 0);

  return (
    <BottomSheet
      visible={visible}
      title={t('pack.weightTitle')}
      note={t('pack.weightTotal', { weight: formatWeight(total) })}
      onClose={onClose}>
      {categories.map(({ category, weight, gears }) => {
        const isOpen = category === opened;
        const share = weight / total;
        return (
          <View key={category}>
            <TouchableOpacity
              style={styles.category}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpened(isOpen ? null : category)}>
              <Icon name={getCategoryIcon(category)} size={24} color={colors.onSurfaceVariant} />
              <View style={styles.info}>
                <View style={styles.line}>
                  <Text variant="titleMedium" style={[styles.name, { color: colors.onSurface }]}>
                    {t(`gearCategory.${category}`)}
                  </Text>
                  <Text variant="titleMedium" style={{ color: colors.onSurface }}>
                    {formatWeight(weight)}
                  </Text>
                  <Text variant="bodyMedium" style={[styles.share, { color: colors.onSurfaceVariant }]}>
                    {share < 0.01 ? t('pack.weightTiny') : `${Math.round(share * 100)}%`}
                  </Text>
                </View>
                <ProgressBar
                  progress={share}
                  color={colors.primary}
                  style={[styles.bar, { backgroundColor: colors.outlineVariant }]}
                />
              </View>
              <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={22} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
            {isOpen &&
              gears.map(({ gear, count, weight: gearWeight }) => (
                <View key={gear.id} style={styles.gear}>
                  <Text variant="bodyMedium" style={[styles.name, { color: colors.onSurface }]}>
                    {count > 1 ? `${gear.name} × ${count}` : gear.name}
                  </Text>
                  <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                    {formatWeight(gearWeight)}
                  </Text>
                </View>
              ))}
          </View>
        );
      })}
      {unknown > 0 && (
        <Text variant="bodySmall" style={[styles.unknown, { color: colors.onSurfaceVariant }]}>
          {t('pack.weightUnknown', { count: unknown })}
        </Text>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  category: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 12 },
  info: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { flex: 1 },
  share: { minWidth: 44, textAlign: 'right' },
  bar: { height: 6, borderRadius: 3, marginTop: 8 },
  // 분류 이름과 왼쪽 끝을 맞춘다
  gear: { flexDirection: 'row', gap: 12, paddingLeft: 58, paddingRight: 56, paddingVertical: 6 },
  unknown: { paddingHorizontal: 20, paddingTop: 12 },
});

export default WeightSheet;
