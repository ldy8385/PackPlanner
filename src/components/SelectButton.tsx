import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import BottomSheet from './BottomSheet';

interface Option<T> {
  value: T;
  label: string;
  note?: string;
}

interface SelectButtonProps<T> {
  title: string;
  icon: string;
  /** 지금 고른 것의 이름 */
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

/** 지금 고른 것을 보여 주는 글자 단추. 누르면 고를 것이 아래에서 올라온다. */
const SelectButton = <T extends string>({ title, icon, label, value, options, onChange }: SelectButtonProps<T>) => {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <>
      <TouchableOpacity
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${label}`}
        onPress={() => setVisible(true)}>
        <Text variant="titleSmall" style={{ color: colors.onSurface }}>
          {label}
        </Text>
        <Icon name={icon} size={20} color={colors.onSurfaceVariant} />
      </TouchableOpacity>
      <BottomSheet visible={visible} title={title} onClose={() => setVisible(false)}>
        {options.map(option => {
          const selected = option.value === value;
          return (
            <TouchableOpacity
              key={option.value}
              style={styles.option}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => {
                setVisible(false);
                onChange(option.value);
              }}>
              <Text
                variant="bodyLarge"
                style={[styles.optionLabel, { color: selected ? colors.primary : colors.onSurface }]}>
                {option.label}
              </Text>
              {!!option.note && <Text style={{ color: colors.onSurfaceVariant }}>{option.note}</Text>}
              <View style={styles.check}>{selected && <Icon name="check" size={22} color={colors.primary} />}</View>
            </TouchableOpacity>
          );
        })}
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingLeft: 20, paddingRight: 16 },
  optionLabel: { flex: 1 },
  check: { width: 34, alignItems: 'flex-end' },
});

export default SelectButton;
