import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

interface ScreenHeaderProps {
  title: string;
  onBack: () => void;
  /** 새로 만드는 화면은 뒤로 화살표 대신 닫기 표시를 쓴다 */
  icon?: 'arrow-left' | 'close';
  /** 제목 바로 옆에 두는 단추 */
  beside?: ReactNode;
  /** 오른쪽에 두는 단추 */
  children?: ReactNode;
}

const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, onBack, icon = 'arrow-left', beside, children }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <IconButton
        icon={icon}
        iconColor={colors.onSurface}
        accessibilityLabel={t(icon === 'close' ? 'common.close' : 'common.back')}
        onPress={onBack}
      />
      <View style={styles.titleArea}>
        <Text variant="titleLarge" numberOfLines={1} style={[styles.title, { color: colors.onSurface }]}>
          {title}
        </Text>
        {beside}
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', height: 60, paddingHorizontal: 6 },
  titleArea: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  title: { flexShrink: 1, fontWeight: '700' },
});

export default ScreenHeader;
