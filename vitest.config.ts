import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    css: true,
    // '' as the prefix loads every var, not just VITE_ ones. The database tests
    // need SUPABASE_URL and the service-role key from .env.local.
    env: loadEnv('test', process.cwd(), ''),
    // The gate test drives a real local Postgres; give it room.
    testTimeout: 30_000,
  },
});
