import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { countAllItems, formatWeight, listPlanGears } from '../utils/gearHierarchy';

interface AfterTripCardProps {
  plan: Plan;
  onSeeGear: () => void;
  onReview: () => void;
}

/** 다녀온 캠핑 상세에서 가져간 짐과 적어 둔 기록을 보여 주는 카드 */
const AfterTripCard: React.FC<AfterTripCardProps> = ({ plan, onSeeGear, onReview }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { total, weight } = countAllItems(plan.items);
  const unused = listPlanGears(plan.items).filter(g => plan.unusedGearIds?.includes(g.id));
  const notes = [
    unused.length > 0 && t('after.unused', { names: unused.map(g => g.name).join(', ') }),
    plan.missed && t('after.missed', { names: plan.missed.join(', ') }),
  ].filter(Boolean);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <View style={styles.summary}>
        <Text variant="titleLarge" style={[styles.count, { color: colors.onSurface }]}>
          {t('after.gearCount', { count: total })}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {formatWeight(weight)}
        </Text>
      </View>
      {notes.map(note => (
        <Text key={String(note)} variant="bodyMedium" style={[styles.note, { color: colors.onSurfaceVariant }]}>
          {note}
        </Text>
      ))}
      <Button
        mode="outlined"
        icon="bag-personal-outline"
        textColor={colors.onSurface}
        style={[styles.button, { borderColor: colors.outlineVariant }]}
        contentStyle={styles.buttonContent}
        onPress={onSeeGear}>
        {t('pack.seeGear')}
      </Button>
      <Button
        mode="contained-tonal"
        icon="pencil-outline"
        buttonColor={colors.primaryContainer}
        textColor={colors.onPrimaryContainer}
        style={styles.button}
        contentStyle={styles.buttonContent}
        onPress={onReview}>
        {t(notes.length > 0 ? 'after.edit' : 'after.mark')}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  summary: { flexDirection: 'row', alignItems: 'baseline' },
  count: { flex: 1, fontWeight: '700' },
  note: { marginTop: 8, lineHeight: 22 },
  button: { borderRadius: 12, marginTop: 14 },
  buttonContent: { height: 48 },
});

export default AfterTripCard;
