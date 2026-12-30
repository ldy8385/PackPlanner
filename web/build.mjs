/**
 * 앱 코드(../App.tsx, ../src)를 고치지 않고 브라우저용으로 묶는다.
 * 휴대폰에서만 되는 부품은 src/ 의 것으로 바꿔 끼운다.
 *   node build.mjs           dist/ 에 만든다
 *   node build.mjs --serve   http://localhost:5180 에서 고치는 대로 보여 준다
 */
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import subsetFont from 'subset-font';
import { writePages } from './pages/layout.mjs';

const web = dirname(fileURLToPath(import.meta.url));
const app = resolve(web, '..');
const dist = join(web, 'dist');
const isServing = process.argv.includes('--serve');

const PACKAGES = {
  'react-native': 'reactNative.js',
  '@react-native-async-storage/async-storage': 'asyncStorage.js',
  '@react-native-firebase/database': 'localDatabase.js',
  'react-native-vector-icons/MaterialCommunityIcons': 'Icon.jsx',
  '@react-native-vector-icons/material-design-icons': 'Icon.jsx',
  'react-native-fast-image': 'FastImage.jsx',
  'react-native-view-shot': 'shareImage.jsx',
  'react-native-share': 'share.js',
  'react-native-image-picker': 'empty.jsx',
  'react-native-date-picker': 'empty.jsx',
};
/** 이름 하나만 다른 것은 파일을 따로 두지 않는다 */
const SMALL = {
  '@react-native-firebase/storage': "export { storage as default } from './noServer';",
  '@react-native-firebase/crashlytics': "export { crashlytics as default } from './noServer';",
};
/** 앱의 파일을 통째로 바꾸는 것. 왼쪽은 ../src 아래의 경로 */
const FILES = {
  'config/apiKeys': 'apiKeys.js',
  'contexts/AuthContext': 'AuthContext.jsx',
  'utils/catalogSync': 'catalogSync.js',
  'components/KakaoMap': 'KakaoMap.jsx',
  'components/AdBanner': 'HomeScreenNotice.jsx',
};

