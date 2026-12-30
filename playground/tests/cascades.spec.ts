import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Cascades' })
const state = (page: Page) => page.getByTestId('cascades-state')
const sent = (page: Page) => page.getByTestId('cascades')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const trigger = (page: Page, name: string) =>
  section(page).getByRole('combobox', { name, exact: true })
const level = (page: Page, name: string) => page.getByRole('listbox', { name, exact: true })
/**
 * An item of a level, by its label: a branch says it has more after it. The words stand out of the
 * flow, so the browser puts a space before them in the name: "Toshkent , more inside".
 */
const option = (page: Page, name: string, more = false) =>
  page.getByRole('option', {
    name: more ? new RegExp(`^${name} ?, more inside$`) : name,
    exact: !more,
  })

test('the keys go in and out of levels, past what is disabled, and choose a last item', async ({
  page,
}) => {
  const address = trigger(page, 'Address')
  await expect(address).toHaveText('Choose')
  // Required and empty: the browser stops the form, and the focus is on the trigger.
  await send(page)
  await expect(address).toBeFocused()
  await expect(sent(page)).toHaveText('')

  await address.press('ArrowDown')
  // A select with a search: the focus goes into it, and the keys work from there.
  await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused()
  await expect(level(page, 'Address').getByRole('option')).toHaveText([
    'Toshkent, more inside',
    'Samarqand, more inside',
    'Xorazm, more inside',
    'Navoiy',
  ])
  await expect(option(page, 'Toshkent', true)).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowRight')
  await expect(option(page, 'Chilonzor', true)).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowRight')
  await expect(level(page, 'Chilonzor').getByRole('option')).toHaveText([
    '1-mavze',
    '2-mavze',
    'Oʻzbekiston',
  ])
  await expect(option(page, '2-mavze')).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('ArrowDown')
  await expect(option(page, 'Oʻzbekiston')).toHaveAttribute('data-highlighted', '')
  // Back a level: the one after it closes.
  await page.keyboard.press('ArrowLeft')
  await expect(level(page, 'Chilonzor')).toHaveCount(0)
  await expect(option(page, 'Chilonzor', true)).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(level(page, 'Address')).toHaveCount(0)
  await expect(address).toBeFocused()
  await expect(address).toHaveText('Toshkent / Chilonzor / Oʻzbekiston')
  await expect(state(page)).toContainText('"address":["tashkent","chilanzar","ch-oz"]')

  // The form gets the last value of each path; one with none sends an empty one.
  await send(page)
  await expect(sent(page)).toHaveText(
    JSON.stringify([
      ['address', 'ch-oz'],
      ['area', 'samarkand'],
      ['delivery', ''],
      ['saved', 'chust'],
    ]),
  )
})

test('opening with a search does not move the page', async ({ page }) => {
  const address = trigger(page, 'Address')
  await address.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  expect(before).toBeGreaterThan(0)
  await address.click()
  await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused()
  // The search takes the focus before the levels are in their place: the page stays.
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})

test('with the pointer, a branch opens its level and a last item is chosen', async ({ page }) => {
  const address = trigger(page, 'Address')
  await address.click()
  await option(page, 'Samarqand', true).click()
  await expect(level(page, 'Samarqand').getByRole('option')).toHaveText(['Urgut', 'Pastdargʻom'])
  // A branch of an earlier level opens in place of the one after it.
  await option(page, 'Toshkent', true).click()
  await expect(level(page, 'Samarqand')).toHaveCount(0)
  await option(page, 'Mirzo Ulugʻbek').click()
  await expect(address).toHaveText('Toshkent / Mirzo Ulugʻbek')
  await expect(state(page)).toContainText('"address":["tashkent","mirzo"]')
  // A disabled item does nothing. A forced click does not wait for the panel to be placed, and
  // until then the panel stands out of the screen: so the test waits, as for a Select's.
  await address.click()
  await expect(option(page, 'Xorazm', true)).toBeInViewport()
  await option(page, 'Xorazm', true).click({ force: true })
  await expect(level(page, 'Xorazm')).toHaveCount(0)
})

test('a search finds an item at every level, whatever its apostrophe', async ({ page }) => {
  await trigger(page, 'Address').click()
  const search = page.getByRole('combobox', { name: 'Search' })
  await search.fill('o‘zbek')
  const matches = level(page, 'Search')
  await expect(matches.getByRole('option')).toHaveText(['Toshkent / Chilonzor / Oʻzbekiston'])
  await expect(matches.locator('mark')).toHaveText('Oʻzbek')
  await expect(level(page, 'Address')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(trigger(page, 'Address')).toHaveText('Toshkent / Chilonzor / Oʻzbekiston')
  // Nothing found is said.
  await trigger(page, 'Address').click()
  await search.fill('zzz')
  await expect(page.getByRole('status').filter({ hasText: 'Nothing found' })).toBeVisible()
})

test('with `anyLevel` a branch is taken, and its level opens', async ({ page }) => {
  const area = trigger(page, 'Area')
  await expect(area).toHaveText('Samarqand')
  await area.press('Enter')
  await expect(option(page, 'Samarqand', true)).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(area).toHaveText('Toshkent')
  await expect(level(page, 'Toshkent')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(level(page, 'Toshkent')).toHaveCount(0)
  await expect(area).toBeFocused()
  // A form reset brings the path at first back.
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(area).toHaveText('Samarqand')
})

test('a level that loads says so; one that failed loads again on Try again', async ({ page }) => {
  const delivery = trigger(page, 'Delivery')
  await delivery.press('Enter')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toBeVisible()
  await expect(level(page, 'Fargʻona').getByRole('option')).toHaveText(['Qoʻqon', 'Margʻilon'])
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('alert').filter({ hasText: 'Could not load' })).toBeVisible()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(level(page, 'Sirdaryo').getByRole('option')).toHaveText(['Guliston'])
  await page.keyboard.press('Enter')
  await expect(delivery).toHaveText('Sirdaryo / Guliston')
  await expect(state(page)).toContainText('"delivery":["syrdarya","gulistan"]')
})

test('a value at first in a part that loads is named once its levels come', async ({ page }) => {
  await expect(trigger(page, 'Saved place')).toHaveText('Namangan / Chust')
})

test('read only and disabled, it does not open', async ({ page }) => {
  const fixed = trigger(page, 'Fixed place')
  await expect(fixed).toHaveText('Toshkent / Mirzo Ulugʻbek')
  await fixed.click()
  await expect(fixed).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger(page, 'Closed place')).toBeDisabled()
})
