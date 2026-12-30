// 앱의 .env 에 있는 열쇠를 Cloudflare 에 등록한다. 값은 화면에 보이지 않고 묶음에도 들어가지 않는다.
// 처음 한 번, 그리고 열쇠를 바꿨을 때 직접 실행한다: npm run secrets
// Pages 는 다음에 올릴 때부터 새 열쇠를 쓰므로 npm run secrets 는 이어서 다시 올린다.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const NAMES = ['KAKAO_API_KEY', 'OPENWEATHER_KEY'];

const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split('\n')
    .map(line => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, name, value]) => [name, value.replace(/^(['"])(.*)\1$/, '$2')]),
);

const missing = NAMES.filter(name => !env[name]);
if (missing.length) {
  console.error(`.env 에 없습니다: ${missing.join(', ')}`);
  process.exit(1);
}

const { status } = spawnSync('npx', ['wrangler', 'pages', 'secret', 'bulk', '--project-name', 'packplanner'], {
  cwd: new URL('.', import.meta.url),
  input: JSON.stringify(Object.fromEntries(NAMES.map(name => [name, env[name]]))),
  stdio: ['pipe', 'inherit', 'inherit'],
});
process.exit(status ?? 1);
