import AsyncStorage from '@react-native-async-storage/async-storage';
import type {ReminderSetting} from './reminders';

const STORAGE_KEYS = {
  THEME: 'packplanner_theme',
  LANGUAGE: 'packplanner_language',
  REMINDER: 'packplanner_reminder',
  INTRO_SEEN: 'packplanner_intro_seen',
  START_GUIDE: 'packplanner_start_guide',
  WEIGHT_NOTE_SEEN: 'packplanner_weight_note_seen',
};

/** 이 기기에만 두는 설정. 장비와 캠핑은 firestore.ts 가 서버에 둔다. */
export const storage = {
  // 테마 저장
  saveTheme: async (theme: 'light' | 'dark' | 'system'): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  },

  // 테마 불러오기
  loadTheme: async (): Promise<'light' | 'dark' | 'system' | null> => {
    try {
      const theme = await AsyncStorage.getItem(STORAGE_KEYS.THEME);
      if (theme === 'light' || theme === 'dark' || theme === 'system') {
        return theme;
      }
      return null;
    } catch (error) {
      console.error('Error loading theme:', error);
      return null;
    }
  },

  // 언어 저장
  saveLanguage: async (language: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, language);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  },

  // 언어 불러오기
  loadLanguage: async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE);
    } catch (error) {
      console.error('Error loading language:', error);
      return null;
    }
  },

  // 출발 전 알림 설정 저장
  saveReminder: async (setting: ReminderSetting): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.REMINDER, JSON.stringify(setting));
    } catch (error) {
      console.error('Error saving reminder:', error);
    }
  },

  // 출발 전 알림 설정 불러오기
  loadReminder: async (): Promise<ReminderSetting | null> => {
    try {
      return JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.REMINDER)) ?? 'null');
    } catch (error) {
      console.error('Error loading reminder:', error);
      return null;
    }
  },

  // 소개 카드를 보았다고 저장
  saveIntroSeen: async (): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.INTRO_SEEN, 'true');
    } catch (error) {
      console.error('Error saving intro:', error);
    }
  },

  // 소개 카드를 본 기기인지
  loadIntroSeen: async (): Promise<boolean> => {
    try {
      return (await AsyncStorage.getItem(STORAGE_KEYS.INTRO_SEEN)) !== null;
    } catch (error) {
      console.error('Error loading intro:', error);
      return false;
    }
  },

  // 무게 안내를 보았다고 저장
  saveWeightNoteSeen: async (): Promise<void> => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_NOTE_SEEN, 'true');
    } catch (error) {
      console.error('Error saving weight note:', error);
    }
  },

  // 무게 안내를 본 기기인지
  loadWeightNoteSeen: async (): Promise<boolean> => {
    try {
      return (await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_NOTE_SEEN)) !== null;
    } catch (error) {
      console.error('Error loading weight note:', error);
      return false;
    }
  },

  // 시작하기 목록을 보는 중인지, 끝냈는지 저장. 기기를 함께 쓰는 사람마다 따로 둔다
  saveStartGuide: async (userId: string, status: 'on' | 'done'): Promise<void> => {
    try {
      await AsyncStorage.setItem(`${STORAGE_KEYS.START_GUIDE}_${userId}`, status);
    } catch (error) {
      console.error('Error saving start guide:', error);
    }
  },

  // 시작하기 목록 상태 불러오기
  loadStartGuide: async (userId: string): Promise<'on' | 'done' | null> => {
    try {
      const status = await AsyncStorage.getItem(`${STORAGE_KEYS.START_GUIDE}_${userId}`);
      return status === 'on' || status === 'done' ? status : null;
    } catch (error) {
      console.error('Error loading start guide:', error);
      return null;
    }
  },
};
