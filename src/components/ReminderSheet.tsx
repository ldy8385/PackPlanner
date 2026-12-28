import React, { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Switch, Text, useTheme } from 'react-native-paper';
import DatePicker from 'react-native-date-picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { formatTime } from '../utils/date';
import { askReminderPermission, DAYS_BEFORE, isReminderAllowed, ReminderSetting } from '../utils/reminders';
import BottomSheet from './BottomSheet';

interface ReminderSheetProps {
  visible: boolean;
  value: ReminderSetting;
  onChange: (value: ReminderSetting) => void;
  onClose: () => void;
}

/** 출발 전 알림을 켜고, 며칠 전 몇 시에 받을지 고르는 창 */
const ReminderSheet: React.FC<ReminderSheetProps> = ({ visible, value, onChange, onClose }) => {
  const { colors, dark } = useTheme();
  const { t, i18n } = useTranslation();
  const [isPicking, setIsPicking] = useState(false);
  // 휴대폰 설정에서 이 앱의 알림을 꺼 두었다
  const [isBlocked, setIsBlocked] = useState(false);
  const { enabled, daysBefore, hour, minute } = value;

  // 휴대폰 설정에 다녀오면 다시 본다
  useEffect(() => {
    if (!visible) return;
    const check = async () => setIsBlocked(enabled && !(await isReminderAllowed()));
    check();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [visible, enabled]);

  const toggle = async () => {
    if (enabled || (await askReminderPermission())) onChange({ ...value, enabled: !enabled });
    else setIsBlocked(true);
  };

  return (
    <BottomSheet visible={visible} title={t('reminder.title')} note={t('reminder.note')} onClose={onClose}>
      <TouchableOpacity
        style={styles.row}
        activeOpacity={0.7}
        accessibilityRole="switch"
        accessibilityState={{ checked: enabled }}
        onPress={toggle}>
        <Text variant="bodyLarge" style={{ color: colors.onSurface }}>
          {t('reminder.receive')}
        </Text>
        <View pointerEvents="none">
          <Switch value={enabled} />
        </View>
      </TouchableOpacity>

      {isBlocked && (
        <View style={[styles.blocked, { backgroundColor: colors.errorContainer }]}>
          <Text variant="bodyMedium" style={[styles.blockedText, { color: colors.onErrorContainer }]}>
            {t('reminder.blocked')}
          </Text>
          <Button mode="text" textColor={colors.onErrorContainer} onPress={() => Linking.openSettings()}>
            {t('reminder.openSettings')}
          </Button>
        </View>
      )}

      {enabled && (
        <>
          <View style={styles.days} accessibilityRole="radiogroup">
            {DAYS_BEFORE.map(days => {
              const isSelected = days === daysBefore;
              return (
                <TouchableOpacity
                  key={days}
                  style={[
                    styles.day,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.outlineVariant,
                    },
                  ]}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onChange({ ...value, daysBefore: days })}>
                  <Text variant="labelLarge" style={{ color: isSelected ? colors.onPrimary : colors.onSurface }}>
                    {t(`reminder.before${days}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            accessibilityRole="button"
            onPress={() => setIsPicking(true)}>
            <Text variant="bodyLarge" style={{ color: colors.onSurface }}>
              {t('reminder.time')}
            </Text>
            <View style={styles.time}>
              <Text variant="titleMedium" style={{ color: colors.primary }}>
                {formatTime(hour, minute, i18n.language)}
              </Text>
              <Icon name="chevron-right" size={24} color={colors.outline} />
            </View>
          </TouchableOpacity>
        </>
      )}

      <DatePicker
        modal
        mode="time"
        open={isPicking}
        date={new Date(2026, 0, 1, hour, minute)}
        locale={i18n.language}
        is24hourSource="locale"
        theme={dark ? 'dark' : 'light'}
        title={t('reminder.time')}
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
        onConfirm={time => {
          setIsPicking(false);
          onChange({ ...value, hour: time.getHours(), minute: time.getMinutes() });
        }}
        onCancel={() => setIsPicking(false)}
      />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, paddingHorizontal: 20 },
  blocked: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, paddingLeft: 16, borderRadius: 12 },
  blockedText: { flex: 1, paddingVertical: 12 },
  days: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  day: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 14, borderWidth: 1 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

export default ReminderSheet;
