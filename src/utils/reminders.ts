import {TFunction} from 'i18next';
import {NativeModules, PermissionsAndroid, Platform} from 'react-native';
import {Plan} from '../types';
import {formatTime} from './date';
import {countAllItems} from './gearHierarchy';

export interface ReminderSetting {
  enabled: boolean;
  daysBefore: number;
  hour: number;
  minute: number;
}

export const DAYS_BEFORE = [0, 1, 2, 3];

export const defaultReminder: ReminderSetting = {enabled: false, daysBefore: 1, hour: 20, minute: 0};

/** 안드로이드에만 있다(android/.../reminder). 없는 기기에서는 설정도 보이지 않는다. */
export const hasReminders = (): boolean => !!NativeModules.Reminders;

export const isReminderAllowed = (): Promise<boolean> => NativeModules.Reminders.isAllowed();

export const askReminderPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
  return isReminderAllowed();
};

const atDay = (date: Date, days: number, hour = 0, minute = 0): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, hour, minute);

/** '내일 출발합니다. 아직 5개를 안 챙겼습니다.' */
const describe = ({items}: Plan, daysBefore: number, t: TFunction): string => {
  const {total, checked} = countAllItems(items);
  const left = total - checked;
  return [
    t(`reminder.leave${daysBefore}`),
    total === 0 ? t('reminder.noGear') : left > 0 ? t('reminder.left', {count: left}) : t('reminder.allPacked'),
  ].join(' ');
};

/** 떠나기 전인 캠핑마다 하나씩. until 이 지나면 늦게 울려도 띄우지 않는다. */
const buildReminders = (plans: Plan[], {enabled, daysBefore, hour, minute}: ReminderSetting, t: TFunction) =>
  plans
    .filter(plan => enabled && !plan.isPackedUp)
    .map(plan => ({
      id: plan.id,
      at: atDay(plan.startDate, -daysBefore, hour, minute).getTime(),
      until: atDay(plan.startDate, 1 - daysBefore).getTime(),
      title: plan.name,
      body: describe(plan, daysBefore, t),
    }))
    .filter(({at}) => at > Date.now())
    .sort((a, b) => a.at - b.at);

/** 휴대폰에 맞춰 둔 알림을 지금 계획과 설정에 맞게 모두 바꾼다. */
export const syncReminders = (plans: Plan[], setting: ReminderSetting, t: TFunction): void =>
  NativeModules.Reminders?.replaceAll(JSON.stringify(buildReminders(plans, setting, t)), t('reminder.title'));

/** '하루 전 오후 8:00' */
export const describeReminder = (
  {enabled, daysBefore, hour, minute}: ReminderSetting,
  t: TFunction,
  language: string,
): string =>
  enabled ? `${t(`reminder.before${daysBefore}`)} ${formatTime(hour, minute, language)}` : t('reminder.off');
