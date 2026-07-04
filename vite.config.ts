import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Sipp's threaded WASM runtime wants SharedArrayBuffer, which requires the page
// to be cross-origin isolated. COOP `same-origin` + COEP `credentialless`
// enables SAB while still allowing cross-origin model downloads (e.g. from
// huggingface.co) without the remote needing to send CORP headers.
const coiHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

export default defineConfig({
  plugins: [react()],
  // Sipp resolves its worker/wasm assets via import.meta.url; excluding it from
  // esbuild pre-bundling keeps those references intact.
  optimizeDeps: {
    exclude: ['@sipphq/sipp'],
  },
  server: {
    port: 5173,
    headers: coiHeaders,
    // FSEvents on this machine wasn't delivering change notifications (HMR
    // silently served stale modules). Polling guarantees edits are detected.
    watch: { usePolling: true, interval: 200 },
  },
  preview: {
    port: 4173,
    headers: coiHeaders,
  },
});
