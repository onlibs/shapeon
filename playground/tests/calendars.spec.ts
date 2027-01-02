import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

// The calendar opens on its own day, but marks today: the same today on every run.
test.use({ today: '2027-01-05T12:00:00+05:00' })

const section = (page: Page) => page.getByRole('region', { name: 'Calendars', exact: true })
const grid = (page: Page) => section(page).getByRole('grid')
const day = (page: Page, date: string) =>
  section(page).locator(`[role="gridcell"][data-date="${date}"]`)
/** The number of a day: the button the keys move to, named by the whole date. */
const number = (page: Page, date: string) =>
  day(page, date).locator('[data-shapeon~="calendar-day-number"]')
/** The events of a day and its "+2 more", in their order. */
const items = (page: Page, date: string) =>
  day(page, date).locator('[data-shapeon~="calendar-event"], [data-shapeon~="calendar-more"]')
const event = (page: Page, label: string) =>
  section(page)
    .getByRole('button', { name: new RegExp(`^${label},`) })
    .first()
const state = async (page: Page) =>
  JSON.parse((await page.getByTestId('calendar-state').textContent()) ?? '{}') as {
    date: string
    view: string
    clicked: string | null
    changed: string | null
    created: unknown
    deleted: string | null
  }
const focusedDate = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('data-date') ?? null)
const focusedName = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null)

test.beforeEach(async ({ page }) => {
  await grid(page).scrollIntoViewIfNeeded()
})

test('calendar: the weeks of the month, today marked, bars across days and "+2 more"', async ({
  page,
}) => {
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText('January 2027')
  await expect(grid(page).getByRole('columnheader')).toHaveText([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ])
  // Monday, December 28, to Sunday, January 31.
  await expect(grid(page).getByRole('gridcell')).toHaveCount(35)
  await expect(number(page, '2027-01-05')).toHaveAttribute('aria-current', 'date')
  await expect(number(page, '2027-01-05')).toHaveAccessibleName(
    'Tuesday, January 5, 2027, 4 events',
  )
  await expect(number(page, '2027-01-05')).toHaveText('5')
  await expect(day(page, '2026-12-28')).toHaveAttribute('data-outside', '')
  // Four events on Tuesday and room for three: two, then "+2 more".
  await expect(items(page, '2027-01-05')).toHaveText(['Planning 09:00', 'Lunch 12:00', '+2 more'])
  // Nine in the morning in New York is seven in the evening in Tashkent.
  await expect(event(page, 'Call with New York')).toHaveText('Call with New York 19:00')
  // The trip covers Friday to Sunday of one week and Monday and Tuesday of the next.
  const trip = section(page).getByRole('button', { name: /^Trip,/ })
  await expect(trip).toHaveCount(2)
  // Where it stands is drawn by the kit: the kit spec measures it.
  await expect(day(page, '2027-01-08').getByRole('button', { name: /^Trip,/ })).toHaveAttribute(
    'style',
    /--shapeon-calendar-span: 3/,
  )
  await expect(trip.first()).toHaveAttribute('data-ends-after', '')
  await expect(trip.nth(1)).toHaveAttribute('data-starts-before', '')
  // Each part of the bar says the whole trip.
  await expect(trip.first()).toHaveAccessibleName(
    'Trip, Friday, January 8, 2027 to Tuesday, January 12, 2027',
  )
})

test('calendar: one Tab stop, the arrow keys between days, Enter into the events of a day', async ({
  page,
}) => {
  await number(page, '2027-01-05').click()
  expect(await focusedDate(page)).toBe('2027-01-05')
  await page.keyboard.press('ArrowRight')
  expect(await focusedDate(page)).toBe('2027-01-06')
  await page.keyboard.press('ArrowDown')
  expect(await focusedDate(page)).toBe('2027-01-13')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Enter')
  expect(await focusedName(page)).toBe('Planning, 09:00 to 10:00')
  await page.keyboard.press('ArrowDown')
  expect(await focusedName(page)).toBe('Lunch, 12:00')
  await page.keyboard.press('ArrowDown')
  expect(await focusedName(page)).toBe('Show 2 more events of Tuesday, January 5, 2027')
  await page.keyboard.press('Escape')
  expect(await focusedDate(page)).toBe('2027-01-05')
  // Tab leaves the grid, and Shift+Tab comes back to the same day.
  await page.keyboard.press('Tab')
  expect(await grid(page).evaluate((element) => element.contains(document.activeElement))).toBe(
    false,
  )
  await page.keyboard.press('Shift+Tab')
  expect(await focusedDate(page)).toBe('2027-01-05')
  await page.keyboard.press('PageDown')
  await expect.poll(async () => (await state(page)).date).toBe('2027-02-05')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText(
    'February 2027',
  )
  expect(await focusedDate(page)).toBe('2027-02-05')
  await section(page).getByRole('button', { name: 'Previous month' }).click()
  await expect.poll(async () => (await state(page)).date).toBe('2027-01-05')
})

