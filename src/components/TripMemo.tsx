import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

/** 메모 한 줄. 누르면 캠핑을 고치는 화면에서 적는다. */
const TripMemo: React.FC<{ memo?: string; onPress: () => void }> = ({ memo, onPress }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.outlineVariant }]}
      accessibilityRole="button"
      onPress={onPress}>
      <Icon name="note-edit-outline" size={22} color={colors.onSurfaceVariant} />
      <Text variant="titleMedium" style={{ color: colors.onSurface }}>
        {t('plan.memo')}
      </Text>
      <Text variant="bodyMedium" style={[styles.memo, { color: colors.onSurfaceVariant }]}>
        {memo || t('trip.nothingYet')}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 10,
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
  },
  memo: { flex: 1, lineHeight: 22 },
});

export default TripMemo;
