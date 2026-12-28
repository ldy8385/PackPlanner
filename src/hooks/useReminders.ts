import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import { defaultReminder, ReminderSetting, syncReminders } from '../utils/reminders';
import { storage } from '../utils/storage';

/**
 * 출발 전 알림 설정. 설정, 계획, 언어가 바뀔 때마다 예약을 다시 맞춘다.
 * 계획을 아직 못 불러왔을 때(isReady 가 false)는 이미 해 둔 예약을 건드리지 않는다.
 */
export const useReminders = (plans: Plan[], isReady: boolean) => {
  const { t } = useTranslation();
  const [setting, setSetting] = useState<ReminderSetting>();

  useEffect(() => {
    storage.loadReminder().then(saved => setSetting(saved ?? defaultReminder));
  }, []);

  useEffect(() => {
    if (setting && isReady) syncReminders(plans, setting, t);
  }, [plans, setting, isReady, t]);

  const change = (next: ReminderSetting) => {
    setSetting(next);
    storage.saveReminder(next);
  };
  return [setting ?? defaultReminder, change] as const;
};
