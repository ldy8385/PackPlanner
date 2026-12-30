# PackPlanner 웹 버전

앱 코드(`../App.tsx`, `../src`)를 그대로 쓰고, 휴대폰에만 있는 기능을 웹용으로 바꿔 끼워 묶는다. 화면을 고칠 때는 앱 코드를 고친다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm install` | 처음 한 번. 저장소 맨 위에서도 `npm install` 을 해 두어야 한다 |
| `npm run dev` | 고치면서 보기 (http://localhost:5180, 날씨와 장소 찾기는 안 됨) |
| `npx wrangler dev --env-file ../.env` | 날씨와 장소 찾기까지 되는 실제와 같은 환경 |
| `npm test` | 서버 코드, 뒤로 가기, 소개와 가이드 글 시험 |
| `npm run deploy` | 묶어서 https://packplanner.dongstudio.link 에 올리기. 먼저 `npx wrangler login` |
| `npm run secrets` | `../.env` 의 카카오와 날씨 열쇠를 Cloudflare 에 등록. 처음 한 번, 열쇠를 바꿨을 때 |

## 앱과 다른 점

- 안드로이드에서 첫 화면을 열면 플레이스토어로 보낸다(`index.html`). 소개와 가이드 글은 그대로 열린다.
- 로그인이 없다. 장비와 캠핑은 그 브라우저(IndexedDB)에만 저장된다.
- 서버가 필요한 사진, 동기화, 계정 메뉴는 숨긴다(`../src/config/server.ts`).
- 문의와 제품 추가 요청은 이메일 주소를 안내하고 메일 쓰기를 연다.
- 출발 전 알림과 광고가 없다. 처음 넣어 주는 기본 장비도 없다.
- 지도는 OpenStreetMap 이다. 공개해도 되는 열쇠가 따로 필요 없다.
- 날씨와 장소 찾기는 `worker/index.js` 가 열쇠를 붙여 대신 묻는다. 열쇠는 묶음에 들어가지 않는다.
- 아이폰 브라우저에서는 홈 화면에 추가하라는 안내가 나온다. 사파리는 7일 동안 열지 않은 사이트의 자료를 지운다. 인스타그램 안에서 열면 먼저 사파리로 열라는 안내가 나온다.

- 이용약관과 개인정보처리방침은 `src/legal.js` 의 글로 바꾼다. 앱의 글은 `../src/i18n` 에 따로 있다.

## 소개와 가이드 글

`/about`, `/guide/...`, `/terms`, `/privacy` 는 묶을 때 HTML 로 만든다. 글은 `pages/content.mjs`, 모양은 `pages/layout.mjs` 에 있다. 표의 무게는 `../docs/products-v1.json` 에서 뽑으므로 제품을 더하면 다시 올릴 때 숫자가 바뀐다. 앱을 한 번 연 브라우저에는 글도 저장되어 인터넷이 없어도 열린다(`src/sw.js`).

## 광고

- 애드센스 계정 번호가 `index.html` 과 `pages/layout.mjs` 에 있다. `ads.txt` 는 맨 위 주소에 있어야 해서 `../../dongstudio` 의 https://dongstudio.link/ads.txt 를 쓴다. 광고 코드는 승인을 받은 뒤에 넣는다.
- 주소를 바꾸면 `wrangler.jsonc`, `pages/layout.mjs` 의 `SITE`, `index.html` 을 함께 고친다. 장비와 캠핑은 주소마다 따로 저장되어 새 주소로 옮겨 가지 않는다.
