import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import FastImage from 'react-native-fast-image';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTranslation } from 'react-i18next';
import { Plan, PLAN_MAX_PHOTOS } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useDialog } from '../contexts/DialogContext';
import { firestoreService } from '../utils/firestore';

interface TripPhotosProps {
  plan: Plan;
  /** 사진을 올리는 동안 바뀐 다른 내용을 덮지 않도록, 그때의 계획을 받아 고친다 */
  onChange: (change: (plan: Plan) => Plan) => void;
}

const TripPhotos: React.FC<TripPhotosProps> = ({ plan, onChange }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showAlert, showConfirm } = useDialog();
  const [isUploading, setIsUploading] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const photos = plan.photos || [];

  const upload = async (uri: string) => {
    if (!user) return;
    setIsUploading(true);
    try {
      const url = await firestoreService.uploadPlanPhoto(user.uid, plan.id, uri);
      onChange(p => ({ ...p, photos: [...(p.photos || []), url] }));
    } catch {
      showAlert({ title: t('common.error'), message: t('common.saveError'), icon: 'error', confirmText: t('common.confirm') });
    } finally {
      setIsUploading(false);
    }
  };

  const add = () => {
    if (photos.length >= PLAN_MAX_PHOTOS) {
      showAlert({
        title: t('plan.photos'),
        message: t('plan.photoLimitReached', { max: PLAN_MAX_PHOTOS }),
        icon: 'warning',
        confirmText: t('common.confirm'),
      });
      return;
    }
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.7, maxWidth: 1200, maxHeight: 1200, selectionLimit: 1 },
      ({ assets }) => {
        const uri = assets?.[0]?.uri;
        if (uri) upload(uri);
      },
    );
  };

  const remove = (url: string) =>
    showConfirm({
      title: t('plan.deletePhotoTitle'),
      message: t('plan.deletePhotoMessage'),
      icon: 'delete',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: () => {
        onChange(p => {
          const left = (p.photos || []).filter(photo => photo !== url);
          return { ...p, photos: left.length > 0 ? left : undefined };
        });
        firestoreService.deletePhotoByUrl(url);
      },
    });

  return (
    <View style={[styles.section, { borderBottomColor: colors.outlineVariant }]}>
      <View style={styles.header}>
        <Icon name="image-multiple-outline" size={22} color={colors.onSurfaceVariant} />
        <Text variant="titleMedium" style={{ color: colors.onSurface }}>
          {t('plan.photos')}
        </Text>
        <Text variant="bodyMedium" style={[styles.status, { color: colors.onSurfaceVariant }]}>
          {photos.length > 0 ? `${photos.length}/${PLAN_MAX_PHOTOS}` : t('trip.nothingYet')}
        </Text>
        {isUploading ? (
          <ActivityIndicator size="small" color={colors.primary} style={styles.uploading} />
        ) : (
          <IconButton icon="plus" iconColor={colors.primary} accessibilityLabel={t('plan.addPhoto')} onPress={add} />
        )}
      </View>
      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
          {photos.map(url => (
            <TouchableOpacity key={url} activeOpacity={0.8} onPress={() => setViewing(url)}>
              <FastImage
                source={{ uri: url, priority: FastImage.priority.normal }}
                style={styles.thumbnail}
                resizeMode={FastImage.resizeMode.cover}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {viewing && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setViewing(null)}>
          <View style={styles.viewer}>
            <View style={styles.viewerHeader}>
              <IconButton
                icon="close"
                iconColor="#FFFFFF"
                accessibilityLabel={t('common.close')}
                onPress={() => setViewing(null)}
              />
              <IconButton
                icon="delete-outline"
                iconColor="#FFFFFF"
                accessibilityLabel={t('plan.deletePhotoTitle')}
                onPress={() => {
                  setViewing(null);
                  remove(viewing);
                }}
              />
            </View>
            <FastImage source={{ uri: viewing }} style={styles.photo} resizeMode={FastImage.resizeMode.contain} />
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { borderBottomWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 4, gap: 12 },
  status: { flex: 1 },
  uploading: { marginRight: 14 },
  thumbnails: { gap: 8, paddingBottom: 14 },
  thumbnail: { width: 96, height: 96, borderRadius: 12 },
  viewer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.95)' },
  viewerHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 36, paddingHorizontal: 8 },
  photo: { flex: 1 },
});

export default TripPhotos;
