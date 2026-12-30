/** 글에 넣을 무게를 앱과 같은 제품 목록에서 뽑는다 */
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../../docs/products-v1.json', import.meta.url), 'utf8'));
const products = catalog.brands.flatMap(brand =>
  (brand.products ?? []).map(([ko, , category, weight = 0]) => ({ key: brand.key, brand: brand.ko, ko, category, weight })),
);

export const brandCount = catalog.brands.filter(brand => brand.products?.length).length;
export const listProducts = category => products.filter(product => product.category === category);

/** 이름이 바뀌었거나 무게가 없으면 빈칸으로 두지 않고 멈춘다 */
export const find = (key, ko) => {
  const found = products.find(product => product.key === key && product.ko === ko);
  if (!found?.weight) {throw new Error(`제품 목록에 없거나 무게가 없습니다: ${key} ${ko}`);}
  return found;
};

export const percentile = (list, ratio) => {
  const weights = list.map(({ weight }) => weight).sort((a, b) => a - b);
  return weights[Math.floor((weights.length - 1) * ratio)];
};
export const median = list => percentile(list, 0.5);

export const grams = weight => `${weight.toLocaleString('ko-KR')}g`;
export const kg = weight => (weight < 1000 ? `${Math.round(weight / 10) * 10}g` : `${(weight / 1000).toFixed(1)}kg`);

export const table = (heads, rows) => `<div class="table"><table>
<thead><tr>${heads.map(head => `<th>${head}</th>`).join('')}</tr></thead>
<tbody>
${rows.map(cells => `<tr>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('\n')}
</tbody>
</table></div>`;
