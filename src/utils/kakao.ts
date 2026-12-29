import {KAKAO_API_KEY} from '../config/apiKeys';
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

/** 찾지 못하면 빈 배열, 요청이 실패하면 null */
const askKakao = async <T>(path: string): Promise<T[] | null> => {
  try {
    const response = await fetch(`https://dapi.kakao.com/v2/local/${path}`, {
      headers: {Authorization: `KakaoAK ${KAKAO_API_KEY}`},
    });
    // 요청이 거절되면 documents 없이 오류 내용만 온다
    return (await response.json()).documents || null;
  } catch {
    return null;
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

/** 좌표의 주소. 찾지 못했거나 요청이 실패하면 빈 글자 */
export const findAddress = async (latitude: number, longitude: number): Promise<string> => {
  const [spot] = (await askKakao<Spot>(`geo/coord2address.json?x=${longitude}&y=${latitude}`)) || [];
  return spot?.road_address?.address_name || spot?.address?.address_name || '';
};
