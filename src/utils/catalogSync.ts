import AsyncStorage from '@react-native-async-storage/async-storage';
import { replaceCatalog } from '../data/catalog';

const CATALOG_URL = 'https://ldy8385.github.io/PackPlanner/products-v1.json';
const CATALOG_KEY = 'packplanner_products';
const META_KEY = 'packplanner_products_meta';
const appVersion: string = require('../../package.json').version;

/** 전에 받아 둔 목록의 표시. 앱이 새 판이면 앱에 든 목록이 더 새것일 수 있어 없는 셈 친다. */
const loadEtag = async (): Promise<string | undefined> => {
  const meta = JSON.parse((await AsyncStorage.getItem(META_KEY)) ?? '{}');
  return meta.appVersion === appVersion ? meta.etag : undefined;
};

/** 앱을 켤 때, 전에 받아 둔 목록이 있으면 그것을 쓴다. */
export const loadSavedCatalog = async (): Promise<void> => {
  try {
    if (!(await loadEtag())) return;
    const saved = await AsyncStorage.getItem(CATALOG_KEY);
    if (saved) replaceCatalog(saved);
  } catch {}
};

/** 서버의 목록이 바뀌었으면 받는다. 연결이 없거나 파일이 이상하면 지금 목록을 그대로 쓴다. */
export const refreshCatalog = async (): Promise<void> => {
  try {
    const etag = await loadEtag();
    const response = await fetch(CATALOG_URL, { headers: etag ? { 'If-None-Match': etag } : {} });
    if (response.status !== 200) return;
    const text = await response.text();
    if (!replaceCatalog(text)) return;
    await AsyncStorage.setItem(CATALOG_KEY, text);
    await AsyncStorage.setItem(META_KEY, JSON.stringify({ appVersion, etag: response.headers.get('etag') }));
  } catch {}
};
