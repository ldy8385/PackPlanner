import {Plan} from '../types';
import {toDateKey} from './date';
import {getSubAddress} from './place';

/** 구글 캘린더에 종일 일정으로 넣는 주소. 끝나는 날은 그다음 날 0시까지로 적어야 한다. */
export const getCalendarUrl = (plan: Plan): string => {
  const dayAfterEnd = new Date(plan.endDate);
  dayAfterEnd.setDate(dayAfterEnd.getDate() + 1);
  const dates = [plan.startDate, dayAfterEnd].map(d => toDateKey(d).replace(/-/g, ''));
  const place = [plan.destination, getSubAddress(plan.location)].filter(Boolean).join(', ');
  const params = [
    'action=TEMPLATE',
    `text=${encodeURIComponent(plan.name)}`,
    `dates=${dates.join('/')}`,
    place && `location=${encodeURIComponent(place)}`,
    plan.description && `details=${encodeURIComponent(plan.description)}`,
  ];
  return `https://calendar.google.com/calendar/render?${params.filter(Boolean).join('&')}`;
};
