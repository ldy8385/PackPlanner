import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../App';
import i18n from '../../src/i18n';
import './fonts.css';
import { startBackHandler } from './backHandler';
import { legal } from './legal';

// 약관과 개인정보처리방침은 웹에 맞는 글로 바꾼다
Object.entries(legal).forEach(([language, texts]) =>
  Object.entries(texts).forEach(([key, text]) => i18n.addResource(language, 'translation', `legal.${key}`, text)),
);
startBackHandler();
createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  navigator.serviceWorker.register('/sw.js');
}
