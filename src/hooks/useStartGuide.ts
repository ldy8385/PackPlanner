import { useEffect, useState } from 'react';
import { Gear, Plan } from '../types';
import { getGuideSteps } from '../utils/startGuide';
import { storage } from '../utils/storage';

/**
 * 첫 화면의 시작하기 목록. 캠핑이 하나도 없는 사람에게 나오기 시작해서,
 * 네 가지를 다 하거나 그만 보면 이 기기에서는 다시 나오지 않는다.
 */
export const useStartGuide = (userId: string | undefined, isLoaded: boolean, gears: Gear[], plans: Plan[]) => {
  const [guide, setGuide] = useState<{ userId: string; status: 'new' | 'on' | 'done' }>();
  const saved = isLoaded && guide?.userId === userId ? guide?.status : undefined;
  const steps = getGuideSteps(gears, plans);
  const isOn = (saved === 'on' || (saved === 'new' && plans.length === 0)) && !steps.every(({ done }) => done);
  const status = saved && (isOn ? 'on' : 'done');

  // 자료를 받는 동안 미리 읽어 두어, 첫 화면이 나올 때 바로 정해져 있게 한다
  useEffect(() => {
    if (!userId) return;
    let current = true;
    storage.loadStartGuide(userId).then(found => current && setGuide({ userId, status: found || 'new' }));
    return () => {
      current = false;
    };
  }, [userId]);
  useEffect(() => {
    if (!userId || !status) return;
    setGuide({ userId, status });
    storage.saveStartGuide(userId, status);
  }, [userId, status]);

  return { steps: isOn ? steps : undefined, dismiss: () => userId && setGuide({ userId, status: 'done' }) };
};
