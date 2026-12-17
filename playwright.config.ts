import { defineConfig } from '@playwright/test'

export default defineConfig({
  workers: 1,
  timeout: 45000,
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'chrome',
    actionTimeout: 8000,
    screenshot: 'only-on-failure',
  },
  projects: [1440, 1024, 768, 390, 320].map((width) => ({
    name: String(width),
    use: { viewport: { width, height: 900 } },
  })),
  webServer: { command: 'npm run dev', url: 'http://127.0.0.1:5173', reuseExistingServer: true },
})
