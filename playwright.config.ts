import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
// The cloud container has its own Chromium; elsewhere Playwright's own browser is used.
const own = '/opt/pw-browsers/chromium', launchOptions = existsSync(own) ? { executablePath: own } : {};
export default defineConfig({
  testDir: 'tests/e2e', outputDir: 'test-results', fullyParallel: true, workers: process.env.CI ? 3 : 4, retries: 0, timeout: 40_000, reporter: process.env.CI ? [['list']] : 'line',
  use: { baseURL: 'http://127.0.0.1:4173/jarvis/', launchOptions, trace: 'off', timezoneId: 'Asia/Kolkata', locale: 'en-IN' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }, ...(process.env.JARVIS_WEBKIT ? [{ name: 'webkit', use: { browserName: 'webkit' as const, launchOptions: {} } }] : [])],
  webServer: { command: 'node node_modules/vite/bin/vite.js preview --outDir dist-test', url: 'http://127.0.0.1:4173/jarvis/', reuseExistingServer: !process.env.CI },
});
