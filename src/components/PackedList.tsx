import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { PackingRow } from '../utils/gearHierarchy';

interface PackedListProps {
  rows: PackingRow[];
  onToggle: (itemId: string) => void;
}

/** 이미 챙긴 장비를 모아 두는 접는 목록. 누르면 챙긴 표시가 풀린다. */
const PackedList: React.FC<PackedListProps> = ({ rows, onToggle }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(true);
  if (rows.length === 0) return null;

  return (
    <>
      <TouchableOpacity
        style={styles.header}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen(!isOpen)}>
        <Text variant="titleSmall" style={[styles.title, { color: colors.secondary }]}>
          {t('pack.packed', { count: rows.length })}
        </Text>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={24} color={colors.onSurfaceVariant} />
      </TouchableOpacity>
      {isOpen &&
        rows.map(({ item, container }) => (
          <TouchableOpacity
            key={item.id}
            style={styles.row}
            activeOpacity={0.6}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: true }}
            onPress={() => onToggle(item.id)}>
            <Icon name="check-circle-outline" size={24} color={colors.secondary} />
            <Text variant="bodyLarge" style={[styles.name, { color: colors.onSurfaceVariant }]}>
              {item.gear.name}
            </Text>
            <Text variant="bodySmall" numberOfLines={1} style={[styles.place, { color: colors.onSurfaceVariant }]}>
              {container ? t('pack.inside', { name: container.gear.name }) : t('pack.loose')}
            </Text>
          </TouchableOpacity>
        ))}
    </>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 8 },
  title: { flex: 1, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: 20, paddingRight: 16 },
  name: { flex: 1, marginHorizontal: 14 },
  place: { maxWidth: '40%' },
});

export default PackedList;
