import { defineConfig, devices } from '@playwright/test'

// `REACT=18` runs the same tests with the oldest React that is supported.
const port = process.env.REACT === '18' ? 5182 : 5181
const base = `http://localhost:${port}`
const browsers = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
}

// Every test runs against both pages: the frameworks must behave the same.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  // `SHAPEON_WORKERS=2`: fewer browsers at a time, for a computer that is busy.
  workers: process.env.SHAPEON_WORKERS ? Number(process.env.SHAPEON_WORKERS) : undefined,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  projects: ['react', 'vue'].flatMap((framework) =>
    Object.entries(browsers).map(([browser, device]) => ({
      name: `${framework}-${browser}`,
      testIgnore: '**/ssr.spec.ts',
      use: { ...device, baseURL: `${base}/${framework}.html` },
    })),
  ),
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `${base}/react.html`,
    env: { E2E: '1' },
    reuseExistingServer: !process.env.CI,
  },
})