test('calendar: "+2 more" opens the week, a click on an event is told, a disabled one is not', async ({
  page,
}) => {
  // By its part: its name changes as it opens.
  const more = day(page, '2027-01-05').locator('[data-shapeon~="calendar-more"]')
  await expect(more).toHaveAccessibleName('Show 2 more events of Tuesday, January 5, 2027')
  await more.click()
  await expect(more).toHaveText('Show less')
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await expect(more).toBeFocused()
  await expect(items(page, '2027-01-05')).toHaveText([
    'Planning 09:00',
    'Lunch 12:00',
    'Review 14:00',
    'Demo 16:00',
    'Show less',
  ])
  // The week makes room for them all: five rows.
  await expect(section(page).getByRole('row').nth(2)).toHaveAttribute(
    'style',
    /--shapeon-calendar-slots: 5/,
  )
  await event(page, 'Demo').click()
  await expect.poll(async () => (await state(page)).clicked).toBe('demo')
  // Playwright waits for an aria-disabled button to be enabled: the click is forced.
  await event(page, 'Locked').click({ force: true })
  await expect.poll(async () => (await state(page)).clicked).toBe('demo')
  await expect(event(page, 'Locked')).toHaveAttribute('aria-disabled', 'true')
  await more.click()
  await expect(more).toHaveText('+2 more')
})

test('calendar: a week and a day, with the times of their days, and the keys through them', async ({
  page,
}) => {
  const view = (name: string) => section(page).getByRole('button', { name, exact: true })
  await expect(view('Month')).toHaveAttribute('aria-pressed', 'true')
  await view('Week').click()
  await expect.poll(async () => (await state(page)).view).toBe('week')
  await expect(view('Week')).toHaveAttribute('aria-pressed', 'true')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText('January 2027')
  const head = grid(page).getByRole('columnheader')
  await expect(head).toHaveCount(7)
  await expect(head.first()).toHaveAccessibleName('Monday, January 4, 2027')
  await expect(head.nth(1)).toHaveText('Tue5')
  // New York at the side of the times: its offset in the corner, before the calendar's own.
  const corner = section(page).locator('[data-shapeon~="calendar-corner"]')
  await expect(corner).toHaveText('UTC-5 UTC+5')
  await expect(corner.locator('[data-shapeon~="calendar-zone"]')).toHaveAttribute(
    'title',
    'New York',
  )
  // Nine in Tashkent is eleven at night, the day before, in New York.
  await expect(section(page).locator('[data-shapeon~="calendar-hour"][data-hour="9"]')).toHaveText(
    '23:00 09:00',
  )
  // A row of whole days, named for screen readers, then the times.
  await expect(grid(page).getByRole('row', { name: 'all day' })).toHaveCount(1)
  const column = (date: string) =>
    section(page).locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  await expect(column('2027-01-05').getByRole('button')).toHaveText([
    'Planning 09:00 to 10:00',
    'Lunch 12:00',
    'Review 14:00',
    'Demo 16:00',
  ])
  // The call keeps its time in New York: it shows it, and says it, after its time here.
  const call = column('2027-01-06').getByRole('button', { name: /^Call with New York,/ })
  await expect(call).toHaveText('Call with New York 19:00 to 19:30 09:00 to 09:30 in New York')
  await expect(call).toHaveAccessibleName(
    'Call with New York, 19:00 to 19:30, 09:00 to 09:30 in New York',
  )
  // Thursday's two overlap: side by side, a lane each.
  await expect(column('2027-01-07').getByRole('button', { name: /^Design,/ })).toHaveAttribute(
    'style',
    /--shapeon-calendar-lane: 0;.*--shapeon-calendar-lanes: 2/,
  )
  await expect(column('2027-01-07').getByRole('button', { name: /^Pairing,/ })).toHaveAttribute(
    'style',
    /--shapeon-calendar-lane: 1;.*--shapeon-calendar-lanes: 2/,
  )
  // Work is from nine to six, Monday to Friday; Saturday has none.
  await expect(column('2027-01-05')).toHaveAttribute('data-working', '')
  await expect(column('2027-01-09')).not.toHaveAttribute('data-working', '')
  await expect(column('2027-01-05').locator('[data-shapeon~="calendar-now"]')).toHaveCount(1)
  // The keys: the numbers in the head, Enter into the times of a day, Escape back.
  const tuesday = head.nth(1).locator('[data-shapeon~="calendar-day-number"]')
  await tuesday.click()
  expect(await focusedDate(page)).toBe('2027-01-05')
  await page.keyboard.press('Enter')
  expect(await focusedName(page)).toBe('Planning, 09:00 to 10:00')
  await page.keyboard.press('ArrowDown')
  expect(await focusedName(page)).toBe('Lunch, 12:00')
  await page.keyboard.press('Escape')
  expect(await focusedDate(page)).toBe('2027-01-05')
  await page.keyboard.press('PageDown')
  await expect.poll(async () => (await state(page)).date).toBe('2027-01-12')
  expect(await focusedDate(page)).toBe('2027-01-12')
  // A day, of the day the keys are on.
  await view('Day').click()
  await expect.poll(async () => (await state(page)).view).toBe('day')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText(
    'Tuesday, January 12, 2027',
  )
  await expect(head).toHaveCount(1)
  await section(page).getByRole('button', { name: 'Previous day' }).click()
  await expect.poll(async () => (await state(page)).date).toBe('2027-01-11')
})

