import { defineConfig, devices } from '@playwright/test'

// `REACT=18` runs the same tests with the oldest React that is supported.
const port = process.env.REACT === '18' ? 5182 : 5181
const base = `http://localhost:${port}`
const browsers = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
}

// The adapters whose page the tests run on: `playground/<name>.html` each. An adapter of your own
// has a page with the same sections and labels, and proves itself with `SHAPEON_ADAPTERS=<name>`.
const named = (process.env.SHAPEON_ADAPTERS ?? '')
  .split(',')
  .map((name) => name.trim())
  .filter((name) => /^[a-z][a-z0-9-]*$/.test(name))
// None given, or none that can be a page name: the two of this repository.
const adapters = named.length > 0 ? named : ['react', 'vue']

// Every test runs against every page: the frameworks must behave the same.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  // `SHAPEON_WORKERS=2`: fewer browsers at a time, for a computer that is busy.
  ...(process.env.SHAPEON_WORKERS && { workers: Number(process.env.SHAPEON_WORKERS) }),
  forbidOnly: Boolean(process.env.CI),
  // In CI a failed test runs once more, so that one stray failure does not stop the pull request;
  // a test that passes only then is marked flaky in the run's summary and goes into FAILURES.md
  // all the same, with its trace. Here a failure is a failure.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  // Every test is traced, and a failed one keeps its trace in test-results: a failure that comes
  // once, under load, is read from where things stood at the moment, not guessed at. It costs about
  // a third more time (measured on two specs, every project: 55 s against 76 s).
  use: { trace: 'retain-on-failure' },
  projects: adapters.flatMap((framework) =>
    Object.entries(browsers).map(([browser, device]) => ({
      name: `${framework}-${browser}`,
      testIgnore: '**/ssr.spec.ts',
      use: {
        ...device,
        baseURL: `${base}/${framework}.html`,
        // Firefox takes a page opened again and again without a click for a bounce tracker and
        // warns in the console, which fails the test: not what the tests are about.
        ...(browser === 'firefox' && {
          launchOptions: { firefoxUserPrefs: { 'privacy.bounceTrackingProtection.mode': 0 } },
        }),
      },
    })),
  ),
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    url: `${base}/react.html`,
    env: { E2E: '1' },
    reuseExistingServer: !process.env.CI,
  },
})
