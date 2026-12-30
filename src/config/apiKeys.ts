// API Keys configuration
// Keys are loaded from .env file via react-native-dotenv
import {
  KAKAO_API_KEY as KAKAO_KEY,
  KAKAO_JS_KEY as KAKAO_JS,
  OPENWEATHER_KEY as OW_KEY,
} from '@env';

export const KAKAO_API_KEY = KAKAO_KEY;
export const KAKAO_JS_KEY = KAKAO_JS;
export const OPENWEATHER_KEY = OW_KEY;

export const KAKAO_LOCAL_URL = 'https://dapi.kakao.com/v2/local';
export const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/forecast';
