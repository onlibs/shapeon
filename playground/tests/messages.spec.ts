import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const region = (page: Page) => page.getByRole('region', { name: 'Notifications (Alt+T)' })
const counts = (page: Page) => page.getByTestId('toasts')

test('a toast appears in a region that was there before it, and goes away', async ({ page }) => {
  await expect(region(page)).toHaveAttribute('aria-live', 'polite')
  await expect(region(page)).toBeEmpty()
  await button(page, 'Toast short').click()
  const toast = region(page).getByRole('status')
  await expect(toast).toHaveText('Short')
  await expect(toast.getByRole('button')).toHaveCount(0)
  await expect(toast).toHaveCount(0)
  await expect(counts(page)).toHaveText('0 1')
})

test('its time stops under the pointer', async ({ page }) => {
  await button(page, 'Toast short').click()
  const toast = region(page).getByRole('status')
  await toast.hover()
  await expect(region(page)).toHaveAttribute('data-paused', '')
  await page.waitForTimeout(1200)
  await expect(toast).toBeVisible()
  await page.mouse.move(5, 5)
  await expect(toast).toHaveCount(0)
})

test('the page under the region can be used, and a click keeps the text being written', async ({
  page,
}) => {
  await button(page, 'Toast problem').click()
  const toast = region(page).getByRole('alert')
  await expect(toast).toContainText('No connection')
  // The region is as wide as the window; only the toast itself takes clicks.
  const box = await toast.boundingBox()
  const hit = await page.evaluate(
    (y) => Boolean(document.elementFromPoint(20, y)?.closest('[data-shapeon~=toaster]')),
    (box?.y ?? 0) + 10,
  )
  expect(hit).toBe(false)

  const text = page.getByRole('textbox', { name: 'Text next to toasts' })
  await text.fill('half a sen')
  await toast.getByRole('button', { name: 'Close' }).click()
  await expect(toast).toHaveCount(0)
  await expect(text).toBeFocused()
})

test('the keyboard reaches the toasts and comes back', async ({ page }) => {
  const problem = button(page, 'Toast problem')
  await problem.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(region(page).getByRole('alert')).toHaveCount(2)
  await page.keyboard.press('Alt+t')
  await expect(region(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(problem).toBeFocused()
  await expect(region(page).getByRole('alert')).toHaveCount(2)

  await page.keyboard.press('Alt+t')
  const retry = region(page).getByRole('button', { name: 'Retry' })
  await retry.first().focus()
  await page.keyboard.press('Enter')
  await expect(counts(page)).toHaveText('1 0')
  // One more is left: the focus stays with the toasts.
  await expect(region(page)).toBeFocused()
  await expect(retry).toHaveCount(1)
  await retry.focus()
  await page.keyboard.press('Enter')
  await expect(retry).toHaveCount(0)
  await expect(problem).toBeFocused()
})

test('one toast tells how some work goes', async ({ page }) => {
  // The work ends when the test says so: on a busy computer its 400 ms ran out before the toast
  // was read as loading.
  await page.evaluate(() => {
    ;(window as { holdAnswers?: boolean }).holdAnswers = true
  })
  const answer = () => page.evaluate(() => window.dispatchEvent(new Event('playground:answer')))
  await button(page, 'Toast work').click()
  const loading = region(page).getByRole('status')
  await expect(loading).toHaveText(/Working/)
  await expect(loading).toHaveAttribute('data-type', 'loading')
  const id = await loading.getAttribute('id')
  await answer()
  await expect(loading).toHaveText(/Worked 1 time/)
  await expect(loading).toHaveAttribute('id', id ?? '')
  await expect(loading).toHaveAttribute('data-type', 'success')
  await button(page, 'Toast none').click()
  await expect(loading).toHaveCount(0)
  await button(page, 'Toast work').click()
  await expect(region(page).getByRole('status')).toHaveAttribute('data-type', 'loading')
  await answer()
  await expect(region(page).getByRole('alert')).toHaveText(/Broken.*No connection/)
})

test('another place has its own toasts, look and limit', async ({ page }) => {
  // With the keys: a click can leave the pointer where these toasts come, at the top, and a toast
  // under the pointer waits (when a click is tried again, Playwright scrolls its button to the top).
  await button(page, 'Toast chat').press('Enter')
  const chat = page.getByRole('region', { name: 'Chat (Alt+C)' })
  await expect(chat).toHaveClass('chat')
  await expect(chat.getByRole('status')).toHaveText([/New: Two/, /New: One/])
  await expect(chat.getByText('Three')).toBeVisible()
  await expect(chat.getByRole('status')).toHaveCount(0)
  await expect(region(page)).toBeEmpty()

  await button(page, 'Toast hook').click()
  const own = page.getByRole('region', { name: 'By hand', exact: true })
  await own.getByRole('button', { name: 'Close' }).click()
  await expect(own).toBeEmpty()
})

test('toasts over a dialog: it stays open, and the keyboard reaches them', async ({ page }) => {
  await button(page, 'Toast dialog').click()
  const dialog = page.getByRole('dialog')
  const text = dialog.getByRole('textbox')
  await expect(text).toBeFocused()
  await text.fill('abc')
  for (let i = 0; i < 3; i++) await button(page, 'Toast inside').click()
  // Screen readers still get them, though the rest of the page is hidden from them.
  const retry = region(page).getByRole('button', { name: 'Retry' })
  await expect(retry).toHaveCount(3)

  await text.focus()
  await retry.first().click()
  await expect(counts(page)).toHaveText('1 0')
  await expect(retry).toHaveCount(2)
  await expect(text).toBeFocused()

  await page.keyboard.press('Alt+t')
  await expect(region(page)).toBeFocused()
  await page.keyboard.press(test.info().project.name.includes('webkit') ? 'Alt+Tab' : 'Tab')
  await expect(retry.first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(text).toBeFocused()
  await expect(dialog).toBeVisible()

  // Back to the dialog with the mouse.
  await page.keyboard.press('Alt+t')
  await expect(region(page)).toBeFocused()
  await text.click()
  await expect(text).toBeFocused()
  await page.keyboard.type('d')
  await expect(text).toHaveValue(/d/)

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button(page, 'Toast dialog')).toBeFocused()
  await expect(retry).toHaveCount(2)
})

test('a press on a toast does not close an open menu or list', async ({ page }) => {
  await button(page, 'Toast problem').click()
  const toast = region(page).getByRole('alert')
  await expect(toast).toBeVisible()
  await button(page, 'View').click()
  await expect(page.getByRole('menu')).toBeVisible()
  await toast.getByText('No connection').click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('combobox', { name: 'Year' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await toast.getByText('Not stored').click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await toast.getByRole('button', { name: 'Close' }).click()
  await expect(toast).toHaveCount(0)
  await expect(page.getByRole('listbox')).toBeVisible()
})

test('an alert says its text, a note does not', async ({ page }) => {
  const section = page.getByRole('region', { name: 'Messages' })
  await expect(section.getByRole('note')).toContainText('This text is always here.')
  await expect(section.getByRole('heading', { name: 'Good to know' })).toBeVisible()
  await button(page, 'Toggle alert').click()
  const alert = section.getByRole('alert')
  await expect(alert).toHaveText(/No place left.*Remove something\./)
  await expect(alert).toHaveAttribute('data-type', 'error')
  await alert.getByRole('button', { name: 'Hide it' }).click()
  await expect(alert).toHaveCount(0)
})
