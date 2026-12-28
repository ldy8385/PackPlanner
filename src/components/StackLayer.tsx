import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useBackHandler } from '../hooks/useBackHandler';

// 안의 화면보다 먼저 등록되도록 앞에 둔다. 나중에 등록한 안쪽 화면이 뒤로 가기를 먼저 받는다.
const BackToPrevious: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  useBackHandler(() => {
    onBack();
    return true;
  });
  return null;
};

interface StackLayerProps {
  /** 위에 다른 화면이 열려 있으면 숨긴다. 지우지 않아서 돌아오면 보던 자리와 고른 값이 그대로다. */
  hidden: boolean;
  onBack?: () => void;
  children: ReactNode;
}

const StackLayer: React.FC<StackLayerProps> = ({ hidden, onBack, children }) => (
  <View style={hidden ? styles.hidden : styles.layer}>
    {onBack && <BackToPrevious onBack={onBack} />}
    {children}
  </View>
);

const styles = StyleSheet.create({
  layer: { flex: 1 },
  hidden: { display: 'none' },
});

export default StackLayer;
