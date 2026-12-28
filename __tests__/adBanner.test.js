import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import { BannerAd } from 'react-native-google-mobile-ads';
import AdBanner from '../src/components/AdBanner';

it('다른 화면에 덮이면 광고만 빼고 자리는 그대로 둔다', async () => {
  let tree;
  const height = () => StyleSheet.flatten(tree.toJSON().props.style).minHeight;
  await act(async () => { tree = renderer.create(<AdBanner covered={false} />); });
  const shown = height();
  expect(shown).toBeGreaterThanOrEqual(50);
  expect(tree.root.findAllByType(BannerAd)).toHaveLength(1);
  await act(async () => { tree.update(<AdBanner covered />); });
  expect(tree.root.findAllByType(BannerAd)).toHaveLength(0);
  expect(height()).toBe(shown);
});
