import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/**
 * 휴대폰 뒤로 가기 처리. 처리했으면 true 를 돌려준다.
 * 나중에 등록한 쪽이 먼저 불리므로, 화면이 열릴 때 한 번만 등록해 안쪽 화면이 늘 먼저 받게 한다.
 */
export const useBackHandler = (handler: () => boolean) => {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      latest.current(),
    );
    return () => subscription.remove();
  }, []);
};
