import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { ADMOB_BANNER_ID } from '@env';

const adUnitId = __DEV__ ? TestIds.ADAPTIVE_BANNER : ADMOB_BANNER_ID;

// 320x50 을 화면 너비에 맞게 키운 높이. 광고는 50 보다 낮거나 90 보다 높지 않다.
const getBannerHeight = (width: number) => Math.min(90, Math.max(50, Math.round((width / 320) * 50)));

interface AdBannerProps {
  /** 다른 화면에 덮였는지. 덮인 동안에는 광고를 빼고 자리만 남긴다. */
  covered: boolean;
}

/** 광고가 뜨거나 빠져도 목록이 움직이지 않도록 자리를 늘 잡아 둔다. */
const AdBanner: React.FC<AdBannerProps> = ({ covered }) => {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.container, { minHeight: getBannerHeight(width) }]}>
      {!covered && <BannerAd unitId={adUnitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
});

export default AdBanner;
