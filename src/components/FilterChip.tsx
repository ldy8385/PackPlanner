import React from 'react';
import { StyleSheet } from 'react-native';
import { Chip, useTheme } from 'react-native-paper';

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

/** 목록에서 볼 것을 고르는 둥근 단추 */
const FilterChip: React.FC<FilterChipProps> = ({ label, selected, onPress }) => {
  const { colors } = useTheme();
  return (
    <Chip
      selected={selected}
      showSelectedCheck={false}
      style={[styles.chip, { backgroundColor: selected ? colors.primaryContainer : colors.surfaceVariant }]}
      textStyle={{ color: selected ? colors.onPrimaryContainer : colors.onSurfaceVariant }}
      onPress={onPress}>
      {label}
    </Chip>
  );
};

const styles = StyleSheet.create({
  chip: { borderRadius: 17 },
});

export default FilterChip;
