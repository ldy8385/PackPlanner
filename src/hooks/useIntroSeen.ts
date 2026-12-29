import { useEffect, useState } from 'react';
import { storage } from '../utils/storage';

/** 소개 카드를 이미 본 기기인지. 아직 모르면 undefined 이고, 로그인한 사람은 본 것으로 친다. */
export const useIntroSeen = (isLoggedIn: boolean): boolean | undefined => {
  const [seen, setSeen] = useState<boolean>();

  useEffect(() => {
    storage.loadIntroSeen().then(saved => setSeen(now => now || saved));
  }, []);
  useEffect(() => {
    if (!isLoggedIn) return;
    setSeen(true);
    storage.saveIntroSeen();
  }, [isLoggedIn]);

  return seen;
};
