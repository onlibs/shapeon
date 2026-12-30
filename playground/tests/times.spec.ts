import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Times' })
const state = (page: Page) => page.getByTestId('times-state')
const sent = (page: Page) => page.getByTestId('times')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const field = (page: Page, label: string) => section(page).getByLabel(label, { exact: true })
/** The control around the input of a field: its buttons are in it. */
const control = (page: Page, label: string) =>
  section(page).locator('[data-shapeon~="time-input-control"]', {
    has: page.getByLabel(label, { exact: true }),
  })
const list = (page: Page) => page.getByRole('listbox', { name: 'Times' })

test('a time typed in its parts; the form gets ISO times, never the text', async ({ page }) => {
  const start = field(page, 'Start')
  await expect(start).toHaveAttribute('placeholder', '--:--')
  await expect(field(page, 'Alarm')).toHaveValue('07:30 AM')
  await expect(field(page, 'Lap')).toHaveValue('00:01:30')
  // Required and empty: the browser stops the form.
  await send(page)
  await expect(start).toBeFocused()
  await expect(sent(page)).toHaveText('')

  // Digit by digit: the sign comes in by itself, and the whole time is the value at once.
  await start.pressSequentially('0930')
  await expect(start).toHaveValue('09:30')
  await expect(state(page)).toContainText('"start":"09:30"')
  // A part of a time: marked when typing is over, with why, and the form does not go.
  await start.fill('14')
  await expect(state(page)).toContainText('"start":null')
  await expect(start).not.toHaveAttribute('aria-invalid', 'true')
  await start.blur()
  await expect(start).toHaveValue('14')
  await expect(start).toHaveAttribute('aria-invalid', 'true')
  expect(await start.evaluate((el) => (el as HTMLInputElement).validationMessage)).toBe(
    'Enter the whole time',
  )
  await send(page)
  await expect(start).toBeFocused()
  await expect(sent(page)).toHaveText('')
  // Before `min`: not moved to it. The text stays, marked, with its own why.
  await start.fill('08:30')
  await start.blur()
  await expect(start).toHaveValue('08:30')
  await expect(start).toHaveAttribute('aria-invalid', 'true')
  expect(await start.evaluate((el) => (el as HTMLInputElement).validationMessage)).toBe(
    'This time cannot be chosen',
  )
  await expect(state(page)).toContainText('"start":null')
  // Pasted loosely: read, and written in the shape of the input when typing is over.
  await start.fill('9.5')
  await start.blur()
  await expect(start).toHaveValue('09:05')
  await expect(start).not.toHaveAttribute('aria-invalid', 'true')
  expect(await start.evaluate((el) => (el as HTMLInputElement).validationMessage)).toBe('')
  await expect(state(page)).toContainText('"start":"09:05"')
  // The arrow keys move the part at the caret, by the step and onto its multiples. The caret is
  // set by hand: Home and End do not move it on a Mac.
  const caret = (at: number) =>
    start.evaluate((el, at) => (el as HTMLInputElement).setSelectionRange(at, at), at)
  await start.focus()
  await caret(5)
  await start.press('ArrowUp')
  await expect(start).toHaveValue('09:15')
  await caret(0)
  await start.press('ArrowUp')
  await expect(start).toHaveValue('10:15')
  await expect(state(page)).toContainText('"start":"10:15"')

  // A 12-hour clock: a 24-hour time typed is read on it.
  const alarm = field(page, 'Alarm')
  await alarm.selectText()
  await alarm.pressSequentially('1830')
  await expect(alarm).toHaveValue('06:30 PM')
  await send(page)
  await expect(sent(page)).toHaveText(
    '[["start","10:15"],["alarm","18:30"],["lap","00:01:30"],["meeting","11:00"]]',
  )
  // A reset: the first times and their text, and no mark.
  await start.fill('7')
  await start.blur()
  await expect(start).toHaveAttribute('aria-invalid', 'true')
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(start).toHaveValue('')
  await expect(start).not.toHaveAttribute('aria-invalid', 'true')
  await expect(alarm).toHaveValue('07:30 AM')
  await expect(state(page)).toContainText('"start":null')
})

