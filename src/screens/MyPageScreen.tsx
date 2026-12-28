import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {
  Text,
  Surface,
  IconButton,
  useTheme,
  Divider,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { ThemeMode } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import ReminderSheet from '../components/ReminderSheet';
import ScreenHeader from '../components/ScreenHeader';
import { useBackHandler } from '../hooks/useBackHandler';
import { describeReminder, hasReminders, ReminderSetting } from '../utils/reminders';
import { storage } from '../utils/storage';
import database from '@react-native-firebase/database';

interface MyPageScreenProps {
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  reminder: ReminderSetting;
  onChangeReminder: (setting: ReminderSetting) => void;
  onResetData: () => void;
  onInquire: () => void;
  onBack: () => void;
}

const MyPageScreen: React.FC<MyPageScreenProps> = ({
  themeMode,
  onChangeThemeMode,
  reminder,
  onChangeReminder,
  onResetData,
  onInquire,
  onBack,
}) => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { user, signOut, deleteAccount } = useAuth();
  const { showAlert, showConfirm } = useDialog();
  const [subScreen, setSubScreen] = useState<'terms' | 'privacy' | null>(null);

  useBackHandler(() => {
    if (!subScreen) return false;
    setSubScreen(null);
    return true;
  });

  const handleLogout = () => {
    showConfirm({
      title: t('mypage.logoutTitle'),
      message: t('mypage.logoutMessage'),
      icon: 'warning',
      confirmText: t('mypage.logout'),
      cancelText: t('common.cancel'),
      onConfirm: () => signOut(),
    });
  };

  const handleDeleteAccount = () => {
    showConfirm({
      title: t('mypage.deleteAccountTitle'),
      message: t('mypage.deleteAccountMessage'),
      icon: 'delete',
      confirmText: t('mypage.deleteAccountConfirm'),
      cancelText: t('common.cancel'),
      onConfirm: async () => {
        try {
          await deleteAccount();
        } catch {
          showAlert({
            title: t('mypage.deleteAccountTitle'),
            message: t('mypage.deleteAccountError'),
            icon: 'error',
            confirmText: t('common.confirm'),
          });
        }
      },
    });
  };

  const [showDataMenu, setShowDataMenu] = useState(false);
  const [showReminder, setShowReminder] = useState(false);

  const handleDataSync = async () => {
    setShowDataMenu(false);
    if (!user) return;
    try {
      await database().goOffline();
      await database().goOnline();
      showAlert({
        title: t('mypage.dataManagement'),
        message: t('mypage.dataSyncComplete'),
        icon: 'success',
      });
    } catch {
      showAlert({ title: t('common.error'), message: t('common.loadError'), icon: 'error' });
    }
  };

  const handleDataReset = () => {
    setShowDataMenu(false);
    showConfirm({
      title: t('mypage.dataReset'),
      message: t('mypage.dataResetMessage'),
      icon: 'delete',
      confirmText: t('mypage.dataReset'),
      cancelText: t('common.cancel'),
      onConfirm: () => {
        onResetData();
        showAlert({
          title: t('mypage.dataManagement'),
          message: t('mypage.dataResetComplete'),
          icon: 'success',
        });
      },
    });
  };

  const languageOptions: { code: string; label: string; icon: string }[] = [
    { code: 'ko', label: t('mypage.korean'), icon: 'translate' },
    { code: 'en', label: t('mypage.english'), icon: 'translate' },
  ];

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
    storage.saveLanguage(code);
  };

  const themeModeOptions: { mode: ThemeMode; label: string; icon: string }[] = [
    { mode: 'light', label: t('mypage.lightMode'), icon: 'weather-sunny' },
    { mode: 'dark', label: t('mypage.darkMode'), icon: 'weather-night' },
    { mode: 'system', label: t('mypage.systemMode'), icon: 'cellphone-cog' },
  ];

  // 이용약관 / 개인정보처리방침 서브 화면
  if (subScreen) {
    const isTerms = subScreen === 'terms';
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Surface style={[styles.subScreenHeader, { backgroundColor: theme.colors.surface }]} elevation={0}>
          <IconButton
            icon="arrow-left"
            iconColor={theme.colors.onSurface}
            onPress={() => setSubScreen(null)}
          />
          <Text variant="titleLarge" style={[styles.subScreenTitle, { color: theme.colors.onSurface }]}>
            {isTerms ? t('mypage.terms') : t('mypage.privacy')}
          </Text>
          <View style={{ width: 48 }} />
        </Surface>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.legalContent}>
          <Text variant="bodySmall" style={[styles.legalDate, { color: theme.colors.outline }]}>
            {isTerms ? t('legal.termsEffectiveDate') : t('legal.privacyEffectiveDate')}
          </Text>
          {(isTerms ? t('legal.termsContent', { returnObjects: true }) as string[] : t('legal.privacyContent', { returnObjects: true }) as string[]).map((section: string, index: number) => {
            const isHeading = section.startsWith('##');
            const text = isHeading ? section.replace('## ', '') : section;
            return (
              <Text
                key={index}
                variant={isHeading ? 'titleMedium' : 'bodyMedium'}
                style={[
                  isHeading ? styles.legalHeading : styles.legalParagraph,
                  { color: isHeading ? theme.colors.onSurface : theme.colors.onSurfaceVariant },
                ]}>
                {text}
              </Text>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title={t('mypage.title')} onBack={onBack} />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}>
        {/* 프로필 섹션 */}
        <Surface style={[styles.profileCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
          <View style={[styles.avatarContainer, { backgroundColor: theme.colors.primaryContainer }]}>
            <MaterialCommunityIcons
              name="account"
              size={48}
              color={theme.colors.primary}
            />
          </View>
          <View style={styles.profileInfo}>
            <Text variant="titleLarge" style={{ color: theme.colors.onSurface }}>
              {user?.displayName || t('mypage.camper')}
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
              {user?.email || t('mypage.campingWith')}
            </Text>
          </View>
        </Surface>

        {/* 설정 섹션 */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            {t('mypage.appSettings')}
          </Text>

          <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            {/* 테마 설정 */}
            <View style={styles.settingItem}>
              <View style={styles.settingHeader}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.primaryContainer }]}>
                  <MaterialCommunityIcons
                    name="palette-outline"
                    size={20}
                    color={theme.colors.primary}
                  />
                </View>
                <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.theme')}
                </Text>
              </View>

              <View style={styles.themeOptions}>
                {themeModeOptions.map((option) => (
                  <TouchableOpacity
                    key={option.mode}
                    style={[
                      styles.themeOption,
                      {
                        backgroundColor: themeMode === option.mode
                          ? theme.colors.primaryContainer
                          : theme.colors.surfaceVariant,
                        borderColor: themeMode === option.mode
                          ? theme.colors.primary
                          : 'transparent',
                      },
                    ]}
                    onPress={() => onChangeThemeMode(option.mode)}
                    activeOpacity={0.7}>
                    <MaterialCommunityIcons
                      name={option.icon}
                      size={24}
                      color={themeMode === option.mode ? theme.colors.primary : theme.colors.onSurfaceVariant}
                    />
                    <Text
                      variant="labelMedium"
                      style={{
                        color: themeMode === option.mode ? theme.colors.primary : theme.colors.onSurfaceVariant,
                        marginTop: 4,
                      }}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

            {/* 언어 설정 */}
            <View style={styles.settingItem}>
              <View style={styles.settingHeader}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.secondaryContainer }]}>
                  <MaterialCommunityIcons
                    name="translate"
                    size={20}
                    color={theme.colors.secondary}
                  />
                </View>
                <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.language')}
                </Text>
              </View>

              <View style={styles.themeOptions}>
                {languageOptions.map((option) => (
                  <TouchableOpacity
                    key={option.code}
                    style={[
                      styles.themeOption,
                      {
                        backgroundColor: i18n.language === option.code
                          ? theme.colors.secondaryContainer
                          : theme.colors.surfaceVariant,
                        borderColor: i18n.language === option.code
                          ? theme.colors.secondary
                          : 'transparent',
                      },
                    ]}
                    onPress={() => changeLanguage(option.code)}
                    activeOpacity={0.7}>
                    <MaterialCommunityIcons
                      name={option.icon}
                      size={24}
                      color={i18n.language === option.code ? theme.colors.secondary : theme.colors.onSurfaceVariant}
                    />
                    <Text
                      variant="labelMedium"
                      style={{
                        color: i18n.language === option.code ? theme.colors.secondary : theme.colors.onSurfaceVariant,
                        marginTop: 4,
                      }}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

            {/* 출발 전 알림 */}
            {hasReminders() && (
              <>
                <TouchableOpacity style={styles.settingRow} activeOpacity={0.7} onPress={() => setShowReminder(true)}>
                  <View style={styles.settingRowLeft}>
                    <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.secondaryContainer }]}>
                      <MaterialCommunityIcons name="bell-outline" size={20} color={theme.colors.secondary} />
                    </View>
                    <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                      {t('reminder.title')}
                    </Text>
                  </View>
                  <View style={styles.settingRowRight}>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                      {describeReminder(reminder, t, i18n.language)}
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.outline} />
                  </View>
                </TouchableOpacity>

                <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />
              </>
            )}

            {/* 데이터 관리 */}
            <TouchableOpacity style={styles.settingRow} activeOpacity={0.7} onPress={() => setShowDataMenu(true)}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.tertiaryContainer }]}>
                  <MaterialCommunityIcons
                    name="database-outline"
                    size={20}
                    color={theme.colors.tertiary}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.dataManagement')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.outline}
              />
            </TouchableOpacity>
          </Surface>
        </View>

        {/* 문의하기 */}
        <View style={styles.section}>
          <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            <TouchableOpacity style={styles.settingRow} activeOpacity={0.7} onPress={onInquire}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.primaryContainer }]}>
                  <MaterialCommunityIcons
                    name="message-text-outline"
                    size={20}
                    color={theme.colors.primary}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {t('inquiry.title')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.outline}
              />
            </TouchableOpacity>
          </Surface>
        </View>

        {/* 로그아웃 */}
        <View style={styles.section}>
          <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            <TouchableOpacity style={styles.settingRow} onPress={handleLogout} activeOpacity={0.7}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.errorContainer }]}>
                  <MaterialCommunityIcons
                    name="logout"
                    size={20}
                    color={theme.colors.error}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
                  {t('mypage.logout')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.error}
              />
            </TouchableOpacity>

            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

            <TouchableOpacity style={styles.settingRow} onPress={handleDeleteAccount} activeOpacity={0.7}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.errorContainer }]}>
                  <MaterialCommunityIcons
                    name="account-remove"
                    size={20}
                    color={theme.colors.error}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
                  {t('mypage.deleteAccount')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.error}
              />
            </TouchableOpacity>
          </Surface>
        </View>

        {/* 정보 섹션 */}
        <View style={[styles.section, styles.lastSection]}>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onBackground }]}>
            {t('mypage.info')}
          </Text>

          <Surface style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]} elevation={0}>
            <TouchableOpacity style={styles.settingRow} activeOpacity={0.7}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <MaterialCommunityIcons
                    name="information-outline"
                    size={20}
                    color={theme.colors.onSurfaceVariant}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.appInfo')}
                </Text>
              </View>
              <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
                v{require('../../package.json').version}
              </Text>
            </TouchableOpacity>

            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

            <TouchableOpacity style={styles.settingRow} activeOpacity={0.7} onPress={() => setSubScreen('terms')}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={20}
                    color={theme.colors.onSurfaceVariant}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.terms')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.outline}
              />
            </TouchableOpacity>

            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

            <TouchableOpacity style={styles.settingRow} activeOpacity={0.7} onPress={() => setSubScreen('privacy')}>
              <View style={styles.settingRowLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <MaterialCommunityIcons
                    name="shield-check-outline"
                    size={20}
                    color={theme.colors.onSurfaceVariant}
                  />
                </View>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {t('mypage.privacy')}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={theme.colors.outline}
              />
            </TouchableOpacity>
          </Surface>
        </View>
      </ScrollView>

      <ReminderSheet
        visible={showReminder}
        value={reminder}
        onChange={onChangeReminder}
        onClose={() => setShowReminder(false)}
      />

      {/* Data Management Bottom Sheet */}
      <Modal
        visible={showDataMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDataMenu(false)}>
        <TouchableOpacity
          style={styles.dataMenuOverlay}
          activeOpacity={1}
          onPress={() => setShowDataMenu(false)}>
          <TouchableOpacity activeOpacity={1} style={[styles.dataMenuSheet, { backgroundColor: theme.colors.surface }]}>
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: '600', marginBottom: 16 }}>
              {t('mypage.dataManagement')}
            </Text>
            <TouchableOpacity
              style={[styles.dataMenuItem, { backgroundColor: theme.colors.primaryContainer }]}
              onPress={handleDataSync}
              activeOpacity={0.7}>
              <MaterialCommunityIcons name="cloud-sync-outline" size={22} color={theme.colors.primary} />
              <Text variant="bodyLarge" style={{ color: theme.colors.primary, fontWeight: '500', marginLeft: 12 }}>
                {t('mypage.dataSync')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.dataMenuItem, { backgroundColor: theme.colors.errorContainer }]}
              onPress={handleDataReset}
              activeOpacity={0.7}>
              <MaterialCommunityIcons name="delete-sweep-outline" size={22} color={theme.colors.error} />
              <Text variant="bodyLarge" style={{ color: theme.colors.error, fontWeight: '500', marginLeft: 12 }}>
                {t('mypage.dataReset')}
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dataMenuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dataMenuSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  dataMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    marginBottom: 10,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileCard: {
    marginHorizontal: 24,
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 24,
  },
  lastSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  settingsCard: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  settingItem: {
    padding: 16,
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  themeOption: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  settingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  subScreenTitle: {
    fontWeight: '700',
  },
  legalContent: {
    padding: 24,
    paddingBottom: 48,
  },
  legalDate: {
    marginBottom: 20,
  },
  legalHeading: {
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 8,
  },
  legalParagraph: {
    lineHeight: 22,
    marginBottom: 12,
  },
});

export default MyPageScreen;
