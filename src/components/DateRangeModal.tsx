import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Button, IconButton, Surface, Text, useTheme } from 'react-native-paper';
import CalendarPicker from 'react-native-calendar-picker';
import { useTranslation } from 'react-i18next';
import { getCalendarNames } from '../utils/date';

interface DateRangeModalProps {
  visible: boolean;
  start: Date | null;
  end: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
  onClose: () => void;
}

/** 떠나는 날과 돌아오는 날을 차례로 고르는 달력. 하루만 고르면 당일로 본다. */
const DateRangeModal: React.FC<DateRangeModalProps> = ({ visible, start, end, onChange, onClose }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  // 한국어는 '2026 12월' 순서로 놓는다. 라이브러리 타입에 빠져 있는 값이라 펼쳐서 넘긴다
  const header = i18n.language === 'ko' ? { monthYearHeaderWrapperStyle: styles.yearFirst } : {};
  const headerText = { color: colors.onSurface, fontWeight: '700', fontSize: 18 } as const;
  const arrow = { color: colors.primary, fontSize: 20 };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Surface style={[styles.sheet, { backgroundColor: colors.surface }]} elevation={5}>
          <View style={styles.header}>
            <Text variant="titleLarge" style={[styles.title, { color: colors.onSurface }]}>
              {t('tripForm.pickDates')}
            </Text>
            <IconButton
              icon="close"
              iconColor={colors.onSurfaceVariant}
              accessibilityLabel={t('common.close')}
              onPress={onClose}
            />
          </View>
          <CalendarPicker
            {...getCalendarNames(i18n.language)}
            {...header}
            selectMonthTitle={t('tripForm.selectMonth')}
            selectYearTitle={t('tripForm.selectYear')}
            startFromMonday={false}
            allowRangeSelection
            // 비워 두면 앱을 켠 날의 달이 계속 나온다
            initialDate={start || new Date()}
            selectedStartDate={start || undefined}
            selectedEndDate={end || undefined}
            onDateChange={(date, type) => {
              if (type !== 'END_DATE') {
                onChange(new Date(date.toString()), null);
              } else if (date) {
                onChange(start, new Date(date.toString()));
              }
            }}
            selectedDayColor={colors.primary}
            selectedDayTextColor={colors.onPrimary}
            selectedRangeStyle={{ backgroundColor: colors.primaryContainer }}
            selectedRangeStartStyle={{ backgroundColor: colors.primary }}
            selectedRangeEndStyle={{ backgroundColor: colors.primary }}
            selectedRangeStartTextStyle={{ color: colors.onPrimary }}
            selectedRangeEndTextStyle={{ color: colors.onPrimary }}
            todayBackgroundColor={colors.surfaceVariant}
            todayTextStyle={{ color: colors.onSurface }}
            textStyle={{ color: colors.onSurface }}
            monthTitleStyle={headerText}
            yearTitleStyle={headerText}
            dayLabelsWrapper={styles.dayLabels}
            previousTitle="<"
            nextTitle=">"
            previousTitleStyle={arrow}
            nextTitleStyle={arrow}
            width={340}
          />
          <View style={styles.footer}>
            <Button mode="contained" style={styles.confirm} contentStyle={styles.confirmContent} onPress={onClose}>
              {t('common.confirm')}
            </Button>
          </View>
        </Surface>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  yearFirst: { flexDirection: 'row-reverse' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { width: '100%', borderRadius: 20, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, paddingTop: 12 },
  title: { fontWeight: '700' },
  dayLabels: { borderTopWidth: 0, borderBottomWidth: 0 },
  footer: { padding: 16, paddingTop: 8 },
  confirm: { borderRadius: 12 },
  confirmContent: { height: 56 },
});

export default DateRangeModal;
