/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { gzipAsset } from './vite/gzipAsset.ts'

export default defineConfig({
  // The lab's inference worker (src/workers) loads the ONNX Runtime binary:
  // workers take `plugins` on the dev server and `worker.plugins` in the build.
  plugins: [react(), tailwindcss(), gzipAsset()],
  worker: { format: 'es', plugins: () => [gzipAsset()] },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  test: {
    environment: './src/test/jsdomUndiciEnvironment.ts',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    // e2e/ holds Playwright specs (npm run test:e2e).
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    css: false,
    env: {
      VITE_API_BASE_URL: 'http://localhost/api/v1',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**', 'scripts/prerender/**'],
      exclude: [
        'src/main.tsx',
        // I/O entry point, exercised by `npm run build`.
        'scripts/prerender/index.mjs',
        'scripts/**/*.test.mjs',
        'src/test/**',
        'src/types/**',
        'src/**/*.d.ts',
        'src/i18n/**',
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
})
