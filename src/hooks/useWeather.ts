import {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {OPENWEATHER_KEY} from '../config/apiKeys';
import {Plan} from '../types';
import {fromDateKey, toDateKey} from '../utils/date';

export interface Forecast {
  min: number;
  max: number;
  description: string;
  icon: string;
  humidity: number;
}

/** forecast 가 없으면 예보 범위를 벗어난 날이다. */
export interface DayWeather {
  date: string;
  forecast?: Forecast;
}

export type WeatherStatus =
  | 'loading'
  | 'available'
  | 'past'
  | 'tooFar'
  | 'noLocation'
  | 'error';

interface Weather {
  status: WeatherStatus;
  days: DayWeather[];
}

const FORECAST_DAYS = 5;
const CACHE_MS = 3 * 60 * 60 * 1000;
// 첫 화면과 상세가 같은 예보를 쓰므로 한 번 받은 것을 함께 쓴다
const cache = new Map<string, {days: DayWeather[]; savedAt: number}>();

const addDays = (date: Date, days: number): Date => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const toForecast = (items: any[]): Forecast => {
  const noon =
    items.find(i => new Date(i.dt * 1000).getHours() === 12) ||
    items[Math.floor(items.length / 2)];
  const temps = items.map(i => i.main.temp);
  return {
    min: Math.round(Math.min(...temps)),
    max: Math.round(Math.max(...temps)),
    description: noon.weather[0].description,
    icon: noon.weather[0].icon,
    humidity: noon.main.humidity,
  };
};

const fetchDays = async (
  place: string,
  start: string,
  end: string,
  language: string,
): Promise<DayWeather[]> => {
  const response = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?${place}&appid=${OPENWEATHER_KEY}&units=metric&lang=${
      language === 'ko' ? 'kr' : 'en'
    }`,
  );
  if (!response.ok) throw new Error('Weather fetch failed');
  const {list} = await response.json();

  // 3시간 간격 예보를 날짜별로 묶는다. dt_txt 는 UTC 라서 dt(초)로 기기 시간대의 날짜를 구한다
  const byDate = new Map<string, any[]>();
  list.forEach((item: any) => {
    const date = toDateKey(new Date(item.dt * 1000));
    byDate.set(date, [...(byDate.get(date) || []), item]);
  });

  const days: DayWeather[] = [];
  for (let d = fromDateKey(start); toDateKey(d) <= end; d = addDays(d, 1)) {
    const date = toDateKey(d);
    const items = byDate.get(date);
    days.push({date, forecast: items && toForecast(items)});
  }
  return days;
};

/** 캠핑 장소와 날짜의 예보. 5일 안에 시작하는 캠핑만 받아 온다. */
export const useWeather = (
  trip?: Pick<Plan, 'location' | 'startDate' | 'endDate'>,
): Weather => {
  const {i18n} = useTranslation();
  const {language} = i18n;
  const place =
    trip?.location &&
    `lat=${trip.location.latitude}&lon=${trip.location.longitude}`;
  const start = trip && toDateKey(trip.startDate);
  const end = trip && toDateKey(trip.endDate);
  const [weather, setWeather] = useState<Weather>({status: 'loading', days: []});

  useEffect(() => {
    const empty = (status: WeatherStatus) => setWeather({status, days: []});
    if (!place || !start || !end) return empty('noLocation');
    const now = new Date();
    if (end < toDateKey(now)) return empty('past');
    if (start > toDateKey(addDays(now, FORECAST_DAYS))) return empty('tooFar');

    const key = [place, start, end, language].join();
    const saved = cache.get(key);
    if (saved && Date.now() - saved.savedAt < CACHE_MS) {
      return setWeather({status: 'available', days: saved.days});
    }

    let current = true;
    empty('loading');
    fetchDays(place, start, end, language)
      .then(days => {
        cache.set(key, {days, savedAt: Date.now()});
        if (current) setWeather({status: 'available', days});
      })
      .catch(() => current && empty('error'));
    return () => {
      current = false;
    };
  }, [place, start, end, language]);

  return weather;
};