test('the list: the keys win over a pointer that rests on it while it scrolls', async ({
  page,
}) => {
  const start = field(page, 'Start')
  await control(page, 'Start').getByRole('button', { name: 'Show times' }).click()
  // Chosen with the pointer, which then stays where it was, over the list.
  const option = list(page).getByRole('option', { name: '16:45' })
  await option.scrollIntoViewIfNeeded()
  const box = await option.boundingBox()
  if (!box) throw new Error('the option 16:45 has no box')
  const x = Math.round(box.x + box.width / 2)
  const y = Math.round(box.y + box.height / 2)
  const under = (dy = 0) =>
    page.evaluate(
      (at) =>
        document.elementFromPoint(at.x, at.y)?.closest('[role="option"]')?.textContent?.trim(),
      { x, y: y + dy },
    )
  const id = async (name: string) =>
    (await list(page).getByRole('option', { name }).getAttribute('id')) ?? ''
  await page.mouse.click(x, y)
  await expect(start).toHaveValue('16:45')
  await start.press('Alt+ArrowDown')
  await start.press('End')
  // End scrolls the list under the resting pointer: another item is under it now.
  await expect.poll(() => under()).toBe('17:15')
  // WebKit then mostly sends a move at the same place, to that item, with no movement; the test
  // sends that move itself, so every browser gets it, every time. It is no move, and the highlight
  // stays where the keys put it.
  await page.mouse.move(x, y)
  await expect(start).toHaveAttribute('aria-activedescendant', await id('18:00'))
  await start.press('Enter')
  await expect(start).toHaveValue('18:00')
  // A move by one pixel is a move: the item under the pointer takes the highlight.
  await start.press('Alt+ArrowDown')
  await expect.poll(() => under()).toBe('17:15')
  expect(await under(1)).toBe('17:15')
  await page.mouse.move(x, y + 1)
  await expect(start).toHaveAttribute('aria-activedescendant', await id('17:15'))
})

test('the list: by the pointer or the keys, the focus stays in the input', async ({ page }) => {
  const start = field(page, 'Start')
  const open = control(page, 'Start').getByRole('button', { name: 'Show times' })
  await open.click()
  await expect(list(page)).toBeVisible()
  await expect(start).toBeFocused()
  await expect(start).toHaveAttribute('aria-expanded', 'true')
  // Every 15 minutes from 09:00 to 18:00; the keys start on the first.
  await expect(list(page).getByRole('option')).toHaveCount(37)
  await expect(list(page).getByRole('option').first()).toHaveAttribute('data-highlighted', '')
  // A press on the input keeps it open.
  await start.click()
  await expect(list(page)).toBeVisible()
  await list(page).getByRole('option', { name: '16:45' }).click()
  await expect(list(page)).toHaveCount(0)
  await expect(start).toHaveValue('16:45')
  await expect(start).toBeFocused()
  await expect(state(page)).toContainText('"start":"16:45"')

  // Alt+ArrowDown opens it on the time of the value; the keys move, Enter takes.
  await start.press('Alt+ArrowDown')
  const chosen = list(page).getByRole('option', { name: '16:45' })
  await expect(chosen).toHaveAttribute('aria-selected', 'true')
  await expect(chosen).toHaveAttribute('data-highlighted', '')
  await expect(chosen).toBeInViewport()
  await start.press('ArrowDown')
  const next = list(page).getByRole('option', { name: '17:00' })
  await expect(start).toHaveAttribute(
    'aria-activedescendant',
    (await next.getAttribute('id')) ?? '',
  )
  await start.press('End')
  await start.press('Enter')
  await expect(list(page)).toHaveCount(0)
  await expect(start).toHaveValue('18:00')
  // Escape and a press outside close it.
  await start.press('Alt+ArrowDown')
  await expect(list(page)).toBeVisible()
  await start.press('Escape')
  await expect(list(page)).toHaveCount(0)
  await open.click()
  await expect(list(page)).toBeVisible()
  await section(page).getByRole('heading', { name: 'TimeInput' }).click()
  await expect(list(page)).toHaveCount(0)
  await expect(start).toHaveValue('18:00')

  // The app's own times, drawn its own way: the keys go over those only.
  const shift = field(page, 'Shift')
  await control(page, 'Shift').getByRole('button', { name: 'Show times' }).click()
  await expect(list(page).getByRole('option')).toHaveText([
    'Shift at 06:00',
    'Shift at 14:00',
    'Shift at 22:00',
  ])
  await expect(list(page).getByRole('option', { name: 'Shift at 14:00' })).toHaveAttribute(
    'data-highlighted',
    '',
  )
  await shift.press('ArrowDown')
  await shift.press('Enter')
  await expect(shift).toHaveValue('22:00')
})

