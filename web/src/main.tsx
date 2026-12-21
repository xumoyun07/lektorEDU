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
// Pointer-origin ripple for .btn; the CSS supplies the quart-out expansion.
document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const target = event.target as Element | null;
  const host = target?.closest?.('.btn');
  if (!(host instanceof HTMLElement)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = host.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.setAttribute('aria-hidden', 'true');
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
  host.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  window.setTimeout(() => ripple.remove(), 900);
}, { passive: true });