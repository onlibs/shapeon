import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Timers' })
const box = (page: Page, id: string) => section(page).getByTestId(id)
const shown = (page: Page, id: string) => box(page, id).getByRole('timer')
const button = (page: Page, id: string, name: string) =>
  box(page, id).getByRole('button', { name, exact: true })
const state = (page: Page) => page.getByTestId('timers-state')

/** Time that moves only when the test says so: waiting for a check lets none pass. */
async function stopTime(page: Page) {
  await page.clock.install({ time: new Date('2026-12-26T09:00:00') })
  await page.reload()
  // Far enough ahead for a slow reload; no timer runs before a test starts one.
  await page.clock.pauseAt(new Date('2026-12-26T10:00:00'))
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

test('timer: a countdown completes as it shows its end, and Reset brings it back', async ({
  page,
}) => {
  await stopTime(page)
  await expect(shown(page, 'countdown')).toHaveText('00:03')
  await expect(shown(page, 'countdown')).toHaveAttribute('aria-label', '0 minutes 3 seconds')
  await expect(button(page, 'countdown', 'Reset')).toBeHidden()
  await button(page, 'countdown', 'Start').click()
  await expect(button(page, 'countdown', 'Pause')).toBeVisible()
  // The engine starts counting at the next frame: a little more than the ticks.
  await page.clock.runFor(1100)
  await expect(shown(page, 'countdown')).toHaveText('00:02')
  await page.clock.runFor(2000)
  await expect(shown(page, 'countdown')).toHaveText('00:00')
  // Done as it shows 00:00, not a tick later.
  await expect(state(page)).toContainText('"done":1')
  await expect(state(page)).toContainText('"ticks":[2000,1000,0]')
  await expect(button(page, 'countdown', 'Start')).toBeVisible()
  await page.clock.runFor(3000)
  await expect(state(page)).toContainText('"done":1')
  await button(page, 'countdown', 'Reset').click()
  await expect(shown(page, 'countdown')).toHaveText('00:03')
  await expect(button(page, 'countdown', 'Reset')).toBeHidden()
})

test('timer: a new start does not run a timer that stands still', async ({ page }) => {
  await stopTime(page)
  await section(page).getByRole('button', { name: 'Ten seconds' }).click()
  await expect(shown(page, 'countdown')).toHaveText('00:10')
  await page.clock.runFor(2000)
  await expect(shown(page, 'countdown')).toHaveText('00:10')
  await expect(button(page, 'countdown', 'Start')).toBeVisible()
})

test('timer: a stopwatch pauses, resumes, and Reset stops it at the start', async ({ page }) => {
  await stopTime(page)
  await button(page, 'stopwatch', 'Start').click()
  await page.clock.runFor(2100)
  await expect(shown(page, 'stopwatch')).toHaveText('00:02')
  await button(page, 'stopwatch', 'Pause').click()
  await page.clock.runFor(2000)
  await expect(shown(page, 'stopwatch')).toHaveText('00:02')
  await button(page, 'stopwatch', 'Resume').click()
  await page.clock.runFor(1100)
  await expect(shown(page, 'stopwatch')).toHaveText('00:03')
  await button(page, 'stopwatch', 'Reset').click()
  await expect(shown(page, 'stopwatch')).toHaveText('00:00')
  await page.clock.runFor(2000)
  await expect(shown(page, 'stopwatch')).toHaveText('00:00')
  await expect(button(page, 'stopwatch', 'Start')).toBeVisible()
})

test('timer: days and hours when it can reach them, parts of your own, wrong limits', async ({
  page,
}) => {
  await expect(shown(page, 'long')).toHaveText('01:02:03:04')
  await expect(shown(page, 'long')).toHaveAttribute(
    'aria-label',
    '1 day 2 hours 3 minutes 4 seconds',
  )
  await expect(section(page).getByTestId('parts').getByRole('timer')).toHaveText('01 min 05 s')
  // A start below zero and an interval of zero: a countdown at its end, and no broken page.
  await expect(shown(page, 'broken')).toHaveText('00:00')
})

test('timer: Start at the end starts over with no tick of its own', async ({ page }) => {
  await stopTime(page)
  await button(page, 'countdown', 'Start').click()
  await page.clock.runFor(3100)
  await expect(state(page)).toContainText('"done":1,"ticks":[2000,1000,0]')
  await button(page, 'countdown', 'Start').click()
  await expect(shown(page, 'countdown')).toHaveText('00:03')
  // Starting over told no tick of 3000 and no second completion; it counts again.
  await expect(state(page)).toContainText('"done":1,"ticks":[2000,1000,0]')
  await page.clock.runFor(1100)
  await expect(shown(page, 'countdown')).toHaveText('00:02')
  await expect(state(page)).toContainText('"done":1,"ticks":[2000,1000,0,2000]')
})

test('timer: with the kit, only the buttons that would do something show', async ({ page }) => {
  await page.goto('/kit.html')
  const control = page.locator('[data-shapeon~="timer-control"]')
  await expect(control.locator('button')).toHaveCount(4)
  await expect(control.locator('button:visible')).toHaveCount(1)
})
