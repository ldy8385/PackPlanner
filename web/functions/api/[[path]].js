import api from '../../worker/index.js';

/** 이 폴더가 있으면 Cloudflare Pages 가 /api/ 만 서버 코드로 보내고, 나머지는 파일로 바로 준다 */
export const onRequest = context => api.fetch(context.request, context.env, context);
