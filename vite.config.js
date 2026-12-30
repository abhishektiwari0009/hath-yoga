import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function nihyApiPlugin() {
  let cachedHandleApi = null;

  const attachMiddleware = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url || !req.url.startsWith('/api/')) {
        next();
        return;
      }
      try {
        if (!cachedHandleApi) {
          const mod = await import('./server/server.mjs');
          cachedHandleApi = mod.handleApi;
        }
        const url = new URL(req.url, `http://${req.headers.host || 'localhost:5173'}`);
        await cachedHandleApi(req, res, url);
      } catch (err) {
        console.error('[NIHY Vite API error]', err);
        if (!res.headersSent) {
          const status = err?.status || 500;
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: status >= 500 ? 'Internal API error.' : err.message,
            }),
          );
        }
      }
    });
  };

  return {
    name: 'nihy-api-plugin',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig({
  plugins: [react(), nihyApiPlugin()],
  devtools: {
    apply: 'serve',
  },
});
