import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, ProgressBar, Surface, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { PlanItem } from '../types';
import { countAllItems, formatWeight, listPlanItems, toggleId } from '../utils/gearHierarchy';

interface PlanChecklistProps {
  items: PlanItem[];
  onToggleCheck: (itemId: string) => void;
  onManage: () => void;
}

/** 계획에 담은 장비를 하나씩 챙기며 체크하는 목록 */
const PlanChecklist: React.FC<PlanChecklistProps> = ({ items, onToggleCheck, onManage }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const { total, checked, weight } = countAllItems(items);

  if (total === 0) {
    return (
      <Surface style={[styles.card, styles.empty, { backgroundColor: colors.surface }]} elevation={0}>
        <Icon name="bag-personal-outline" size={48} color={colors.outline} />
        <Text variant="bodyLarge" style={[styles.emptyText, { color: colors.onSurface }]}>
          {t('plan.noGearsAdded')}
        </Text>
        <Button mode="contained-tonal" style={styles.addButton} contentStyle={styles.addButtonContent} onPress={onManage}>
          {t('plan.addGears')}
        </Button>
      </Surface>
    );
  }

  return (
    <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={0}>
      <View style={styles.header}>
        <Text variant="titleMedium" style={[styles.title, { color: colors.onSurface }]}>
          {t('plan.gearList')}
        </Text>
        <Button mode="text" icon="pencil" textColor={colors.primary} onPress={onManage}>
          {t('plan.manageGears')}
        </Button>
      </View>
      <View style={styles.summary}>
        <Text variant="headlineSmall" style={[styles.count, { color: colors.onSecondaryContainer }]}>
          {`${checked}/${total}`}
        </Text>
        <Text variant="bodyMedium" style={[styles.ready, { color: colors.onSurfaceVariant }]}>
          {t('plan.ready')}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {`${t('plan.total')} ${formatWeight(weight)}`}
        </Text>
      </View>
      <ProgressBar progress={checked / total} color={colors.secondary} style={styles.progress} />

      {listPlanItems(items, folded).map(({ item, depth }) => {
        const isFolded = folded.has(item.id);
        return (
          <View
            key={item.id}
            style={[styles.row, { paddingLeft: 16 + depth * 20, borderTopColor: colors.surfaceVariant }]}>
            <TouchableOpacity
              style={styles.check}
              activeOpacity={0.6}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.isChecked }}
              onPress={() => onToggleCheck(item.id)}>
              <Icon
                name={item.isChecked ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                size={24}
                color={item.isChecked ? colors.secondary : colors.outline}
              />
              <View style={styles.info}>
                <Text
                  variant="bodyLarge"
                  style={[
                    styles.name,
                    { color: item.isChecked ? colors.onSurfaceVariant : colors.onSurface },
                    item.isChecked && styles.done,
                  ]}>
                  {item.gear.name}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {`${t(`gearCategory.${item.gear.category}`)} · ${formatWeight(item.gear.weight)}`}
                </Text>
              </View>
            </TouchableOpacity>
            {!!item.children?.length && (
              <TouchableOpacity
                style={styles.fold}
                accessibilityRole="button"
                accessibilityLabel={t(isFolded ? 'common.expand' : 'common.collapse')}
                onPress={() => setFolded(prev => toggleId(prev, item.id))}>
                <Icon name={isFolded ? 'chevron-down' : 'chevron-up'} size={24} color={colors.onSurfaceVariant} />
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingVertical: 8, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4 },
  title: { flex: 1, fontWeight: '700' },
  summary: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 16 },
  count: { fontWeight: '700' },
  ready: { flex: 1, marginLeft: 6 },
  progress: { height: 8, borderRadius: 4, marginHorizontal: 16, marginTop: 8, marginBottom: 12, width: 'auto' },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8, borderTopWidth: 1 },
  check: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontWeight: '500' },
  done: { textDecorationLine: 'line-through' },
  fold: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 32 },
  emptyText: { marginTop: 12, fontWeight: '600' },
  addButton: { marginTop: 16, borderRadius: 12 },
  addButtonContent: { height: 56 },
});

export default PlanChecklist;
