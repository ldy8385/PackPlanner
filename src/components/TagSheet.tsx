import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { toSearchText } from '../utils/search';
import BottomSheet from './BottomSheet';

interface TagSheetProps {
  visible: boolean;
  /** 고른 태그 */
  value: string[];
  /** 다른 장비에 쓰던 태그 */
  known: string[];
  onChange: (tags: string[]) => void;
  onClose: () => void;
}

/** 쓰던 태그를 고르거나 새로 적는 창. 적는 동안에는 비슷한 태그만 남긴다. */
const TagSheet: React.FC<TagSheetProps> = ({ visible, value, known, onChange, onClose }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const shown = [...new Set([...value, ...known])].filter(tag => toSearchText(tag).includes(toSearchText(draft)));

  const add = () => {
    const tag = draft.trim().replace(/^#+/, '');
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft('');
  };
  const toggle = (tag: string) => {
    onChange(value.includes(tag) ? value.filter(v => v !== tag) : [...value, tag]);
    setDraft('');
  };
  const close = () => {
    setDraft('');
    onClose();
  };

  return (
    <BottomSheet visible={visible} title={t('createGear.tags')} onClose={close}>
      <View style={styles.content}>
        <View style={[styles.box, { backgroundColor: colors.surfaceVariant }]}>
          <TextInput
            style={[styles.input, { color: colors.onSurface }]}
            placeholder={t('createGear.newTag')}
            placeholderTextColor={colors.onSurfaceVariant}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
            submitBehavior="submit"
            autoCapitalize="none"
          />
          <Button mode="text" disabled={!draft.trim()} onPress={add}>
            {t('common.add')}
          </Button>
        </View>
        <View style={styles.tags}>
          {shown.map(tag => {
            const isSelected = value.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.tag,
                  isSelected
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { borderColor: colors.outlineVariant },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => toggle(tag)}>
                <Text variant="bodyLarge" style={{ color: isSelected ? colors.onPrimary : colors.onSurface }}>
                  {`#${tag}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 12 },
  box: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4, borderRadius: 12 },
  input: { flex: 1, height: 52, padding: 0, fontSize: 16 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 16 },
  tag: { justifyContent: 'center', height: 44, paddingHorizontal: 16, borderWidth: 1, borderRadius: 22 },
});

export default TagSheet;
