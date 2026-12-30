/** 글을 HTML 로 만들고 sitemap.xml 과 robots.txt 를 함께 적는다. sw.js 가 간직할 주소와 내용을 돌려준다 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { EMAIL } from '../src/legal.js';
import { pages } from './content.mjs';

const SITE = 'https://packplanner.dongstudio.link';

const STYLE = `
:root { color-scheme: light dark; --bg: #f9fafb; --card: #fff; --text: #1f2937; --sub: #6b7280; --line: #e5e7eb; --main: #4f46e5; --warn: #fef3c7; }
@media (prefers-color-scheme: dark) { :root { --bg: #111827; --card: #1f2937; --text: #e5e7eb; --sub: #9ca3af; --line: #374151; --main: #a5b4fc; --warn: #422006; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 17px/1.75 -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif; word-break: keep-all; overflow-wrap: anywhere; -webkit-text-size-adjust: 100%; }
header, main, footer { max-width: 680px; margin: 0 auto; padding: 0 20px; }
header { display: flex; align-items: center; justify-content: space-between; height: 64px; }
header a { display: flex; align-items: center; gap: 8px; color: var(--text); font-weight: 700; text-decoration: none; }
header img { width: 28px; height: 28px; border-radius: 7px; }
header .open { color: var(--main); font-size: 15px; }
h1 { margin: 24px 0 12px; font-size: 30px; line-height: 1.35; }
h2 { margin: 48px 0 12px; font-size: 22px; line-height: 1.4; }
h3 { margin: 28px 0 4px; font-size: 18px; }
p { margin: 0 0 16px; }
a { color: var(--main); }
ul { margin: 0 0 16px; padding-left: 22px; }
.lead { color: var(--sub); font-size: 18px; }
.small { color: var(--sub); font-size: 14px; }
.warn { padding: 14px 16px; border-radius: 12px; background: var(--warn); }
.buttons { display: flex; flex-wrap: wrap; gap: 10px; margin: 24px 0; }
.button { padding: 10px 20px; border: 1px solid #4f46e5; border-radius: 12px; background: #4f46e5; color: #fff; font-weight: 700; text-decoration: none; }
.button.line { background: none; color: var(--main); border-color: var(--main); }
.shots { display: flex; gap: 12px; margin: 0 -20px; padding: 0 20px 8px; overflow-x: auto; }
.shots img { width: 200px; height: auto; border-radius: 14px; }
.table { margin: 0 0 16px; overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--card); }
table { width: 100%; border-collapse: collapse; font-size: 16px; font-variant-numeric: tabular-nums; }
th, td { padding: 10px 14px; text-align: right; white-space: nowrap; }
th:first-child, td:first-child { text-align: left; white-space: normal; }
th { color: var(--sub); font-size: 14px; }
td { border-top: 1px solid var(--line); }
footer { margin-top: 64px; padding-top: 24px; padding-bottom: 48px; border-top: 1px solid var(--line); font-size: 15px; }
footer ul { display: flex; flex-wrap: wrap; gap: 4px 18px; padding: 0; list-style: none; }
`.trim();

// 처음 쓰던 무료 주소로 들어오면 새 주소로 보낸다
const MOVE = `<script>if (/\\.(workers|pages)\\.dev$/.test(location.hostname)) location.replace('${SITE}' + location.pathname);</script>`;

const render = ({ path, title, description, body }) => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${MOVE}
<title>${title.includes('PackPlanner') ? title : `${title} - PackPlanner`}</title>
<meta name="description" content="${description}">
${path === '404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}/${path}">`}
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta name="google-adsense-account" content="ca-pub-8725652445501420">
<link rel="icon" href="/icon-192.png">
<style>${STYLE}</style>
</head>
<body>
<header><a href="/about"><img src="/icon-192.png" alt="">PackPlanner</a><a class="open" href="/">웹에서 쓰기</a></header>
<main>${body}
</main>
<footer>
<ul>
${pages.map(page => `<li><a href="/${page.path}">${page.title}</a></li>`).join('\n')}
</ul>
<p class="small">문의: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
</footer>
</body>
</html>
`;

const notFound = {
  path: '404',
  title: '찾는 페이지가 없습니다',
  description: '주소가 바뀌었거나 없는 페이지',
  body: '\n<h1>찾는 페이지가 없습니다</h1>\n<p>주소가 바뀌었거나 잘못 적힌 것 같습니다.</p>\n<p class="buttons"><a class="button" href="/">첫 화면으로</a></p>',
};

export const writePages = async dist => {
  await Promise.all(
    [...pages, notFound].map(async page => {
      const file = join(dist, `${page.path}.html`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, render(page));
    }),
  );
  const addresses = ['', ...pages.map(({ path }) => path)].map(path => `<url><loc>${SITE}/${path}</loc></url>`);
  await writeFile(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.join('\n')}\n</urlset>\n`,
  );
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return { paths: pages.map(({ path }) => `/${path}`), html: pages.map(render).join('') };
};
