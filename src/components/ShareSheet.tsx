import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from 'react-native-paper';
import Share from 'react-native-share';
import ViewShot, { captureRef } from 'react-native-view-shot';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../contexts/DialogContext';
import { Plan } from '../types';
import { formatDateRange } from '../utils/date';
import BottomSheet from './BottomSheet';
import FilterChip from './FilterChip';
import SceneView from './share/SceneView';
import { SCENE_WIDTH, drawBagScene, drawMountainScene } from './share/scene';

const LOOKS = ['bag', 'mountain'] as const;
type Look = (typeof LOOKS)[number];

/** 짐을 그린 이미지를 미리 보고 모양을 골라 공유한다 */
const ShareSheet: React.FC<{ plan: Plan; onClose: () => void }> = ({ plan, onClose }) => {
  const { t, i18n } = useTranslation();
  const { showAlert } = useDialog();
  const imageRef = useRef<any>(null);
  const [look, setLook] = useState<Look>('bag');
  const [isSharing, setIsSharing] = useState(false);
  const [area, setArea] = useState({ width: 0, height: 0 });

  const scenes = useMemo(() => {
    const labels = {
      title: plan.name,
      dates: formatDateRange(plan.startDate, plan.endDate, i18n.language),
      outside: t('share.outside'),
      emptyBag: t('share.emptyBag'),
      count: (count: number) => t('gear.count', { count }),
      more: (count: number) => t('share.more', { count }),
    };
    return { bag: drawBagScene(plan, labels), mountain: drawMountainScene(plan, labels) };
  }, [plan, t, i18n.language]);
  const scene = scenes[look];

  // 4:5 이미지는 한눈에 보이게, 그보다 긴 이미지는 너비에 맞추고 밀어서 본다
  const previewWidth = Math.min(area.width, (area.height * SCENE_WIDTH) / 1350);

  const share = async () => {
    try {
      const uri = await captureRef(imageRef, { format: 'png', quality: 1 });
      await Share.open({
        url: Platform.OS === 'android' && !uri.startsWith('file:') ? `file://${uri}` : uri,
        type: 'image/png',
        title: t('plan.shareTitle'),
      });
    } catch (error: any) {
      // 공유하지 않고 닫은 것은 오류가 아니다
      if (/did not share|cancel/i.test(error?.message || '')) {return;}
      showAlert({
        title: t('common.error'),
        message: t('plan.shareError'),
        icon: 'error',
        confirmText: t('common.confirm'),
      });
    } finally {
      setIsSharing(false);
    }
  };

  // 큰 그림은 그리는 데 오래 걸려 공유할 때만 그리고, 그려진 다음 찍는다
  useEffect(() => {
    if (isSharing) {share();}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSharing]);

  return (
    <BottomSheet
      visible
      tall
      title={t('trip.share')}
      onClose={onClose}
      footer={
        <Button
          mode="contained"
          icon="share-variant-outline"
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          loading={isSharing}
          disabled={isSharing}
          onPress={() => setIsSharing(true)}>
          {t('share.button')}
        </Button>
      }>
      <View style={styles.looks}>
        {LOOKS.map(name => (
          <FilterChip key={name} label={t(`share.${name}`)} selected={look === name} onPress={() => !isSharing && setLook(name)} />
        ))}
      </View>
      <View style={styles.preview} onLayout={e => setArea(e.nativeEvent.layout)}>
        {previewWidth > 0 && (
          <ScrollView key={look} showsVerticalScrollIndicator={false} contentContainerStyle={styles.previewContent}>
            <View style={styles.image}>
              <SceneView scene={scene} width={previewWidth} />
            </View>
          </ScrollView>
        )}
      </View>
      {/* 실제로 찍는 그림. 화면 밖에 두고 가로가 늘 1080 픽셀이 되게 한다. */}
      {isSharing && (
        <View style={styles.offscreen} pointerEvents="none">
          <ViewShot ref={imageRef}>
            <SceneView scene={scene} width={SCENE_WIDTH / PixelRatio.get()} />
          </ViewShot>
        </View>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  looks: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingBottom: 12 },
  preview: { flex: 1, marginHorizontal: 20 },
  previewContent: { alignItems: 'center' },
  image: { borderRadius: 12, overflow: 'hidden' },
  offscreen: { position: 'absolute', left: -9999, top: 0 },
  button: { borderRadius: 14 },
  buttonContent: { height: 54 },
  buttonLabel: { fontSize: 17, fontWeight: '700' },
});

export default ShareSheet;
