const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number): string => String(n).padStart(2, '0');

/** 기기 시간대 기준 YYYY-MM-DD. toISOString 은 UTC 라서 한국에서는 하루 밀릴 수 있다. */
export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** YYYY-MM-DD 를 기기 시간대의 날짜로 되돌린다. */
export const fromDateKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** 앱에서 고른 언어로 날짜를 적는다. 기기 언어는 따르지 않는다. */
export const formatDate = (
  date: Date,
  language: string,
  options: Intl.DateTimeFormatOptions = {month: 'short', day: 'numeric'},
): string =>
  date.toLocaleDateString(language === 'ko' ? 'ko-KR' : 'en-US', options);

/** '오후 8:00' */
export const formatTime = (hour: number, minute: number, language: string): string =>
  new Date(2026, 0, 1, hour, minute).toLocaleTimeString(language === 'ko' ? 'ko-KR' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

/** 같은 달이면 뒤의 달을, 하루짜리면 끝나는 날을 뺀다. 요일을 넣으면 줄이지 않는다. */
export const formatDateRange = (
  start: Date,
  end: Date,
  language: string,
  withWeekday = false,
): string => {
  const full: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    ...(withWeekday && {weekday: language === 'ko' ? 'long' : 'short'}),
  };
  const first = formatDate(start, language, full);
  if (toDateKey(start) === toDateKey(end)) return first;
  const sameMonth = toDateKey(start).slice(0, 7) === toDateKey(end).slice(0, 7);
  const last = formatDate(
    end,
    language,
    sameMonth && !withWeekday ? {day: 'numeric'} : full,
  );
  return [first, last].join(language === 'ko' ? ' ~ ' : ' – ');
};

/** 달력 머리에 쓰는 달 이름과, 일요일부터 시작하는 요일 이름 */
export const getCalendarNames = (language: string) => ({
  months: Array.from({length: 12}, (_, month) =>
    formatDate(new Date(2026, month, 1), language, {month: 'long'}),
  ),
  // 2026년 2월 1일은 일요일
  weekdays: Array.from({length: 7}, (_, day) =>
    formatDate(new Date(2026, 1, 1 + day), language, {weekday: 'short'}),
  ),
});

/** 시각은 무시하고 달력 날짜로만 센다. */
export const getDday = (startDate: Date, now: Date = new Date()): string => {
  const calendarDay = (d: Date) =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
  const diff = calendarDay(startDate) - calendarDay(now);
  if (diff === 0) return 'D-Day';
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
};

/** 다가오는 계획은 가까운 날짜부터, 지난 계획은 그 아래에 최근 순으로 놓는다. */
export const sortPlansByDate = <T extends {startDate: Date; endDate: Date}>(
  plans: T[],
  now: Date = new Date(),
): T[] => {
  const today = toDateKey(now);
  const isPast = (p: T) => toDateKey(p.endDate) < today;
  return [...plans].sort((a, b) => {
    if (isPast(a) !== isPast(b)) return isPast(a) ? 1 : -1;
    const diff = a.startDate.getTime() - b.startDate.getTime();
    return isPast(a) ? -diff : diff;
  });
};