test('calendar: a year of months, the busy days counted, Page Up and Down by a month, Enter opens the day', async ({
  page,
}) => {
  await section(page).getByRole('button', { name: 'Year', exact: true }).click()
  await expect.poll(async () => (await state(page)).view).toBe('year')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText('2027')
  // A group of twelve grids, each named by its month.
  await expect(section(page).getByRole('group', { name: '2027' })).toHaveCount(1)
  const months = section(page).getByRole('grid')
  await expect(months).toHaveCount(12)
  await expect(section(page).getByRole('grid', { name: 'March' })).toHaveCount(1)
  await expect(number(page, '2027-01-05')).toHaveAccessibleName(
    'Tuesday, January 5, 2027, 4 events',
  )
  await expect(number(page, '2027-01-05')).toHaveAttribute('aria-current', 'date')
  await expect(day(page, '2027-01-05')).toHaveAttribute('data-count', '4')
  await expect(day(page, '2027-01-04')).not.toHaveAttribute('data-count')
  // The keys: one Tab stop on the day, Page Down a month, Shift a year, Enter opens the day.
  await number(page, '2027-01-05').focus()
  await page.keyboard.press('PageDown')
  expect(await focusedDate(page)).toBe('2027-02-05')
  await page.keyboard.press('Shift+PageDown')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText('2028')
  expect(await focusedDate(page)).toBe('2028-02-05')
  await page.keyboard.press('Shift+PageUp')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText('2027')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await state(page)).view).toBe('day')
  expect((await state(page)).date).toBe('2027-02-05')
  await expect(section(page).locator('[data-shapeon~="calendar-title"]')).toHaveText(
    'Friday, February 5, 2027',
  )
  expect(await focusedDate(page)).toBe('2027-02-05')
})

