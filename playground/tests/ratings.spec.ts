import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Ratings' })
const group = (page: Page, name: string) => section(page).getByRole('radiogroup', { name })
const star = (page: Page, name: string, label: string) =>
  group(page, name).getByRole('radio', { name: label, exact: true })
const state = (page: Page) => page.getByTestId('ratings-state')
const sent = (page: Page) => page.getByTestId('ratings')

test('rating: the keys and the pointer choose it, and the app has the last word', async ({
  page,
}) => {
  const service = group(page, 'Service')
  await expect(service).toHaveAccessibleDescription('From 1 to 5.')
  await star(page, 'Service', '4 stars').click()
  await expect(state(page)).toHaveText('{"service":4}')
  await expect(star(page, 'Service', '4 stars')).toBeFocused()
  await expect(star(page, 'Service', '4 stars')).toHaveAttribute('aria-checked', 'true')
  // The pointer focused it: no ring.
  expect(await page.evaluate(() => document.activeElement?.matches(':focus-visible'))).toBe(false)
  await page.keyboard.press('ArrowLeft')
  await expect(state(page)).toHaveText('{"service":3}')
  await expect(star(page, 'Service', '3 stars')).toBeFocused()
  // Tab finds the star of the rating, with a ring.
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(star(page, 'Service', '3 stars')).toBeFocused()
  expect(await page.evaluate(() => document.activeElement?.matches(':focus-visible'))).toBe(true)
  await page.keyboard.press('End')
  await expect(state(page)).toHaveText('{"service":5}')
  // Below the first star there is none; the first star keeps the focus.
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowLeft')
  await expect(state(page)).toHaveText('{"service":null}')
  await expect(star(page, 'Service', '1 star')).toBeFocused()
  await section(page).getByRole('button', { name: 'Five' }).click()
  await expect(star(page, 'Service', '5 stars')).toHaveAttribute('aria-checked', 'true')
})

test('rating: half a star under the pointer, and the hover shows what a click chooses', async ({
  page,
}) => {
  const second = star(page, 'Food', '2 stars')
  await second.scrollIntoViewIfNeeded()
  const box = await second.boundingBox()
  if (!box) throw new Error('No layout')
  // The first half of the second star: one and a half.
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2)
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2)
  await expect(second).toHaveAttribute('data-half', '')
  await expect(star(page, 'Food', '3 stars')).not.toHaveAttribute('data-highlighted', '')
  await page.mouse.down()
  await page.mouse.up()
  await expect(star(page, 'Food', '1.5 stars')).toHaveAttribute('aria-checked', 'true')
  await page.mouse.move(0, 0)
  await section(page).getByRole('button', { name: 'Send' }).click()
  // The service is required and has none: the form waits.
  await expect(sent(page)).toHaveText('')
})

test('rating: the form asks for a required rating, then sends each one under its name', async ({
  page,
}) => {
  await section(page).getByRole('button', { name: 'Send' }).click()
  await expect(sent(page)).toHaveText('')
  const input = section(page).locator('input[name="service"]')
  await expect(input).toBeFocused()
  expect(await input.evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(
    true,
  )
  // The keys belong to the stars: the first one takes the focus, the next key moves on.
  await page.keyboard.press('ArrowRight')
  await expect(star(page, 'Service', '1 star')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(state(page)).toHaveText('{"service":1}')
  await section(page).getByRole('button', { name: 'Send' }).click()
  await expect(sent(page)).toHaveText(
    '[["service","1"],["food","3.5"],["average","4"],["parts","1"]]',
  )
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(state(page)).toHaveText('{"service":null}')
})

test('rating: a click on the label of its field moves the focus to the stars', async ({ page }) => {
  await section(page).getByText('Service', { exact: true }).click()
  await expect(star(page, 'Service', '1 star')).toBeFocused()
  await star(page, 'Average', '4 stars').click()
  // Read-only: the rating stays.
  await expect(star(page, 'Average', '4 stars')).toHaveAttribute('aria-checked', 'true')
  await expect(group(page, 'Average')).toHaveAttribute('aria-readonly', 'true')
  await expect(star(page, 'Off', '2 stars')).toHaveAttribute('aria-disabled', 'true')
})
