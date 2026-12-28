import React, { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Surface, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

interface BottomSheetProps {
  visible: boolean;
  title: string;
  note?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/** 내용만큼만 올라오는 아래쪽 창. 바깥을 누르거나 뒤로 가기를 하면 닫힌다. */
const BottomSheet: React.FC<BottomSheetProps> = ({ visible, title, note, onClose, footer, children }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />
        <Surface style={[styles.sheet, { backgroundColor: colors.surface }]} elevation={5}>
          <View style={styles.header}>
            <View style={styles.titles}>
              <Text variant="titleMedium" style={[styles.title, { color: colors.onSurface }]}>
                {title}
              </Text>
              {!!note && (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {note}
                </Text>
              )}
            </View>
            <IconButton
              icon="close"
              iconColor={colors.onSurfaceVariant}
              accessibilityLabel={t('common.close')}
              onPress={onClose}
            />
          </View>
          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </Surface>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { maxHeight: '85%', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 4, paddingVertical: 8 },
  titles: { flex: 1 },
  title: { fontWeight: '700' },
  body: { flexGrow: 0 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});

export default BottomSheet;