const listFiles = async folder =>
  (await readdir(folder, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && /\.(jsx?|tsx?)$/.test(entry.name))
    .map(entry => join(entry.parentPath, entry.name));

/** 코드에 따옴표로 적힌 그림 이름만 골라 글꼴을 줄인다. 전부 담으면 1MB 가 넘는다. */
const makeIcons = async () => {
  const icons = join(app, 'node_modules/react-native-vector-icons');
  const all = JSON.parse(await readFile(join(icons, 'glyphmaps/MaterialCommunityIcons.json'), 'utf8'));
  const sources = await Promise.all(
    [join(app, 'src'), join(web, 'src'), join(app, 'node_modules/react-native-paper/lib/module')].map(listFiles),
  );
  const names = new Set();
  await Promise.all(
    sources.flat().map(async file => {
      for (const [, name] of (await readFile(file, 'utf8')).matchAll(/['"`]([a-z0-9-]+)['"`]/g)) {
        if (all[name]) {names.add(name);}
      }
    }),
  );
  const used = Object.fromEntries([...names].sort().map(name => [name, all[name]]));
  const font = await readFile(join(icons, 'Fonts/MaterialCommunityIcons.ttf'));
  const text = String.fromCodePoint(...Object.values(used));
  return { used, font: await subsetFont(font, text, { targetFormat: 'woff2' }) };
};

const replacePlugin = {
  name: 'replace',
  setup(build) {
    const icons = makeIcons();
    build.onResolve({ filter: /^virtual:/ }, ({ path }) => ({ path, namespace: 'virtual' }));
    build.onLoad({ filter: /^virtual:icons$/, namespace: 'virtual' }, async () => ({
      contents: JSON.stringify((await icons).used),
      loader: 'json',
    }));
    build.onLoad({ filter: /^virtual:icon-font$/, namespace: 'virtual' }, async () => ({
      contents: (await icons).font,
      loader: 'file',
    }));

    build.onResolve({ filter: /^[@a-z]/ }, ({ path }) => {
      if (PACKAGES[path]) {return { path: join(web, 'src', PACKAGES[path]) };}
      if (SMALL[path]) {return { path, namespace: 'small' };}
      return undefined;
    });
    build.onLoad({ filter: /.*/, namespace: 'small' }, ({ path }) => ({
      contents: SMALL[path],
      resolveDir: join(web, 'src'),
    }));

    // 웹에서만 막대를 감싼 칸이 부모 높이를 다 차지한다
    build.onLoad({ filter: /react-native-paper\/lib\/module\/components\/ProgressBar\.js$/ }, async ({ path }) => {
      const code = await readFile(path, 'utf8');
      const fixed = code.replace(/(webContainer: \{\s*width: '100%'),\s*height: '100%'/, '$1');
      if (fixed === code) {throw new Error('ProgressBar.js 가 바뀌었습니다. 높이 고침이 아직 필요한지 보세요.');}
      return { contents: fixed, loader: 'jsx' };
    });

    build.onResolve({ filter: /^\.\.?\// }, ({ path, resolveDir }) => {
      if (resolveDir.startsWith(join(web, 'src'))) {return undefined;}
      const file = FILES[relative(join(app, 'src'), resolve(resolveDir, path))];
      return file && { path: join(web, 'src', file) };
    });
  },
};

const options = {
  entryPoints: [join(web, 'src/main.jsx')],
  outdir: join(dist, 'assets'),
  publicPath: '/assets',
  entryNames: '[name]-[hash]',
  assetNames: '[name]-[hash]',
  bundle: true,
  format: 'esm',
  target: ['safari16', 'chrome107'],
  jsx: 'automatic',
  minify: !isServing,
  sourcemap: isServing && 'inline',
  metafile: true,
  // 앱의 부품은 앱에서, 웹에만 있는 것은 여기서 찾는다
  nodePaths: [join(app, 'node_modules'), join(web, 'node_modules')],
  alias: { react: join(app, 'node_modules/react') },
  mainFields: ['browser', 'module', 'main'],
  conditions: ['browser', 'module'],
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.json'],
  loader: { '.js': 'jsx', '.ttf': 'file', '.png': 'file' },
  define: {
    'process.env.NODE_ENV': JSON.stringify(isServing ? 'development' : 'production'),
    __DEV__: String(isServing),
    global: 'globalThis',
  },
  logOverride: { 'unsupported-require-call': 'silent' },
  plugins: [replacePlugin],
};

/** 묶은 파일 이름을 index.html 에 적고, 간직할 파일 목록을 sw.js 에 적는다 */
const finish = async ({ metafile }) => {
  const files = Object.keys(metafile.outputs).map(file => `/${relative(dist, resolve(file))}`);
  const named = extension => files.find(file => /\/main-/.test(file) && file.endsWith(extension));
  const html = (await readFile(join(web, 'index.html'), 'utf8')).replace('%CSS%', named('.css')).replace('%JS%', named('.js'));
  await writeFile(join(dist, 'index.html'), html);
  const version = createHash('sha256').update(html).update(articles.html).digest('hex').slice(0, 12);
  await esbuild.build({
    entryPoints: [join(web, 'src/sw.js')],
    outfile: join(dist, 'sw.js'),
    minify: true,
    define: { FILES: JSON.stringify(files), PAGES: JSON.stringify(articles.paths), VERSION: JSON.stringify(version) },
  });
  return files;
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(join(web, 'public'), dist, { recursive: true });
const articles = await writePages(dist);

if (isServing) {
  const context = await esbuild.context({
    ...options,
    plugins: [...options.plugins, { name: 'finish', setup: build => build.onEnd(result => result.metafile && finish(result)) }],
  });
  await context.watch();
  const { port } = await context.serve({ servedir: dist, port: 5180, fallback: join(dist, 'index.html') });
  console.log(`http://localhost:${port}`);
} else {
  const files = await finish(await esbuild.build(options));
  console.log(files.join('\n'));
}
