import {TFunction} from 'i18next';

/** 이름을 이어 쓰되, 많으면 앞의 몇 개만 쓰고 나머지는 개수로 줄인다 */
export const joinNames = (names: string[], shown: number, t: TFunction): string => {
  const joined = names.slice(0, shown).join(', ');
  return names.length > shown ? t('camp.andMore', {names: joined, count: names.length - shown}) : joined;
};
