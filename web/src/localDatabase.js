/**
 * '@react-native-firebase/database' 대신 쓴다. 로그인 없이 쓰는 동안 장비와 캠핑을 이 브라우저에 둔다.
 * src/utils/firestore.ts 가 쓰는 만큼만 흉내 낸다. 경로는 users/{사용자}/{종류}/{번호} 이고, 한 건이 한 칸이다.
 */
import { transact } from './idb';

const RECORD_DEPTH = 4;
const under = path => IDBKeyRange.bound(`${path}/`, `${path}/\uffff`);
const toRecord = value => JSON.parse(JSON.stringify(value));

/** 한 건이 아닌 경로에 쓰면 읽을 때 빠지므로 막는다 */
const checkRecord = path => {
  if (path.split('/').length !== RECORD_DEPTH) {throw new Error(`저장할 수 없는 경로: ${path}`);}
  return path;
};

let hasAsked = false;
/** 저장 공간이 모자랄 때 브라우저가 지우지 않게 해 달라고 한다. 들어줄지는 브라우저가 정한다. */
const askToKeep = () => {
  if (hasAsked) {return;}
  hasAsked = true;
  navigator.storage?.persist?.().catch(() => {});
};

const snapshot = (key, value) => ({
  key,
  exists: () => value !== undefined,
  val: () => value ?? null,
  forEach: visit => Object.keys(value ?? {}).forEach(k => visit(snapshot(k, value[k]))),
});

const ref = path => ({
  set: async value => {
    checkRecord(path);
    await transact('records', 'readwrite', store => store.put(toRecord(value), path));
    askToKeep();
  },
  update: async values => {
    const entries = Object.entries(values).map(([id, value]) => [checkRecord(`${path}/${id}`), toRecord(value)]);
    await transact('records', 'readwrite', store => entries.forEach(([key, value]) => store.put(value, key)));
    askToKeep();
  },
  remove: () =>
    transact('records', 'readwrite', store => {
      store.delete(path);
      store.delete(under(path));
    }),
  once: async () => {
    const found = {};
    await transact('records', 'readonly', store => {
      store.openCursor(under(path)).onsuccess = ({ target: { result: cursor } }) => {
        if (!cursor) {return;}
        found[cursor.key.slice(path.length + 1)] = cursor.value;
        cursor.continue();
      };
    });
    return snapshot(path.split('/').pop(), Object.keys(found).length > 0 ? found : undefined);
  },
});

export default () => ({
  setPersistenceEnabled: () => {},
  goOffline: async () => {},
  goOnline: async () => {},
  ref,
});