test('calendar: Shift and the arrows move an event, Enter or Space puts it down, Escape calls it off', async ({
  page,
}) => {
  await section(page).getByRole('button', { name: 'Week', exact: true }).click()
  await expect.poll(async () => (await state(page)).view).toBe('week')
  const column = (date: string) =>
    section(page).locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  const planning = (date: string) => column(date).getByRole('button', { name: /^Planning,/ })
  const status = section(page).locator('[data-shapeon~="calendar-status"]')
  await expect(grid(page)).toHaveAccessibleDescription(
    /Shift with the arrow keys moves it by 15 minutes/,
  )
  await planning('2027-01-05').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await expect(planning('2027-01-05')).toHaveAttribute('data-dragging', '')
  await expect(status).toHaveText('Planning, Tuesday, January 5, 2027, 09:15 to 10:15')
  // Picked up, the arrows go on without Shift; the focus goes with it to the next day.
  await page.keyboard.press('ArrowRight')
  await expect(planning('2027-01-06')).toHaveAttribute('data-dragging', '')
  expect(await focusedName(page)).toBe('Planning, 09:15 to 10:15')
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => (await state(page)).changed)
    .toBe('plan 2027-01-06T09:15 2027-01-06T10:15')
  await expect(planning('2027-01-06')).toHaveText('Planning 09:15 to 10:15')
  await expect(planning('2027-01-06')).not.toHaveAttribute('data-dragging', '')
  await expect(status).toHaveText('Planning moved to Wednesday, January 6, 2027, 09:15 to 10:15')
  expect(await focusedName(page)).toBe('Planning, 09:15 to 10:15')
  // Escape: it stays where it was, and says so.
  await page.keyboard.press('Shift+ArrowUp')
  await page.keyboard.press('Escape')
  await expect(status).toHaveText('Planning stays at Wednesday, January 6, 2027, 09:15 to 10:15')
  await expect(planning('2027-01-06')).toHaveText('Planning 09:15 to 10:15')
  // Space puts it down, and does not open it as the key goes up.
  await page.keyboard.press('Shift+PageDown')
  await page.keyboard.press('Space')
  await expect
    .poll(async () => (await state(page)).changed)
    .toBe('plan 2027-01-06T09:15 2027-01-06T10:30')
  expect((await state(page)).clicked).toBeNull()
  // Enter opens it again, once nothing is held.
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await state(page)).clicked).toBe('plan')
})

test('calendar: an event that repeats comes on each of its days, one left out, and a click tells its time', async ({
  page,
}) => {
  const region = page.getByRole('region', { name: 'Repeating events' })
  const cell = (date: string) => region.locator(`[role="gridcell"][data-date="${date}"]`)
  const standups = region.getByRole('button', { name: 'Standup, 10:00 to 10:15, repeats' })
  // Mondays, Wednesdays and Fridays from January 4 to 31, but for January 15.
  await expect(standups).toHaveCount(11)
  await expect(cell('2027-01-15').getByRole('button', { name: /^Standup/ })).toHaveCount(0)
  await expect(cell('2027-01-13').getByRole('button', { name: /^Standup/ })).toHaveCount(1)
  // The last Friday of the month, and the first day of each month from December on.
  await expect(region.getByRole('button', { name: 'Report, 11:00, repeats' })).toHaveCount(1)
  await expect(cell('2027-01-29').getByRole('button', { name: /^Report/ })).toHaveCount(1)
  await expect(
    cell('2027-01-01').getByRole('button', { name: 'Rent, all day, repeats' }),
  ).toHaveCount(1)
  // Each time is its own button, with an id of its own, moved on its own with `onEventChange`.
  const ids = await standups.evaluateAll((all) => all.map((one) => one.id))
  expect(new Set(ids).size).toBe(11)
  await expect(standups.first()).toHaveAttribute('data-repeat', '')
  await expect(standups.first()).toHaveAttribute('data-movable', '')
  await cell('2027-01-13')
    .getByRole('button', { name: /^Standup/ })
    .click()
  await expect(page.getByTestId('repeat-state')).toHaveText('standup 2027-01-13T10:00')
  // The click went to January 13: its week has Monday and Wednesday, and not the Friday left out.
  await region.getByRole('button', { name: 'Week', exact: true }).click()
  const column = (date: string) =>
    region.locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  await expect(column('2027-01-11')).toBeVisible()
  await expect(standups).toHaveCount(2)
  await expect(column('2027-01-13').getByRole('button', { name: /^Standup/ })).toHaveCount(1)
  await expect(column('2027-01-15').getByRole('button', { name: /^Standup/ })).toHaveCount(0)
})

