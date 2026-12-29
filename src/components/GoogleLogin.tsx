import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';

/** Google 로그인 단추와 약관 안내 */
const GoogleLogin: React.FC = () => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { signInWithGoogle } = useAuth();
  const { showAlert } = useDialog();

  const handleGoogleLogin = async () => {
    try {
      setIsSigningIn(true);
      await signInWithGoogle();
    } catch (error: any) {
      console.error('GoogleSignIn error:', error?.code, error?.message);
      if (error?.code !== 'SIGN_IN_CANCELLED') {
        showAlert({
          title: t('common.error'),
          message: `${t('login.errorGoogle')}\n(${error?.code || 'UNKNOWN'})`,
          icon: 'error',
          confirmText: t('common.confirm'),
        });
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <>
      <Button
        mode="outlined"
        icon="google"
        onPress={handleGoogleLogin}
        loading={isSigningIn}
        disabled={isSigningIn}
        style={[styles.button, { borderColor: colors.outline }]}
        contentStyle={styles.buttonContent}
        textColor={colors.onSurface}>
        {t('login.continueGoogle')}
      </Button>
      <Text variant="bodySmall" style={[styles.footer, { color: colors.outline }]}>
        {t('login.footer')}
      </Text>
    </>
  );
};

const styles = StyleSheet.create({
  button: { borderRadius: 12 },
  buttonContent: { height: 56 },
  footer: { textAlign: 'center', marginTop: 16 },
});

export default GoogleLogin;
