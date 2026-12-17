import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Masks' })
const sent = (page: Page) => page.getByTestId('masks')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()

test('the form gets what was typed, and a text that does not fill the mask stops it', async ({
  page,
}) => {
  const form = section(page)
  const phone = form.getByRole('textbox', { name: 'Phone' })
  await expect(phone).toHaveAccessibleDescription('A number in Uzbekistan.')
  await expect(phone).toHaveAttribute('inputmode', 'numeric')
  await expect(form.getByRole('textbox', { name: 'Card' })).toHaveValue('4242 4242 4242 4242')
  // Required and empty, then not full: the browser stops the form.
  await send(page)
  await expect(phone).toBeFocused()
  await phone.pressSequentially('90123')
  await expect(phone).toHaveValue('+998 (90) 123')
  await send(page)
  await expect(phone).toBeFocused()
  await expect(sent(page)).toHaveText('')
  await phone.pressSequentially('4567')
  await expect(phone).toHaveValue('+998 (90) 123-45-67')
  await send(page)
  await expect(sent(page)).toHaveText(
    '[["phone","901234567"],["card","4242424242424242"],["code",""]]',
  )
  await form.getByRole('button', { name: 'Reset' }).click()
  await expect(phone).toHaveValue('')
  await expect(form.getByRole('textbox', { name: 'Card' })).toHaveValue('4242 4242 4242 4242')
})

test('editing in the middle, deleting over the signs, and pasting a whole number', async ({
  page,
}) => {
  const phone = section(page).getByRole('textbox', { name: 'Phone' })
  const caret = () => phone.evaluate((el: HTMLInputElement) => el.selectionStart)
  await phone.pressSequentially('901')
  await expect(phone).toHaveValue('+998 (90) 1')
  // Backspace over ") " takes the digit before it.
  await phone.evaluate((el: HTMLInputElement) => el.setSelectionRange(10, 10))
  await phone.press('Backspace')
  await expect(phone).toHaveValue('+998 (91')
  expect(await caret()).toBe(7)
  // Typed in the middle: what follows moves on, the caret stays after the new digit.
  await phone.press('5')
  await expect(phone).toHaveValue('+998 (95) 1')
  expect(await caret()).toBe(8)
  // A letter does not fit.
  await phone.press('x')
  await expect(phone).toHaveValue('+998 (95) 1')
  await phone.fill('+998 90 123 45 67')
  await expect(phone).toHaveValue('+998 (90) 123-45-67')
})

test('the app can change what was typed', async ({ page }) => {
  const code = section(page).getByRole('textbox', { name: 'Code' })
  await code.pressSequentially('ab12')
  await expect(code).toHaveValue('AB-12')
  await code.pressSequentially('34')
  await expect(code).toHaveValue('AB-1234')
  await expect(page.getByTestId('masks-state')).toHaveText('{"code":"AB1234","complete":true}')
  // Typed in the middle: the app writes it in capitals, and the caret stays after it.
  await code.evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1))
  await code.press('c')
  await expect(code).toHaveValue('AC-1234')
  expect(await code.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(2)
})
