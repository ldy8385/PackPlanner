import React from 'react';
import { StyleProp, StyleSheet, TextInput, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

interface SearchBoxProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  style?: StyleProp<ViewStyle>;
}

const SearchBox: React.FC<SearchBoxProps> = ({ placeholder, value, onChange, onFocus, style }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.box, { backgroundColor: colors.surfaceVariant }, style]}>
      <Icon name="magnify" size={22} color={colors.onSurfaceVariant} />
      <TextInput
        style={[styles.input, { color: colors.onSurface }]}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity
          style={styles.clear}
          accessibilityRole="button"
          accessibilityLabel={t('common.clearSearch')}
          onPress={() => onChange('')}>
          <Icon name="close-circle-outline" size={20} color={colors.onSurfaceVariant} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4, borderRadius: 12 },
  input: { flex: 1, height: 48, marginLeft: 8, padding: 0, fontSize: 16 },
  clear: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
});

export default SearchBox;
