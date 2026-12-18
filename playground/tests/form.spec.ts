import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

test('a field names, describes and marks its control', async ({ page }) => {
  const form = page.getByRole('region', { name: 'Form' })
  const email = form.getByLabel('Email')
  await expect(email).toHaveAccessibleDescription('We never share it.')
  await form.getByRole('combobox', { name: 'Language' }).click()
  await page.getByRole('option', { name: 'English' }).click()
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription('We never share it. Enter a valid email')
  await email.fill('a@b.uz')
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(email).not.toHaveAttribute('aria-invalid')
  await expect(email).toHaveAccessibleDescription('We never share it.')
})

test('the values go with the form, and a reset brings the first ones back', async ({ page }) => {
  const form = page.getByRole('region', { name: 'Form' })
  const sent = page.getByTestId('sent')
  const city = form.getByRole('combobox', { name: 'City' })
  const language = form.getByRole('combobox', { name: 'Language' })
  await expect(city).toHaveText('Samarqand')

  // Required and empty: the browser blocks the form and focus goes to the trigger.
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(language).toBeFocused()
  await expect(sent).toHaveText('')

  await language.click()
  await page.getByRole('option', { name: 'English' }).click()
  await city.click()
  await page.getByRole('option', { name: 'Buxoro' }).click()
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(sent).toHaveText('{"email":"","city":"3","lang":"en"}')

  await form.getByRole('button', { name: 'Reset' }).click()
  await expect(city).toHaveText('Samarqand')
  await expect(language).toHaveText('Choose')
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(language).toBeFocused()
})

/**
 * No native <select> shows its own list, two frames after the click. Chromium must be able to
 * tell (`:open`); a browser without `:open` gives `null`.
 */
const expectNoNativeList = async (page: Page, browserName: string) => {
  const open = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const selects = [...document.querySelectorAll('select')]
    try {
      return selects.some((select) => select.matches(':open'))
    } catch {
      return null
    }
  })
  if (browserName === 'chromium') expect(open).toBe(false)
  else expect(open).not.toBe(true)
}

test('a click on the label moves focus to the control', async ({ page, browserName }) => {
  const form = page.getByRole('region', { name: 'Form' })
  await form.getByText('City', { exact: true }).click()
  await expect(form.getByRole('combobox', { name: 'City' })).toBeFocused()
  // The label points at the hidden <select>, whose own list must not open.
  await expectNoNativeList(page, browserName)
  await form.getByText('Email', { exact: true }).click()
  await expect(form.getByLabel('Email')).toBeFocused()
  // A select's own label too.
  const select = page.getByRole('region', { name: 'Select' })
  await select.getByText('Controlled city', { exact: true }).click()
  await expect(select.getByRole('combobox', { name: 'Controlled city' })).toBeFocused()
  await expectNoNativeList(page, browserName)
})

test('a reset without any change keeps the first value in the form', async ({ page }) => {
  const form = page.getByRole('region', { name: 'Form' })
  await form.getByRole('button', { name: 'Reset' }).click()
  await form.getByRole('combobox', { name: 'Language' }).click()
  await page.getByRole('option', { name: 'English' }).click()
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByTestId('sent')).toHaveText('{"email":"","city":"2","lang":"en"}')
})
