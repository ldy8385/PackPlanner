import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ProgressBar, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface PackingSummaryProps {
  title: string;
  note: string;
  checked: number;
  total: number;
  /** 다 챙기기 전의 막대 색 */
  color?: string;
  /** 있으면 작은 글을 눌러 자세히 볼 수 있다 */
  onPressNote?: () => void;
}

/** 장비 보기와 철수 확인 맨 위의 남은 개수와 막대 */
const PackingSummary: React.FC<PackingSummaryProps> = ({ title, note, checked, total, color, onPressNote }) => {
  const { colors } = useTheme();
  const isDone = total > 0 && checked === total;
  const noteText = (
    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
      {note}
    </Text>
  );
  return (
    <>
      <View style={styles.summary}>
        <Text variant="headlineMedium" style={[styles.title, { color: isDone ? colors.secondary : colors.onSurface }]}>
          {title}
        </Text>
        {onPressNote ? (
          <TouchableOpacity
            style={styles.noteButton}
            activeOpacity={0.6}
            hitSlop={12}
            accessibilityRole="button"
            onPress={onPressNote}>
            {noteText}
            <Icon name="chevron-right" size={20} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        ) : (
          noteText
        )}
      </View>
      <ProgressBar
        progress={total ? checked / total : 0}
        color={isDone || !color ? colors.secondary : color}
        style={[styles.progress, { backgroundColor: colors.outlineVariant }]}
      />
    </>
  );
};

const styles = StyleSheet.create({
  // 한 줄에 다 안 들어가면 작은 글이 아래로 내려간다
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingHorizontal: 20,
  },
  title: { fontWeight: '700' },
  noteButton: { flexDirection: 'row', alignItems: 'center' },
  progress: { height: 8, borderRadius: 4, marginHorizontal: 20, marginTop: 12, marginBottom: 4, width: 'auto' },
});

export default PackingSummary;
