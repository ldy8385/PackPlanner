/**
 * 메모리에서 도는 가짜 Firebase.
 * 실제 SDK 처럼 오프라인에서는 쓰기가 로컬에 바로 반영되고, 서버 응답(Promise)은 오지 않는다.
 */
const state = {};

const reset = () => {
  state.db = {};
  state.files = {};
  state.offline = false;
  state.failWrites = false;
  state.deniedPath = null;
  state.failUploads = false;
  state.uploadGate = null;
  state.failReauth = false;
  state.signedInRecently = true;
  state.user = null;
  state.authListeners = new Set();
  state.version = 0;
};
reset();

const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const parts = path => path.split('/').filter(Boolean);
const read = path => parts(path).reduce((n, k) => (n == null ? undefined : n[k]), state.db);
const write = (path, value) => {
  const keys = parts(path);
  const last = keys.pop();
  let node = state.db;
  keys.forEach(k => {
    node[k] = node[k] || {};
    node = node[k];
  });
  if (value == null) {
    delete node[last];
  } else {
    node[last] = clone(value);
  }
};
const ack = apply => {
  if (state.failWrites) {
    return Promise.reject(new Error('PERMISSION_DENIED'));
  }
  apply();
  return state.offline ? new Promise(() => {}) : Promise.resolve();
};

const snapshot = (key, value) => ({
  key,
  exists: () => value != null,
  val: () => clone(value) ?? null,
  forEach: cb => Object.keys(value || {}).forEach(k => cb(snapshot(k, value[k]))),
});

const database = () => ({
  setPersistenceEnabled: () => {},
  goOffline: async () => {},
  goOnline: async () => {},
  ref: path => ({
    set: value => ack(() => write(path, value)),
    update: values =>
      ack(() => Object.keys(values).forEach(k => write(`${path}/${k}`, values[k]))),
    remove: () => ack(() => write(path, null)),
    once: async () => {
      if (state.deniedPath && path.startsWith(state.deniedPath)) {
        throw new Error('database/permission-denied');
      }
      return snapshot(parts(path).pop(), read(path));
    },
  }),
});

const HOST = 'https://firebasestorage.googleapis.com/v0/b/test/o/';
const fileRef = path => ({
  fullPath: path,
  putFile: async uri => {
    // 시험에서 약속을 넣어 두면 그때까지 올리는 중으로 남는다
    await state.uploadGate;
    if (state.offline || state.failUploads) {
      throw new Error('storage/retry-limit-exceeded');
    }
    state.files[path] = uri;
  },
  getDownloadURL: async () =>
    `${HOST}${encodeURIComponent(path)}?alt=media&token=${++state.version}`,
  delete: async () => {
    if (!(path in state.files)) {
      throw new Error('storage/object-not-found');
    }
    delete state.files[path];
  },
  listAll: async () => {
    const items = [];
    const prefixes = new Set();
    Object.keys(state.files)
      .filter(f => f.startsWith(`${path}/`))
      .forEach(f => {
        const rest = f.slice(path.length + 1).split('/');
        if (rest.length === 1) {
          items.push(fileRef(f));
        } else {
          prefixes.add(`${path}/${rest[0]}`);
        }
      });
    return { items, prefixes: [...prefixes].map(fileRef) };
  },
});
const pathFromUrl = url => decodeURIComponent(url.slice(HOST.length).split('?')[0]);
const storage = () => ({
  ref: fileRef,
  refFromURL: url => fileRef(pathFromUrl(url)),
  setMaxUploadRetryTime: async () => {},
  setMaxOperationRetryTime: async () => {},
});

const setUser = user => {
  state.user = user;
  state.authListeners.forEach(l => l(user));
};
const signIn = uid =>
  setUser({
    uid,
    displayName: 'Camper',
    email: 'camper@example.com',
    reauthenticateWithCredential: async () => {
      if (state.failReauth || state.offline) {
        throw new Error('auth/network-request-failed');
      }
      state.signedInRecently = true;
    },
    delete: async () => {
      if (!state.signedInRecently) {
        throw new Error('auth/requires-recent-login');
      }
      setUser(null);
    },
  });
const auth = () => ({
  get currentUser() {
    return state.user;
  },
  onAuthStateChanged: l => {
    state.authListeners.add(l);
    l(state.user);
    return () => state.authListeners.delete(l);
  },
  signOut: async () => setUser(null),
  signInWithCredential: async () => {},
});
auth.GoogleAuthProvider = { credential: token => ({ token }) };

module.exports = {
  state,
  reset,
  read,
  write,
  signIn,
  database,
  storage,
  auth,
  /** 저장된 다운로드 주소가 실제로 가리키는 파일 내용 */
  fileAt: url => state.files[pathFromUrl(url)],
};
