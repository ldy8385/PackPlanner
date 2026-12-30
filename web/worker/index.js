/**
 * 화면 파일은 Cloudflare 가 바로 주고, /api/ 만 여기로 온다.
 * 장소 찾기와 날씨의 열쇠를 화면에 싣지 않으려고 서버에서 붙여 대신 물어본다.
 */
const KAKAO_PATHS = ['search/keyword.json', 'search/address.json', 'geo/coord2address.json', 'geo/coord2regioncode.json'];
const KAKAO_PARAMS = ['query', 'size', 'x', 'y'];
const HOUR = 3600;

const fail = status => Response.json({ error: status }, { status });

/** 다른 사이트가 우리 열쇠로 물어보지 못하게 한다 */
const isOurs = request => {
  const site = request.headers.get('Sec-Fetch-Site');
  if (site) {return site === 'same-origin';}
  const referer = request.headers.get('Referer');
  return !!referer && URL.canParse(referer) && new URL(referer).host === new URL(request.url).host;
};

const pick = (params, names) =>
  new URLSearchParams(names.filter(name => params.has(name)).map(name => [name, params.get(name)]));

/** 어디에 무엇을 물을지. 받지 않는 요청이면 undefined */
const getQuestion = ({ pathname, searchParams }, env) => {
  if (pathname === '/api/weather') {
    const at = ['lat', 'lon'].map(name => Number(searchParams.get(name) || NaN));
    if (at.some(Number.isNaN)) {return undefined;}
    // 1km 안쪽은 예보가 같아서 묶어 두면 덜 물어본다
    const [lat, lon] = at.map(value => value.toFixed(2));
    const lang = searchParams.get('lang') === 'kr' ? 'kr' : 'en';
    return {
      url: `https://api.openweathermap.org/data/2.5/forecast?${new URLSearchParams({ lat, lon, units: 'metric', lang })}`,
      key: env.OPENWEATHER_KEY,
      sign: (url, key) => [`${url}&appid=${key}`],
      seconds: HOUR,
    };
  }
  const path = pathname.replace('/api/kakao/', '');
  if (!KAKAO_PATHS.includes(path)) {return undefined;}
  return {
    url: `https://dapi.kakao.com/v2/local/${path}?${pick(searchParams, KAKAO_PARAMS)}`,
    key: env.KAKAO_API_KEY,
    sign: (url, key) => [url, { headers: { Authorization: `KakaoAK ${key}` } }],
    seconds: 24 * HOUR,
  };
};

export default {
  async fetch(request, env, context) {
    if (request.method !== 'GET') {return fail(405);}
    if (!isOurs(request)) {return fail(403);}
    const question = getQuestion(new URL(request.url), env);
    if (!question) {return fail(404);}
    if (!question.key) {return fail(503);}

    const cache = caches.default;
    const saved = await cache.match(question.url);
    if (saved) {return saved;}
    const answer = await fetch(...question.sign(question.url, question.key));
    // 거절 이유에는 열쇠가 섞일 수 있어 넘기지 않는다
    if (!answer.ok) {return fail(502);}
    const response = new Response(answer.body, {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${question.seconds}` },
    });
    context.waitUntil(cache.put(question.url, response.clone()));
    return response;
  },
};
