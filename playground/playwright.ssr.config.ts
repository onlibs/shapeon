import { defineConfig, devices } from '@playwright/test'

const apps = [
  { name: 'next', port: 5183, command: 'pnpm --filter example-next start -p 5183' },
  { name: 'nuxt', port: 5184, command: 'pnpm --filter example-nuxt start' },
]

// Built apps on their real servers. `pnpm e2e:ssr` in the root builds them first.
export default defineConfig({
  // `SHAPEON_WORKERS=2`: fewer browsers at a time, for a computer that is busy.
  ...(process.env.SHAPEON_WORKERS && { workers: Number(process.env.SHAPEON_WORKERS) }),
  testDir: 'tests',
  testMatch: '**/ssr.spec.ts',
  reporter: 'list',
  projects: apps.map(({ name, port }) => ({
    name,
    use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${port}/` },
  })),
  webServer: apps.map(({ port, command }) => ({
    command,
    url: `http://localhost:${port}/`,
    env: { PORT: String(port) },
    reuseExistingServer: false,
  })),
})
