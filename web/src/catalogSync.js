/** src/utils/catalogSync.ts 대신 쓴다. 받은 목록은 브라우저가 스스로 간직하므로 따로 저장하지 않는다. */
import { replaceCatalog } from '../../src/data/catalog';

const CATALOG_URL = 'https://ldy8385.github.io/PackPlanner/products-v1.json';

export const loadSavedCatalog = async () => {};

/** 바뀌었을 때만 내려받는다. 연결이 없거나 파일이 이상하면 지금 목록을 그대로 쓴다. */
export const refreshCatalog = async () => {
  try {
    const response = await fetch(CATALOG_URL, { cache: 'no-cache' });
    if (response.ok) {replaceCatalog(await response.text());}
  } catch {}
};
