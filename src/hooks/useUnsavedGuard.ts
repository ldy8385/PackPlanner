import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useDialog } from '../contexts/DialogContext';
import { useBackHandler } from './useBackHandler';

/**
 * 편집 화면을 닫는 함수를 돌려준다. 처음 열었을 때와 값이 다르면 나갈지 먼저 묻는다.
 * 휴대폰 뒤로 가기도 같은 방식으로 닫는다.
 */
export const useUnsavedGuard = (values: unknown, onLeave: () => void) => {
  const { t } = useTranslation();
  const { showConfirm } = useDialog();
  const current = JSON.stringify(values);
  const initial = useRef(current);

  const close = () => {
    if (current === initial.current) {
      onLeave();
      return;
    }
    showConfirm({
      title: t('unsaved.title'),
      message: t('unsaved.message'),
      icon: 'warning',
      confirmText: t('unsaved.leave'),
      cancelText: t('unsaved.stay'),
      onConfirm: onLeave,
    });
  };

  useBackHandler(() => {
    close();
    return true;
  });

  return close;
};
