import React, { ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface GearPickRowProps {
  name: string;
  meta: string;
  picked: boolean;
  onPress: () => void;
  depth?: number;
  /** 고른 줄을 옅은 색으로 구분한다 */
  tinted?: boolean;
  /** 줄 오른쪽에 두는 단추 */
  children?: ReactNode;
}

/** 줄 전체를 눌러 장비를 고르거나 빼는 한 줄 */
const GearPickRow: React.FC<GearPickRowProps> = ({ name, meta, picked, onPress, depth = 0, tinted, children }) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { paddingLeft: 16 + depth * 20, borderBottomColor: colors.surfaceVariant },
        tinted && picked && { backgroundColor: `${colors.primaryContainer}40` },
      ]}>
      <TouchableOpacity
        style={styles.main}
        activeOpacity={0.6}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: picked }}
        onPress={onPress}>
        <Icon
          name={picked ? 'checkbox-marked-circle' : 'plus-circle-outline'}
          size={26}
          color={picked ? colors.primary : colors.outline}
        />
        <View style={styles.info}>
          <Text variant="bodyLarge" style={[styles.name, { color: colors.onSurface }]}>
            {name}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {meta}
          </Text>
        </View>
      </TouchableOpacity>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 12, borderBottomWidth: 1 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8 },
  info: { flex: 1, marginHorizontal: 12 },
  name: { fontWeight: '500' },
});

export default GearPickRow;
