import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import PackedList from '../components/PackedList';
import PackingSummary from '../components/PackingSummary';
import ScreenHeader from '../components/ScreenHeader';
import { useDialog } from '../contexts/DialogContext';
import { splitForPackUp } from '../utils/gearHierarchy';
import { joinNames } from '../utils/names';

const NAMES_SHOWN = 5;

interface PackUpScreenProps {
  plan: Plan;
  onToggle: (itemId: string) => void;
  onFinish: () => void;
  onBack: () => void;
}

/** 돌아오기 전에, 가져온 장비를 두고 가지 않게 하나씩 확인하는 화면 */
const PackUpScreen: React.FC<PackUpScreenProps> = ({ plan, onToggle, onFinish, onBack }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { showConfirm } = useDialog();
  const { left, packed, skipped } = splitForPackUp(plan.items);
  const total = left.length + packed.length;

  const finish = () => {
    if (left.length === 0) {
      onFinish();
      return;
    }
    showConfirm({
      title: t('packUp.leftTitle', { count: left.length }),
      message: joinNames(left.map(({ item }) => item.gear.name), NAMES_SHOWN, t),
      icon: 'warning',
      confirmText: t('packUp.finishAnyway'),
      cancelText: t('packUp.keepLooking'),
      onConfirm: onFinish,
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t('packUp.title', { name: plan.name })} onBack={onBack} />
      <PackingSummary
        title={left.length > 0 ? t('packUp.left', { count: left.length }) : t('pack.allPacked')}
        note={t('packUp.brought', { count: total })}
        checked={packed.length}
        total={total}
        color={colors.tertiary}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {left.map(({ item, container }) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.row, { backgroundColor: colors.tertiaryContainer }]}
            activeOpacity={0.6}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: false }}
            onPress={() => onToggle(item.id)}>
            <Icon name="checkbox-blank-circle-outline" size={30} color={colors.onTertiaryContainer} />
            <View style={styles.info}>
              <Text variant="titleMedium" style={[styles.name, { color: colors.onTertiaryContainer }]}>
                {item.gear.name}
              </Text>
              {container && (
                <Text variant="bodySmall" style={{ color: colors.onTertiaryContainer }}>
                  {t('packUp.wasIn', { name: container.gear.name })}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
        <PackedList rows={packed} onToggle={onToggle} />
        {skipped.length > 0 && (
          <Text variant="bodyMedium" style={[styles.skipped, { color: colors.onSurfaceVariant }]}>
            {t('packUp.skipped', { names: joinNames(skipped.map(({ item }) => item.gear.name), NAMES_SHOWN, t) })}
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={finish}>
          {t('packUp.finish')}
        </Button>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 10,
  },
  info: { flex: 1, marginLeft: 14 },
  name: { fontWeight: '700' },
  skipped: { marginTop: 16, paddingHorizontal: 8, lineHeight: 22 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
});

export default PackUpScreen;
