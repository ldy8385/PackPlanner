import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Surface, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import GoogleLogin from '../components/GoogleLogin';

const LoginScreen: React.FC = () => {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* 상단 여백 */}
      <View style={styles.topSpacer} />

      {/* 로고 영역 - 화면 중앙 */}
      <Surface style={[styles.logoContainer, { backgroundColor: 'transparent' }]} elevation={0}>
        <View style={[styles.iconContainer, { backgroundColor: theme.colors.primaryContainer }]}>
          <Icon name="bag-personal" size={56} color={theme.colors.primary} />
        </View>
        <Text variant="headlineLarge" style={[styles.appName, { color: theme.colors.onSurface }]}>
          PackPlanner
        </Text>
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          {t('login.tagline')}
        </Text>
      </Surface>

      {/* 하단 영역 - 버튼 + 약관 */}
      <View style={styles.bottomSection}>
        <GoogleLogin />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  topSpacer: {
    flex: 1,
  },
  logoContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  appName: {
    fontWeight: '700',
    marginBottom: 8,
  },
  bottomSection: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 32,
  },
});

export default LoginScreen;
