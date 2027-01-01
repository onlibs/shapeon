import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

// An empty calendar opens on today's month, and the days picked in it are checked as December
// 2026: the page's today is fixed in that month, whatever day the tests run on.
test.use({ today: '2026-12-26T12:00:00' })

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
  // Past max: not moved to the last day. The text stays, marked, and the form does not go.
  await delivery.fill('01/01/2030')
  await delivery.blur()
  await expect(delivery).toHaveValue('01/01/2030')
  await expect(delivery).toHaveAttribute('aria-invalid', 'true')
  expect(await delivery.evaluate((el) => (el as HTMLInputElement).validationMessage)).toBe(
    'This day cannot be chosen',
  )
  await expect(state(page)).toContainText('"delivery":"2026-03-05"')
  // The form does not go: the browser points at the input.
  expect(await delivery.evaluate((el) => (el as HTMLInputElement).form?.checkValidity())).toBe(
    false,
  )
  await send(page)
  await expect(delivery).toBeFocused()
  // Mended: taken, and no longer marked.
  await delivery.fill('12/31/2026')
  await delivery.blur()
  await expect(delivery).not.toHaveAttribute('aria-invalid', 'true')
  await expect(state(page)).toContainText('"delivery":"2026-12-31"')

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

test('typing keeps the shape of a date: signs come by themselves, nothing past the year', async ({
  page,
}) => {
  const delivery = section(page).getByLabel('Delivery')
  await delivery.pressSequentially('1225202699ab')
  await expect(delivery).toHaveValue('12/25/2026')
  await delivery.press('Enter')
  await expect(state(page)).toContainText('"delivery":"2026-12-25"')
  // A sign after one digit closes the part. The engine empties the input again a frame after
  // the value is cleared: no person types that fast, so wait for it.
  await delivery.fill('')
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await delivery.pressSequentially('1/5/2026')
  await expect(delivery).toHaveValue('01/05/2026')
  // A month and a day stay real: no 31st of April, no 13th month.
  await delivery.fill('')
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await delivery.pressSequentially('0431')
  await expect(delivery).toHaveValue('04/3')
  await delivery.pressSequentially('0')
  await expect(delivery).toHaveValue('04/30')
  await delivery.fill('')
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await delivery.pressSequentially('1/5/2026')
  // A deleted digit in the middle: the caret stays where it was, the rest does not move.
  await delivery.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 2))
  await delivery.press('Backspace')
  // Each part keeps its place: the gap waits for a digit.
  await expect(delivery).toHaveValue('0/05/2026')
  await delivery.pressSequentially('2')
  await expect(delivery).toHaveValue('02/05/2026')
  // A paste: ISO text is its day, a date with no zeros gets them.
  await delivery.fill('2026-12-18')
  await expect(delivery).toHaveValue('12/18/2026')
  await delivery.fill('1/5/2026')
  await expect(delivery).toHaveValue('01/05/2026')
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

test('a range of a week at most: far days cannot be its end, and a longer typed range is not taken', async ({
  page,
}) => {
  const root = section(page).locator('[data-shapeon~="date-picker-root"]', {
    has: page.getByText('Week', { exact: true }),
  })
  const start = root.locator('[data-shapeon~="date-picker-input"]').nth(0)
  const end = root.locator('[data-shapeon~="date-picker-input"]').nth(1)
  // Typed: a week is taken.
  await start.fill('12/10/2026')
  await end.fill('12/16/2026')
  await end.blur()
  await expect(end).not.toHaveAttribute('aria-invalid', 'true')
  // Typed: ten days are not. The text stays, marked, with the reason.
  await end.fill('12/19/2026')
  await end.blur()
  await expect(end).toHaveValue('12/19/2026')
  await expect(end).toHaveAttribute('aria-invalid', 'true')
  expect(await end.evaluate((el) => (el as HTMLInputElement).validationMessage)).toBe(
    'The range can be 7 days at most',
  )

  // From the calendar: once the first day is chosen, the days a week or more away cannot be.
  await root.locator('[data-shapeon~="date-picker-trigger"]').click()
  await day(page, '20').click()
  for (const far of ['13', '27'])
    await expect(day(page, far)).toHaveAttribute('data-unavailable', '')
  for (const near of ['14', '26'])
    await expect(day(page, near)).not.toHaveAttribute('data-unavailable')
  await day(page, '26').click()
  await expect(start).toHaveValue('12/20/2026')
  await expect(end).toHaveValue('12/26/2026')
  // The value changed: the old mark is gone.
  await expect(end).not.toHaveAttribute('aria-invalid', 'true')
})