test('calendar: a drag over empty times asks the name of the new event; Enter adds it, Escape calls it off', async ({
  page,
}) => {
  await section(page).getByRole('button', { name: 'Week', exact: true }).click()
  const column = (date: string) =>
    section(page).locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  const dialog = section(page).getByRole('dialog', { name: 'New event' })
  const field = dialog.getByRole('textbox', { name: 'Name' })
  // The plain page stacks the days and draws no times: here they get the kit's shape, side by
  // side, a minute to a pixel, so a point on the screen is a time.
  await page.addStyleTag({
    content:
      '[data-shapeon~="calendar-times"] { display: flex } [data-shapeon~="calendar-column"] { flex: 1; block-size: 1440px }',
  })
  /** Drags over empty Saturday from the hour `from` to the hour `to`. */
  const drag = async (from: number, to: number) => {
    const before = await column('2027-01-09').boundingBox()
    if (!before) throw new Error('not on the screen')
    // The mouse reaches only what is on the screen: the hour goes near its top.
    await page.evaluate((by) => window.scrollBy(0, by), before.y + from * 60 - 200)
    const saturday = await column('2027-01-09').boundingBox()
    if (!saturday) throw new Error('not on the screen')
    const x = saturday.x + saturday.width / 2
    const at = (hour: number) => saturday.y + hour * 60
    await page.mouse.move(x, at(from) + 4)
    await page.mouse.down()
    await page.mouse.move(x, at(to) - 4, { steps: 10 })
    await page.mouse.up()
  }
  await drag(11, 12)
  await expect(dialog).toHaveAccessibleDescription('Saturday, January 9, 2027, 11:00 to 12:00')
  await expect(field).toBeFocused()
  await expect(dialog.getByRole('button')).toHaveText(['Add', 'Cancel'])
  // The new event stays drawn where it goes; the rest of the calendar waits.
  await expect(column('2027-01-09').locator('[data-draft]')).toHaveCount(1)
  await expect(section(page).locator('[data-shapeon~="calendar-grid"]')).toHaveAttribute(
    'inert',
    '',
  )
  // Spaces alone add nothing.
  await field.fill('   ')
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  expect((await state(page)).created).toBeNull()
  await field.fill('  Retro ')
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  expect((await state(page)).created).toEqual({
    start: '2027-01-09T11:00',
    end: '2027-01-09T12:00',
    allDay: false,
    timeZone: 'Asia/Tashkent',
    label: 'Retro',
  })
  await expect(column('2027-01-09').getByRole('button', { name: /^Retro,/ })).toHaveAccessibleName(
    'Retro, 11:00 to 12:00',
  )
  await expect(column('2027-01-09').locator('[data-draft]')).toHaveCount(0)
  await expect(section(page).locator('[data-shapeon~="calendar-status"]')).toHaveText(
    'Added Retro: Saturday, January 9, 2027, 11:00 to 12:00.',
  )
  expect(await focusedDate(page)).toBe('2027-01-09')
  // Escape closes it with nothing made; so does Cancel.
  await drag(13, 14)
  await field.fill('Coffee')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(column('2027-01-09').locator('[data-draft]')).toHaveCount(0)
  await drag(13, 14)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  expect((await state(page)).created).toMatchObject({ label: 'Retro' })
  await expect(column('2027-01-09').getByRole('button', { name: /^Coffee,/ })).toHaveCount(0)
})

