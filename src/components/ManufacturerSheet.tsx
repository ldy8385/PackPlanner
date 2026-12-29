import React, { useMemo, useRef, useState } from 'react';
import { SectionList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { brandSearchText } from '../data/catalog';
import { Manufacturer } from '../types';
import { matchesWords } from '../utils/search';
import BottomSheet from './BottomSheet';
import SearchBox from './SearchBox';

interface ManufacturerSheetProps {
  visible: boolean;
  /** 고른 제조사의 key. 없으면 빈 글. 고른 것을 남겨 두지 않는 화면은 넘기지 않고, 그러면 초기화 단추가 없다 */
  value?: string;
  manufacturers: Manufacturer[];
  onChange: (key: string) => void;
  onClose: () => void;
}

interface Brand {
  key: string;
  name: string;
}

const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 한글 첫소리, 영문, 그 밖의 순서로 묶는다 */
const HEADINGS = [...INITIALS, ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];
const HEADING_HEIGHT = 34;
const ROW_HEIGHT = 56;

const getHeading = (name: string): string => {
  const syllable = name.charCodeAt(0) - 0xac00;
  if (syllable >= 0 && syllable < 11172) return INITIALS[Math.floor(syllable / 588)];
  const letter = name[0].toUpperCase();
  return /[A-Z]/.test(letter) ? letter : '#';
};

const groupBrands = (brands: Brand[]) =>
  HEADINGS.map(title => ({
    title,
    data: brands
      .filter(brand => getHeading(brand.name) === title)
      .sort((a, b) => a.name.localeCompare(b.name, 'ko')),
  })).filter(section => section.data.length > 0);

/** 제조사를 찾아 고르는 창. 오른쪽 막대를 누르거나 쓸면 그 첫소리로 간다. */
const ManufacturerSheet: React.FC<ManufacturerSheetProps> = ({ visible, value, manufacturers, onChange, onClose }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [heading, setHeading] = useState('');
  const list = useRef<SectionList<Brand>>(null);
  const barTop = useRef(0);
  const barHeight = useRef(0);
  /** 손으로 굴리는 동안만 맨 위에 보이는 묶음을 막대에 표시한다. 막대로 간 묶음은 목록이 끝에 닿으면 맨 위에 못 온다 */
  const isFollowing = useRef(true);

  const sections = useMemo(
    () =>
      groupBrands(
        manufacturers
          .filter(({ key }) => matchesWords(query, brandSearchText(key)))
          .map(({ key, ko, en }) => ({ key, name: i18n.language === 'en' ? en : ko })),
      ),
    [manufacturers, query, i18n.language],
  );

  // 목록은 묶음마다 머리글, 제조사들, 꼬리글 순서로 자리를 센다. 꼬리글은 없어도 한 자리를 차지한다
  const rows = useMemo(() => {
    let offset = 0;
    return sections
      .flatMap(({ data }) => [HEADING_HEIGHT, ...data.map(() => ROW_HEIGHT), 0])
      .map((length, index) => {
        const row = { length, offset, index };
        offset += length;
        return row;
      });
  }, [sections]);

  const jumpTo = (y: number) => {
    const touched = Math.floor((y / barHeight.current) * sections.length);
    const sectionIndex = Math.max(0, Math.min(touched, sections.length - 1));
    if (!barHeight.current || !sections[sectionIndex]) return;
    isFollowing.current = false;
    list.current?.scrollToLocation({ sectionIndex, itemIndex: 0, animated: false });
    setHeading(sections[sectionIndex].title);
  };

  const followScroll = useRef(({ viewableItems }: { viewableItems: { section?: { title?: string } }[] }) => {
    const title = viewableItems[0]?.section?.title;
    if (title && isFollowing.current) setHeading(title);
  }).current;

  const search = (text: string) => {
    setQuery(text);
    setHeading('');
    isFollowing.current = true;
  };
  const close = () => {
    search('');
    onClose();
  };
  const select = (key: string) => {
    onChange(key);
    close();
  };

  return (
    <BottomSheet
      visible={visible}
      title={t('manufacturer.selectBrand')}
      tall
      onClose={close}
      footer={
        <View style={styles.buttons}>
          {value !== undefined && (
            <Button
              mode="outlined"
              style={[styles.clear, { borderColor: colors.outline }]}
              textColor={colors.onSurface}
              onPress={() => select('')}>
              {t('common.clear')}
            </Button>
          )}
          <Button mode="contained" style={styles.close} onPress={close}>
            {t('common.close')}
          </Button>
        </View>
      }>
      <View style={styles.search}>
        <SearchBox placeholder={t('manufacturer.searchPlaceholder')} value={query} onChange={search} />
      </View>
      <View style={[styles.content, { borderColor: colors.outlineVariant }]}>
        <SectionList
          ref={list}
          style={styles.list}
          sections={sections}
          keyExtractor={brand => brand.key}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled
          getItemLayout={(_, index) => rows[index]}
          onScrollBeginDrag={() => {
            isFollowing.current = true;
          }}
          onViewableItemsChanged={followScroll}
          renderSectionHeader={({ section }) => (
            <View style={[styles.heading, { backgroundColor: colors.surfaceVariant }]}>
              <Text variant="labelLarge" style={[styles.bold, { color: colors.onSurfaceVariant }]}>
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const isSelected = item.key === value;
            return (
              <TouchableOpacity
                style={[
                  styles.row,
                  { borderBottomColor: colors.outlineVariant },
                  isSelected && { backgroundColor: colors.primaryContainer },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => select(item.key)}>
                <Text
                  variant="bodyLarge"
                  style={isSelected ? [styles.bold, { color: colors.onPrimaryContainer }] : { color: colors.onSurface }}>
                  {item.name}
                </Text>
                {isSelected && <Icon name="check" size={20} color={colors.primary} />}
              </TouchableOpacity>
            );
          }}
        />
        {!query && (
          <View
            style={[styles.bar, { borderLeftColor: colors.outlineVariant }]}
            onLayout={event => {
              barHeight.current = event.nativeEvent.layout.height;
            }}
            onTouchStart={({ nativeEvent: { pageY, locationY } }) => {
              barTop.current = pageY - locationY;
              jumpTo(locationY);
            }}
            // 손가락이 목록 위로 넘어가면 locationY 는 막대가 아니라 그 밑에 있는 줄에서 잰 높이가 된다
            onTouchMove={({ nativeEvent }) => jumpTo(nativeEvent.pageY - barTop.current)}>
            {sections.map(({ title }) => (
              <View
                key={title}
                style={[styles.barItem, title === heading && { backgroundColor: colors.primary }]}
                pointerEvents="none">
                <Text style={[styles.barText, { color: title === heading ? colors.onPrimary : colors.onSurfaceVariant }]}>
                  {title}
                </Text>
              </View>
            ))}
            {!!heading && (
              <View style={[styles.bubble, { backgroundColor: colors.primary }]} pointerEvents="none">
                <Text variant="labelMedium" style={[styles.bold, { color: colors.onPrimary }]}>
                  {heading}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  search: { paddingHorizontal: 20, paddingBottom: 12 },
  content: { flex: 1, flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1 },
  list: { flex: 1 },
  heading: { height: HEADING_HEIGHT, justifyContent: 'center', paddingHorizontal: 20 },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  bold: { fontWeight: '700' },
  // 화면 끝에서 왼쪽으로 끌면 안드로이드가 '뒤로 가기'로 받으므로 글자를 안쪽에 둔다
  bar: { width: 64, paddingRight: 20, borderLeftWidth: 1 },
  barItem: { flex: 1, alignItems: 'center', justifyContent: 'center', marginHorizontal: 4, borderRadius: 4 },
  barText: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  bubble: {
    position: 'absolute',
    left: -50,
    top: '50%',
    minWidth: 40,
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  buttons: { flexDirection: 'row', gap: 12 },
  clear: { flex: 1 },
  close: { flex: 2 },
});

export default ManufacturerSheet;
