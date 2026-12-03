import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
    coverage: {
      // Every source file counts, including ones no test imports yet.
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/vite-env.d.ts', 'src/types/**'],
      reporter: ['text-summary', 'html', 'json-summary'],
      // A floor a few points under today's numbers (99 / 96 / 99 / 99 %):
      // CI fails when new code arrives without tests.
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
})