test('a day that cannot be chosen is not taken when typed either', async ({ page }) => {
  const workday = section(page).getByLabel('Workday')
  // A Saturday.
  await workday.fill('12/19/2026')
  await workday.press('Enter')
  await expect(workday).toHaveValue('12/19/2026')
  await expect(workday).toHaveAttribute('aria-invalid', 'true')
  // Typing again takes the mark off; a Friday is taken.
  await workday.fill('12/18/2026')
  await expect(workday).not.toHaveAttribute('aria-invalid', 'true')
  await workday.press('Enter')
  await expect(workday).toHaveValue('12/18/2026')
  await expect(workday).not.toHaveAttribute('aria-invalid', 'true')
  // Refused again, then the same day picked in the calendar: no change, yet the mark goes.
  await workday.fill('12/20/2026')
  await workday.press('Enter')
  await expect(workday).toHaveAttribute('aria-invalid', 'true')
  await section(page)
    .locator('[data-shapeon~="date-picker-root"]', { has: page.getByLabel('Workday') })
    .locator('[data-shapeon~="date-picker-trigger"]')
    .click()
  await day(page, '18').click()
  await expect(workday).toHaveValue('12/18/2026')
  await expect(workday).not.toHaveAttribute('aria-invalid', 'true')
})

test('a clearable picker empties its value and a refused text; none where the value cannot change', async ({
  page,
  browserName,
}) => {
  const deadline = section(page).getByLabel('Deadline', { exact: true })
  const root = section(page).locator('[data-shapeon~="date-picker-root"]', {
    has: page.getByLabel('Deadline', { exact: true }),
  })
  const clear = root.getByRole('button', { name: 'Clear' })
  const sentValue = root.locator('input[name="deadline"]')
  await expect(deadline).toHaveValue('12/18/2026')
  await expect(sentValue).toHaveValue('2026-12-18')
  await clear.click()
  await expect(deadline).toHaveValue('')
  await expect(sentValue).toHaveCount(0)
  await expect(clear).toBeHidden()
  // The button is gone: the focus is in the input, not on the page.
  await expect(deadline).toBeFocused()

  // A day after `max`, typed: refused, the text stays and so does the value. The button empties
  // both, from the keyboard too: a plain button after the input.
  await deadline.fill('12/20/2026')
  await deadline.press('Enter')
  await deadline.fill('01/05/2027')
  await deadline.press('Enter')
  await expect(deadline).toHaveAttribute('aria-invalid', 'true')
  await expect(sentValue).toHaveValue('2026-12-20')
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(clear).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(deadline).toHaveValue('')
  await expect(deadline).not.toHaveAttribute('aria-invalid', 'true')
  await expect(sentValue).toHaveCount(0)
  await expect(deadline).toBeFocused()

  // A range: both ends go. Half a range picked in the calendar can go the same way.
  const trip = section(page).locator('[data-shapeon~="date-picker-root"]', {
    has: page.getByRole('group', { name: 'Trip', exact: true }),
  })
  const ends = trip.locator('[data-shapeon~="date-picker-input"]')
  const clearTrip = trip.getByRole('button', { name: 'Clear' })
  await expect(ends.nth(0)).toHaveValue('12/01/2026')
  await expect(ends.nth(1)).toHaveValue('12/05/2026')
  await clearTrip.click()
  await expect(ends.nth(0)).toHaveValue('')
  await expect(ends.nth(1)).toHaveValue('')
  await expect(trip.locator('input[name^="trip-"]')).toHaveCount(0)
  await expect(ends.nth(0)).toBeFocused()
  await expect(clearTrip).toBeHidden()
  await trip.locator('[data-shapeon~="date-picker-trigger"]').click()
  await day(page, '10').click()
  await expect(ends.nth(0)).toHaveValue('12/10/2026')
  await clearTrip.click()
  await expect(ends.nth(0)).toHaveValue('')
  await expect(clearTrip).toBeHidden()
  await expect(trip.locator('input[name^="trip-"]')).toHaveCount(0)

  for (const name of ['Fixed deadline', 'Closed deadline']) {
    const locked = section(page).locator('[data-shapeon~="date-picker-root"]', {
      has: page.getByLabel(name),
    })
    await expect(page.getByLabel(name)).toHaveValue('12/18/2026')
    await expect(locked.locator('[data-shapeon~="date-picker-clear-trigger"]')).toHaveCount(1)
    await expect(locked.locator('[data-shapeon~="date-picker-clear-trigger"]')).toBeHidden()
  }
})
