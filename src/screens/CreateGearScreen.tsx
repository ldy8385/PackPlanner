import React, { ReactNode, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { launchImageLibrary } from 'react-native-image-picker';
import { Button, IconButton, Switch, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../contexts/DialogContext';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';
import { Gear, GearCategory } from '../types';
import { getManufacturerName, useCatalog } from '../data/catalog';
import { gearCategories } from '../data/options';
import BottomSheet from '../components/BottomSheet';
import CategorySelectDrawer from '../components/CategorySelectDrawer';
import ManufacturerSelectDrawer from '../components/ManufacturerSelectDrawer';
import ScreenHeader from '../components/ScreenHeader';
import TagSheet from '../components/TagSheet';
import { createGearId, getCategoryIcon, holdsGear } from '../utils/gearHierarchy';

interface CreateGearScreenProps {
  onSave: (gear: Gear, localImageUri?: string) => void;
  onCancel: () => void;
  editingGear?: Gear | null;
  gears: Gear[];
  /** 다른 장비에 쓰던 태그 */
  tags?: string[];
}

/** 장비를 직접 적어 더하거나 고치는 화면 */
const CreateGearScreen: React.FC<CreateGearScreenProps> = ({ onSave, onCancel, editingGear, gears, tags: knownTags = [] }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { showAlert } = useDialog();

  const [name, setName] = useState(editingGear?.name || '');
  const [category, setCategory] = useState<GearCategory>(editingGear?.category || GearCategory.ETC);
  const [weight, setWeight] = useState(editingGear?.weight ? String(editingGear.weight) : '');
  const [manufacturer, setManufacturer] = useState(editingGear?.manufacturer || '');
  const { brands } = useCatalog();
  const [quantity, setQuantity] = useState(editingGear?.quantity || 1);
  const [tags, setTags] = useState<string[]>(editingGear?.tags || []);
  const [container, setContainer] = useState<boolean>(editingGear?.container ?? holdsGear(category));
  const [description, setDescription] = useState(editingGear?.description || '');
  const [imageUri, setImageUri] = useState<string | null>(editingGear?.imageUrl || null);
  const [focused, setFocused] = useState<'name' | 'weight' | null>(null);
  const [opened, setOpened] = useState<'photo' | 'category' | 'manufacturer' | 'tags' | null>(null);

  const close = useUnsavedGuard(
    { name, category, weight, manufacturer, quantity, tags, container, description, imageUri },
    onCancel,
  );
  const closeSheet = () => setOpened(null);
  const weightInput = useRef<TextInput>(null);
  // 적는 동안에는 숫자만, 다 적으면 1,100처럼 끊어 보여 준다
  const shownWeight =
    focused !== 'weight' && /^\d+$/.test(weight) ? weight.replace(/\B(?=(\d{3})+$)/g, ',') : weight;

  const selectCategory = (next: GearCategory) => {
    setCategory(next);
    // 새로 적는 배낭이나 파우치는 다른 장비를 넣는 가방으로 시작한다
    if (!editingGear) setContainer(holdsGear(next));
  };

  const pickPhoto = () => {
    closeSheet();
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.7, maxWidth: 800, maxHeight: 800, selectionLimit: 1 },
      ({ assets }) => {
        const uri = assets?.[0]?.uri;
        if (uri) setImageUri(uri);
      },
    );
  };

  const showError = (message: string) =>
    showAlert({ title: t('common.error'), message, icon: 'error', confirmText: t('common.confirm') });

  const save = () => {
    if (!name.trim()) {
      showError(t('createGear.errorName'));
      return;
    }
    // 무게를 모르면 비워 둘 수 있다
    const grams = weight.trim() ? Math.round(parseFloat(weight)) : 0;
    if (isNaN(grams) || grams < 0) {
      showError(t('createGear.errorWeight'));
      return;
    }
    // 새로 고른 사진은 올린 뒤에 주소가 정해진다
    const isLocalImage = !!imageUri?.startsWith('file://');
    onSave(
      {
        id: editingGear?.id || createGearId(gears),
        name: name.trim(),
        category,
        weight: grams,
        manufacturer: manufacturer || undefined,
        description: description.trim() || undefined,
        tags,
        imageUrl: isLocalImage ? editingGear?.imageUrl : imageUri || undefined,
        container: container || undefined,
        quantity: quantity > 1 ? quantity : undefined,
      },
      isLocalImage && imageUri ? imageUri : undefined,
    );
  };

  const renderRow = (label: string, content: ReactNode, onPress?: () => void) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.outlineVariant }]}
      activeOpacity={0.6}
      disabled={!onPress}
      accessibilityRole={onPress && 'button'}
      onPress={onPress}>
      <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
        {label}
      </Text>
      {content}
    </TouchableOpacity>
  );

  const renderChoice = (label: string, value: string, sheet: 'category' | 'manufacturer' | 'tags') =>
    renderRow(
      label,
      <>
        <Text
          variant="bodyLarge"
          numberOfLines={1}
          style={[styles.value, { color: value ? colors.onSurface : colors.onSurfaceVariant }]}>
          {value || t('createGear.none')}
        </Text>
        <Icon name="chevron-right" size={22} color={colors.outline} />
      </>,
      () => setOpened(sheet),
    );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader icon="close" title={t(editingGear ? 'createGear.editGear' : 'gearPreset.write')} onBack={close} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none">
        <View style={styles.top}>
          <TouchableOpacity
            style={[styles.photo, { backgroundColor: colors.primaryContainer }]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t(imageUri ? 'createGear.changePhoto' : 'plan.addPhoto')}
            onPress={() => (imageUri ? setOpened('photo') : pickPhoto())}>
            {imageUri ? (
              <FastImage source={{ uri: imageUri }} style={styles.image} resizeMode={FastImage.resizeMode.cover} />
            ) : (
              <Icon name={getCategoryIcon(category)} size={32} color={colors.onPrimaryContainer} />
            )}
            <View style={[styles.camera, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
              <Icon name="camera-outline" size={16} color={colors.onSurface} />
            </View>
          </TouchableOpacity>
          <View
            style={[styles.name, { borderBottomColor: focused === 'name' ? colors.primary : colors.outlineVariant }]}>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {t('createGear.name')}
            </Text>
            <TextInput
              style={[styles.nameInput, { color: colors.onSurface }]}
              placeholder={t('createGear.namePlaceholder')}
              placeholderTextColor={colors.outline}
              value={name}
              onChangeText={setName}
              onFocus={() => setFocused('name')}
              onBlur={() => setFocused(null)}
              accessibilityLabel={t('createGear.name')}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.weight,
            {
              backgroundColor: colors.surface,
              borderColor: focused === 'weight' ? colors.primary : colors.outlineVariant,
            },
          ]}
          activeOpacity={1}
          accessible={false}
          onPress={() => weightInput.current?.focus()}>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {t('createGear.weight')}
          </Text>
          <View style={styles.weightRow}>
            <TextInput
              ref={weightInput}
              style={[styles.weightInput, { color: colors.onSurface }]}
              placeholder={t('createGear.weightPlaceholder')}
              placeholderTextColor={colors.outlineVariant}
              value={shownWeight}
              onChangeText={setWeight}
              onFocus={() => setFocused('weight')}
              onBlur={() => setFocused(null)}
              keyboardType="decimal-pad"
              accessibilityLabel={t('createGear.weight')}
            />
            <Text variant="titleLarge" style={{ color: colors.onSurfaceVariant }}>
              g
            </Text>
          </View>
        </TouchableOpacity>

        {renderChoice(t('createGear.category'), t(`gearCategory.${category}`), 'category')}
        {renderChoice(
          t('createGear.manufacturer'),
          manufacturer && getManufacturerName(manufacturer, i18n.language),
          'manufacturer',
        )}
        {renderRow(
          t('createGear.quantity'),
          <View style={[styles.stepper, { backgroundColor: colors.surfaceVariant }]}>
            <IconButton
              icon="minus"
              size={20}
              style={styles.step}
              iconColor={colors.onSurface}
              disabled={quantity <= 1}
              accessibilityLabel={t('createGear.fewer')}
              onPress={() => setQuantity(quantity - 1)}
            />
            <Text variant="titleMedium" style={[styles.count, { color: colors.onSurface }]}>
              {quantity}
            </Text>
            <IconButton
              icon="plus"
              size={20}
              style={styles.step}
              iconColor={colors.onSurface}
              accessibilityLabel={t('createGear.more')}
              onPress={() => setQuantity(quantity + 1)}
            />
          </View>,
        )}
        {renderChoice(t('createGear.tags'), tags.map(tag => `#${tag}`).join(', '), 'tags')}
        {renderRow(
          t('createGear.holdsGear'),
          <View style={styles.switch} pointerEvents="none">
            <Switch value={container} />
          </View>,
          () => setContainer(!container),
        )}
        <View style={styles.memo}>
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
            {t('plan.memo')}
          </Text>
          <TextInput
            style={[styles.memoInput, { color: colors.onSurface }]}
            placeholder={t('createGear.memoPlaceholder')}
            placeholderTextColor={colors.outline}
            value={description}
            onChangeText={setDescription}
            multiline
            accessibilityLabel={t('plan.memo')}
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
        <Button
          mode="contained"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          onPress={save}>
          {t('common.save')}
        </Button>
      </View>

      <BottomSheet visible={opened === 'photo'} title={t('plan.photos')} onClose={closeSheet}>
        {[
          { icon: 'image-outline', label: t('createGear.changePhoto'), color: colors.onSurface, onPress: pickPhoto },
          {
            icon: 'delete-outline',
            label: t('createGear.deletePhoto'),
            color: colors.error,
            onPress: () => {
              setImageUri(null);
              closeSheet();
            },
          },
        ].map(({ icon, label, color, onPress }) => (
          <TouchableOpacity key={icon} style={styles.action} accessibilityRole="button" onPress={onPress}>
            <Icon name={icon} size={22} color={color} />
            <Text variant="bodyLarge" style={{ color }}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </BottomSheet>
      <CategorySelectDrawer
        visible={opened === 'category'}
        onClose={closeSheet}
        onSelect={selectCategory}
        categories={gearCategories}
        selectedCategory={category}
        getCategoryIcon={getCategoryIcon}
      />
      <ManufacturerSelectDrawer
        visible={opened === 'manufacturer'}
        onClose={closeSheet}
        onSelect={setManufacturer}
        manufacturers={brands}
        selectedManufacturer={manufacturer}
      />
      <TagSheet visible={opened === 'tags'} value={tags} known={knownTags} onChange={setTags} onClose={closeSheet} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 6, marginBottom: 20 },
  photo: { width: 84, height: 84, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%', borderRadius: 20 },
  camera: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1, borderBottomWidth: 2 },
  nameInput: { minHeight: 44, paddingHorizontal: 0, paddingVertical: 4, fontSize: 22, fontWeight: '700' },
  weight: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12, marginBottom: 10 },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  weightInput: { flexShrink: 1, padding: 0, height: 56, fontSize: 40, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58, borderBottomWidth: 1 },
  value: { flex: 1, marginLeft: 16, marginRight: 4, textAlign: 'right', fontWeight: '500' },
  stepper: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', borderRadius: 12 },
  step: { width: 44, height: 44, margin: 0 },
  count: { minWidth: 28, textAlign: 'center', fontWeight: '700' },
  switch: { flex: 1, alignItems: 'flex-end' },
  memo: { paddingTop: 16 },
  memoInput: { minHeight: 88, paddingHorizontal: 0, paddingVertical: 8, fontSize: 16, lineHeight: 24, textAlignVertical: 'top' },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 56, paddingHorizontal: 20 },
});

export default CreateGearScreen;
