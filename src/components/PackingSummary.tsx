import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

interface PackingSummaryProps {
  /** 아직 남은 것이 있을 때의 큰 글 */
  title: string;
  note: string;
  checked: number;
  total: number;
  /** 다 챙기기 전의 막대 색 */
  color?: string;
}

/** 짐 싸기와 철수 확인 맨 위의 남은 개수와 막대 */
const PackingSummary: React.FC<PackingSummaryProps> = ({ title, note, checked, total, color }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const isDone = total > 0 && checked === total;
  return (
    <>
      <View style={styles.summary}>
        <Text variant="headlineMedium" style={[styles.title, { color: isDone ? colors.secondary : colors.onSurface }]}>
          {isDone ? t('pack.allPacked') : title}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {note}
        </Text>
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
  summary: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { fontWeight: '700' },
  progress: { height: 8, borderRadius: 4, marginHorizontal: 20, marginTop: 12, marginBottom: 4, width: 'auto' },
});

export default PackingSummary;
