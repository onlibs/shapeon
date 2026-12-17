import { test as base, expect, type Page } from '@playwright/test'

/** Opens the page, and fails the test on any console error or warning. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text())
    })
    page.on('pageerror', (error) => problems.push(String(error)))
    await page.goto('')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await use(page)
    expect(problems).toEqual([])
  },
})

export { expect }
