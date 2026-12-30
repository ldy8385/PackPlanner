/**
 * 검색과 광고 심사에서 읽는 글. 화면(앱)과 따로 HTML 로 만든다.
 * 무게는 손으로 적지 않고 ../docs/products-v1.json 에서 뽑는다. 제품 이름이 바뀌면 만들 때 오류가 난다.
 */
import { EMAIL, legal } from '../src/legal.js';
import { brandCount, find, kg, listProducts, median, grams, percentile, table } from './catalog.mjs';

const PLAY = 'https://play.google.com/store/apps/details?id=com.packplanner';

const tents = size =>
  listProducts('TENT').filter(
    ({ ko, weight }) => weight && new RegExp(`(?<!\\d)${size}(P|인용)`).test(ko) && !/풋프린트|플라이|이너/.test(ko),
  );
const packs = (from, to) =>
  listProducts('BAG').filter(({ ko, weight }) => {
    const liters = Number(ko.match(/(?<![\d.-])(\d{2})(?:\+\d+)?L?(?=\s|$)/)?.[1]);
    return weight && liters >= from && liters <= to && !/더플|키트백|컨테이너|드라이|카고|토트|캐리어/.test(ko);
  });

const tentPairs = [
  ['nemo', '호넷 OSMO 1P', '호넷 OSMO 2P'],
  ['nemo', '드래곤플라이 OSMO 1P', '드래곤플라이 OSMO 2P'],
  ['msr', '허바허바 LT 1P', '허바허바 LT 2P'],
  ['msr', '프리라이트 1P', '프리라이트 2P'],
  ['astagear', '윈촨 1P', '윈촨 2P'],
  ['mobigarden', '콜드 마운틴 1P', '콜드 마운틴 2P'],
  ['zerogram', '엘찰텐 제로본 1P', '엘찰텐 제로본 2P'],
].map(([brand, one, two]) => [find(brand, one), find(brand, two)]);

const soloTents = [
  ['nemo', '호넷 엘리트 OSMO 1P'],
  ['msr', '프리라이트 1P'],
  ['nemo', '호넷 OSMO 1P'],
  ['astagear', '윈촨 1P'],
  ['sierradesigns', '하이 사이드 1P'],
  ['zerogram', '스루하이커 ZB 1P'],
  ['msr', '허바허바 LT 1P'],
  ['nemo', '드래곤플라이 OSMO 1P'],
  ['decathlon', '백패킹 돔 텐트 1인용 MT900'],
  ['zerogram', '엘찰텐 UL 1P+'],
  ['naturehike', '몽가 UL 1P'],
  ['mobigarden', '콜드 마운틴 1P'],
  ['msr', '엘릭서 1P'],
].map(args => find(...args));

const duoTents = [
  ['nemo', '호넷 엘리트 OSMO 2P'],
  ['msr', '프리라이트 2P'],
  ['nemo', '호넷 OSMO 2P'],
  ['astagear', '윈촨 2P'],
  ['naturehike', '클라우드업 익스플로러 2P'],
  ['nemo', '드래곤플라이 OSMO 2P'],
  ['msr', '허바허바 LT 2P'],
  ['nemo', '대거 OSMO 2P'],
  ['mobigarden', '콜드 마운틴 2P'],
  ['starus', '옵티마 돔 2P (팩 제외)'],
  ['zerogram', '엘찰텐 제로본 2P'],
  ['snowline', '쉘터돔 2P'],
  ['helinox', '알파인돔 2P'],
  ['msr', '엘릭서 2P'],
  ['color', '느루 텐트 2P'],
].map(args => find(...args));

const backpacks = [
  ['zpacks', '아크 프로 50L'],
  ['hmg', '사우스웨스트 55'],
  ['gossamergear', '고릴라 50 M'],
  ['gossamergear', '마리포사 60 M'],
  ['osprey', '엑소스 프로 55 S/M'],
  ['exped', '라이트닝 50 S/M'],
  ['gregory', '포컬 58 RC M'],
  ['zerogram', '런디 LT 60'],
  ['blackdiamond', '서크 50 백팩 M/L'],
  ['montbell', '릿지 라인 팩 55L'],
  ['decathlon', '백패킹 백팩 60L 트래블 100'],
  ['deuter', '에어컨택트 라이트 50+10'],
  ['mysteryranch', '쿨리 50'],
].map(args => find(...args));

