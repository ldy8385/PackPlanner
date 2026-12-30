/** 'react-native-fast-image' 대신 쓴다 */
import React from 'react';
import { Image } from 'react-native-web';

const FastImage = ({ source, ...props }) => <Image source={{ uri: source.uri }} {...props} />;
FastImage.resizeMode = { cover: 'cover', contain: 'contain' };
FastImage.priority = { normal: 'normal' };

export default FastImage;
