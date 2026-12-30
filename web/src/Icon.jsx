/** 'react-native-vector-icons/MaterialCommunityIcons' 대신 쓴다. 쓰는 그림만 담은 글꼴은 build.mjs 가 만든다. */
import React from 'react';
import { Text } from 'react-native-web';
import glyphs from 'virtual:icons';

const Icon = ({ name, size = 12, color, style, allowFontScaling: _, ...props }) => (
  <Text
    aria-hidden
    selectable={false}
    {...props}
    style={[{ fontFamily: 'MaterialCommunityIcons', fontSize: size, lineHeight: size, color }, style]}>
    {glyphs[name] ? String.fromCodePoint(glyphs[name]) : '?'}
  </Text>
);

export default Icon;
