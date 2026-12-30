import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../App';
import './fonts.css';
import { startBackHandler } from './backHandler';

startBackHandler();
createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  navigator.serviceWorker.register('/sw.js');
}
