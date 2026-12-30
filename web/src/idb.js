/** 브라우저의 IndexedDB. 'records' 에 장비와 캠핑을, 'settings' 에 화면 설정을 둔다. */
let opening;

const open = () =>
  (opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('packplanner', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('records');
      request.result.createObjectStore('settings');
    };
    request.onsuccess = () => {
      // 다른 탭이 새 판으로 바꾸려 하면 비켜 준다
      request.result.onversionchange = () => {
        request.result.close();
        opening = undefined;
      };
      resolve(request.result);
    };
    request.onerror = () => {
      opening = undefined;
      reject(request.error);
    };
  }));

/** 한 번에 모두 저장되거나 모두 저장되지 않는다. work 가 돌려준 요청의 결과를 준다. */
export const transact = async (store, mode, work) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = work(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error('저장이 취소되었습니다'));
  });
};
