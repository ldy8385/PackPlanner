import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { countAllItems, formatGearWeight, formatWeight, splitForPacking } from '../utils/gearHierarchy';
import PackedList from '../components/PackedList';
import PackingSummary from '../components/PackingSummary';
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
  const { total, checked, weight } = countAllItems(plan.items);
  const { left, packed } = splitForPacking(plan.items);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={plan.name} onBack={onBack} />
      <PackingSummary
        title={t('pack.left', { count: total - checked })}
        note={t('pack.weight', { weight: formatWeight(weight) })}
        checked={checked}
        total={total}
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
                  {formatGearWeight(item.gear)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <PackedList rows={packed} onToggle={onToggle} />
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
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 16, marginBottom: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingRight: 16, paddingVertical: 8 },
  info: { flex: 1, marginHorizontal: 14 },
  bag: { fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 52 },
  buttonLabel: { fontSize: 16, fontWeight: '600' },
});

export default PackingScreen;
