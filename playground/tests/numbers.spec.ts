import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Numbers' })
const sent = (page: Page) => page.getByTestId('numbers')
const state = (page: Page) => page.getByTestId('numbers-state')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()

test('the form gets the plain number, and a reset brings the first ones back', async ({ page }) => {
  const form = section(page)
  const guests = form.getByRole('spinbutton', { name: 'Guests' })
  const price = form.getByRole('spinbutton', { name: 'Price' })
  const quantity = form.getByRole('spinbutton', { name: 'Quantity' })
  await expect(guests).toHaveAccessibleDescription('From 1 to 10.')
  await expect(guests).toHaveValue('2')
  await expect(price).toHaveValue('$1,234.50')
  await expect(quantity).toHaveAttribute('placeholder', 'How many')
  // Required and empty: the browser blocks the form.
  await send(page)
  await expect(quantity).toBeFocused()
  await expect(sent(page)).toHaveText('')
  await quantity.fill('3')
  await price.fill('99.5')
  await price.blur()
  await expect(price).toHaveValue('$99.50')
  await send(page)
  await expect(sent(page)).toHaveText(
    '[["guests","2"],["price","99.5"],["qty","3"],["capped","3"],["parts","0.2"]]',
  )
  await form.getByRole('button', { name: 'Reset' }).click()
  // Also the one that was not touched, which the browser would empty.
  await expect(guests).toHaveValue('2')
  await expect(price).toHaveValue('$1,234.50')
  await expect(quantity).toHaveValue('')
  await quantity.fill('1')
  await send(page)
  await expect(sent(page)).toHaveText(
    '[["guests","2"],["price","1234.5"],["qty","1"],["capped","3"],["parts","0.2"]]',
  )
})

test('typing, steps and the range', async ({ page }) => {
  const form = section(page)
  const guests = form.getByRole('spinbutton', { name: 'Guests' })
  const more = form.getByRole('button', { name: 'Increase' }).first()
  await expect(form.getByRole('button', { name: 'Increase' })).toHaveCount(4)
  // What is typed stays while it is the same number.
  await guests.fill('3.')
  await expect(page.getByTestId('numbers-state')).toContainText('"guests":3')
  await expect(guests).toHaveValue('3.')
  // The engine puts the caret back a frame later; a second fill at once would lose its selection.
  await page.evaluate(() => new Promise(requestAnimationFrame))
  // Out of range: the value stays in it, the text follows on blur.
  await guests.fill('15')
  await expect(state(page)).toContainText('"guests":10')
  await expect(guests).toHaveValue('15')
  await guests.blur()
  await expect(guests).toHaveValue('10')
  await expect(more).toBeDisabled()
  await guests.press('ArrowDown')
  await expect(guests).toHaveValue('9')
  await more.click()
  await expect(guests).toHaveValue('10')
  await guests.fill('')
  await expect(state(page)).toContainText('"guests":null')
  // Steps of 0.1 without the errors of floating point.
  const parts = form.getByRole('spinbutton', { name: 'Parts' })
  await form.getByRole('button', { name: 'Up' }).click()
  await expect(parts).toHaveValue('0.3')
  // A click from the keyboard or a screen reader steps too.
  await form.getByRole('button', { name: 'Down' }).evaluate((el: HTMLElement) => el.click())
  await expect(parts).toHaveValue('0.2')
})

test('a change that the app refuses is undone', async ({ page }) => {
  const capped = section(page).getByRole('spinbutton', { name: 'Capped' })
  await capped.fill('7')
  await expect(capped).toHaveValue('3')
  await expect(state(page)).toContainText('"capped":3')
  await capped.fill('4')
  await expect(capped).toHaveValue('4')
  await expect(state(page)).toContainText('"capped":4')
})

test('Enter sends what the input shows', async ({ page }) => {
  const form = section(page)
  const quantity = form.getByRole('spinbutton', { name: 'Quantity' })
  const guests = form.getByRole('spinbutton', { name: 'Guests' })
  // Pasted text that is no number: the input is empty, so the required field stops the form.
  await quantity.focus()
  await quantity.evaluate((el: HTMLInputElement) => {
    el.value = 'abc'
    el.dispatchEvent(new InputEvent('input', { bubbles: true }))
  })
  await quantity.press('Enter')
  await expect(quantity).toHaveValue('')
  await expect(quantity).toBeFocused()
  await expect(sent(page)).toHaveText('')
  await quantity.fill('3')
  // Out of range: the number in range is shown, and sent.
  await guests.fill('15')
  await guests.press('Enter')
  await expect(guests).toHaveValue('10')
  await expect(sent(page)).toContainText('["guests","10"]')
})

test('without a bound, Home and End are left to the input', async ({ page }) => {
  const capped = section(page).getByRole('spinbutton', { name: 'Capped' })
  await expect(capped).not.toHaveAttribute('aria-valuemin')
  await expect(capped).not.toHaveAttribute('aria-valuemax')
  await capped.fill('4')
  // Not the smallest safe integer.
  await capped.press('Home')
  await capped.press('End')
  await expect(capped).toHaveValue('4')
  const guests = section(page).getByRole('spinbutton', { name: 'Guests' })
  await expect(guests).toHaveAttribute('aria-valuemax', '10')
  await guests.press('End')
  await expect(guests).toHaveValue('10')
})