test('calendar: a moved time of an event that repeats asks which times change', async ({
  page,
  browserName,
}) => {
  const region = page.getByRole('region', { name: 'Repeating events' })
  await region.getByRole('button', { name: 'Week', exact: true }).click()
  const standup = (date: string) =>
    region
      .locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
      .getByRole('button', { name: /^Standup,/ })
  const question = region.getByRole('dialog', { name: 'Standup repeats: which times to change?' })
  const changed = page.getByTestId('repeat-change')
  const repeating = region.getByRole('button', { name: /^Standup, .*repeats$/ })
  // Put down with Space: the key goes up on the choice that has the focus by then, and does not
  // answer with it.
  await standup('2027-01-06').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.down('Space')
  await expect(question.getByRole('button', { name: 'This event' })).toBeFocused()
  await page.keyboard.up('Space')
  await expect(question.getByRole('button')).toHaveText([
    'This event',
    'This and following events',
    'All events',
    'Cancel',
  ])
  await expect(standup('2027-01-06')).toHaveAttribute('aria-busy', 'true')
  await expect(region.locator('[data-shapeon~="calendar-grid"]')).toHaveAttribute('inert', '')
  await expect(changed).toHaveText('')
  await question.getByRole('button', { name: 'All events' }).click()
  await expect(question).toHaveCount(0)
  await expect(changed).toHaveText('all 2027-01-06T10:15')
  await expect(
    region.getByRole('button', { name: 'Standup, 10:15 to 10:30, repeats' }),
  ).toHaveCount(3)
  // The first time has no "this and following". Escape calls the move off.
  await standup('2027-01-04').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Enter')
  await expect(question.getByRole('button')).toHaveText(['This event', 'All events', 'Cancel'])
  await page.keyboard.press('Escape')
  await expect(question).toHaveCount(0)
  expect(await focusedName(page)).toBe('Standup, 10:15 to 10:30, repeats')
  // From Friday on: the old times end before it, and a new repeat starts there.
  await standup('2027-01-08').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Enter')
  // WebKit goes to a button with Alt and Tab.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(question.getByRole('button', { name: 'This and following events' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(changed).toHaveText('following 2027-01-08T10:30')
  await expect(standup('2027-01-08')).toHaveAccessibleName('Standup, 10:30 to 10:45, repeats')
  await expect(standup('2027-01-06')).toHaveAccessibleName('Standup, 10:15 to 10:30, repeats')
  // This one alone: it leaves the repeat, and stands on its own.
  await standup('2027-01-04').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(changed).toHaveText('this 2027-01-04T10:30')
  await expect(standup('2027-01-04')).toHaveAccessibleName('Standup, 10:30 to 10:45')
  await expect(repeating).toHaveCount(2)
})

test('calendar: the button on an event deletes it, and so do Delete and Backspace on it', async ({
  page,
}) => {
  const status = section(page).locator('[data-shapeon~="calendar-status"]')
  const cross = (label: string) =>
    event(page, label).locator('[data-shapeon~="calendar-event-delete"]')
  await expect(event(page, 'Call with New York')).toHaveAttribute('data-deletable', '')
  await expect(cross('Call with New York')).toHaveAttribute('aria-hidden', 'true')
  // The plain page draws the button with no size: the click comes to it as the browser sends one.
  await cross('Call with New York').dispatchEvent('click')
  await expect(event(page, 'Call with New York')).toHaveCount(0)
  expect(await state(page)).toMatchObject({ deleted: 'call', clicked: null })
  await expect(status).toHaveText(/^Deleted Call with New York: Wednesday, January 6, 2027, /)
  await event(page, 'Design').focus()
  await page.keyboard.press('Delete')
  await expect(event(page, 'Design')).toHaveCount(0)
  // The keys go to its day, not to the page.
  expect(await focusedDate(page)).toBe('2027-01-07')
  await event(page, 'Pairing').focus()
  await page.keyboard.press('Backspace')
  await expect(event(page, 'Pairing')).toHaveCount(0)
  expect((await state(page)).deleted).toBe('pairing')
  // A disabled event has no button, and the keys leave it.
  await expect(event(page, 'Locked')).not.toHaveAttribute('data-deletable')
  await expect(cross('Locked')).toHaveCount(0)
  await event(page, 'Locked').focus()
  await page.keyboard.press('Delete')
  await expect(event(page, 'Locked')).toHaveCount(1)
})

