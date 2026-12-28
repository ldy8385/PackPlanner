import React, { useMemo, useState } from 'react';
import { FlatList, Keyboard, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Chip, IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, GearCategory, GearTemplate, PlanItem } from '../types';
import { gearCategories } from '../data/mockData';
import BottomSheet from '../components/BottomSheet';
import GearPickRow from '../components/GearPickRow';
import SearchBox from '../components/SearchBox';
import StackLayer from '../components/StackLayer';
import PackBagsScreen from './PackBagsScreen';
import {
  addMissingItems,
  countAllItems,
  createPlanItem,
  flattenPlanItems,
  formatGearWeight,
  formatWeight,
  getAllGearIdsFromPlanItems,
  getTemplateItems,
  getTemplateWeight,
  hydratePlanItemGears,
  isBag,
  removePlanItem,
} from '../utils/gearHierarchy';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

interface GearSelectScreenProps {
  gears: Gear[];
  selectedGearIds?: string[];
  selectedItems?: PlanItem[];
  onSave: (selectedGearIds: string[], items: PlanItem[]) => void;
  onCancel: () => void;
  templates?: GearTemplate[];
}

type Filter = 'all' | 'picked' | GearCategory;

// 처음 담겨 있는 장비. 계층이 있으면 그대로 복사하고, 없으면 ID 목록에서 만든다.
const getInitialItems = (
  gears: Gear[],
  selectedItems: PlanItem[] = [],
  selectedGearIds: string[] = [],
): PlanItem[] => {
  if (selectedItems.length > 0) {
    // DB에서 불러온 템플릿 아이템에는 gear 가 없을 수 있어 채워 넣는다
    const gearMap = new Map(gears.map(g => [g.id, g]));
    return hydratePlanItemGears(selectedItems, gearMap);
  }
  return addMissingItems([], selectedGearIds.map(gearId => ({ gearId })), gears);
};

// 뺐다가 다시 담으면 id 가 바뀌므로, 무엇을 어디에 담았는지만 비교한다
const toComparable = (items: PlanItem[]): unknown[] =>
  items.map(i => [i.gearId, i.quantity, toComparable(i.children || [])]);

