import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

export type Tab = 'camp' | 'gear';

const TABS: { tab: Tab; icon: string }[] = [
  { tab: 'camp', icon: 'tent' },
  { tab: 'gear', icon: 'bag-personal-outline' },
];

interface TabBarProps {
  active: Tab;
  onChange: (tab: Tab) => void;
  /** 오른쪽 단추. 캠핑 탭에서는 새 캠핑, 장비 탭에서는 장비 더하기 */
  onAdd: () => void;
}

const TabBar: React.FC<TabBarProps> = ({ active, onChange, onAdd }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.outlineVariant }]}>
      {TABS.map(({ tab, icon }) => {
        const color = tab === active ? colors.primary : colors.onSurfaceVariant;
        return (
          <TouchableOpacity
            key={tab}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === active }}
            onPress={() => onChange(tab)}>
            <Icon name={icon} size={24} color={color} />
            <Text style={[styles.label, { color }, tab === active && styles.activeLabel]}>{t(`tabs.${tab}`)}</Text>
          </TouchableOpacity>
        );
      })}
      <View style={styles.space} />
      <Button
        mode="contained"
        icon="plus"
        buttonColor={colors.onBackground}
        textColor={colors.background}
        style={styles.add}
        contentStyle={styles.addContent}
        labelStyle={styles.addLabel}
        onPress={onAdd}>
        {t(active === 'camp' ? 'tabs.newTrip' : 'tabs.addGear')}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', height: 68, paddingHorizontal: 16, borderTopWidth: 1 },
  tab: { width: 76, height: 68, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, marginTop: 3, fontWeight: '500' },
  activeLabel: { fontWeight: '700' },
  space: { flex: 1 },
  add: { borderRadius: 24 },
  addContent: { height: 48, paddingHorizontal: 4 },
  addLabel: { fontSize: 15, fontWeight: '700' },
});

export default TabBar;