test('calendar: a deleted time of an event that repeats asks which times go', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Repeating events' })
  await region.getByRole('button', { name: 'Week', exact: true }).click()
  const standup = (date: string) =>
    region
      .locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
      .getByRole('button', { name: /^Standup,/ })
  const question = region.getByRole('dialog', { name: 'Standup repeats: which times to delete?' })
  const changed = page.getByTestId('repeat-change')
  await standup('2027-01-06').focus()
  await page.keyboard.press('Delete')
  await expect(question.getByRole('button', { name: 'This event' })).toBeFocused()
  await expect(question.getByRole('button')).toHaveText([
    'This event',
    'This and following events',
    'All events',
    'Cancel',
  ])
  // It waits where it is, and the rest of the calendar waits for the answer.
  await expect(standup('2027-01-06')).toHaveAttribute('aria-busy', 'true')
  await expect(region.locator('[data-shapeon~="calendar-grid"]')).toHaveAttribute('inert', '')
  await page.keyboard.press('Escape')
  await expect(question).toHaveCount(0)
  await expect(changed).toHaveText('')
  await expect(standup('2027-01-06')).toBeFocused()
  await page.keyboard.press('Delete')
  await question.getByRole('button', { name: 'This and following events' }).click()
  await expect(changed).toHaveText('deleted following 2027-01-06T10:00')
  await expect(standup('2027-01-06')).toHaveCount(0)
  await expect(standup('2027-01-08')).toHaveCount(0)
  await expect(standup('2027-01-04')).toHaveCount(1)
  // The first time: "this and following" is all of them, and is not asked.
  await standup('2027-01-04').focus()
  await page.keyboard.press('Delete')
  await expect(question.getByRole('button')).toHaveText(['This event', 'All events', 'Cancel'])
  await question.getByRole('button', { name: 'This event' }).click()
  await expect(changed).toHaveText('deleted this 2027-01-04T10:00')
  await expect(standup('2027-01-04')).toHaveCount(0)
})

test('calendar: the day the clocks change shows the hour they skip, and its name says so', async ({
  page,
}) => {
  const region = page.getByRole('region', { name: 'Clock changes' })
  const column = region.locator('[data-shapeon~="calendar-column"][data-date="2027-03-28"]')
  await region.scrollIntoViewIfNeeded()
  await expect(column).toHaveAttribute('data-clock-change', 'forward')
  const band = column.locator('[data-shapeon~="calendar-clock-change"]')
  expect(await band.textContent()).toBe('02:00\u00a0→ 03:00')
  await expect(band).toHaveAttribute('title', 'Clocks go forward 1 hour at 02:00')
  // Only seen: a screen reader hears it with the name of the day.
  await expect(band).toHaveAttribute('aria-hidden', 'true')
  await expect(
    region.getByRole('button', {
      name: 'Sunday, March 28, 2027, 1 event. Clocks go forward 1 hour at 02:00',
      exact: true,
    }),
  ).toBeVisible()
  // The shift across it keeps its times on the clock.
  await expect(region.getByRole('button', { name: /^Night shift, 01:00 to 04:00/ })).toBeVisible()
})

