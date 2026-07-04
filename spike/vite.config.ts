import { defineConfig } from 'vite';

// Sipp's multi-threaded WASM runtime wants SharedArrayBuffer, which requires the
// page to be cross-origin isolated. COOP `same-origin` + COEP `credentialless`
// enables SAB while still allowing cross-origin model downloads (e.g. from
// huggingface.co) without the remote needing to send CORP headers.
const crossOriginIsolation = {
  name: 'cross-origin-isolation',
  configureServer(server: { middlewares: { use: (fn: (req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => void) => void } }) {
    server.middlewares.use((_req, res, next) => {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
      next();
    });
  },
  configurePreviewServer(server: { middlewares: { use: (fn: (req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => void) => void } }) {
    server.middlewares.use((_req, res, next) => {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
      next();
    });
  },
};

export default defineConfig({
  plugins: [crossOriginIsolation],
  // Sipp resolves its worker/wasm assets via import.meta.url; excluding it from
  // esbuild pre-bundling keeps those references intact.
  optimizeDeps: {
    exclude: ['@sipphq/sipp'],
  },
  server: {
    port: 5173,
  },
});
