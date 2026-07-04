import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { DEMO_SEED_COMPLETED } from './config';
import { seedDemoProgress } from './utils/demoSeed';
import './index.css';

// Demo presentation aid: mark the intro Python module complete before first
// render so the roadmap opens mid-degree. Additive + idempotent (see config).
if (DEMO_SEED_COMPLETED) seedDemoProgress();

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Missing #root element');

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline app shell (BUILD_PLAN 8.3). Registered only in production builds — in
// dev it would cache Vite's module graph and fight HMR. The model itself is
// cached separately by Sipp in OPFS, so a returning visit works fully offline.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Non-fatal: the app still works online without the service worker.
    });
  });
}
