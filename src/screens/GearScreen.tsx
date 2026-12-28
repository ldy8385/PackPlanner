import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear, GearCategory, Plan } from '../types';
import SearchBox from '../components/SearchBox';
import SelectButton from '../components/SelectButton';
import { gearCategories, getManufacturerName } from '../data/mockData';
import { formatGearWeight, formatWeight, getCategoryIcon, getTotalGearWeight } from '../utils/gearHierarchy';
import { GearSort, IDLE_TRIPS, getIdleGears, searchGears, sortGears } from '../utils/gearList';

const SORTS: GearSort[] = ['heavy', 'name', 'recent'];

type GearFilter = 'all' | 'idle' | GearCategory;

interface GearScreenProps {
  gears: Gear[];
  plans: Plan[];
  onEditGear: (gear: Gear) => void;
}

const GearScreen: React.FC<GearScreenProps> = ({ gears, plans, onEditGear }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<GearFilter>('all');
  const [sort, setSort] = useState<GearSort>('heavy');

  const idle = useMemo(() => getIdleGears(gears, plans), [gears, plans]);
  const shown = useMemo(() => {
    const filtered =
      filter === 'all' ? gears : filter === 'idle' ? idle : gears.filter(g => g.category === filter);
    return sortGears(searchGears(filtered, query), sort);
  }, [gears, idle, filter, query, sort]);

  const nameOf = (value: GearFilter) =>
    value === 'all' || value === 'idle' ? t(`gear.${value}`) : t(`gearCategory.${value}`);
  const filterOptions = [
    { value: 'all' as GearFilter, count: gears.length },
    ...gearCategories.map(value => ({
      value: value as GearFilter,
      count: gears.filter(g => g.category === value).length,
    })),
  ]
    .filter(({ value, count }) => value === 'all' || count > 0)
    .map(({ value, count }) => ({ value, label: nameOf(value), note: t('gear.count', { count }) }));

  const describe = ({ manufacturer, category, quantity, tags }: Gear) =>
    [
      manufacturer && getManufacturerName(manufacturer, i18n.language),
      t(`gearCategory.${category}`),
      quantity && quantity > 1 && t('gear.quantity', { count: quantity }),
      ...(tags || []).map(tag => `#${tag}`),
    ]
      .filter(Boolean)
      .join(', ');

  const renderNotice = () => (
    <TouchableOpacity
      style={[styles.notice, { backgroundColor: colors.tertiaryContainer }]}
      activeOpacity={0.7}
      accessibilityRole="button"
      onPress={() => setFilter('idle')}>
      <Icon name="archive-outline" size={24} color={colors.onTertiaryContainer} />
      <Text variant="bodyMedium" style={[styles.noticeText, { color: colors.onTertiaryContainer }]}>
        {t('gear.idleNotice', { trips: IDLE_TRIPS, count: idle.length })}
      </Text>
      <Icon name="chevron-right" size={24} color={colors.onTertiaryContainer} />
    </TouchableOpacity>
  );

  const renderGear = ({ item }: { item: Gear }) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.outlineVariant }]}
      activeOpacity={0.6}
      accessibilityRole="button"
      onPress={() => onEditGear(item)}>
      <View style={[styles.icon, { backgroundColor: colors.surfaceVariant }]}>
        {item.imageUrl ? (
          <FastImage source={{ uri: item.imageUrl }} style={styles.image} resizeMode={FastImage.resizeMode.cover} />
        ) : (
          <Icon name={getCategoryIcon(item.category)} size={22} color={colors.onSurfaceVariant} />
        )}
      </View>
      <View style={styles.info}>
        <Text variant="titleMedium" style={{ color: colors.onSurface }}>
          {item.name}
        </Text>
        <Text variant="bodyMedium" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
          {describe(item)}
        </Text>
      </View>
      <Text variant="titleMedium" style={{ color: colors.onSurface }}>
        {formatGearWeight(item)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text variant="headlineMedium" style={[styles.title, { color: colors.onSurface }]}>
          {t('tabs.gear')}
        </Text>
        {shown.length > 0 && (
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {t('camp.gearSummary', { count: shown.length, weight: formatWeight(getTotalGearWeight(shown)) })}
          </Text>
        )}
      </View>
      <View style={styles.controls}>
        <SearchBox placeholder={t('gear.searchPlaceholder')} value={query} onChange={setQuery} />
        <View style={styles.selects}>
          <SelectButton
            title={t('category.selectCategory')}
            icon="chevron-down"
            label={nameOf(filter)}
            value={filter}
            options={filterOptions}
            onChange={setFilter}
          />
          <SelectButton
            title={t('gear.sortTitle')}
            icon="swap-vertical"
            label={t(`gear.sort.${sort}`)}
            value={sort}
            options={SORTS.map(value => ({ value, label: t(`gear.sort.${value}`) }))}
            onChange={setSort}
          />
        </View>
      </View>
      <FlatList
        data={shown}
        keyExtractor={gear => gear.id}
        renderItem={renderGear}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={filter === 'all' && !query && idle.length > 0 ? renderNotice() : null}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
            {t(gears.length === 0 ? 'gear.empty' : 'gearSelect.noGearFound')}
          </Text>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  title: { fontWeight: '700' },
  controls: { paddingHorizontal: 20 },
  selects: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 4,
    marginBottom: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  noticeText: { flex: 1, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingVertical: 10, borderBottomWidth: 1 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  info: { flex: 1, marginHorizontal: 14 },
  empty: { textAlign: 'center', lineHeight: 22, paddingTop: 48 },
});

export default GearScreen;
