import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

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
  await page.getByRole('listbox').evaluate((element) => element.scrollTo(0, element.scrollHeight))
  await expect(page.getByTestId('spot-spinner')).toBeVisible()
  await expect(options(page)).toHaveCount(40)
  // With the keyboard: the last item highlighted asks too.
  await page.keyboard.press('End')
  await expect(options(page)).toHaveCount(60)
  await expect(state(page)).toHaveText('{"one":[60,2],"many":[20,0]}')
  // No more pages: the end asks nothing.
  await page.getByRole('listbox').evaluate((element) => element.scrollTo(0, element.scrollHeight))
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
  await page.getByRole('listbox').evaluate((element) => element.scrollTo(0, element.scrollHeight))
  // The default text in the list, only to be seen; the words in the status; the list busy.
  const loading = page.locator('[data-shapeon~="multi-select-loading"]')
  await expect(loading).toHaveText('Loading more')
  await expect(loading).toHaveAttribute('aria-hidden', 'true')
  await expect(status).toHaveText('Loading more')
  await expect(page.getByRole('listbox')).toHaveAttribute('aria-busy', 'true')
  await expect(options(page)).toHaveCount(40)
  await expect(page.getByRole('listbox')).not.toHaveAttribute('aria-busy')
  await expect(status).toHaveText('')
  await expect(state(page)).toHaveText('{"one":[20,0],"many":[40,1]}')
})
