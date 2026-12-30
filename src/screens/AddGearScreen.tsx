import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Gear } from '../types';
import BottomSheet from '../components/BottomSheet';
import ManufacturerSheet from '../components/ManufacturerSheet';
import ScreenHeader from '../components/ScreenHeader';
import SearchBox from '../components/SearchBox';
import { hasServer } from '../config/server';
import { getManufacturerName, Product, searchProducts, sortedBrands, useCatalog } from '../data/catalog';
import { refreshCatalog } from '../utils/catalogSync';
import { createGearId, formatGearWeight, holdsGear } from '../utils/gearHierarchy';
import { storage } from '../utils/storage';

interface AddGearScreenProps {
  gears: Gear[];
  /** 누르는 대로 저장한다 */
  onAdd: (gear: Gear) => void;
  onRemove: (gearId: string) => void;
  onWrite: () => void;
  /** 목록에 없는 제품을 넣어 달라고 한다. 찾던 말을 넘긴다 */
  onRequest: (searched: string) => void;
  onClose: () => void;
}

/** 제품을 찾아 여러 개를 이어 더하는 화면 */
const AddGearScreen: React.FC<AddGearScreenProps> = ({ gears, onAdd, onRemove, onWrite, onRequest, onClose }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  // 이름으로만 찾으면 ULA 를 골랐을 때 Regular 처럼 글자가 겹치는 다른 브랜드 제품까지 나온다
  const [chosenBrand, setChosenBrand] = useState('');
  const [isChoosingBrand, setIsChoosingBrand] = useState(false);
  const [isReadingNote, setIsReadingNote] = useState(false);
  // 이 화면에서 더한 제품과 그 장비의 번호
  const [added, setAdded] = useState<{ [productId: string]: string }>({});
  const [before] = useState(() => new Set(gears.map(g => g.id)));
  const addedCount = gears.filter(g => !before.has(g.id)).length;
  const catalog = useCatalog();
  const results = useMemo(
    () => (chosenBrand ? catalog.products.filter(p => p.brand === chosenBrand) : searchProducts(catalog, query)),
    [catalog, query, chosenBrand],
  );
  const brands = useMemo(() => sortedBrands(catalog, i18n.language), [catalog, i18n.language]);
  const manufacturers = useMemo(() => catalog.brands.filter(({ key }) => brands.includes(key)), [catalog, brands]);

  useEffect(() => {
    refreshCatalog();
    // 이 기기에서 처음 열면 무게 안내를 먼저 보여 준다
    storage.loadWeightNoteSeen().then(seen => {
      if (seen) { return; }
      setIsReadingNote(true);
      storage.saveWeightNoteSeen();
    });
  }, []);

  const toggle = (product: Product) => {
    const { [product.id]: gearId, ...others } = added;
    if (gearId) {
      onRemove(gearId);
      setAdded(others);
      return;
    }
    const id = createGearId(gears);
    onAdd({
      id,
      name: i18n.language === 'en' ? product.en : product.ko,
      manufacturer: product.brand,
      category: product.category,
      weight: product.weight,
      tags: [],
      ...(holdsGear(product.category) && { container: true }),
    });
    setAdded({ ...added, [product.id]: id });
  };

  const search = (text: string) => {
    setQuery(text);
    setChosenBrand('');
  };
  const showBrand = (brand: string) => {
    setQuery(getManufacturerName(brand, i18n.language));
    setChosenBrand(brand);
  };

  const renderBrands = () => (
    <View style={styles.brands}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.brandsContent}>
        {brands.map(brand => (
          <TouchableOpacity
            key={brand}
            style={[styles.brand, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
            accessibilityRole="button"
            onPress={() => showBrand(brand)}>
            <Text style={{ color: colors.onSurface }}>{getManufacturerName(brand, i18n.language)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <TouchableOpacity
        style={[styles.allBrands, { backgroundColor: colors.surfaceVariant }]}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={t('manufacturer.selectBrand')}
        onPress={() => setIsChoosingBrand(true)}>
        <Icon name="menu" size={22} color={colors.onSurface} />
      </TouchableOpacity>
    </View>
  );

  const renderWrite = () => (
    <View style={[styles.write, { backgroundColor: colors.surfaceVariant }]}>
      <Text variant="titleMedium" style={[styles.bold, { color: colors.onSurface }]}>
        {t('gearPreset.missingTitle')}
      </Text>
      {hasServer && (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {t('gearPreset.missingBody')}
        </Text>
      )}
      <View style={styles.writeButtons}>
        {[
          { icon: 'pencil-outline', label: t('gearPreset.write'), onPress: onWrite },
          ...(hasServer
            ? [{ icon: 'send-outline', label: t('gearPreset.request'), onPress: () => onRequest(query.trim()) }]
            : []),
        ].map(({ icon, label, onPress }) => (
          <Button
            key={icon}
            mode="outlined"
            icon={icon}
            textColor={colors.onSurface}
            style={[styles.writeButton, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
            onPress={onPress}>
            {label}
          </Button>
        ))}
      </View>
    </View>
  );

  const renderProduct = ({ item }: { item: Product }) => {
    const isAdded = !!added[item.id];
    const color = isAdded ? colors.onSecondaryContainer : colors.onPrimaryContainer;
    return (
      <TouchableOpacity
        style={[styles.row, { borderBottomColor: colors.outlineVariant }]}
        activeOpacity={0.6}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isAdded }}
        onPress={() => toggle(item)}>
        <View style={styles.info}>
          <Text variant="titleMedium" style={{ color: colors.onSurface }}>
            {i18n.language === 'en' ? item.en : item.ko}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {[
              getManufacturerName(item.brand, i18n.language),
              t(`gearCategory.${item.category}`),
              formatGearWeight(item),
            ].filter(Boolean).join(', ')}
          </Text>
        </View>
        <View
          style={[styles.pill, { backgroundColor: isAdded ? colors.secondaryContainer : colors.primaryContainer }]}>
          <Icon name={isAdded ? 'check' : 'plus'} size={18} color={color} />
          <Text variant="labelLarge" style={{ color }}>
            {t(isAdded ? 'gearPreset.added' : 'gearPreset.add')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const searching = query.trim().length > 0;
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={t('tabs.addGear')}
        icon="close"
        onBack={onClose}
        beside={
          <IconButton
            icon="information-outline"
            iconColor={colors.onSurfaceVariant}
            size={22}
            style={styles.noteButton}
            accessibilityLabel={t('gearPreset.weightNoteTitle')}
            onPress={() => setIsReadingNote(true)}
          />
        }
      />
      <View style={styles.search}>
        <SearchBox placeholder={t('gearPreset.searchPlaceholder')} value={query} onChange={search} />
      </View>
      <FlatList
        style={styles.list}
        data={results}
        extraData={added}
        keyExtractor={product => product.id}
        renderItem={renderProduct}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            {renderBrands()}
            {!searching && renderWrite()}
          </>
        }
        ListFooterComponent={searching ? renderWrite() : null}
      />
      <ManufacturerSheet
        visible={isChoosingBrand}
        manufacturers={manufacturers}
        onChange={showBrand}
        onClose={() => setIsChoosingBrand(false)}
      />
      <BottomSheet
        visible={isReadingNote}
        title={t('gearPreset.weightNoteTitle')}
        onClose={() => setIsReadingNote(false)}
        footer={
          <Button mode="contained" onPress={() => setIsReadingNote(false)}>
            {t('common.confirm')}
          </Button>
        }>
        <Text variant="bodyLarge" style={[styles.note, { color: colors.onSurface }]}>
          {t('gearPreset.weightNote')}
        </Text>
      </BottomSheet>
      {addedCount > 0 && (
        <View style={styles.footer}>
          <Button
            mode="contained"
            style={styles.done}
            contentStyle={styles.doneContent}
            labelStyle={styles.doneLabel}
            onPress={onClose}>
            {t('gearPreset.done', { count: addedCount })}
          </Button>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  bold: { fontWeight: '700' },
  search: { paddingHorizontal: 20, paddingBottom: 8 },
  list: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  brands: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -20 },
  brandsContent: { gap: 8, paddingLeft: 20, paddingVertical: 8 },
  brand: { justifyContent: 'center', minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
  allBrands: { alignItems: 'center', justifyContent: 'center', width: 40, height: 40, borderRadius: 20 },
  write: { gap: 6, marginTop: 12, padding: 16, borderRadius: 14 },
  writeButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  writeButton: { borderRadius: 20 },
  noteButton: { margin: 0 },
  note: { paddingHorizontal: 20, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingVertical: 10, borderBottomWidth: 1 },
  info: { flex: 1, marginRight: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingHorizontal: 14, borderRadius: 19 },
  footer: { paddingHorizontal: 20, paddingVertical: 12 },
  done: { borderRadius: 14 },
  doneContent: { height: 52 },
  doneLabel: { fontSize: 16, fontWeight: '700' },
});

export default AddGearScreen;
