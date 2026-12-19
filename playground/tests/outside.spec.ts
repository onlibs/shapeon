import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Outside' })
const state = (page: Page) => page.getByTestId('outside-state')
const button = (page: Page, name: string) => section(page).getByRole('button', { name })

test('a component works on the state of its hook, from buttons anywhere on the page', async ({
  page,
}) => {
  await expect(state(page)).toHaveText('{"dialog":false,"city":null,"tab":"one"}')
  // The dialog opens from a button that is not its trigger, and closes as usual.
  await button(page, 'Open the dialog').click()
  await expect(page.getByRole('dialog', { name: 'Opened from outside' })).toBeVisible()
  await expect(state(page)).toHaveText('{"dialog":true,"city":null,"tab":"one"}')
  await page.keyboard.press('Escape')
  await expect(state(page)).toHaveText('{"dialog":false,"city":null,"tab":"one"}')
  // The select draws the items of its hook, and takes a value from outside.
  await button(page, 'Samarkand').click()
  const city = section(page).getByRole('combobox', { name: 'City' })
  await expect(city).toContainText('Samarkand')
  await city.click()
  await expect(page.getByRole('option')).toHaveText(['Tashkent', 'Samarkand'])
  await page.keyboard.press('Escape')
  // Tabs too.
  await button(page, 'Second tab').click()
  await expect(section(page).getByRole('tab', { name: 'Two' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(state(page)).toHaveText('{"dialog":false,"city":"samarkand","tab":"two"}')
  // A hook inside its Field: the field names the input, and a button opens the calendar.
  await expect(section(page).getByLabel('Delivery day')).toHaveValue(/2026/)
  await button(page, 'Show the calendar').click()
  await expect(page.locator('[data-shapeon~="date-picker-content"]')).toBeVisible()
})
