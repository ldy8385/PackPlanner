import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import FastImage from 'react-native-fast-image';
import { useTranslation } from 'react-i18next';

interface PhotoViewerProps {
  uri: string;
  onClose: () => void;
  onDelete?: () => void;
}

/** 사진 한 장을 화면 가득 보여 준다 */
const PhotoViewer: React.FC<PhotoViewerProps> = ({ uri, onClose, onDelete }) => {
  const { t } = useTranslation();
  return (
    <Modal visible statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View style={styles.viewer}>
        <View style={styles.header}>
          <IconButton icon="close" iconColor="#FFFFFF" accessibilityLabel={t('common.close')} onPress={onClose} />
          {onDelete && (
            <IconButton
              icon="delete-outline"
              iconColor="#FFFFFF"
              accessibilityLabel={t('plan.deletePhotoTitle')}
              onPress={onDelete}
            />
          )}
        </View>
        <FastImage source={{ uri }} style={styles.photo} resizeMode={FastImage.resizeMode.contain} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  viewer: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 36, paddingHorizontal: 8 },
  photo: { flex: 1 },
});

export default PhotoViewer;
