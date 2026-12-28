import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, ProgressBar, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { countAllItems, formatWeight, splitForPacking } from '../utils/gearHierarchy';
import ScreenHeader from '../components/ScreenHeader';

interface PackingScreenProps {
  plan: Plan;
  onToggle: (itemId: string) => void;
  onAddGear: () => void;
  onBack: () => void;
}

/** 남은 짐만 크게 보며 하나씩 챙기는 화면. 챙긴 장비는 아래로 모인다. */
const PackingScreen: React.FC<PackingScreenProps> = ({ plan, onToggle, onAddGear, onBack }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [showPacked, setShowPacked] = useState(true);
  const { total, checked, weight } = countAllItems(plan.items);
  const { left, packed } = splitForPacking(plan.items);
  const isDone = total > 0 && checked === total;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={plan.name} onBack={onBack} />
      <View style={styles.summary}>
        <Text variant="headlineMedium" style={[styles.count, { color: isDone ? colors.secondary : colors.onSurface }]}>
          {isDone ? t('pack.allPacked') : t('pack.left', { count: total - checked })}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {t('pack.weight', { weight: formatWeight(weight) })}
        </Text>
      </View>
      <ProgressBar
        progress={total ? checked / total : 0}
        color={colors.secondary}
        style={[styles.progress, { backgroundColor: colors.outlineVariant }]}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {left.map(rows => (
          <View
            key={rows[0].item.id}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            {rows.map(({ item, depth, container }) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.row, { paddingLeft: 16 + depth * 22 }]}
                activeOpacity={0.6}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: false }}
                onPress={() => onToggle(item.id)}>
                <Icon name="checkbox-blank-circle-outline" size={30} color={colors.outline} />
                <View style={styles.info}>
                  <Text
                    variant="titleMedium"
                    style={[!!item.children?.length && styles.bag, { color: colors.onSurface }]}>
                    {item.gear.name}
                  </Text>
                  {container?.isChecked && (
                    <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                      {t('pack.inside', { name: container.gear.name })}
                    </Text>
                  )}
                </View>
                <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                  {formatWeight(item.gear.weight)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        {packed.length > 0 && (
          <TouchableOpacity
            style={styles.packedHeader}
            accessibilityRole="button"
            accessibilityState={{ expanded: showPacked }}
            onPress={() => setShowPacked(!showPacked)}>
            <Text variant="titleSmall" style={[styles.packedTitle, { color: colors.secondary }]}>
              {t('pack.packed', { count: packed.length })}
            </Text>
            <Icon name={showPacked ? 'chevron-up' : 'chevron-down'} size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        )}
        {showPacked &&
          packed.map(({ item, container }) => (
            <TouchableOpacity
              key={item.id}
              style={styles.packedRow}
              activeOpacity={0.6}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: true }}
              onPress={() => onToggle(item.id)}>
              <Icon name="check-circle-outline" size={24} color={colors.secondary} />
              <Text variant="bodyLarge" style={[styles.info, { color: colors.onSurfaceVariant }]}>
                {item.gear.name}
              </Text>
              <Text variant="bodySmall" numberOfLines={1} style={[styles.place, { color: colors.onSurfaceVariant }]}>
                {container ? t('pack.inside', { name: container.gear.name }) : t('pack.loose')}
              </Text>
            </TouchableOpacity>
          ))}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="outlined"
          icon="plus"
          textColor={colors.onSurface}
          style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={onAddGear}>
          {t('pack.addGear')}
        </Button>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20 },
  count: { fontWeight: '700' },
  progress: { height: 8, borderRadius: 4, marginHorizontal: 20, marginTop: 12, marginBottom: 4, width: 'auto' },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 16, marginBottom: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingRight: 16, paddingVertical: 8 },
  info: { flex: 1, marginHorizontal: 14 },
  bag: { fontWeight: '700' },
  packedHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 8 },
  packedTitle: { flex: 1, fontWeight: '700' },
  packedRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: 20, paddingRight: 16 },
  place: { maxWidth: '40%' },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 52 },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
});

export default PackingScreen;
