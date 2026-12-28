import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import ScreenHeader from '../components/ScreenHeader';

export type LegalDocument = 'terms' | 'privacy';

interface LegalScreenProps {
  document: LegalDocument;
  onBack: () => void;
}

/** 이용약관과 개인정보처리방침 */
const LegalScreen: React.FC<LegalScreenProps> = ({ document, onBack }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const paragraphs = t(`legal.${document}Content`, { returnObjects: true }) as string[];
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={t(`mypage.${document}`)} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodySmall" style={{ color: colors.outline }}>
          {t(`legal.${document}EffectiveDate`)}
        </Text>
        {paragraphs.map((paragraph, i) =>
          paragraph.startsWith('## ') ? (
            <Text key={i} variant="titleMedium" style={[styles.heading, { color: colors.onSurface }]}>
              {paragraph.slice(3)}
            </Text>
          ) : (
            <Text key={i} variant="bodyMedium" style={[styles.paragraph, { color: colors.onSurfaceVariant }]}>
              {paragraph}
            </Text>
          ),
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: 12, paddingHorizontal: 20, paddingBottom: 48 },
  heading: { marginTop: 20, fontWeight: '700' },
  paragraph: { lineHeight: 22 },
});

export default LegalScreen;
