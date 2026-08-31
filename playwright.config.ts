import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: process.env.CI ? 2 : undefined,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], browserName: 'chromium', viewport: { width: 1440, height: 960 } } },
    { name: 'desktop-low', use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } } },
    { name: 'ultrawide', use: { browserName: 'chromium', viewport: { width: 2560, height: 1080 } } },
    { name: 'tablet', use: { browserName: 'chromium', viewport: { width: 834, height: 1112 }, isMobile: true, hasTouch: true } },
    { name: 'mobile', use: { ...devices['Pixel 5'], browserName: 'chromium', viewport: { width: 393, height: 851 } } },
    { name: 'firefox', testMatch: '**/cross-browser.spec.ts', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 720 } } },
    { name: 'webkit', testMatch: '**/cross-browser.spec.ts', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 720 } } },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
})
