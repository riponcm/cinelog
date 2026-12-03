import { defineConfig } from 'vitest/config'

/**
 * End-to-end tests: a real Chrome (Puppeteer) drives the built site.
 * Run with `npm run test:e2e`. Kept apart from the unit/integration suite
 * because it builds the app and starts a server first.
 */
export default defineConfig({
  test: {
    include: ['e2e/**/*.e2e.ts'],
    environment: 'node',
    globalSetup: ['e2e/setup/server.ts'],
    testTimeout: 30_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
})
