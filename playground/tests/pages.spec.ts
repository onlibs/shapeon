import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { scrollToEnd, watchFor } from './timing'

const section = (page: Page) => page.getByRole('region', { name: 'Pages' })
const state = (page: Page) => page.getByTestId('pages-state')
const options = (page: Page) => page.getByRole('option')

test('a long select loads more near its end, once per page, with its own spinner', async ({
  page,
}) => {
  await section(page).getByRole('combobox', { name: 'One spot' }).click()
  // Twenty are more than the list shows: nothing more yet.
  await expect(options(page)).toHaveCount(20)
  await expect(state(page)).toHaveText('{"one":[20,0],"many":[20,0]}')
  const seen = await watchFor(page, '[data-testid="spot-spinner"]')
  await scrollToEnd(page.getByRole('listbox'))
  expect((await seen())[0]?.visible).toBe(true)
  await expect(options(page)).toHaveCount(40)
  // With the keyboard: the last item highlighted asks too.
  await page.keyboard.press('End')
  await expect(options(page)).toHaveCount(60)
  await expect(state(page)).toHaveText('{"one":[60,2],"many":[20,0]}')
  // No more pages: the end asks nothing.
  await scrollToEnd(page.getByRole('listbox'))
  await page.evaluate(() => new Promise((done) => setTimeout(done, 300)))
  await expect(state(page)).toHaveText('{"one":[60,2],"many":[20,0]}')
})

test('a long multi-select loads more too, saying so to screen readers', async ({ page }) => {
  // The status is on the page all the time, out of the list: a new one would not be read.
  const status = section(page).locator('[data-shapeon~="multi-select-status"]')
  await expect(status).toHaveAttribute('role', 'status')
  await expect(status).toHaveText('')
  await section(page).getByRole('combobox', { name: 'Many spots' }).click()
  await expect(options(page)).toHaveCount(20)
  const seen = await watchFor(
    page,
    '[data-shapeon~="multi-select-loading"]',
    'section[aria-label="Pages"] [data-shapeon~="multi-select-status"]',
    '[role="listbox"]',
  )
  await scrollToEnd(page.getByRole('listbox'))
  // The default text in the list, only to be seen; the words in the status; the list busy.
  const [loading, words, list] = await seen()
  expect(loading?.text).toBe('Loading more')
  expect(loading?.attributes['aria-hidden']).toBe('true')
  expect(words?.text).toBe('Loading more')
  expect(list?.attributes['aria-busy']).toBe('true')
  await expect(options(page)).toHaveCount(40)
  await expect(page.getByRole('listbox')).not.toHaveAttribute('aria-busy')
  await expect(status).toHaveText('')
  await expect(state(page)).toHaveText('{"one":[20,0],"many":[40,1]}')
})