test('calendar: the time zone picker finds a zone by what is typed; Enter or a click shows the events at its times', async ({
  page,
}) => {
  const region = page.getByRole('region', { name: 'Time zone picker' })
  const chosen = page.getByTestId('zone-state')
  const trigger = region.locator('[data-shapeon~="calendar-zone-trigger"]')
  const picker = region.getByRole('dialog', { name: 'Time zone' })
  const field = picker.getByRole('combobox', { name: 'Search by city or UTC offset' })
  const call = (times: string) =>
    region.getByRole('button', { name: new RegExp(`^Call, ${times}`) })
  await region.scrollIntoViewIfNeeded()
  await expect(trigger).toHaveText('Tashkent (UTC+5)')
  await expect(trigger).toHaveAccessibleName('Time zone: Tashkent (UTC+5)')
  await expect(call('10:00 to 11:00')).toBeVisible()
  await trigger.click()
  await expect(field).toBeFocused()
  // The keys are on the zone shown, as the list says it.
  const own = picker.getByRole('option', { name: 'Tashkent UTC+5', exact: true })
  await expect(own).toHaveAttribute('aria-selected', 'true')
  await expect(own).toHaveAttribute('aria-current', 'true')
  await expect(field).toHaveAttribute('aria-activedescendant', (await own.getAttribute('id')) ?? '')
  await page.keyboard.type('new york')
  await expect(picker.getByRole('option')).toHaveText(['New York UTC-5'])
  await page.keyboard.press('Enter')
  await expect(picker).toHaveCount(0)
  await expect(chosen).toHaveText('America/New_York')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAccessibleName('Time zone: New York (UTC-5)')
  // 10:00 in Tashkent is midnight in New York.
  await expect(call('00:00 to 01:00')).toBeVisible()
  // By its offset, and the arrow keys; a click chooses one.
  await trigger.click()
  await page.keyboard.type('utc+5 tash')
  await expect(picker.getByRole('option')).toHaveText(['Tashkent UTC+5'])
  await field.fill('gmt+5')
  const five = picker.getByRole('option')
  expect(await five.count()).toBeGreaterThan(3)
  await expect(five.first()).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowDown')
  await expect(five.nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(five.first()).toHaveAttribute('aria-selected', 'false')
  await picker.getByRole('option', { name: 'Tashkent UTC+5', exact: true }).click()
  await expect(picker).toHaveCount(0)
  await expect(chosen).toHaveText('Asia/Tashkent')
  await expect(call('10:00 to 11:00')).toBeVisible()
  // Escape closes it with the zone as it was; with nothing found, its words say so.
  await trigger.click()
  await page.keyboard.type('atlantis')
  await expect(picker.getByRole('option')).toHaveCount(0)
  await expect(picker.getByText('No time zone found', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.click()
  await picker.getByRole('button', { name: 'Cancel' }).click()
  await expect(picker).toHaveCount(0)
  await expect(chosen).toHaveText('Asia/Tashkent')
  await expect(trigger).toHaveText('Tashkent (UTC+5)')
})

test('calendar: a click or Enter on an event opens its editor; Save renames it, Delete deletes it', async ({
  page,
}) => {
  const region = page.getByRole('region', { name: 'Editing events' })
  const edited = page.getByTestId('edit-state')
  const named = (label: string) => region.getByRole('button', { name: new RegExp(`^${label},`) })
  const editor = region.getByRole('dialog', { name: 'Edit event' })
  const field = editor.getByRole('textbox', { name: 'Name' })
  await region.scrollIntoViewIfNeeded()
  await expect(named('Planning')).toHaveAttribute('aria-haspopup', 'dialog')
  await named('Planning').click()
  // Its name in the field, selected: typing replaces it.
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Planning')
  expect(
    await field.evaluate((one: HTMLInputElement) => [one.selectionStart, one.selectionEnd]),
  ).toEqual([0, 8])
  await expect(editor).toHaveAccessibleDescription('Tuesday, January 5, 2027, 09:00 to 10:00')
  await expect(editor.getByRole('button')).toHaveText(['Save', 'Delete', 'Cancel'])
  await expect(region.locator('[data-shapeon~="calendar-grid"]')).toHaveAttribute('inert', '')
  await page.keyboard.type('Planning 2')
  await page.keyboard.press('Enter')
  await expect(editor).toHaveCount(0)
  await expect(edited).toHaveText('plan Planning 2 one')
  await expect(named('Planning 2')).toBeFocused()
  // Enter on it opens the editor again; Escape closes it with the name as it was.
  await page.keyboard.press('Enter')
  await expect(field).toBeFocused()
  await page.keyboard.type('Other')
  await page.keyboard.press('Escape')
  await expect(editor).toHaveCount(0)
  await expect(named('Planning 2')).toBeFocused()
  await expect(edited).toHaveText('plan Planning 2 one')
  // An event the app keeps fixed opens nothing.
  await expect(named('Fixed')).not.toHaveAttribute('aria-haspopup')
  await named('Fixed').click()
  await expect(editor).toHaveCount(0)
  // Its Delete deletes the event: the keys go to its day.
  await named('Planning 2').click()
  await editor.getByRole('button', { name: 'Delete' }).click()
  await expect(named('Planning 2')).toHaveCount(0)
  await expect(edited).toHaveText('deleted plan')
  expect(await focusedDate(page)).toBe('2027-01-05')
  // A time of an event that repeats asks which of its times take the name.
  const standup = (date: string) =>
    region
      .locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
      .locator('[data-shapeon~="calendar-event"]')
  await standup('2027-01-06').click()
  await page.keyboard.type('Daily')
  await page.keyboard.press('Enter')
  const question = region.getByRole('dialog', {
    name: 'Standup repeats: which times to change?',
  })
  await expect(question.getByRole('button', { name: 'This event' })).toBeFocused()
  await question.getByRole('button', { name: 'This event' }).click()
  await expect(edited).toHaveText('standup Daily this')
  await expect(standup('2027-01-06')).toHaveAccessibleName(/^Daily,/)
  await expect(standup('2027-01-08')).toHaveAccessibleName(/^Standup,/)
})
