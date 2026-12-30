/** 'react-native-view-shot' 과 'react-native-share' 대신 쓴다. 공유 그림은 SVG 한 장이라 그대로 PNG 로 바꾼다. */
import React, { forwardRef } from 'react';
import { View } from 'react-native-web';
import displayFont from '../../android/app/src/main/assets/fonts/BlackHanSans-Regular.ttf';

const WIDTH = 1080;

export default forwardRef((props, ref) => <View ref={ref} {...props} />);

const toDataUrl = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const loadImage = async url => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

export const captureRef = async ({ current }) => {
  const svg = current.querySelector('svg').cloneNode(true);
  const [, , width, height] = svg.getAttribute('viewBox').split(' ').map(Number);
  const size = { width: WIDTH, height: Math.round((WIDTH * height) / width) };
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', size.width);
  svg.setAttribute('height', size.height);
  // 그림으로 바꿀 때는 페이지의 글꼴을 못 쓰므로 제목 글꼴을 안에 넣는다
  const font = await toDataUrl(await (await fetch(displayFont)).blob());
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = `@font-face{font-family:'BlackHanSans-Regular';src:url(${font})}
    text{font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif}`;
  svg.prepend(style);

  const source = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
  const url = await toDataUrl(source);
  const canvas = Object.assign(document.createElement('canvas'), size);
  const context = canvas.getContext('2d');
  context.drawImage(await loadImage(url), 0, 0, size.width, size.height);
  const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!png) {throw new Error('그림을 만들지 못했습니다');}
  return URL.createObjectURL(png);
};

const download = (url, name) => {
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
};

export const Share = {
  /** 공유 창이 있으면 열고, 없으면 내려받는다 */
  open: async ({ url }) => {
    const file = new File([await (await fetch(url)).blob()], 'packplanner.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) {await navigator.share({ files: [file] });}
      else {download(url, file.name);}
    } catch (error) {
      // 그리는 데 오래 걸려 브라우저가 공유 창을 막으면 내려받게 한다. 사용자가 닫은 것은 그대로 알린다.
      if (error.name !== 'NotAllowedError') {throw error;}
      download(url, file.name);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
  },
};
