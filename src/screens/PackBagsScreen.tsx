import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { GearCategory, PlanItem } from '../types';
import ScreenHeader from '../components/ScreenHeader';
import {
  canMoveInto,
  countAllItems,
  findPlanItemById,
  formatWeight,
  getCategoryIcon,
  isBag,
  movePlanItems,
  pickOutermost,
} from '../utils/gearHierarchy';

interface PackBagsScreenProps {
  items: PlanItem[];
  onChange: (items: PlanItem[]) => void;
  onSave: () => void;
  onBack: () => void;
}

/** 배낭 안의 파우치까지 상자 안의 상자로 한 화면에 보여 준다. 장비를 누르고 넣을 가방을 누르면 옮겨진다. */
const PackBagsScreen: React.FC<PackBagsScreenProps> = ({ items, onChange, onSave, onBack }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string[]>([]);
  // 방금 옮긴 장비는 어디로 갔는지 보이게 테두리를 남긴다
  const [moved, setMoved] = useState<string[]>([]);

  const { total, weight } = countAllItems(items);
  const outermost = pickOutermost(items, picked);
  const loose = items.filter(i => !isBag(i));

  const pick = (ids: string[]) => {
    setPicked(ids);
    setMoved([]);
  };
  const toggle = (id: string) => pick(picked.includes(id) ? picked.filter(p => p !== id) : [...picked, id]);
  const moveTo = (bagId: string | null) => {
    onChange(movePlanItems(items, picked, bagId));
    setPicked([]);
    setMoved(outermost);
  };

  const renderHeader = (
    name: string,
    right: { text: string; action?: boolean },
    drop: string | undefined,
    onPress?: () => void,
    bag?: PlanItem,
  ) => {
    const selected = !!bag && picked.includes(bag.id);
    const color = selected ? colors.onPrimary : colors.onSurface;
    return (
      <TouchableOpacity
        style={[styles.boxHeader, selected && { backgroundColor: colors.primary }]}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}>
        {bag && <Icon name={getCategoryIcon(bag.gear.category)} size={18} color={color} />}
        <Text variant="titleSmall" style={[styles.boxName, { color }]}>
          {name}
        </Text>
        {drop ? (
          <View style={[styles.drop, { backgroundColor: colors.primary }]}>
            <Text variant="labelLarge" style={{ color: colors.onPrimary }}>
              {drop}
            </Text>
          </View>
        ) : (
          <Text
            variant={right.action ? 'labelLarge' : 'bodySmall'}
            style={{ color: selected ? colors.onPrimary : right.action ? colors.primary : colors.onSurfaceVariant }}>
            {right.text}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderGears = (gears: PlanItem[]) => (
    <View style={styles.gears}>
      {gears.map(({ id, gear }) => {
        const selected = picked.includes(id);
        return (
          <TouchableOpacity
            key={id}
            style={styles.gear}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            onPress={() => toggle(id)}>
            <View
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected || moved.includes(id) ? colors.primary : colors.surface,
                },
              ]}>
              <Text variant="bodyMedium" style={[styles.gearName, { color: selected ? colors.onPrimary : colors.onSurface }]}>
                {gear.name}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderEmpty = () => (
    <Text variant="bodySmall" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
      {t('packBags.empty')}
    </Text>
  );

  // 배낭이 작은 파우치보다 늘 위에 오게 한다. 가방만의 무게로 세우니 장비를 옮겨도 순서가 그대로다.
  const renderBags = (list: PlanItem[], inside?: boolean) =>
    list
      .filter(isBag)
      .sort((a, b) => b.gear.weight - a.gear.weight)
      .map(bag => {
        const contents = bag.children || [];
        const drop = canMoveInto(items, picked, bag.id);
        const count = countAllItems([bag]);
        const { category } = bag.gear;
        return (
          <View
            key={bag.id}
            style={[
              styles.box,
              inside && styles.insideBox,
              category === GearCategory.BAG && styles.handleRoom,
              // 옅은 색을 겹쳐 칠해, 안쪽 가방일수록 저절로 진해진다
              { backgroundColor: `${colors.primary}1C` },
              (drop || moved.includes(bag.id)) && { borderColor: colors.primary },
            ]}>
            {category === GearCategory.BAG && (
              <View style={[styles.handle, { borderColor: `${colors.primary}55` }]} />
            )}
            {renderHeader(
              bag.gear.name,
              { text: t('packBags.contents', { count: count.total - 1, weight: formatWeight(count.weight) }) },
              drop ? t('packBags.putHere') : undefined,
              () => (drop ? moveTo(bag.id) : toggle(bag.id)),
              bag,
            )}
            {category === GearCategory.POUCH && (
              <View style={[styles.zipper, { borderColor: `${colors.primary}55` }]} />
            )}
            {contents.length === 0 && renderEmpty()}
            {renderGears(contents.filter(i => !isBag(i)))}
            {renderBags(contents, true)}
          </View>
        );
      });

  const renderLoose = () => {
    const drop = canMoveInto(items, picked, null);
    const pickAll = picked.length === 0 && loose.length > 1;
    return (
      <View
        style={[styles.box, { backgroundColor: colors.surfaceVariant }, drop && { borderColor: colors.primary }]}>
        {renderHeader(
          t('packBags.outside'),
          pickAll
            ? { text: t('packBags.pickAll'), action: true }
            : { text: t('packBags.count', { count: loose.length }) },
          drop ? t('packBags.takeOut') : undefined,
          drop ? () => moveTo(null) : pickAll ? () => pick(loose.map(i => i.id)) : undefined,
        )}
        {loose.length === 0 && renderEmpty()}
        {renderGears(loose)}
      </View>
    );
  };

  const firstPicked = outermost.length > 0 && findPlanItemById(items, outermost[0])?.gear.name;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface }]}>
      <ScreenHeader title={t('packBags.title')} onBack={onBack} />
      <Text variant="bodyMedium" style={[styles.hint, { color: colors.onSurfaceVariant }]}>
        {t(firstPicked ? 'packBags.hintPicked' : 'packBags.hint')}
      </Text>
      <ScrollView style={styles.container} contentContainerStyle={styles.boxes}>
        {renderBags(items)}
        {renderLoose()}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
        <Text variant="titleSmall" numberOfLines={1} style={[styles.summary, { color: colors.onSurface }]}>
          {!firstPicked
            ? t('packBags.summary', { count: total, weight: formatWeight(weight) })
            : outermost.length > 1
            ? t('packBags.pickedMore', { name: firstPicked, count: outermost.length - 1 })
            : firstPicked}
        </Text>
        {firstPicked ? (
          <Button
            mode="contained-tonal"
            buttonColor={colors.surfaceVariant}
            textColor={colors.onSurface}
            style={styles.button}
            contentStyle={styles.buttonContent}
            onPress={() => pick([])}>
            {t('common.cancel')}
          </Button>
        ) : (
          <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} onPress={onSave}>
            {t('common.save')}
          </Button>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  hint: { paddingHorizontal: 16, paddingBottom: 6 },
  boxes: { paddingTop: 2, paddingHorizontal: 12, paddingBottom: 16, gap: 10 },
  box: { borderColor: 'transparent', borderWidth: 2, borderRadius: 14, paddingBottom: 6 },
  insideBox: { marginHorizontal: 6, marginTop: 6 },
  handleRoom: { marginTop: 12 },
  handle: {
    position: 'absolute',
    top: -13,
    alignSelf: 'center',
    width: 48,
    height: 11,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  zipper: { height: 0, marginHorizontal: 12, marginBottom: 4, borderWidth: 1, borderStyle: 'dashed' },
  boxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 12 },
  boxName: { flex: 1, fontWeight: '700' },
  drop: { height: 32, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 16 },
  gears: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, paddingHorizontal: 10 },
  gear: { maxWidth: '100%', minHeight: 42, justifyContent: 'center' },
  chip: { minHeight: 34, justifyContent: 'center', paddingVertical: 4, paddingHorizontal: 12, borderWidth: 1.5, borderRadius: 10 },
  gearName: { fontWeight: '500' },
  empty: { paddingHorizontal: 12, paddingBottom: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 72, paddingHorizontal: 16, borderTopWidth: 1 },
  summary: { flex: 1, fontWeight: '600' },
  button: { borderRadius: 12 },
  buttonContent: { height: 48, paddingHorizontal: 12 },
});

export default PackBagsScreen;