const GearSelectScreen: React.FC<GearSelectScreenProps> = ({
  gears,
  selectedGearIds,
  selectedItems,
  onSave,
  onCancel,
  templates = [],
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [planItems, setPlanItems] = useState<PlanItem[]>(() =>
    getInitialItems(gears, selectedItems, selectedGearIds),
  );
  const close = useUnsavedGuard(toComparable(planItems), onCancel);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [packing, setPacking] = useState(false);

  const picked = useMemo(() => flattenPlanItems(planItems), [planItems]);
  const { total, weight } = countAllItems(planItems);
  const categories = useMemo(
    () => gearCategories.filter(c => gears.some(g => g.category === c)),
    [gears],
  );

  const search = query.trim().toLowerCase().replace(/^#/, '');
  const matches = (gear: Gear) =>
    !search || [gear.name, ...(gear.tags || [])].some(s => s.toLowerCase().includes(search));

  const remove = (itemId: string) => setPlanItems(prev => removePlanItem(prev, itemId));

  const loadTemplate = (template: GearTemplate) => {
    setPlanItems(prev => addMissingItems(prev, getTemplateItems(template), gears));
    setShowTemplates(false);
  };

  const save = () => onSave(getAllGearIdsFromPlanItems(planItems), planItems);
  const hasBag = picked.some(isBag);
  const next = () => {
    Keyboard.dismiss();
    setPacking(true);
  };

  const renderGear = ({ item: gear }: { item: Gear }) => {
    const mine = picked.filter(p => p.gearId === gear.id);
    const max = gear.quantity || 1;
    return (
      <GearPickRow
        name={gear.name}
        meta={[t(`gearCategory.${gear.category}`), formatGearWeight(gear)].filter(Boolean).join(' · ')}
        picked={mine.length > 0}
        tinted
        onPress={() =>
          setPlanItems(prev =>
            mine.length > 0
              ? mine.reduce((items, p) => removePlanItem(items, p.id), prev)
              : [...prev, createPlanItem(gear)],
          )
        }>
        {mine.length > 0 && max > 1 && (
          <View style={[styles.stepper, { backgroundColor: colors.primaryContainer }]}>
            <TouchableOpacity
              style={styles.step}
              accessibilityRole="button"
              accessibilityLabel={t('gearSelect.removeOne')}
              onPress={() => remove(mine[mine.length - 1].id)}>
              <Icon name="minus" size={18} color={colors.onPrimaryContainer} />
            </TouchableOpacity>
            <Text variant="labelLarge" style={{ color: colors.onPrimaryContainer }}>
              {`${mine.length}/${max}`}
            </Text>
            <TouchableOpacity
              style={styles.step}
              disabled={mine.length >= max}
              accessibilityRole="button"
              accessibilityLabel={t('gearSelect.addOne')}
              onPress={() => setPlanItems(prev => [...prev, createPlanItem(gear)])}>
              <Icon
                name="plus"
                size={18}
                color={mine.length < max ? colors.onPrimaryContainer : colors.outline}
              />
            </TouchableOpacity>
          </View>
        )}
      </GearPickRow>
    );
  };

  const renderChip = (value: Filter, label: string) => {
    const selected = filter === value;
    return (
      <Chip
        key={value}
        selected={selected}
        showSelectedCheck={false}
        style={[styles.chip, { backgroundColor: selected ? colors.primaryContainer : colors.surfaceVariant }]}
        textStyle={{ color: selected ? colors.onPrimaryContainer : colors.onSurfaceVariant }}
        onPress={() => setFilter(value)}>
        {label}
      </Chip>
    );
  };

  const empty = (
    <Text variant="bodyMedium" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
      {t(filter === 'picked' && !search ? 'gearSelect.nothingPicked' : 'gearSelect.noGearFound')}
    </Text>
  );
  const shown = gears.filter(
    g =>
      matches(g) &&
      (filter === 'all' || (filter === 'picked' ? picked.some(p => p.gearId === g.id) : g.category === filter)),
  );

  return (
    <>
      {/* 담다가 돌아와도 찾던 말과 보던 자리가 그대로 있게 숨겨만 둔다 */}
      <StackLayer hidden={packing}>
        <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <IconButton icon="arrow-left" iconColor={colors.onSurface} onPress={close} />
            <Text variant="titleLarge" style={[styles.title, { color: colors.onSurface }]}>
              {t('gearSelect.title')}
            </Text>
            {templates.length > 0 && (
              <Button mode="text" icon="file-document-outline" onPress={() => setShowTemplates(true)}>
                {t('gearSelect.template')}
              </Button>
            )}
          </View>

          <View style={styles.search}>
            <SearchBox placeholder={t('gearSelect.searchPlaceholder')} value={query} onChange={setQuery} />
          </View>

          <View style={[styles.chipBar, { borderBottomColor: colors.outlineVariant }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chips}>
              {renderChip('all', t('common.all'))}
              {renderChip('picked', t('gearSelect.pickedFilter', { count: total }))}
              {categories.map(c => renderChip(c, t(`gearCategory.${c}`)))}
            </ScrollView>
          </View>

          <FlatList
            // 고른 것만 볼 때와 전체를 볼 때 보던 자리가 섞이지 않게 한다
            key={filter === 'picked' ? 'picked' : 'all'}
            style={styles.list}
            data={shown}
            extraData={planItems}
            keyExtractor={gear => gear.id}
            renderItem={renderGear}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={empty}
          />

          <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
            <Text variant="titleSmall" style={[styles.summary, { color: colors.onSurface }]}>
              {t('gearSelect.pickedSummary', { count: total, weight: formatWeight(weight) })}
            </Text>
            <Button
              mode="contained"
              style={styles.button}
              contentStyle={styles.saveContent}
              onPress={hasBag ? next : save}>
              {t(hasBag ? 'gearSelect.next' : 'common.save')}
            </Button>
          </View>

          <BottomSheet
            visible={showTemplates}
            title={t('gearSelect.loadTemplate')}
            note={t('gearSelect.skipPicked')}
            onClose={() => setShowTemplates(false)}>
            {templates.map(template => (
              <TouchableOpacity
                key={template.id}
                style={[styles.template, { borderTopColor: colors.surfaceVariant }]}
                onPress={() => loadTemplate(template)}>
                <Text variant="bodyLarge" style={[styles.templateName, { color: colors.onSurface }]}>
                  {template.name}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {`${t('gearSelect.templateCount', { count: template.gearIds.length })} · ${formatWeight(
                    getTemplateWeight(template.gearIds, gears),
                  )}`}
                </Text>
              </TouchableOpacity>
            ))}
          </BottomSheet>
        </SafeAreaView>
      </StackLayer>
      {packing && (
        <StackLayer hidden={false} onBack={() => setPacking(false)}>
          <PackBagsScreen items={planItems} onChange={setPlanItems} onSave={save} onBack={() => setPacking(false)} />
        </StackLayer>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 4 },
  title: { flex: 1, fontWeight: '700' },
  search: { marginHorizontal: 16 },
  chipBar: { borderBottomWidth: 1 },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { borderRadius: 17 },
  list: { flex: 1 },
  empty: { textAlign: 'center', lineHeight: 24, paddingVertical: 56, paddingHorizontal: 32 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 12 },
  step: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 72,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  summary: { flex: 1, fontWeight: '600' },
  button: { borderRadius: 12 },
  saveContent: { height: 48, paddingHorizontal: 12 },
  template: { minHeight: 64, justifyContent: 'center', paddingHorizontal: 20, borderTopWidth: 1 },
  templateName: { fontWeight: '500' },
});

export default GearSelectScreen;
