import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { gearCategories } from '../data/options';
import { GearCategory } from '../types';
import { getCategoryIcon } from '../utils/gearHierarchy';
import BottomSheet from './BottomSheet';

interface CategorySheetProps {
  visible: boolean;
  value: GearCategory;
  onChange: (category: GearCategory) => void;
  onClose: () => void;
}

const CategorySheet: React.FC<CategorySheetProps> = ({ visible, value, onChange, onClose }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} title={t('category.selectCategory')} onClose={onClose}>
      <View style={styles.grid}>
        {gearCategories.map(category => {
          const isSelected = category === value;
          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.item,
                {
                  backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
                  borderColor: isSelected ? colors.primary : 'transparent',
                },
              ]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                onChange(category);
                onClose();
              }}>
              <Icon
                name={getCategoryIcon(category)}
                size={28}
                color={isSelected ? colors.primary : colors.onSurfaceVariant}
              />
              <Text
                variant="bodySmall"
                numberOfLines={2}
                style={[
                  styles.label,
                  isSelected
                    ? [styles.selected, { color: colors.onPrimaryContainer }]
                    : { color: colors.onSurfaceVariant },
                ]}>
                {t(`gearCategory.${category}`)}
              </Text>
              {isSelected && (
                <Icon name="check-circle" size={16} color={colors.primary} style={styles.check} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16, paddingHorizontal: 20 },
  item: {
    width: '31%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 2,
    borderRadius: 16,
  },
  label: { textAlign: 'center', fontWeight: '500' },
  selected: { fontWeight: '700' },
  check: { position: 'absolute', top: 8, right: 8 },
});

export default CategorySheet;
