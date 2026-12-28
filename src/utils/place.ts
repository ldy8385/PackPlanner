import {Location} from '../types';

/**
 * 이름 밑에 따로 보여 줄 주소. 지도에서 고른 곳과 예전에 저장한 계획은
 * 이름 자리에도 주소가 들어 있어, 같은 글자를 두 번 보여 주지 않는다.
 */
export const getSubAddress = (
  location?: Pick<Location, 'name' | 'address'>,
): string | undefined =>
  location?.address && location.address !== location.name
    ? location.address
    : undefined;

// 약 50m. 지도가 고른 곳으로 움직여 멈출 때 생기는 좌표 오차를 덮는 정도
const SAME_SPOT_DEGREES = 0.0005;

export const isSameSpot = (
  location: Location,
  latitude: number,
  longitude: number,
): boolean =>
  Math.abs(location.latitude - latitude) < SAME_SPOT_DEGREES &&
  Math.abs(location.longitude - longitude) < SAME_SPOT_DEGREES;
