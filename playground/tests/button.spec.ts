import { expect, test } from './fixtures'

test('loading keeps focus and ignores clicks and keys', async ({ page }) => {
  const save = page.getByRole('button', { name: 'Save' })
  await save.click()
  await expect(page.getByTestId('clicks')).toHaveText('1')
  await page.getByRole('button', { name: 'Toggle loading' }).click()
  await expect(save).toHaveAttribute('aria-busy', 'true')
  await save.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await expect(save).toBeFocused()
  await save.click({ force: true })
  await expect(page.getByTestId('clicks')).toHaveText('1')
})

test('a disabled link does not navigate', async ({ page }) => {
  await page.getByRole('link', { name: 'Disabled link' }).click({ force: true })
  await page.getByRole('link', { name: 'Disabled link' }).focus()
  await page.keyboard.press('Enter')
  expect(new URL(page.url()).hash).toBe('')
  await page.getByRole('link', { name: 'Link', exact: true }).click()
  expect(new URL(page.url()).hash).toBe('#link')
  await expect(page.getByTestId('clicks')).toHaveText('1')
})
