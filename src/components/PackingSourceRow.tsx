import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface PackingSourceRowProps {
  icon: string;
  title: string;
  note: string;
  selected: boolean;
  onPress: () => void;
}

/** 짐 목록을 무엇으로 시작할지 고르는 한 줄 */
const PackingSourceRow: React.FC<PackingSourceRowProps> = ({ icon, title, note, selected, onPress }) => {
  const { colors } = useTheme();
  const noteColor = selected ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  return (
    <TouchableOpacity
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        selected && { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
      ]}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}>
      <Icon name={icon} size={24} color={noteColor} />
      <View style={styles.text}>
        <Text variant="titleMedium" style={{ color: selected ? colors.onPrimaryContainer : colors.onSurface }}>
          {title}
        </Text>
        <Text variant="bodyMedium" style={{ color: noteColor }}>
          {note}
        </Text>
      </View>
      <Icon name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={selected ? colors.primary : colors.outline} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 16, padding: 16, marginBottom: 10 },
  text: { flex: 1, marginHorizontal: 14 },
});

export default PackingSourceRow;
