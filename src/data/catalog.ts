import { useSyncExternalStore } from 'react';
import bundled from '../../docs/products-v1.json';
import { GearCategory, Manufacturer } from '../types';
import { createMatcher, toSearchText } from '../utils/search';

/**
 * '장비 더하기'에 나오는 제품 목록과 브랜드 이름.
 *
 * 원본은 docs/products-v1.json 하나다. 앱에 넣어 두고, 푸시하면 GitHub 페이지로도 나가
 * 이미 깔린 앱이 새 목록을 받아 간다(utils/catalogSync.ts). 모양을 바꾸면 깔려 있는 앱이
 * 못 읽으므로, 바꿀 때는 v2 파일을 따로 만든다.
 *
 * 제품은 [한글, 영문, 분류, 무게(g)]. 무게는 각 제조사(또는 국내 공식몰)가 공개한 값을 넣고,
 * 거기 없으면 국내외 판매처나 매체가 옮겨 적은 제조사 사양을 쓴다. 출처는 브랜드의 source 에 적는다.
 * - 풀패킹(폴, 팩, 그라운드시트, 수납 주머니 등 기본 구성품 전부) 기준이다.
 *   부품별로만 공개하면 더해서 넣는다. 이너나 스킨이 두 벌 오면 한 벌씩 더해 따로 적는다.
 *   그라운드시트(풋프린트)를 함께 주는 텐트는 그 무게까지 넣고, 따로 팔면 별도 제품으로 적는다.
 * - 팩이나 부속 무게를 공개하지 않은 텐트는 이름에 '(팩 제외)'를 적는다.
 * - 사이즈가 여럿이면 이름에 사이즈를 적는다.
 * - 온스로만 공개한 값은 g으로 환산했다.
 * - 공개한 무게를 찾지 못한 제품은 무게를 적지 않는다. 화면에도 비워 둔다.
 * 브랜드의 key 는 이미 저장된 장비가 쓰므로 바꾸지 않는다. also 는 찾을 때만 쓰는 다른 표기다.
 */
export interface Product {
  id: string;
  brand: string;
  ko: string;
  en: string;
  category: GearCategory;
  weight: number; // 모르면 0
}

interface Brand extends Manufacturer {
  also?: string;
}

interface Catalog {
  brands: Brand[];
  names: Map<string, Brand>;
  products: Product[];
  /** 제품마다 찾을 글. 수천 개라 글자를 칠 때마다 다듬으면 느려서, 처음 찾을 때 한 번만 만든다. */
  searchTexts?: string[];
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

const categories = new Set<unknown>(Object.values(GearCategory));

/** 새 목록에는 이 앱이 모르는 분류가 있을 수 있다. 읽지 못하는 줄은 뺀다. */
const parseCatalog = (json: any): Catalog => {
  const brands: Brand[] = json.brands.filter((b: any) => isText(b?.key) && isText(b.ko) && isText(b.en));
  return {
    brands,
    names: new Map(brands.map(brand => [brand.key, brand])),
    products: brands.flatMap(({ key, products }: any) =>
      (Array.isArray(products) ? products : [])
        .filter(
          ([ko, en, category, weight = 0]) =>
            isText(ko) && isText(en) && categories.has(category) && Number.isInteger(weight) && weight >= 0,
        )
        .map(([ko, en, category, weight = 0]) => ({ id: `${key}:${en}`, brand: key, ko, en, category, weight })),
    ),
  };
};

let current = parseCatalog(bundled);
const minProducts = current.products.length / 2;
const listeners = new Set<() => void>();

/** 받은 목록으로 바꾼다. 깨졌거나 제품이 뭉텅 빠진 목록이면 그대로 두고 false 를 돌려준다. */
export const replaceCatalog = (text: string): boolean => {
  try {
    const catalog = parseCatalog(JSON.parse(text));
    if (catalog.products.length < minProducts) return false;
    current = catalog;
  } catch {
    return false;
  }
  listeners.forEach(listener => listener());
  return true;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getCatalog = (): Catalog => current;

/** 지금 쓰는 목록. 새 목록을 받으면 화면을 다시 그린다. */
export const useCatalog = (): Catalog => useSyncExternalStore(subscribe, getCatalog);

export const getManufacturerName = (key: string | undefined, language: string): string => {
  const brand = key && current.names.get(key);
  if (!brand) return key ?? '';
  return language === 'en' ? brand.en : brand.ko;
};

/** 제품이 있는 브랜드를 보이는 이름 순서로 늘어놓는다. 한글은 가나다순이고 영문은 그 뒤에 온다. */
export const sortedBrands = ({ products }: Catalog, language: string): string[] => {
  const order = (key: string) => {
    const name = getManufacturerName(key, language).toLowerCase();
    return (/^[가-힣]/.test(name) ? '0' : '1') + name;
  };
  return [...new Set(products.map(product => product.brand))]
    .map(key => ({ key, order: order(key) }))
    .sort((a, b) => (a.order < b.order ? -1 : 1))
    .map(brand => brand.key);
};

/** 제조사를 찾을 때 견주는 글. 한글, 영문, 다른 표기를 모두 담는다. */
export const brandSearchText = (key: string): string => {
  const brand = current.names.get(key);
  return brand ? [brand.ko, brand.en, brand.also].filter(Boolean).join(' ') : key;
};

/** 브랜드와 제품 이름은 한글, 영문 모두 된다. */
export const searchProducts = (catalog: Catalog, query: string): Product[] => {
  const texts = (catalog.searchTexts ??= catalog.products.map(p =>
    toSearchText(`${brandSearchText(p.brand)} ${p.ko} ${p.en}`),
  ));
  const matches = createMatcher(query);
  return catalog.products.filter((_, i) => matches(texts[i]));
};
