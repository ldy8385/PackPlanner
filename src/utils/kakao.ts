import {KAKAO_API_KEY, KAKAO_LOCAL_URL} from '../config/apiKeys';
import {Location} from '../types';

/** 카카오가 찾아 준 장소나 주소. 장소에만 id 와 place_name 이, 주소에만 address_type 이 있다 */
interface Found {
  id?: string;
  place_name?: string;
  address_name: string;
  address_type?: 'REGION' | 'ROAD' | 'REGION_ADDR' | 'ROAD_ADDR';
  x: string;
  y: string;
}

// 신호가 약한 곳에서 끝없이 기다리지 않게 한다
const TIMEOUT_MS = 5000;

/** 찾지 못하면 빈 배열, 요청이 실패하면 null */
const askKakao = async <T>(path: string): Promise<T[] | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${KAKAO_LOCAL_URL}/${path}`, {
      headers: {Authorization: `KakaoAK ${KAKAO_API_KEY}`},
      signal: controller.signal,
    });
    // 요청이 거절되면 documents 없이 오류 내용만 온다
    return (await response.json()).documents || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// '중앙동'처럼 번지 없이 넣으면 전국의 같은 이름이 나와 장소를 밀어내므로 앞의 몇 개만 쓴다
const MAX_AREAS = 3;
const isWorthShowing = ({address_type}: Found, index: number) =>
  index < MAX_AREAS || !!address_type?.endsWith('_ADDR');

const toLocation = (found: Found): Location => ({
  name: found.place_name || found.address_name,
  address: found.address_name,
  latitude: parseFloat(found.y),
  longitude: parseFloat(found.x),
  placeId: found.id,
});

/** 이름이나 주소로 장소를 찾는다. 하나도 못 찾았는데 실패한 요청이 있으면 null */
export const searchPlaces = async (query: string): Promise<Location[] | null> => {
  const search = (kind: 'keyword' | 'address') =>
    askKakao<Found>(`search/${kind}.json?query=${encodeURIComponent(query)}&size=10`);
  // 장소 찾기는 그 주소에 등록된 가게나 건물이 없으면 비어 있어, 주소도 함께 찾는다
  const [addresses, places] = await Promise.all([search('address'), search('keyword')]);
  const found = [...(addresses || []).filter(isWorthShowing), ...(places || [])].map(toLocation);
  return found.length || (addresses && places) ? found : null;
};

interface Spot {
  road_address: {address_name: string} | null;
  address: {address_name: string} | null;
}

/** 좌표의 주소. 번지가 없는 바닷가나 매립지는 마을 이름까지만, 해외처럼 그것도 없으면 빈 글자 */
export const findAddress = async (latitude: number, longitude: number): Promise<string> => {
  const at = `x=${longitude}&y=${latitude}`;
  const spots = await askKakao<Spot>(`geo/coord2address.json?${at}`);
  if (!spots) return '';
  const address = spots[0]?.road_address?.address_name || spots[0]?.address?.address_name;
  if (address) return address;
  const areas = await askKakao<{address_name: string}>(`geo/coord2regioncode.json?${at}`);
  return areas?.[0]?.address_name || '';
};
