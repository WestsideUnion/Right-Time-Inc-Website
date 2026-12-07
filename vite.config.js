import { defineConfig } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        shop: resolve(__dirname, 'shop/index.html'),
        engraving: resolve(__dirname, 'customization/engraving/index.html'),
        uvPrinting: resolve(__dirname, 'customization/uv-printing/index.html'),
        customWatch: resolve(__dirname, 'customization/custom-watch/index.html'),
        exchangePolicy: resolve(__dirname, 'exchange-policy/index.html')
      },
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
