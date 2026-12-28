import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Chip, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, GearTemplate, Location, Plan, PlanType } from '../types';
import { planTypes } from '../data/mockData';
import DateRangeModal from '../components/DateRangeModal';
import LocationSelectDrawer from '../components/LocationSelectDrawer';
import PackingSourceRow from '../components/PackingSourceRow';
import ScreenHeader from '../components/ScreenHeader';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';
import { formatDateRange } from '../utils/date';
import { countAllItems, formatWeight } from '../utils/gearHierarchy';
import { getMissedItems, getPackingSources, PackingSource, toPastSource, withoutUnused } from '../utils/packingSources';
import { getSubAddress } from '../utils/place';
import { splitTrips, suggestTripName } from '../utils/trips';

interface TripFormScreenProps {
  /** 고칠 캠핑. 없으면 새로 만든다 */
  editing?: Plan;
  /** 이대로 다시 갈 지난 캠핑 */
  repeating?: Plan;
  plans: Plan[];
  templates: GearTemplate[];
  gears: Gear[];
  /** 지난 캠핑과 템플릿을 모두 펼쳐 놓고 하나를 고르게 한다 */
  onBrowse: (onPick: (source: PackingSource) => void) => void;
  /** newGears 는 아쉬웠던 것을 담느라 새로 만든 장비 */
  onSave: (plan: Plan, newGears: Gear[]) => void;
  onCancel: () => void;
}

