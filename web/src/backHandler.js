/**
 * 브라우저의 뒤로 가기를 안드로이드의 뒤로 가기처럼 쓴다.
 * 방문 기록을 한 칸 더 쌓아 두고, 뒤로 가서 그 칸이 빠지면 화면에 먼저 묻는다.
 * 화면이 처리했으면 다시 쌓고, 아무도 처리하지 않으면 원래대로 앞 사이트로 나간다.
 */
const handlers = [];
let isArmed = false;

const arm = () => {
  if (isArmed) {return;}
  isArmed = true;
  window.history.pushState({ packplanner: true }, '');
};

/** 나중에 등록한 쪽부터 묻는다 */
export const handleBack = () => [...handlers].reverse().some(handler => handler());

export const startBackHandler = () => {
  // 크롬은 누르기 전에 쌓은 방문 기록을 건너뛰므로 처음 누를 때 쌓는다
  window.addEventListener('pointerup', arm);
  window.addEventListener('popstate', () => {
    isArmed = false;
    if (handleBack()) {arm();}
    else {window.history.back();}
  });
};

export const BackHandler = {
  addEventListener: (_event, handler) => {
    handlers.push(handler);
    return {
      remove: () => {
        const at = handlers.indexOf(handler);
        if (at !== -1) {handlers.splice(at, 1);}
      },
    };
  },
  exitApp: () => {},
};
