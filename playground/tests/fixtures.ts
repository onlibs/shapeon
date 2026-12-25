import { test as base, expect, type Page } from '@playwright/test'

/** Opens the page, and fails the test on any console error or warning. */
export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text())
    })
    // With its stack: an error that comes only under load is found by where it was thrown.
    page.on('pageerror', (error) => problems.push(`${error}\n${error.stack ?? ''}`.trim()))
    await page.goto('')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await use(page)
    expect(problems).toEqual([])
  },
})

export { expect }
