import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': rootDir,
      'next/server': path.resolve(rootDir, 'tests/shims/next-server.ts'),
      'next/dynamic': path.resolve(rootDir, 'tests/shims/next-dynamic.tsx'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['lib/llmsTxtGeneratorEngine.ts', 'app/api/llms-inspect/route.ts'],
      reporter: ['text', 'json-summary'],
    },
  },
});