/** 캠핑을 새로 만들거나 고치는 화면. 새로 만들 때는 짐 목록을 무엇으로 시작할지도 고른다. */
const TripFormScreen: React.FC<TripFormScreenProps> = ({
  editing,
  repeating,
  plans,
  templates,
  gears,
  onBrowse,
  onSave,
  onCancel,
}) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  // 새로 만들 때는 최근에 다녀온 캠핑과 같은 방식을 먼저 골라 둔다
  const { past, next } = splitTrips(plans);
  const before = editing || repeating || past[0] || next;

  const [name, setName] = useState(editing?.name || '');
  const [isNaming, setIsNaming] = useState(!!editing);
  const [destination, setDestination] = useState(editing?.destination || '');
  const [location, setLocation] = useState<Location | null>(editing?.location || null);
  const [start, setStart] = useState<Date | null>(editing?.startDate || null);
  const [end, setEnd] = useState<Date | null>(editing?.endDate || null);
  const [type, setType] = useState<PlanType>(before?.type || PlanType.AUTO_CAMPING);
  const [memo, setMemo] = useState(editing?.description || '');
  const [chosen, setChosen] = useState<PackingSource | 'empty' | null>(() =>
    repeating ? toPastSource(repeating, gears) : null,
  );
  // 지난번 기록이 있으면 안 쓴 장비는 빼고 아쉬웠던 것은 넣고 시작한다
  const [skipUnused, setSkipUnused] = useState(true);
  const [addMissed, setAddMissed] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showPlaces, setShowPlaces] = useState(false);

  const close = useUnsavedGuard(
    { name, destination, location, start, end, type, memo, chosen: chosen === 'empty' ? chosen : chosen?.id },
    onCancel,
  );

  const sources = useMemo(() => getPackingSources(plans, templates, gears), [plans, templates, gears]);
  const choose = (kind: PackingSource['kind'], recommended?: PackingSource) =>
    chosen && chosen !== 'empty' && chosen.kind === kind ? chosen : recommended;
  const options = [
    choose('past', sources.past.find(s => s.type === type) || sources.past[0]),
    choose('template', sources.templates[0]),
  ].filter((s): s is PackingSource => !!s);
  const selected = chosen || options[0] || 'empty';
  const source = selected === 'empty' ? undefined : selected;
  const items = source ? (skipUnused ? withoutUnused(source) : source.items) : [];
  const count = countAllItems(items).total + (source && addMissed ? source.missed.length : 0);

  const autoName = suggestTripName(location, t(`planType.${type}`));
  const address = getSubAddress(location || undefined);

  const save = () => {
    // 날짜 없이는 저장할 수 없으니 바로 달력을 연다
    if (!start) {
      setShowCalendar(true);
      return;
    }
    const missed = !editing && source && addMissed ? getMissedItems(source, gears) : { items: [], newGears: [] };
    const isMoved = !!editing && (+editing.startDate !== +start || +editing.endDate !== +(end || start));
    onSave({
      // 이 화면에서 다루지 않는 값(사진 등)을 잃지 않도록 원본 위에 덮어쓴다
      ...editing,
      id: editing?.id || Date.now().toString(),
      name: name.trim() || autoName,
      destination: location?.name || destination,
      location: location || undefined,
      startDate: start,
      endDate: end || start,
      type,
      description: memo,
      createdAt: editing?.createdAt || new Date(),
      items: editing?.items || [...items, ...missed.items],
      isCompleted: editing?.isCompleted || false,
      // 날짜를 바꾸면 끝냈던 철수도 없던 일로 한다
      isPackedUp: isMoved ? undefined : editing?.isPackedUp,
    }, missed.newGears);
  };

  const field = [styles.field, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }];
  const nameInput = (
    <TextInput
      mode="outlined"
      placeholder={t('tripForm.namePlaceholder')}
      placeholderTextColor={colors.outline}
      value={name}
      onChangeText={setName}
      autoFocus={!editing}
      style={{ backgroundColor: colors.surface }}
      outlineColor={colors.outlineVariant}
      outlineStyle={styles.outline}
    />
  );

  const renderOption = (label: string, checked: boolean, onChange: (checked: boolean) => void) => (
    <TouchableOpacity
      style={[styles.option, { backgroundColor: colors.surface }]}
      activeOpacity={0.7}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}>
      <Icon
        name={checked ? 'checkbox-marked-outline' : 'checkbox-blank-outline'}
        size={24}
        color={checked ? colors.primary : colors.outline}
      />
      <Text variant="bodyLarge" style={[styles.optionText, { color: colors.onSurface }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={t(editing ? 'tripForm.editTitle' : 'tripForm.newTitle')}
        icon={editing ? 'arrow-left' : 'close'}
        onBack={close}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {editing && <View style={styles.gap}>{nameInput}</View>}

        <TouchableOpacity style={field} accessibilityRole="button" onPress={() => setShowCalendar(true)}>
          <Icon name="calendar-month-outline" size={24} color={colors.primary} />
          <Text variant="bodyLarge" style={[styles.fieldText, { color: start ? colors.onSurface : colors.onSurfaceVariant }]}>
            {start ? formatDateRange(start, end || start, i18n.language, true) : t('tripForm.pickDates')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={field} accessibilityRole="button" onPress={() => setShowPlaces(true)}>
          <Icon name="map-marker-outline" size={24} color={colors.primary} />
          <View style={styles.fieldText}>
            <Text variant="bodyLarge" style={{ color: destination ? colors.onSurface : colors.onSurfaceVariant }}>
              {destination || t('tripForm.pickPlace')}
            </Text>
            {!!address && (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {address}
              </Text>
            )}
          </View>
          {!!destination && (
            <IconButton
              icon="close-circle"
              size={20}
              iconColor={colors.outline}
              style={styles.clear}
              accessibilityLabel={t('tripForm.removePlace')}
              onPress={() => {
                setLocation(null);
                setDestination('');
              }}
            />
          )}
        </TouchableOpacity>

        <View style={styles.types}>
          {planTypes.map(planType => {
            const isSelected = planType === type;
            return (
              <Chip
                key={planType}
                selected={isSelected}
                showSelectedCheck={false}
                style={[
                  styles.type,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.outlineVariant,
                  },
                ]}
                textStyle={{ color: isSelected ? colors.onPrimary : colors.onSurfaceVariant }}
                onPress={() => setType(planType)}>
                {t(`planType.${planType}`)}
              </Chip>
            );
          })}
        </View>

        {editing ? (
          <TextInput
            mode="outlined"
            label={t('plan.memo')}
            placeholder={t('tripForm.memoPlaceholder')}
            placeholderTextColor={colors.outline}
            value={memo}
            onChangeText={setMemo}
            multiline
            style={[styles.memo, { backgroundColor: colors.surface }]}
            outlineColor={colors.outlineVariant}
            outlineStyle={styles.outline}
          />
        ) : (
          <>
            {isNaming ? (
              nameInput
            ) : (
              <View style={styles.autoName}>
                <Text variant="bodyMedium" style={[styles.autoNameText, { color: colors.onSurfaceVariant }]}>
                  {t('tripForm.autoName', { name: autoName })}
                </Text>
                <Button mode="text" compact style={styles.rename} onPress={() => setIsNaming(true)}>
                  {t('tripForm.rename')}
                </Button>
              </View>
            )}

            <Text variant="titleMedium" style={[styles.question, { color: colors.onSurface }]}>
              {t('tripForm.startWith')}
            </Text>
            {options.map(option => {
              const { total, weight } = countAllItems(option.items);
              const isSelected = selected === option;
              return (
                <PackingSourceRow
                  key={option.kind}
                  icon={option.kind === 'past' ? 'history' : 'bookmark-outline'}
                  title={option.name}
                  note={t(option.kind === 'past' ? 'tripForm.fromPast' : 'tripForm.fromTemplate', {
                    count: total,
                    weight: formatWeight(weight),
                  })}
                  selected={isSelected}
                  onPress={() => setChosen(option)}>
                  {isSelected &&
                    option.unusedItemIds.length > 0 &&
                    renderOption(
                      t('tripForm.skipUnused', { count: option.unusedItemIds.length }),
                      skipUnused,
                      setSkipUnused,
                    )}
                  {isSelected &&
                    option.missed.length > 0 &&
                    renderOption(t('tripForm.addMissed', { names: option.missed.join(', ') }), addMissed, setAddMissed)}
                </PackingSourceRow>
              );
            })}
            <PackingSourceRow
              icon="plus-box-outline"
              title={t('tripForm.empty')}
              note={t('tripForm.emptyNote')}
              selected={selected === 'empty'}
              onPress={() => setChosen('empty')}
            />
            <Button mode="text" compact style={styles.browse} onPress={() => onBrowse(setChosen)}>
              {t('tripForm.browse')}
            </Button>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={save}>
          {editing
            ? t('common.save')
            : count > 0
            ? t('tripForm.create', { count })
            : t('tripForm.createEmpty')}
        </Button>
      </View>

      <DateRangeModal
        visible={showCalendar}
        start={start}
        end={end}
        onChange={(from, to) => {
          setStart(from);
          setEnd(to);
        }}
        onClose={() => setShowCalendar(false)}
      />
      <LocationSelectDrawer
        visible={showPlaces}
        onClose={() => setShowPlaces(false)}
        onSelect={place => {
          setLocation(place);
          setDestination(place.name);
          setShowPlaces(false);
        }}
        initialQuery={destination}
        initialLocation={location}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  gap: { marginBottom: 12 },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 12 },
  fieldText: { flex: 1, marginLeft: 14 },
  clear: { margin: -8 },
  outline: { borderRadius: 14 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  type: { borderRadius: 22, borderWidth: 1 },
  memo: { minHeight: 120 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginHorizontal: 12, marginBottom: 12 },
  optionText: { flex: 1, marginLeft: 12 },
  autoName: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  autoNameText: { flex: 1 },
  question: { fontWeight: '700', marginTop: 16, marginBottom: 12 },
  // 글자 단추의 안쪽 여백만큼 당겨 옆 줄과 끝을 맞춘다
  rename: { marginRight: -8 },
  browse: { alignSelf: 'flex-start', marginLeft: -8 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
});

export default TripFormScreen;
