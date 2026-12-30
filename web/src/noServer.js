/** 로그인을 붙이기 전까지 서버로 보내지 않는 것들. 사진과 오류 기록이 여기로 온다. */
const refuse = async () => {
  throw new Error('웹 버전에는 아직 사진을 올릴 수 없습니다');
};
const file = {
  putFile: refuse,
  getDownloadURL: refuse,
  delete: async () => {},
  listAll: async () => ({ items: [], prefixes: [] }),
};

export const storage = () => ({
  ref: () => file,
  refFromURL: () => file,
  setMaxUploadRetryTime: async () => {},
  setMaxOperationRetryTime: async () => {},
});
export const crashlytics = () => ({ recordError: error => console.error(error) });
