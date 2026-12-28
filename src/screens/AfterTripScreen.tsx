import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Plan } from '../types';
import ScreenHeader from '../components/ScreenHeader';
import TripMemo from '../components/TripMemo';
import TripPhotos from '../components/TripPhotos';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';
import { listPlanGears, toggleId } from '../utils/gearHierarchy';

type TripNotes = Pick<Plan, 'unusedGearIds' | 'missed'>;

interface AfterTripScreenProps {
  plan: Plan;
  onChange: (change: (plan: Plan) => Plan) => void;
  onSave: (notes: TripNotes) => void;
  /** 적지 않고 넘어간다. 첫 화면에서 다시 묻지 않는다. */
  onSkip: () => void;
  onEditMemo: () => void;
  onClose: () => void;
}

/** 빈칸이거나 이미 적은 이름은 더하지 않는다 */
const addName = (names: string[], name: string): string[] => {
  const trimmed = name.trim();
  return !trimmed || names.includes(trimmed) ? names : [...names, trimmed];
};
// 빈 배열은 DB 에 남지 않으니 아예 없는 것으로 둔다
const orNone = <T,>(list: T[]) => (list.length > 0 ? list : undefined);

/** 다녀와서 안 쓴 장비와 없어서 아쉬웠던 것을 적어 두는 화면 */
const AfterTripScreen: React.FC<AfterTripScreenProps> = ({ plan, onChange, onSave, onSkip, onEditMemo, onClose }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [unused, setUnused] = useState(() => new Set(plan.unusedGearIds));
  const [missed, setMissed] = useState(plan.missed || []);
  const [draft, setDraft] = useState('');
  const gears = listPlanGears(plan.items);

  const close = useUnsavedGuard({ unused: [...unused].sort(), missed, draft: draft.trim() }, onClose);

  const addDraft = () => {
    setMissed(addName(missed, draft));
    setDraft('');
  };
  const save = () =>
    onSave({
      unusedGearIds: orNone(gears.map(g => g.id).filter(id => unused.has(id))),
      missed: orNone(addName(missed, draft)),
    });

  const renderChip = (key: string, label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={key}
      style={[
        styles.chip,
        { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        selected && { backgroundColor: colors.onBackground, borderColor: colors.onBackground },
      ]}
      activeOpacity={0.7}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}>
      {selected && <Icon name="close" size={18} color={colors.background} />}
      <Text variant="bodyLarge" style={{ color: selected ? colors.background : colors.onSurface }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader title={plan.name} icon="close" onBack={close} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text variant="headlineSmall" style={[styles.bold, { color: colors.onSurface }]}>
          {t('after.unusedQuestion')}
        </Text>
        <Text variant="bodyLarge" style={[styles.note, { color: colors.onSurfaceVariant }]}>
          {t('after.unusedNote')}
        </Text>
        <View style={styles.chips}>
          {gears.map(({ id, name }) =>
            renderChip(id, name, unused.has(id), () => setUnused(toggleId(unused, id))),
          )}
        </View>

        <Text variant="titleLarge" style={[styles.bold, styles.missed, { color: colors.onSurface }]}>
          {t('after.missedQuestion')}
        </Text>
        {missed.length > 0 && (
          <View style={styles.chips}>
            {missed.map(name => renderChip(name, name, true, () => setMissed(missed.filter(n => n !== name))))}
          </View>
        )}
        <View style={[styles.field, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <TextInput
            style={[styles.input, { color: colors.onSurface }]}
            placeholder={t('after.missedPlaceholder')}
            placeholderTextColor={colors.onSurfaceVariant}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={addDraft}
            blurOnSubmit={false}
          />
          <IconButton
            icon="plus"
            iconColor={colors.primary}
            accessibilityLabel={t('common.add')}
            onPress={addDraft}
          />
        </View>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {t('after.missedNote')}
        </Text>

        <View style={styles.more}>
          <TripMemo memo={plan.description} onPress={onEditMemo} />
          <TripPhotos plan={plan} onChange={onChange} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={save}>
          {t('common.save')}
        </Button>
        {!plan.isReviewed && (
          <Button mode="text" textColor={colors.onSurfaceVariant} contentStyle={styles.skip} onPress={onSkip}>
            {t('after.skip')}
          </Button>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  bold: { fontWeight: '700' },
  note: { marginTop: 8, lineHeight: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 22,
  },
  missed: { marginTop: 32 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
    paddingLeft: 16,
    borderWidth: 1,
    borderRadius: 14,
  },
  input: { flex: 1, height: 52, padding: 0, fontSize: 16 },
  more: { marginTop: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
  skip: { height: 48 },
});

export default AfterTripScreen;
