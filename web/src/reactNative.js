/** 'react-native' 대신 쓴다. react-native-web 에 없거나 웹에서 다르게 움직여야 하는 것만 바꾼다. */
import React, { useEffect, useRef } from 'react';
import { Linking, Modal as WebModal, useWindowDimensions as useWebDimensions } from 'react-native-web';
import { BackHandler } from './backHandler';

export * from 'react-native-web';
export { BackHandler };
export const PermissionsAndroid = {};

const openInNewTab = Linking.openURL.bind(Linking);
/** 이메일은 새 탭으로 열면 빈 탭이 남는다 */
Linking.openURL = async url => {
  if (url.startsWith('mailto:')) window.location.href = url;
  else await openInNewTab(url);
};

/** 넓은 화면에서는 가운데에 휴대폰 너비로 그린다. index.html 의 body 너비와 같다. */
const MAX_WIDTH = 480;
export const useWindowDimensions = () => {
  const window = useWebDimensions();
  return { ...window, width: Math.min(window.width, MAX_WIDTH) };
};

const CloseOnBack = ({ onRequestClose }) => {
  const latest = useRef(onRequestClose);
  latest.current = onRequestClose;
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current?.();
      return true;
    });
    return () => subscription.remove();
  }, []);
  return null;
};

/**
 * 안드로이드처럼 뒤로 가기를 하면 창부터 닫는다.
 * 서서히 닫히는 동안에는 뒤 화면의 입력 칸을 눌러도 닫히던 창이 초점을 도로 가져가므로, 닫을 때는 바로 없앤다.
 */
export const Modal = ({ children, visible = true, animationType, onRequestClose, ...props }) => (
  <WebModal
    {...props}
    animationType={visible ? animationType : 'none'}
    visible={visible}
    onRequestClose={onRequestClose}>
    {visible && <CloseOnBack onRequestClose={onRequestClose} />}
    {children}
  </WebModal>
);
