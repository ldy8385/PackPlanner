/* eslint-env jest */
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { BackHandler, StyleSheet } from 'react-native';
import App from '../App';

const wait = ms => new Promise(r => setTimeout(r, ms));
export const settle = () => act(async () => { await wait(30); });

const textOf = node =>
  node.children.map(c => (typeof c === 'string' ? c : '')).join('');

/** 다른 화면에 덮여 숨은 부분은 빼고 찾는다 */
const findVisible = (node, test, found = []) => {
  if (typeof node === 'string') { return found; }
  if (node.type === 'View' && StyleSheet.flatten(node.props.style)?.display === 'none') { return found; }
  if (test(node)) { found.push(node); }
  node.children.forEach(child => findVisible(child, test, found));
  return found;
};

/** 앱을 켜고, 사람이 화면에서 하듯 글자나 아이콘을 눌러 움직인다. */
export const launch = async () => {
  let tree;
  const backHandlers = [];
  const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, h) => {
    backHandlers.push(h);
    return { remove: () => backHandlers.splice(backHandlers.indexOf(h), 1) };
  });
  await act(async () => { tree = renderer.create(<App />); });
  await settle();

  const nodes = label =>
    findVisible(tree.root, n => n.type === 'Text' && textOf(n) === label);
  const pickerMap = () =>
    tree.root.findAll(n => n.props.onMessage && n.props.source?.html.includes('center-pin'))[0];
  const app = {
    has: label => nodes(label).length > 0,
    texts: () => findVisible(tree.root, n => n.type === 'Text').map(textOf),
    /** 공유 이미지 미리보기에 그려진 글자. 미리보기는 자리의 크기를 알아야 그려진다. */
    drawn: async () => {
      const area = tree.root.findAll(n => n.type === 'View' && n.props.onLayout).pop();
      await act(async () => { area.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 450 } } }); });
      return tree.root.findAll(n => n.type === 'RNSVGTSpan').map(n => n.props.content);
    },
    colorOf: label => StyleSheet.flatten(nodes(label)[0].props.style).color,
    images: () => findVisible(tree.root, n => n.type === 'Image').map(n => n.props.source?.uri),
    press: async (label, index = 0) => {
      const found = nodes(label);
      let node = found[index < 0 ? found.length + index : index];
      if (!node) {
        throw new Error(`화면에 없음: ${label}\n${app.texts().join(' | ')}`);
      }
      while (node && typeof node.props.onPress !== 'function') { node = node.parent; }
      if (node.props.disabled) { return; }
      await act(async () => { node.props.onPress({}); });
      await settle();
    },
    canPress: label => {
      let node = nodes(label)[0];
      while (node && typeof node.props.onPress !== 'function') { node = node.parent; }
      return !!node && !node.props.disabled;
    },
    /** 점 세 개 단추를 눌러 할 일을 고른다 */
    menu: async (label, index = 0) => {
      await app.press('icon:dots-vertical', index);
      await app.press(label);
    },
    pressImage: async uri => {
      let node = tree.root.findAll(n => n.type === 'Image' && n.props.source?.uri === uri)[0];
      while (typeof node.props.onPress !== 'function') { node = node.parent; }
      await act(async () => { node.props.onPress(); });
      await settle();
    },
    // 입력칸에 보이는 글. event 를 주면 onFocus 같은 일을 먼저 일으킨다
    input: async (placeholder, event) => {
      const find = () => findVisible(tree.root, n => n.type === 'TextInput' && n.props.placeholder === placeholder)[0];
      if (event) await act(async () => { find().props[event]({}); });
      return find().props.value;
    },
    type: async (placeholder, value) => {
      const input = findVisible(tree.root, n => n.props.placeholder === placeholder && n.props.onChangeText)[0];
      await act(async () => { input.props.onChangeText(value); });
    },
    /** 장소 고르는 창의 지도가 처음 보여 주는 가운데 좌표 */
    mapCenter: () =>
      pickerMap().props.source.html.match(/center = \{ lat: ([\d.]+), lng: ([\d.]+)/).slice(1).map(Number),
    /** 지도가 멈춘 뒤 가운데 좌표를 알려 오는 것을 흉내 낸다 */
    moveMap: async (lat, lng) => {
      const map = pickerMap();
      const data = JSON.stringify({ type: 'centerChanged', lat, lng });
      await act(async () => { map.props.onMessage({ nativeEvent: { data } }); await wait(550); });
    },
    /** 이 글자를 담은 부분에 끌기나 구르기 같은 일을 일으킨다 */
    fire: async (label, event, detail) => {
      let node = nodes(label)[0];
      while (typeof node.props[event] !== 'function') { node = node.parent; }
      await act(async () => { node.props[event](detail); });
    },
    /** 떠 있는 창에서 휴대폰 뒤로 가기를 누른다 */
    dismiss: async () => {
      const [dialog] = tree.root.findAll(n => n.props.onRequestClose && n.props.visible);
      await act(async () => { dialog.props.onRequestClose(); });
      await settle();
    },
    wait: ms => act(async () => { await wait(ms); }),
    /** 앱이 처리했으면 true, 앱 밖으로 나가면 false */
    back: async () => {
      let handled = false;
      await act(async () => {
        handled = [...backHandlers].reverse().some(h => h());
      });
      await settle();
      return handled;
    },
    close: async () => {
      await act(async () => { tree.unmount(); });
      spy.mockRestore();
    },
  };
  return app;
};