const pegs = ['더트 대거 UL 6인치 텐트 팩 (1개)', '더트 대거 UL 7.5인치 텐트 팩 (1개)'].map(name => find('bigagnes', name).weight);
const mariposa = ['마리포사 60 S', '마리포사 60 L'].map(name => find('gossamergear', name));
const footprint = find('nemo', '드래곤플라이 OSMO 2P 풋프린트');

const legalBody = key =>
  [`<p class="small">${legal.ko[`${key}EffectiveDate`]}</p>`]
    .concat(
      legal.ko[`${key}Content`].map(text => {
        if (text.startsWith('## ')) {return `<h2>${text.slice(3)}</h2>`;}
        return text
          .split('\n\n')
          .map(part => {
            const linked = part
              .replace(/https:\/\/\S+/g, url => `<a href="${url}" rel="noopener">${url}</a>`)
              .replace(EMAIL, `<a href="mailto:${EMAIL}">${EMAIL}</a>`);
            const [first, ...rest] = linked.split('\n• ');
            const items = first.startsWith('• ') ? [first.slice(2), ...rest] : rest;
            const lead = first.startsWith('• ') ? '' : `<p>${first}</p>`;
            return lead + (items.length ? `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>` : '');
          })
          .join('');
      }),
    )
    .join('\n');

