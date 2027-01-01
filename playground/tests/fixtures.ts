import { test as base, expect, type Page } from '@playwright/test'

/** Opens the page, and fails the test on any console error or warning. */
export const test = base.extend<{ page: Page; today: string | undefined }>({
  /**
   * The moment the page starts its clock from, for a spec whose calendars open on today: so the
   * spec does not change with the day it runs on. Time goes on from it and timers run as they do.
   */
  today: [undefined, { option: true }],
  page: async ({ page, today }, use) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text())
    })
    // With its stack: an error that comes only under load is found by where it was thrown.
    page.on('pageerror', (error) => problems.push(`${error}\n${error.stack ?? ''}`.trim()))
    // An error React recovered from comes as its own, with the one thrown as its `cause`, which
    // the page error leaves out: the page says it.
    await page.addInitScript(() => {
      addEventListener('error', (event) => {
        const cause: unknown = (event.error as { cause?: unknown } | null)?.cause
        if (cause === undefined) return
        // A cause that cannot be turned into text is still said, by its kind.
        let text: string
        try {
          const stack: unknown = (cause as { stack?: unknown } | null)?.stack
          text = `${String(cause)}\n${typeof stack === 'string' ? stack : ''}`.trim()
        } catch {
          text = Object.prototype.toString.call(cause)
        }
        console.error(`Caused by: ${text}`)
      })
    })
    if (today) await page.clock.setSystemTime(new Date(today))
    await page.goto('')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await use(page)
    expect(problems).toEqual([])
  },
})

export { expect }
