import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  optimizeDeps: {
    // Keep the codecs' WASM URLs relative to their original ES modules.
    exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/png', '@jsquash/resize', '@jsquash/webp'],
  },
  test: {
    include: mode === 'benchmark' ? ['benchmark.ts'] : ['unit/**/*.test.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
}))
