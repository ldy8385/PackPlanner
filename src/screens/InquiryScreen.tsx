import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import ScreenHeader from '../components/ScreenHeader';
import { useDialog } from '../contexts/DialogContext';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';
import { Inquiry } from '../types';
import { INQUIRY_TYPES, getDeviceInfo, isEmail } from '../utils/inquiry';

interface InquiryScreenProps {
  /** 제품 찾기에서 열면 장비 추가 요청으로 시작하고, 찾던 말을 채워 둔다 */
  product?: string;
  /** 서버가 받으면 true, 인터넷이 끊겨 나중에 보내면 false. 거절되면 던진다 */
  onSend: (inquiry: Inquiry) => Promise<boolean>;
  onClose: () => void;
}

/** 오류, 개선점, 없는 장비를 적어 보내는 화면 */
const InquiryScreen: React.FC<InquiryScreenProps> = ({ product: searched, onSend, onClose }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { showAlert } = useDialog();
  const [type, setType] = useState<Inquiry['type']>(searched === undefined ? 'bug' : 'gear');
  const [product, setProduct] = useState(searched ?? '');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const close = useUnsavedGuard([product, message, email], onClose);

  const isGear = type === 'gear';
  const canSend = (isGear ? product : message).trim().length > 0;

  const notify = (text: string, icon: 'success' | 'info' | 'warning' | 'error') =>
    showAlert({ title: t('inquiry.title'), message: text, icon, confirmText: t('common.confirm') });

  const send = async () => {
    const replyTo = email.trim();
    if (replyTo && !isEmail(replyTo)) {
      notify(t('inquiry.badEmail'), 'warning');
      return;
    }
    setIsSending(true);
    try {
      const sent = await onSend({
        type,
        ...(isGear && { product: product.trim() }),
        ...(message.trim() && { message: message.trim() }),
        ...(replyTo && { email: replyTo }),
        ...getDeviceInfo(),
        language: i18n.language,
        createdAt: new Date().toISOString(),
      });
      onClose();
      notify(t(sent ? 'inquiry.sent' : 'inquiry.queued'), sent ? 'success' : 'info');
    } catch {
      setIsSending(false);
      notify(t('inquiry.failed'), 'error');
    }
  };

  const renderField = (label: string, input: TextInputProps) => (
    <View style={styles.field}>
      <Text variant="titleSmall" style={{ color: colors.onSurface }}>
        {label}
      </Text>
      <TextInput
        {...input}
        style={[
          styles.input,
          input.multiline && styles.long,
          {
            color: colors.onSurface,
            backgroundColor: colors.surface,
            borderColor: focused === label ? colors.primary : colors.outlineVariant,
          },
        ]}
        placeholderTextColor={colors.outline}
        accessibilityLabel={label}
        onFocus={() => setFocused(label)}
        onBlur={() => setFocused(null)}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader icon="close" title={t('inquiry.title')} onBack={close} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none">
        <View style={styles.types} accessibilityRole="radiogroup">
          {INQUIRY_TYPES.map(option => {
            const isSelected = option === type;
            return (
              <TouchableOpacity
                key={option}
                style={[
                  styles.type,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.outlineVariant,
                  },
                ]}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setType(option)}>
                <Text variant="labelLarge" style={{ color: isSelected ? colors.onPrimary : colors.onSurface }}>
                  {t(`inquiry.${option}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isGear &&
          renderField(t('inquiry.product'), {
            value: product,
            onChangeText: setProduct,
            placeholder: t('inquiry.productPlaceholder'),
            maxLength: 200,
          })}
        {renderField(t('inquiry.message'), {
          value: message,
          onChangeText: setMessage,
          placeholder: t(`inquiry.${type}Placeholder`),
          multiline: true,
          maxLength: 2000,
        })}
        {renderField(t('inquiry.email'), {
          value: email,
          onChangeText: setEmail,
          placeholder: t('inquiry.emailPlaceholder'),
          keyboardType: 'email-address',
          autoCapitalize: 'none',
          autoCorrect: false,
          maxLength: 200,
        })}
        <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
          {t('inquiry.deviceNote')}
        </Text>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          loading={isSending}
          disabled={!canSend || isSending}
          onPress={send}>
          {t('inquiry.send')}
        </Button>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  // 두 칸씩 두 줄
  type: { flexGrow: 1, flexBasis: '45%', alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 14, borderWidth: 1 },
  field: { gap: 8, marginTop: 24 },
  input: { minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, fontSize: 16 },
  long: { minHeight: 140, textAlignVertical: 'top' },
  note: { marginTop: 16, lineHeight: 18 },
  footer: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1 },
  button: { borderRadius: 14 },
  buttonContent: { height: 52 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
});

export default InquiryScreen;
