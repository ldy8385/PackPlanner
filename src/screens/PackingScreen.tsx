import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { countAllItems, formatGearWeight, formatWeight, groupByBag } from '../utils/gearHierarchy';
import { isPastTrip } from '../utils/trips';
import FilterChip from '../components/FilterChip';
import PackingSummary from '../components/PackingSummary';
import ScreenHeader from '../components/ScreenHeader';
import WeightSheet from '../components/WeightSheet';

interface PackingScreenProps {
  plan: Plan;
  onToggle: (itemId: string) => void;
  onChooseGear: () => void;
  onBack: () => void;
}

/** 가져갈 장비를 가방에 담은 대로 보며 하나씩 챙기는 화면. 다녀온 캠핑은 보기만 한다. */
const PackingScreen: React.FC<PackingScreenProps> = ({ plan, onToggle, onChooseGear, onBack }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [onlyLeft, setOnlyLeft] = useState(false);
  const [showWeights, setShowWeights] = useState(false);
  const isPast = isPastTrip(plan);
  const { total, checked, weight } = countAllItems(plan.items);
  const left = total - checked;
  const groups = groupByBag(plan.items, onlyLeft);

  const toggle = (itemId: string) => {
    onToggle(itemId);
    // 남은 것을 마저 챙기면 빈 화면 대신 전체를 보여 준다
    if (onlyLeft && left === 1) setOnlyLeft(false);
  };

  const getTitle = () => {
    if (isPast) return t('after.gearCount', { count: total });
    return left > 0 ? t('pack.left', { count: left }) : t('pack.allPacked');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={plan.name} onBack={onBack} />
      <PackingSummary
        title={getTitle()}
        note={t('pack.progress', { total, checked, weight: formatWeight(weight) })}
        checked={checked}
        total={total}
        onPressNote={weight > 0 ? () => setShowWeights(true) : undefined}
      />
      {!isPast && (
        <View style={styles.chips}>
          <FilterChip label={t('common.all')} selected={!onlyLeft} onPress={() => setOnlyLeft(false)} />
          <FilterChip
            label={t('pack.leftFilter', { count: left })}
            selected={onlyLeft}
            onPress={() => setOnlyLeft(true)}
          />
        </View>
      )}

      <ScrollView
        // 전체와 남은 것에서 보던 자리가 섞이지 않게 한다
        key={onlyLeft ? 'left' : 'all'}
        contentContainerStyle={styles.content}>
        {groups.map(rows => {
          const [{ item: first, container: firstBag }] = rows;
          const isLoose = !firstBag && !first.children?.length;
          return (
            <View key={first.id}>
              {isLoose && groups.length > 1 && (
                <Text variant="titleSmall" style={[styles.loose, { color: colors.onSurfaceVariant }]}>
                  {t('packBags.outside')}
                </Text>
              )}
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
                {rows.map(({ item, depth, container }) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.row, { paddingLeft: 16 + depth * 22 }]}
                    activeOpacity={0.6}
                    disabled={isPast}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.isChecked }}
                    onPress={() => toggle(item.id)}>
                    <Icon
                      name={item.isChecked ? 'check-circle-outline' : 'checkbox-blank-circle-outline'}
                      size={30}
                      color={item.isChecked ? colors.secondary : colors.outline}
                    />
                    <View style={styles.info}>
                      <Text
                        variant="titleMedium"
                        style={[
                          !!item.children?.length && styles.bag,
                          { color: item.isChecked ? colors.onSurfaceVariant : colors.onSurface },
                        ]}>
                        {item.gear.name}
                      </Text>
                      {onlyLeft && container?.isChecked && (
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
            </View>
          );
        })}
      </ScrollView>

      {!isPast && (
        <View style={styles.footer}>
          <Button
            mode="outlined"
            icon="pencil-outline"
            textColor={colors.onSurface}
            style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
            onPress={onChooseGear}>
            {t('pack.chooseGear')}
          </Button>
        </View>
      )}
      <WeightSheet visible={showWeights} items={plan.items} onClose={() => setShowWeights(false)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  loose: { paddingHorizontal: 4, paddingBottom: 8 },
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