export const pages = [
  {
    path: 'about',
    title: 'PackPlanner 소개',
    description: '캠핑 장비 무게와 짐 목록을 정리하는 무료 웹앱. 회원 가입 없이 브라우저에서 바로 씁니다.',
    body: `
<h1>캠핑 짐 꾸리기, PackPlanner</h1>
<p class="lead">장비를 한 번 적어 두고, 갈 때마다 골라 담고, 챙긴 것부터 지워 가는 짐 목록입니다. 회원 가입 없이 브라우저에서 바로 쓸 수 있습니다.</p>
<p class="buttons"><a class="button" href="/">웹에서 쓰기</a><a class="button line" href="${PLAY}" rel="noopener">안드로이드 앱</a></p>
<div class="shots">
  <img src="/img/home.jpg" width="540" height="960" alt="다음 캠핑까지 남은 날과 아직 챙기지 않은 장비가 보이는 첫 화면">
  <img src="/img/bags.jpg" width="540" height="960" alt="배낭 안에 디팩, 디팩 안에 파우치를 넣은 가방 정리 화면">
  <img src="/img/packing.jpg" width="540" height="960" alt="챙긴 장비를 하나씩 체크하는 화면">
  <img src="/img/share.jpg" width="540" height="960" alt="짐 목록과 무게를 그림으로 만든 공유 이미지">
</div>

<h2>쓰는 순서</h2>
<h3>1. 장비 더하기</h3>
<p>제품 이름으로 찾으면 무게까지 함께 들어갑니다. ${brandCount}개 브랜드의 텐트, 배낭, 침낭, 취사도구가 들어 있고, 목록에 없는 장비는 이름과 무게를 직접 적으면 됩니다.</p>
<h3>2. 캠핑 만들기</h3>
<p>날짜와 장소를 정합니다. 출발이 5일 안으로 다가오면 그곳의 기온과 날씨가 첫 화면에 나옵니다. 지난번 캠핑의 짐 목록을 그대로 불러와 시작할 수도 있습니다.</p>
<h3>3. 가방에 나눠 담기</h3>
<p>배낭에 디팩을 넣고 디팩에 랜턴을 넣듯, 실제로 넣는 모양대로 정리합니다. 무게는 가방마다 따로 더해져서 어느 쪽이 무거운지 바로 보입니다.</p>
<h3>4. 챙기면서 체크하기</h3>
<p>남은 것만 골라 볼 수 있어 출발 직전에 확인하기 편합니다. 철수할 때 같은 목록을 한 번 더 열면 두고 오는 물건이 줄어듭니다.</p>
<h3>5. 다녀와서 덜어 내기</h3>
<p>이번에 안 쓴 장비를 표시해 두면, 다음에 같은 목록을 불러올 때 빼고 시작할 수 있습니다.</p>

<h2>적어 둔 내용은 어디에 저장되나요?</h2>
<p>지금 쓰는 브라우저 안에만 저장됩니다. 휴대폰에서 적은 목록이 컴퓨터에 보이지는 않고, 브라우저에서 사이트 자료를 지우면 함께 사라집니다.</p>
<p>아이폰 사파리는 7일 동안 열지 않은 사이트의 자료를 지웁니다. 공유 버튼에서 ‘홈 화면에 추가’를 누르고 새로 생긴 아이콘으로 쓰면 지워지지 않습니다. 사파리에서 적은 목록은 그 아이콘으로 옮겨 가지 않으니 장비를 넣기 전에 추가해 두세요. 안드로이드 앱은 로그인한 계정에 저장하므로 휴대폰을 바꿔도 이어 쓸 수 있습니다.</p>

<h2>자주 묻는 것</h2>
<h3>캠핑장에 인터넷이 안 되면요?</h3>
<p>한 번이라도 열어 본 브라우저라면 신호가 없어도 짐 목록이 열립니다. 지도와 날씨, 장소 찾기는 인터넷이 있어야 나옵니다.</p>
<h3>앱에서 쓰던 목록이 웹에도 나오나요?</h3>
<p>아니요. 웹에는 로그인이 없어서 앱의 목록을 가져올 수 없습니다.</p>
<h3>찾는 제품이 없어요</h3>
<p>제품 찾기 화면의 ‘추가 요청하기’를 누르거나 <a href="mailto:${EMAIL}">${EMAIL}</a>로 브랜드와 제품 이름을 보내 주세요.</p>
<p>제품 무게를 어떤 기준으로 적었는지는 <a href="/guide/gear-weight">장비 무게 읽는 법</a>에 따로 정리했습니다.</p>`,
  },
  {
    path: 'guide/gear-weight',
    title: '캠핑 장비 무게 읽는 법',
    description: '최소 무게와 풀패킹 무게의 차이, 팩과 그라운드시트가 빠진 숫자를 알아보는 법.',
    body: `
<h1>캠핑 장비 무게 읽는 법</h1>
<p class="lead">같은 텐트인데 판매처마다 무게가 다르게 적혀 있을 때가 있습니다. 대개 틀린 숫자가 아니라 무엇까지 올려놓고 쟀는지가 다릅니다.</p>

<h2>최소 무게와 풀패킹 무게</h2>
<p>텐트 설명에는 무게가 두 개 적힌 경우가 많습니다. 최소 무게(Minimum, Trail Weight)는 보통 본체와 플라이, 폴만 잰 값입니다. 풀패킹 무게(Packed Weight)는 팩과 줄, 주머니까지 상자에 든 것을 전부 올린 값이고요. 배낭에 실제로 들어가는 무게는 풀패킹 쪽에 가깝습니다.</p>
<p>두 이름을 어디까지로 볼지는 브랜드마다 조금씩 다릅니다. 두 텐트를 비교할 때는 같은 종류의 숫자끼리 놓고 보세요.</p>

<h2>팩이 빠진 숫자</h2>
<p>팩 무게를 따로 알리거나 아예 적지 않는 텐트도 있습니다. 가벼운 알루미늄 팩은 하나에 ${pegs[0]}~${pegs[1]}g이라, 여덟 개를 쓰면 ${pegs[0] * 8}~${pegs[1] * 8}g이 더해집니다. 1kg이 안 되는 텐트라면 작은 차이가 아닙니다.</p>
<p>PackPlanner 목록에서는 이런 제품 이름에 ‘(팩 제외)’를 붙였습니다. 쓰는 팩의 무게를 재서 더해 두면 맞습니다.</p>

<h2>그라운드시트는 따로 파는 경우가 많습니다</h2>
<p>${footprint.brand}의 ${footprint.ko}는 ${grams(footprint.weight)}입니다. 텐트 무게만 보고 샀다가 바닥에 까는 것까지 챙기면 이만큼 늘어납니다. 텐트를 사면 함께 주는 제품도 있으니 구성품을 먼저 확인하세요.</p>

<h2>배낭과 침낭은 사이즈를 봅니다</h2>
<p>등판 길이나 키에 맞춰 사이즈가 나뉘는 제품은 무게도 다릅니다. ${mariposa[0].brand} 마리포사 60은 S가 ${grams(mariposa[0].weight)}, L이 ${grams(mariposa[1].weight)}입니다. 숫자가 하나만 적혀 있으면 어느 사이즈를 잰 값인지부터 확인하세요.</p>
<p>침낭은 한 가지를 더 조심해야 합니다. ‘다운 800g’처럼 적힌 숫자는 안에 든 솜털의 무게입니다. 겉감과 지퍼까지 더한 총중량은 그보다 훨씬 무겁습니다.</p>

<h2>어디부터 줄일까</h2>
<p>PackPlanner에 실린 제품의 무게를 분류별로 줄 세워 보면 이렇습니다. ‘가벼운 편’은 제품 열 개를 가벼운 순으로 세웠을 때 첫 번째쯤 오는 무게입니다.</p>
${table(
  ['분류', '가벼운 편', '가운데'],
  [
    ['텐트', 'TENT'],
    ['침낭', 'SLEEPING_BAG'],
    ['매트', 'MAT'],
    ['타프', 'TARP'],
    ['의자', 'CHAIR'],
    ['테이블', 'TABLE'],
    ['랜턴과 헤드램프', 'LIGHTING'],
  ].map(([name, category]) => {
    const list = listProducts(category).filter(({ weight }) => weight);
    return [name, kg(percentile(list, 0.1)), kg(median(list))];
  }),
)}
<p>랜턴을 바꿔 줄일 수 있는 무게는 몇십 그램이지만 텐트나 의자는 킬로그램 단위로 달라집니다. 짐이 무겁다면 가장 큰 물건부터 저울에 올려 보세요.</p>

<h2>집에서 재는 법</h2>
<p>작은 물건은 주방 저울로 충분합니다. 텐트나 침낭처럼 저울 밖으로 넘치는 것은 큰 그릇을 올리고 0으로 맞춘 다음 그 위에 얹습니다. 배낭은 손잡이에 거는 여행 가방 저울이 편합니다. 어느 쪽이든 실제로 들고 갈 모습, 그러니까 주머니에 넣은 채로 재야 나중에 합계가 맞습니다.</p>`,
  },
  {
    path: 'guide/tent-weight',
    title: '1인용, 2인용 텐트 무게 비교',
    description: `NEMO, MSR, 제로그램, 네이처하이크 등 백패킹 텐트의 풀패킹 무게를 1인용과 2인용으로 나눠 비교했습니다.`,
    body: `
<h1>1인용, 2인용 텐트 무게 비교</h1>
<p class="lead">PackPlanner에 실린 제품 가운데 이름에 1인용이나 2인용이라고 적힌 텐트를 모았습니다. 무게순으로 세웠을 때 가운데 오는 값은 1인용이 ${kg(median(tents(1)))}, 2인용이 ${kg(median(tents(2)))}입니다.</p>

<h2>1인용</h2>
${table(['텐트', '무게'], soloTents.sort((a, b) => a.weight - b.weight).map(p => [`${p.brand} ${p.ko}`, grams(p.weight)]))}

<h2>2인용</h2>
${table(['텐트', '무게'], duoTents.sort((a, b) => a.weight - b.weight).map(p => [`${p.brand} ${p.ko}`, grams(p.weight)]))}
<p class="small">제조사나 판매처가 공개한 <a href="/guide/gear-weight">풀패킹 무게</a>입니다. ‘(팩 제외)’가 붙은 제품은 팩 무게를 더해서 비교하세요. 연식이 바뀌면 무게도 달라질 수 있습니다.</p>

<h2>2인용은 얼마나 더 무거울까</h2>
<p>같은 모델을 1인용과 2인용으로 함께 파는 제품만 골라 차이를 계산했습니다.</p>
${table(
  ['모델', '1인용', '2인용', '차이'],
  tentPairs.map(([one, two]) => [
    `${one.brand} ${one.ko.replace(/ 1P$/, '')}`,
    grams(one.weight),
    grams(two.weight),
    `+${grams(two.weight - one.weight)}`,
  ]),
)}
<p>차이는 ${grams(Math.min(...tentPairs.map(([a, b]) => b.weight - a.weight)))}에서 ${grams(Math.max(...tentPairs.map(([a, b]) => b.weight - a.weight)))}까지 벌어집니다. 차이가 작은 모델이라면 혼자 다녀도 2인용을 고를 만합니다. 배낭을 안에 들이고 옷을 갈아입을 자리가 생기니까요. 둘이 간다면 1인용 두 동보다 2인용 하나를 나눠 드는 쪽이 훨씬 가볍습니다.</p>

<h2>무게 말고 확인할 것</h2>
<h3>팩 없이 서는지</h3>
<p>폴만 끼우면 서는 자립식은 나무 데크처럼 팩을 박기 어려운 곳에서 편합니다. 비자립식은 폴이 적거나 등산 스틱으로 대신해서 가볍지만, 줄을 당겨 고정할 자리가 있어야 합니다.</p>
<h3>안쪽이 메시인지 천인지</h3>
<p>메시가 넓은 텐트는 가볍고 여름에 시원합니다. 늦가을부터는 바람이 그대로 들어와 춥습니다. 같은 텐트라도 겨울용 이너를 따로 파는 브랜드가 있으니 언제 주로 쓸지 먼저 정하세요.</p>
<h3>접었을 때 길이</h3>
<p>자전거나 오토바이에 싣는다면 무게보다 폴 길이가 먼저 걸립니다. 핸들바에 달 수 있게 폴을 짧게 접는 ‘바이크팩’ 모델이 따로 나오기도 합니다.</p>`,
  },
  {
    path: 'guide/backpack-weight',
    title: '백패킹 배낭 용량별 무게',
    description: '30L부터 70L까지 배낭 무게가 얼마나 다른지, 50~60L 배낭 무게를 제품별로 비교했습니다.',
    body: `
<h1>백패킹 배낭 용량별 무게</h1>
<p class="lead">빈 배낭도 짐입니다. 용량이 커지면 얼마나 무거워지는지, 같은 용량에서는 얼마나 차이 나는지 PackPlanner에 실린 배낭으로 살펴봤습니다.</p>

<h2>용량이 커질수록</h2>
${table(
  ['용량', '가벼운 편', '가운데', '무거운 편'],
  [[30, 39], [40, 49], [50, 59], [60, 69], [70, 85]].map(([from, to]) => {
    const list = packs(from, to);
    return [`${from}~${to}L`, kg(percentile(list, 0.1)), kg(median(list)), kg(percentile(list, 0.9))];
  }),
)}
<p class="small">‘가벼운 편’과 ‘무거운 편’은 열 개를 무게순으로 세웠을 때 첫 번째와 아홉 번째쯤입니다. 더플백과 방수 가방은 뺐습니다. 같은 배낭의 사이즈가 여럿이면 각각 셌습니다.</p>
<p>용량이 한 단계 커질 때보다 같은 용량 안에서의 차이가 더 큽니다. 50L대에서 가벼운 편과 무거운 편은 ${kg(percentile(packs(50, 59), 0.9) - percentile(packs(50, 59), 0.1))}이나 벌어집니다. 배낭을 줄여 가볍게 하려고 했다면, 용량은 그대로 두고 배낭을 바꾸는 방법도 있는 셈입니다.</p>

<h2>50~60L 배낭</h2>
${table(['배낭', '무게'], backpacks.sort((a, b) => a.weight - b.weight).map(p => [`${p.brand} ${p.ko}`, grams(p.weight)]))}

<h2>가벼운 배낭이 늘 편하지는 않습니다</h2>
<p>1kg이 안 되는 배낭은 프레임과 허리 벨트를 얇게 하거나 뺀 경우가 많습니다. 짐이 가벼울 때는 문제가 없지만, 물과 식량을 가득 넣으면 무게가 어깨로 몰립니다. 제조사가 적어 둔 권장 하중을 보고 자기 짐 무게와 맞춰 보세요.</p>
<p>짐 무게를 모르는 채로 배낭부터 고르면 어긋나기 쉽습니다. 텐트, 침낭, 매트처럼 부피가 큰 물건을 먼저 정하고 그것들이 들어갈 배낭을 고르는 순서를 권합니다.</p>

<h2>용량을 정할 때</h2>
<p>여름 1박이라면 40L대로도 충분한 경우가 많습니다. 겨울에는 침낭과 옷의 부피가 커져서 같은 1박이라도 60L 안팎이 필요합니다. 집에 있는 큰 비닐봉지에 가져갈 물건을 모두 넣어 보면 부피를 어림할 수 있습니다. 쓰레기봉투에는 리터가 적혀 있어서 더 쉽습니다.</p>`,
  },
  {
    path: 'guide/packing-list',
    title: '캠핑 준비물 목록',
    description: '오토캠핑, 백패킹, 모토캠핑과 자전거캠핑에서 달라지는 준비물과 출발 전날, 철수할 때 확인할 것.',
    body: `
<h1>캠핑 준비물 목록</h1>
<p class="lead">어떻게 가든 필요한 것부터 적고, 차로 갈 때와 걸어갈 때 달라지는 것을 나눴습니다. 필요한 줄만 골라 쓰세요.</p>

<h2>어떻게 가든 챙기는 것</h2>
<ul class="check">
  <li>텐트, 폴, 팩, 망치</li>
  <li>침낭과 매트</li>
  <li>랜턴이나 헤드램프, 여분 배터리</li>
  <li>버너와 연료, 라이터</li>
  <li>코펠, 컵, 수저</li>
  <li>물과 먹을 것</li>
  <li>갈아입을 옷, 비옷, 여벌 양말</li>
  <li>세면도구, 휴지, 물티슈</li>
  <li>상비약, 밴드, 벌레 기피제</li>
  <li>쓰레기봉투</li>
  <li>보조배터리와 충전 케이블</li>
</ul>
<p>버너는 있는데 가스가 없거나, 텐트는 있는데 팩 주머니만 집에 남는 일이 흔합니다. 짝이 있는 물건은 한 주머니에 넣어 두고 목록에도 붙여 적으면 덜 빠뜨립니다.</p>

<h2>오토캠핑</h2>
<ul class="check">
  <li>타프와 타프 폴</li>
  <li>테이블과 의자</li>
  <li>아이스박스와 얼음</li>
  <li>릴선 (캠핑장에서 허용하는 전력 확인)</li>
  <li>화로대, 장작, 집게, 재를 담을 통</li>
  <li>이불이나 두꺼운 담요</li>
</ul>
<p>차에 실을 자리가 넉넉하면 짐이 끝없이 늘어납니다. 다녀와서 한 번도 꺼내지 않은 물건을 표시해 두고 다음 목록에서 빼세요. 두세 번만 해도 트렁크가 달라집니다.</p>

<h2>백패킹</h2>
<ul class="check">
  <li>배낭과 배낭 덮개</li>
  <li>등산 스틱</li>
  <li>물통, 정수 필터</li>
  <li>불 없이 먹을 수 있는 음식</li>
  <li>지도를 미리 받아 둔 휴대폰</li>
  <li>배변 봉투와 모종삽</li>
</ul>
<p>국립공원을 비롯해 산에서는 정해진 곳 밖의 야영과 취사가 금지된 곳이 많습니다. 갈 곳의 규정을 먼저 확인하고, 불을 쓸 수 없는 곳이라면 버너 대신 데우지 않아도 되는 음식을 챙기세요.</p>

<h2>모토캠핑과 자전거캠핑</h2>
<ul class="check">
  <li>짐을 묶을 끈과 여분 끈</li>
  <li>방수 가방이나 큰 비닐</li>
  <li>펑크 수리 도구와 펌프</li>
  <li>공구, 여분 튜브</li>
  <li>자물쇠</li>
  <li>전조등과 후미등 충전</li>
</ul>
<p>좌우 무게가 다르면 주행 중에 한쪽으로 쏠립니다. 양쪽 가방의 무게를 따로 재 보고, 무거운 것은 아래쪽에 넣습니다.</p>

<h2>추운 계절에 더할 것</h2>
<ul class="check">
  <li>한 단계 따뜻한 침낭, 두 장으로 겹칠 매트</li>
  <li>핫팩, 보온병</li>
  <li>모자, 장갑, 두꺼운 양말</li>
  <li>일산화탄소 경보기</li>
</ul>
<p class="warn">텐트 안에서 숯, 장작, 가스 난로를 피우지 마세요. 환기구를 열어 두어도 일산화탄소 중독 사고가 날 수 있습니다. 경보기는 만약을 위한 것이지 난로를 써도 된다는 뜻이 아닙니다.</p>

<h2>출발 전날</h2>
<p>랜턴을 켜 보고, 버너에 불을 붙여 보고, 가스가 얼마나 남았는지 흔들어 봅니다. 일기 예보에서 최저 기온과 바람을 확인하고 침낭과 옷을 다시 정합니다. 냉장고에 넣어 둔 음식은 목록 맨 위에 적어 두세요. 아침에 가장 잘 잊습니다.</p>

<h2>철수할 때</h2>
<p>올 때 쓴 목록을 그대로 한 번 더 체크합니다. 팩은 박은 수와 뽑은 수를 세고, 텐트를 걷은 자리와 의자 밑을 마지막으로 둘러봅니다. 젖은 텐트는 집에 와서 다시 펴 말려야 곰팡이가 생기지 않습니다.</p>
<p class="buttons"><a class="button" href="/">내 준비물 목록 만들기</a></p>`,
  },
  {
    path: 'terms',
    title: '이용약관',
    description: 'PackPlanner 웹 버전 이용약관',
    body: `<h1>이용약관</h1>\n${legalBody('terms')}`,
  },
  {
    path: 'privacy',
    title: '개인정보처리방침',
    description: 'PackPlanner 웹 버전 개인정보처리방침',
    body: `<h1>개인정보처리방침</h1>\n${legalBody('privacy')}`,
  },
];
