import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { IconButton, Surface, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { formatWeight } from '../utils/gearHierarchy';
import { GearPreset, presetBrands, searchPresets } from '../data/gearPresets';
import { getManufacturerName, manufacturerMap } from '../data/mockData';

interface GearPresetDrawerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (preset: GearPreset) => void;
}

const bothNames = (key: string) => {
  const m = manufacturerMap.get(key);
  return m ? `${m.ko} ${m.en}` : key;
};

const GearPresetDrawer: React.FC<GearPresetDrawerProps> = ({ visible, onClose, onSelect }) => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState<string | null>(null);

  const results = useMemo(() => searchPresets(query, brand, bothNames), [query, brand]);

  const handleSelect = (preset: GearPreset) => {
    onSelect(preset);
    onClose();
    setQuery('');
    setBrand(null);
  };

  const renderBrand = (key: string | null, label: string) => {
    const selected = brand === key;
    return (
      <TouchableOpacity
        key={key ?? 'all'}
        style={[
          styles.brand,
          {
            backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
            borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant,
          },
        ]}
        onPress={() => setBrand(key)}>
        <Text style={{ color: selected ? theme.colors.onPrimary : theme.colors.onSurface }}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const renderItem = ({ item }: { item: GearPreset }) => (
    <TouchableOpacity
      style={[styles.item, { borderBottomColor: theme.colors.outlineVariant }]}
      onPress={() => handleSelect(item)}>
      <View style={styles.itemText}>
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
          {i18n.language === 'en' ? item.en : item.ko}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {`${getManufacturerName(item.brand, i18n.language)} · ${t(`gearCategory.${item.category}`)}`}
        </Text>
      </View>
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {formatWeight(item.weight)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Surface style={[styles.drawer, { backgroundColor: theme.colors.surface }]} elevation={5}>
          <View style={[styles.header, { borderBottomColor: theme.colors.outlineVariant }]}>
            <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onSurface }]}>
              {t('gearPreset.title')}
            </Text>
            <IconButton icon="close" size={24} onPress={onClose} iconColor={theme.colors.onSurface} />
          </View>

          <View style={[styles.search, { backgroundColor: theme.colors.surfaceVariant }]}>
            <Icon name="magnify" size={20} color={theme.colors.onSurfaceVariant} />
            <TextInput
              style={[styles.searchInput, { color: theme.colors.onSurface }]}
              placeholder={t('gearPreset.searchPlaceholder')}
              placeholderTextColor={theme.colors.outline}
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Icon name="close-circle" size={20} color={theme.colors.outline} />
              </TouchableOpacity>
            )}
          </View>

          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.brands}>
              {renderBrand(null, t('gearPreset.allBrands'))}
              {presetBrands.map(key => renderBrand(key, getManufacturerName(key, i18n.language)))}
            </ScrollView>
          </View>

          <FlatList
            style={styles.list}
            data={results}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text style={[styles.empty, { color: theme.colors.onSurfaceVariant }]}>
                {t('gearPreset.empty')}
              </Text>
            }
          />

          <Text
            variant="bodySmall"
            style={[styles.note, { color: theme.colors.onSurfaceVariant, borderTopColor: theme.colors.outlineVariant }]}>
            {t('gearPreset.weightNote')}
          </Text>
        </Surface>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  drawer: { height: '88%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontWeight: '700' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  searchInput: { flex: 1, height: 44, marginLeft: 8, fontSize: 16, padding: 0 },
  brands: { paddingHorizontal: 16, paddingBottom: 12 },
  brand: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  list: { flex: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemText: { flex: 1, marginRight: 12 },
  empty: { textAlign: 'center', padding: 32 },
  note: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20, borderTopWidth: StyleSheet.hairlineWidth },
});

export default GearPresetDrawer;
