import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/source-serif-4';
import { App } from './App.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
// the offline shell only exists in a built app; in dev it would cache half-edited modules
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(() => {
      if (!('caches' in window)) return;
      // cache the hashed chunks of this first load so the offline shell can actually boot
      const urls = performance.getEntriesByType('resource')
        .map(entry => (entry as PerformanceResourceTiming).name)
        .filter(name => name.startsWith(window.location.origin) && !name.includes('/api/'));
      window.caches.open('lektor-shell-v1').then(cache => Promise.all(urls.map(url => cache.add(url).catch(() => {}))));
    }).catch(() => {});
  });
}