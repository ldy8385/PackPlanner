/**
 * src/components/AdBanner.tsx 자리에 넣는다. 광고는 아직 없고, 소개와 가이드로 가는 링크가 있다.
 * 아이폰 브라우저는 7일 동안 열지 않은 사이트의 자료를 지우고, 홈 화면에 추가한 앱은 지우지 않는다.
 * 둘은 자료를 나눠 쓰지 않으므로 장비를 넣기 전에 알린다.
 * 인스타그램에서 누른 링크는 인스타그램 안에서 열린다. 거기에는 '홈 화면에 추가'가 없고 자료도 사파리와 따로라서,
 * 먼저 사파리로 나가라고 알린다. 나가는 버튼은 인스타그램이 막아서 메뉴를 알려 준다. 메뉴 이름은 판마다 다르다.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native-web';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import asyncStorage from './asyncStorage';

const SEEN_KEY = 'packplanner_home_screen_notice_seen';
/** 안드로이드는 플레이스토어로 보내므로(index.html) 여기까지 오는 것은 아이폰과 아이패드다. */
const isInstagram = /Instagram/.test(navigator.userAgent);
const OPEN_SAFARI = {
  ko: {
    title: '사파리로 열기',
    body: '여기서 넣은 장비와 캠핑은 사파리로 옮겨지지 않습니다. 오른쪽 위 ⋯ 메뉴에서 사파리나 외부 브라우저로 연 다음 시작해 주세요.',
  },
  en: {
    title: 'Open in Safari',
    body: 'Gear and trips you add here will not carry over to Safari. Tap ⋯ at the top right, open this page in your browser, and start there.',
  },
};
const ADD_TO_HOME = {
  ko: {
    title: '홈 화면에 추가해 쓰기',
    body: '브라우저에서만 쓰면 7일 동안 열지 않았을 때 장비와 캠핑이 지워질 수 있습니다. 공유 버튼의 ‘홈 화면에 추가’를 누르고, 새로 생긴 앱에서 시작해 주세요.',
  },
  en: {
    title: 'Add to Home Screen',
    body: 'In a browser, your gear and trips can be deleted after 7 days without a visit. Tap Share, then Add to Home Screen, and start in the app it creates.',
  },
};

/** pages/content.mjs 의 글. 한국어로만 있어 영어 화면에는 보이지 않는다. */
const PAGES = [
  ['/about', '소개'],
  ['/guide/packing-list', '준비물 목록'],
  ['/guide/tent-weight', '텐트 무게'],
  ['/guide/backpack-weight', '배낭 무게'],
  ['/privacy', '개인정보'],
];
const isInstalled = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;

/** 아이폰과 아이패드에만 있는 값이다. 홈 화면에서 열었으면 true 라서 알릴 것이 없다. */
const isBrowserOnIos = navigator.standalone === false;
const TEXT = isInstagram ? OPEN_SAFARI : ADD_TO_HOME;

const PageLinks = () => {
  const { colors } = useTheme();
  return (
    <View style={styles.links}>
      {PAGES.map(([href, title]) => (
        <Text key={href} href={href} variant="bodySmall" style={{ color: colors.outline }}>
          {title}
        </Text>
      ))}
    </View>
  );
};

const Notice = () => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (!isBrowserOnIos && !isInstagram) {return;}
    asyncStorage.getItem(SEEN_KEY).then(seen => setIsShown(!seen), () => {});
  }, []);

  if (!isShown) {return null;}
  const { title, body } = TEXT[i18n.language] ?? TEXT.ko;
  const close = () => {
    setIsShown(false);
    asyncStorage.setItem(SEEN_KEY, 'true').catch(() => {});
  };
  return (
    <View style={[styles.box, { backgroundColor: colors.tertiaryContainer }]}>
      <View style={styles.text}>
        <Text variant="titleSmall" style={[styles.title, { color: colors.onTertiaryContainer }]}>
          {title}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onTertiaryContainer }}>
          {body}
        </Text>
      </View>
      <IconButton icon="close" size={20} iconColor={colors.onTertiaryContainer} accessibilityLabel={t('common.close')} onPress={close} />
    </View>
  );
};

const HomeScreenNotice = () => {
  const { i18n } = useTranslation();
  return (
    <>
      <Notice />
      {!isInstalled && i18n.language === 'ko' && <PageLinks />}
    </>
  );
};

const styles = StyleSheet.create({
  links: { flexDirection: 'row', justifyContent: 'center', gap: 16, paddingVertical: 8 },
  box: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 8, borderRadius: 14, paddingLeft: 16 },
  text: { flex: 1, paddingVertical: 12, gap: 4 },
  title: { fontWeight: '700' },
});

export default HomeScreenNotice;
