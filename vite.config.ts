import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleUploadUrlRequest } from './api/upload-url';

function localApiPlugin(): Plugin {
  return {
    name: 'cosmos-local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      server.middlewares.use('/api/upload-url', (req, res, next) => {
        if (req.method === 'POST') {
          void handleUploadUrlRequest(req, res, env);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
});
