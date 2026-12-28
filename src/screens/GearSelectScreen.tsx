import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Button, Chip, IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, GearCategory, GearTemplate, PlanItem } from '../types';
import { gearCategories } from '../data/mockData';
import BottomSheet from '../components/BottomSheet';
import GearPickRow from '../components/GearPickRow';
import {
  addMissingItems,
  countAllItems,
  createPlanItem,
  findPlanItemById,
  flattenPlanItems,
  formatWeight,
  getAllGearIdsFromPlanItems,
  getTemplateWeight,
  hydratePlanItemGears,
  listPlanItems,
  movePlanItem,
  removePlanItem,
  toggleId,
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

type Filter = 'all' | 'packed' | GearCategory;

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
  const [folded, setFolded] = useState<Set<string>>(new Set());
  // 고르는 동안 줄이 움직이지 않도록, 열 때의 순서를 기억해 둔다
  const [filling, setFilling] = useState<{ id: string; order: string[] } | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const packed = useMemo(() => flattenPlanItems(planItems), [planItems]);
  const { total, weight } = countAllItems(planItems);
  const categories = useMemo(
    () => gearCategories.filter(c => gears.some(g => g.category === c)),
    [gears],
  );

  const search = query.trim().toLowerCase().replace(/^#/, '');
  const matches = (gear: Gear) =>
    !search || [gear.name, ...(gear.tags || [])].some(s => s.toLowerCase().includes(search));

  const describe = (gear: Gear, container?: PlanItem) =>
    [
      t(`gearCategory.${gear.category}`),
      formatWeight(gear.weight),
      container && t('gearSelect.inside', { name: container.gear.name }),
    ]
      .filter(Boolean)
      .join(' · ');
  const containerOf = (itemId: string) => packed.find(p => p.children?.some(c => c.id === itemId));

  const remove = (itemId: string) => setPlanItems(prev => removePlanItem(prev, itemId));

  const loadTemplate = (template: GearTemplate) => {
    const wanted = template.items?.length
      ? template.items
      : template.gearIds.map(gearId => ({ gearId }));
    setPlanItems(prev => addMissingItems(prev, wanted, gears));
    setShowTemplates(false);
  };

  const openFilling = (id: string) => {
    // 자기 자신과 자기를 담고 있는 가방은 넣을 수 없다
    const order = packed.filter(p => !flattenPlanItems([p]).some(i => i.id === id)).map(p => p.id);
    setFilling({ id, order });
  };

  const renderGear = ({ item: gear }: { item: Gear }) => {
    const mine = packed.filter(p => p.gearId === gear.id);
    const max = gear.quantity || 1;
    const container = mine.map(p => containerOf(p.id)).find(Boolean);
    return (
      <GearPickRow
        name={gear.name}
        meta={describe(gear, container)}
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

  const renderPacked = ({ item: { item, depth } }: { item: { item: PlanItem; depth: number } }) => {
    const inside = item.children?.length || 0;
    const isFolded = folded.has(item.id);
    return (
      <GearPickRow
        name={item.gear.name}
        meta={
          inside > 0
            ? `${formatWeight(item.gear.weight)} · ${t('gearSelect.contents', { count: inside })}`
            : describe(item.gear)
        }
        picked
        depth={depth}
        onPress={() => remove(item.id)}>
        {item.gear.container && (
          <Button
            mode="outlined"
            compact
            style={[styles.fill, { borderColor: colors.outlineVariant }]}
            labelStyle={styles.fillLabel}
            onPress={() => openFilling(item.id)}>
            {t('gearSelect.fill')}
          </Button>
        )}
        {inside > 0 && !search && (
          <TouchableOpacity
            style={styles.fold}
            accessibilityRole="button"
            accessibilityLabel={t(isFolded ? 'common.expand' : 'common.collapse')}
            onPress={() => setFolded(prev => toggleId(prev, item.id))}>
            <Icon name={isFolded ? 'chevron-down' : 'chevron-up'} size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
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
      {t(filter === 'packed' && !search ? 'gearSelect.nothingPacked' : 'gearSelect.noGearFound')}
    </Text>
  );
  const fillingItem = filling && findPlanItemById(planItems, filling.id);

  return (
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

      <View style={[styles.search, { backgroundColor: colors.surfaceVariant }]}>
        <Icon name="magnify" size={22} color={colors.onSurfaceVariant} />
        <TextInput
          style={[styles.searchInput, { color: colors.onSurface }]}
          placeholder={t('gearSelect.searchPlaceholder')}
          placeholderTextColor={colors.onSurfaceVariant}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {query.length > 0 && (
          <TouchableOpacity
            style={styles.step}
            accessibilityRole="button"
            accessibilityLabel={t('gearSelect.clearSearch')}
            onPress={() => setQuery('')}>
            <Icon name="close" size={20} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.chipBar, { borderBottomColor: colors.outlineVariant }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}>
          {renderChip('all', t('common.all'))}
          {renderChip('packed', t('gearSelect.packedFilter', { count: total }))}
          {categories.map(c => renderChip(c, t(`gearCategory.${c}`)))}
        </ScrollView>
      </View>

      {filter === 'packed' ? (
        <FlatList
          key="packed"
          style={styles.list}
          data={
            search
              ? packed.filter(p => matches(p.gear)).map(item => ({ item, depth: 0 }))
              : listPlanItems(planItems, folded)
          }
          keyExtractor={row => row.item.id}
          renderItem={renderPacked}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={empty}
        />
      ) : (
        <FlatList
          key="all"
          style={styles.list}
          data={gears.filter(g => matches(g) && (filter === 'all' || g.category === filter))}
          extraData={planItems}
          keyExtractor={gear => gear.id}
          renderItem={renderGear}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={empty}
        />
      )}

      <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
        <Text variant="titleSmall" style={[styles.summary, { color: colors.onSurface }]}>
          {t('gearSelect.packedSummary', { count: total, weight: formatWeight(weight) })}
        </Text>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.saveContent}
          onPress={() => onSave(getAllGearIdsFromPlanItems(planItems), planItems)}>
          {t('common.save')}
        </Button>
      </View>

      <BottomSheet
        visible={!!fillingItem}
        title={t('gearSelect.fillTitle', { name: fillingItem?.gear.name })}
        onClose={() => setFilling(null)}
        footer={
          <Button
            mode="contained"
            style={styles.button}
            contentStyle={styles.doneContent}
            onPress={() => setFilling(null)}>
            {t('gearSelect.done')}
          </Button>
        }>
        {filling?.order.map(id => {
          const item = findPlanItemById(planItems, id);
          if (!item) {
            return null;
          }
          const container = containerOf(id);
          const inHere = container?.id === filling.id;
          return (
            <GearPickRow
              key={id}
              name={item.gear.name}
              meta={describe(item.gear, inHere ? undefined : container)}
              picked={inHere}
              onPress={() => setPlanItems(prev => movePlanItem(prev, id, inHere ? null : filling.id))}
            />
          );
        })}
      </BottomSheet>

      <BottomSheet
        visible={showTemplates}
        title={t('gearSelect.loadTemplate')}
        note={t('gearSelect.skipPacked')}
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
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 4 },
  title: { flex: 1, fontWeight: '700' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: 12,
  },
  searchInput: { flex: 1, height: 48, marginLeft: 8, padding: 0, fontSize: 16 },
  chipBar: { borderBottomWidth: 1 },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { borderRadius: 17 },
  list: { flex: 1 },
  empty: { textAlign: 'center', lineHeight: 24, paddingVertical: 56, paddingHorizontal: 32 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 12 },
  step: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  fill: { borderRadius: 12 },
  fillLabel: { marginHorizontal: 12 },
  fold: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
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
  doneContent: { height: 52 },
  template: { minHeight: 64, justifyContent: 'center', paddingHorizontal: 20, borderTopWidth: 1 },
  templateName: { fontWeight: '500' },
});

export default GearSelectScreen;
