import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ProgressBar, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { PlanItem } from '../types';
import { countAllItems, formatWeight } from '../utils/gearHierarchy';

interface PackingCardProps {
  items: PlanItem[];
  onChooseGear: () => void;
  /** 지난 캠핑이나 템플릿이 있을 때만 준다. 짐이 비어 있으면 이 단추를 먼저 보여 준다. */
  onBringList?: () => void;
}

/** 캠핑 상세에서 짐이 얼마나 남았는지 보여 주는 카드 */
const PackingCard: React.FC<PackingCardProps> = ({ items, onChooseGear, onBringList }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { total, checked, weight } = countAllItems(items);
  const isDone = total > 0 && checked === total;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <View style={styles.summary}>
        <Text variant="titleLarge" style={[styles.count, { color: isDone ? colors.secondary : colors.onSurface }]}>
          {total === 0
            ? t('plan.noGearsAdded')
            : isDone
            ? t('pack.allPacked')
            : t('pack.left', { count: total - checked })}
        </Text>
        {total > 0 && (
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {t('pack.summary', { count: total, weight: formatWeight(weight) })}
          </Text>
        )}
      </View>
      {total > 0 && (
        <ProgressBar
          progress={checked / total}
          color={colors.secondary}
          style={[styles.progress, { backgroundColor: colors.outlineVariant }]}
        />
      )}
      {total === 0 && onBringList && (
        <Button
          mode="contained"
          icon="history"
          style={styles.button}
          contentStyle={styles.buttonContent}
          onPress={onBringList}>
          {t('camp.bringList')}
        </Button>
      )}
      <Button
        mode="contained-tonal"
        icon="pencil-outline"
        buttonColor={colors.primaryContainer}
        textColor={colors.onPrimaryContainer}
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={onChooseGear}>
        {t('pack.chooseGear')}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  summary: { flexDirection: 'row', alignItems: 'baseline' },
  count: { flex: 1, fontWeight: '700' },
  progress: { height: 8, borderRadius: 4, marginTop: 10 },
  button: { borderRadius: 12, marginTop: 14 },
  buttonContent: { height: 48 },
});

export default PackingCard;
