import { defineConfig, devices } from '@playwright/test';
import { env } from 'node:process';

export default defineConfig({
  testDir: './tests',
  workers: 2,
  timeout: 25000,
  use: { baseURL: 'http://127.0.0.1:4182', screenshot: 'only-on-failure' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'], browserName: 'chromium', channel: env.TEST_CHROME_CHANNEL } },
    { name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
  ],
  webServer: [{
    command: 'npm run preview -- --mode test --host 127.0.0.1 --port 4182 --strictPort',
    url: 'http://127.0.0.1:4182',
  }],
});
