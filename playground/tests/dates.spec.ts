import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Dates' })
const state = (page: Page) => page.getByTestId('dates-state')
const sent = (page: Page) => page.getByTestId('dates')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const input = (page: Page, index: number) =>
  section(page).locator('[data-shapeon~="date-picker-input"]').nth(index)
const trigger = (page: Page, index: number) =>
  section(page).locator('[data-shapeon~="date-picker-trigger"]').nth(index)
const calendar = (page: Page) => page.locator('[data-shapeon~="date-picker-content"]')
/** A day of the month on show, not one of the next or the last. */
const day = (page: Page, label: string) =>
  page
    .locator('[data-shapeon~="date-picker-table-cell-trigger"]:not([data-outside-range])')
    .filter({ hasText: new RegExp(`^${label}$`) })
    .first()

test('a day from the calendar or typed; the form gets ISO dates, never the text', async ({
  page,
}) => {
  const delivery = section(page).getByLabel('Delivery')
  await expect(delivery).toHaveAttribute('placeholder', 'mm/dd/yyyy')
  await expect(section(page).getByLabel('Born')).toHaveValue('05/17/1990')
  // Required and empty: the browser stops the form.
  await send(page)
  await expect(delivery).toBeFocused()
  await expect(sent(page)).toHaveText('')

  await trigger(page, 0).click()
  await expect(page.locator('[data-shapeon~="date-picker-view-trigger"]')).toHaveText(
    'December 2026',
  )
  await day(page, '20').click()
  await expect(calendar(page)).toHaveCount(0)
  await expect(delivery).toHaveValue('12/20/2026')
  await expect(state(page)).toContainText('"delivery":"2026-12-20"')

  // Typed, then a day that is not one: the text goes back to the value.
  await delivery.fill('03/05/2026')
  await delivery.press('Enter')
  await expect(state(page)).toContainText('"delivery":"2026-03-05"')
  await delivery.fill('13/45/2026')
  await delivery.blur()
  await expect(delivery).toHaveValue('03/05/2026')
  // Nor a day that does not exist: no guessing.
  await delivery.fill('02/31/2026')
  await delivery.blur()
  await expect(delivery).toHaveValue('03/05/2026')
  // Past max: brought into range.
  await delivery.fill('01/01/2030')
  await delivery.blur()
  await expect(delivery).toHaveValue('12/31/2026')

  await send(page)
  await expect(sent(page)).toHaveText(
    '[["delivery","2026-12-31"],["born","1990-05-17"],["weekday","2026-12-15"]]',
  )
  // A reset: the first values and their text.
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(delivery).toHaveValue('')
  await expect(section(page).getByLabel('Born')).toHaveValue('05/17/1990')
  await expect(state(page)).toContainText('"delivery":null')
})

test('a range: two days in either order; half a range is never the value', async ({ page }) => {
  // Delivery is required: filled, so that the form can go at the end.
  await section(page).getByLabel('Delivery').fill('12/01/2026')
  await section(page).getByLabel('Delivery').press('Enter')
  // The two inputs are a group named by the label, each with a name of its own.
  const stay = section(page).getByRole('group', { name: 'Stay' })
  await expect(stay.getByRole('textbox', { name: 'Start date' })).toBeVisible()
  await expect(stay.getByRole('textbox', { name: 'End date' })).toBeVisible()
  await input(page, 1).fill('12/10/2026')
  await input(page, 1).blur()
  // Half a range: nothing yet.
  await expect(state(page)).toContainText('"stay":null')
  await input(page, 2).fill('12/03/2026')
  await input(page, 2).blur()
  await expect(state(page)).toContainText('"stay":{"start":"2026-12-03","end":"2026-12-10"}')
  await expect(input(page, 1)).toHaveValue('12/03/2026')
  await expect(input(page, 2)).toHaveValue('12/10/2026')

  await trigger(page, 1).click()
  await day(page, '8').click()
  await expect(calendar(page)).toBeVisible()
  await day(page, '12').click()
  await expect(calendar(page)).toHaveCount(0)
  await expect(state(page)).toContainText('"stay":{"start":"2026-12-08","end":"2026-12-12"}')
  // Closed after the first day of a new range: the old range stays.
  await trigger(page, 1).click()
  await day(page, '20').click()
  await page.keyboard.press('Escape')
  await expect(calendar(page)).toHaveCount(0)
  await expect(input(page, 2)).toHaveValue('12/12/2026')
  await send(page)
  await expect(sent(page)).toContainText('["from","2026-12-08"],["to","2026-12-12"]')
})

test('the keyboard: Alt+ArrowDown opens, arrows move, Enter picks; a refused day goes back', async ({
  page,
}) => {
  const delivery = section(page).getByLabel('Delivery')
  await delivery.focus()
  await page.keyboard.press('Alt+ArrowDown')
  await expect(calendar(page)).toBeVisible()
  await expect(page.locator('[data-shapeon~="date-picker-table-cell-trigger"]:focus')).toHaveCount(
    1,
  )
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(calendar(page)).toHaveCount(0)
  await expect(delivery).toBeFocused()
  await expect(delivery).not.toHaveValue('')
  // The views: months, then years.
  await trigger(page, 0).click()
  const title = page.locator('[data-shapeon~="date-picker-view-trigger"]')
  await title.click()
  await expect(title).toHaveText('2026')
  await title.click()
  await expect(title).toHaveText('2020 – 2029')
  await page.keyboard.press('Escape')
  await expect(trigger(page, 0)).toBeFocused()

  // The app takes no weekend: 12/19/2026 is a Saturday.
  const weekday = section(page).getByLabel('Weekday')
  await weekday.fill('12/19/2026')
  await weekday.blur()
  await expect(weekday).toHaveValue('12/15/2026')
  // With Enter, the text goes back in the input that still has the focus.
  await weekday.fill('12/20/2026')
  await weekday.press('Enter')
  await expect(weekday).toBeFocused()
  await expect(weekday).toHaveValue('12/15/2026')
  await expect(state(page)).toContainText('"weekday":"2026-12-15"')
})

test('the buttons of the calendar are yours: icons in the simple form, any order in parts', async ({
  page,
}) => {
  // The simple form: your icons in the buttons, which keep their names.
  await trigger(page, 4).click()
  const prev = calendar(page).getByRole('button', { name: 'Previous month' })
  const next = calendar(page).getByRole('button', { name: 'Next month' })
  await expect(prev.getByTestId('prev-icon')).toHaveText('←')
  await expect(next.getByTestId('next-icon')).toHaveText('→')
  const title = calendar(page).locator('[data-shapeon~="date-picker-view-trigger"]')
  await expect(title).toHaveText('December 2026')
  await next.click()
  await expect(title).toHaveText('January 2027')
  await page.keyboard.press('Escape')
  // Parts: the table first, then the title and the buttons, with icons of the app.
  await trigger(page, 5).click()
  const parts = calendar(page).locator('[data-shapeon~="date-picker-view"] > *')
  await expect(parts.nth(0)).toHaveAttribute('data-shapeon', /date-picker-table/)
  const control = parts.nth(1)
  await expect(control.locator('> *')).toHaveText(['December 2026', '◂', '▸'])
  await control.getByRole('button', { name: 'Previous month' }).click()
  await expect(control.locator('[data-shapeon~="date-picker-view-trigger"]')).toHaveText(
    'November 2026',
  )
})
