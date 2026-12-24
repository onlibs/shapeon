import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Passwords' })
const rootOf = (page: Page, label: string) =>
  section(page).locator('[data-shapeon~="password-input-root"]', {
    has: page.getByLabel(label, { exact: true }),
  })

test('a password shows as text and hides again; the field names and describes it', async ({
  page,
}) => {
  const input = section(page).getByLabel('Password', { exact: true })
  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveAccessibleDescription('At least 8 characters.')
  await expect(input).toHaveAttribute('autocomplete', 'current-password')
  await expect(input).toHaveAttribute('spellcheck', 'false')
  await expect(input).toHaveAttribute('autocapitalize', 'off')
  const toggle = rootOf(page, 'Password').getByRole('button')
  await expect(toggle).toHaveAccessibleName('Show password')
  await expect(toggle).toHaveAttribute('aria-controls', (await input.getAttribute('id')) ?? '')
  // With the pointer: typing goes on in the input.
  await toggle.click()
  await expect(input).toHaveAttribute('type', 'text')
  await expect(toggle).toHaveAccessibleName('Hide password')
  await expect(input).toBeFocused()
  // From the keyboard the focus stays on the button.
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(input).toHaveAttribute('type', 'password')
  await expect(toggle).toBeFocused()
  await expect(input).toHaveValue('secret-1')
})

test('the password hides when its form is sent or reset; it can be controlled', async ({
  page,
}) => {
  const input = section(page).getByLabel('Password', { exact: true })
  const toggle = rootOf(page, 'Password').getByRole('button')
  await toggle.click()
  await expect(input).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByTestId('password-sent')).toHaveText('secret-1')
  await expect(input).toHaveAttribute('type', 'password')
  await input.fill('other')
  await toggle.click()
  await page.getByRole('button', { name: 'Reset sign in' }).click()
  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveValue('secret-1')

  const code = section(page).getByLabel('Code', { exact: true })
  const state = page.getByTestId('code')
  await expect(code).toHaveAttribute('autocomplete', 'new-password')
  await code.fill('abc')
  await expect(state).toHaveText('abc|false')
  await rootOf(page, 'Code').getByRole('button').click()
  await expect(state).toHaveText('abc|true')
  await expect(code).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(state).toHaveText('abc|false')
  await expect(code).toHaveAttribute('type', 'password')
})

test('a disabled password input has a button that does nothing', async ({ page }) => {
  const input = section(page).getByLabel('Locked', { exact: true })
  const toggle = rootOf(page, 'Locked').getByRole('button')
  await expect(input).toBeDisabled()
  await expect(toggle).toBeDisabled()
  await toggle.click({ force: true })
  await expect(input).toHaveAttribute('type', 'password')
})

test('the button speaks the language of the texts', async ({ page }) => {
  await expect(rootOf(page, 'Parol').getByRole('button')).toHaveAccessibleName('Parolni ko‘rsatish')
})
