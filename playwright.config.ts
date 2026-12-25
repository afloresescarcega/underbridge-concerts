import { defineConfig } from '@playwright/test'

const remote = process.env.CONCERT_URL
const baseURL = remote ?? 'http://127.0.0.1:5297/underbridge-concerts/'

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 12000 },
  use: { baseURL, screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: {
      browserName: 'chromium',
      channel: 'chromium',
      launchOptions: {
        args: process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader'],
      },
    } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: remote ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 5297 --strictPort --base /underbridge-concerts/',
    url: baseURL,
    reuseExistingServer: false,
  },
})
