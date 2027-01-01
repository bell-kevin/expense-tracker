import { defineConfig } from '@playwright/test';

// The sizes the site has to work at. "phone" is an Android phone in dark mode,
// "small" the narrowest one still around.
const touch = { hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: 'browser-tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/expense-tracker/',
    actionTimeout: 7_000,
    screenshot: 'only-on-failure',
    timezoneId: 'America/New_York',
    locale: 'en-US',
  },
  // From a folder, as GitHub Pages serves it.
  webServer: { command: 'npx vite preview --base /expense-tracker/ --port 4173 --strictPort', url: 'http://localhost:4173/expense-tracker/' },
  projects: [
    { name: 'phone', use: { browserName: 'chromium', viewport: { width: 427, height: 795 }, deviceScaleFactor: 2, colorScheme: 'dark', ...touch } },
    { name: 'small', use: { browserName: 'chromium', viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, ...touch } },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
    { name: 'iphone', use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...touch } },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 412, height: 800 }, colorScheme: 'dark' } },
  ],
});
