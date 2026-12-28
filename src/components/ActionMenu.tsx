import React, { useState } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

export interface MenuAction {
  icon: string;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

const ROW = 52;
const BUTTON = 48;

/** 점 세 개 단추. 누르면 바로 아래에 할 수 있는 일이 펼쳐진다. */
const ActionMenu: React.FC<{ actions: MenuAction[]; label?: string }> = ({ actions, label }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [top, setTop] = useState<number | null>(null);
  const close = () => setTop(null);

  const open = (pressedAt: number) => {
    const below = pressedAt + BUTTON / 2;
    const height = actions.length * ROW + 16;
    // 화면 아래쪽에서 누르면 잘리지 않게 위로 펼친다
    const fits = below + height < Dimensions.get('window').height - BUTTON;
    setTop(fits ? below : Math.max(pressedAt - BUTTON / 2 - height, 0));
  };

  return (
    <>
      <IconButton
        icon="dots-vertical"
        iconColor={colors.onSurface}
        accessibilityLabel={label || t('common.more')}
        onPress={e => open(e?.nativeEvent?.pageY || BUTTON)}
      />
      <Modal visible={top !== null} transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={close}
        />
        <View style={[styles.menu, { top: top ?? 0, backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          {actions.map(({ icon, label: text, danger, onPress }) => (
            <TouchableOpacity
              key={text}
              style={styles.row}
              accessibilityRole="menuitem"
              onPress={() => {
                close();
                onPress();
              }}>
              <Icon name={icon} size={22} color={danger ? colors.error : colors.onSurface} />
              <Text variant="bodyLarge" style={{ color: danger ? colors.error : colors.onSurface }}>
                {text}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    right: 16,
    minWidth: 180,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 16,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, height: ROW, paddingLeft: 18, paddingRight: 24 },
});

export default ActionMenu;