test('the app keeps its own time over one it does not take', async ({ page }) => {
  // The clock of the language: 12 hours in English.
  const meeting = field(page, 'Meeting')
  await expect(meeting).toHaveValue('11:00 AM')
  await meeting.fill('13:15')
  await expect(meeting).toHaveValue('11:00 AM')
  await meeting.fill('15:00')
  await expect(meeting).toHaveValue('03:00 PM')
  await expect(state(page)).toContainText('"meeting":"15:00"')
  await control(page, 'Meeting').getByRole('button', { name: 'Show times' }).click()
  await list(page).getByRole('option', { name: '01:30 PM' }).click()
  await expect(meeting).toHaveValue('03:00 PM')
  await expect(state(page)).toContainText('"meeting":"15:00"')
  // A part of a time is no time, which the app does not take: its time comes back when typing is
  // over, on Enter or as the focus leaves, and not before. The form's other inputs are filled, so
  // that Enter, which also asks the form to go, keeps the focus here.
  await field(page, 'Start').fill('10:00')
  await meeting.fill('4')
  await expect(meeting).toHaveValue('04:')
  await meeting.press('Enter')
  await expect(meeting).toHaveValue('03:00 PM')
  await expect(meeting).not.toHaveAttribute('aria-invalid', 'true')
  // An emptied input is no time at once.
  await meeting.fill('')
  await expect(meeting).toHaveValue('03:00 PM')
  await expect(state(page)).toContainText('"meeting":"15:00"')
})

test('a button empties the time; none where the time cannot change', async ({ page }) => {
  const alarm = field(page, 'Alarm')
  const clear = control(page, 'Alarm').getByRole('button', { name: 'Clear' })
  await clear.click()
  await expect(alarm).toHaveValue('')
  await expect(alarm).toBeFocused()
  await expect(clear).toBeHidden()
  // A part of a time typed: the button empties that too.
  await alarm.pressSequentially('7')
  await alarm.blur()
  await expect(alarm).toHaveAttribute('aria-invalid', 'true')
  await clear.click()
  await expect(alarm).toHaveValue('')
  await expect(alarm).not.toHaveAttribute('aria-invalid', 'true')

  for (const label of ['Fixed time', 'Closed time']) {
    const input = field(page, label)
    await expect(control(page, label).getByRole('button', { name: 'Clear' })).toBeHidden()
    await expect(control(page, label).getByRole('button', { name: 'Show times' })).toBeDisabled()
    await expect(input).toHaveValue('10:00')
  }
  const fixed = field(page, 'Fixed time')
  await fixed.focus()
  await fixed.press('ArrowUp')
  await fixed.press('Alt+ArrowDown')
  await expect(fixed).toHaveValue('10:00')
  await expect(list(page)).toHaveCount(0)
})
