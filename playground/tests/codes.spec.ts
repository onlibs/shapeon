import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Codes' })
const sent = (page: Page) => page.getByTestId('codes')
const state = (page: Page) => page.getByTestId('codes-state')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const boxes = (page: Page, group: string) =>
  section(page).getByRole('group', { name: group }).getByRole('textbox')

test('a code in boxes goes with the form, and a reset brings the first one back', async ({
  page,
}) => {
  const code = boxes(page, 'Code')
  await expect(code).toHaveCount(4)
  await expect(code.first()).toHaveAccessibleName('1 of 4')
  await expect(code.first()).toHaveAccessibleDescription('From the SMS.')
  await expect(code.first()).toHaveAttribute('autocomplete', 'one-time-code')
  // Required and empty: the browser stops the form.
  await send(page)
  await expect(sent(page)).toHaveText('')
  // The label of the field goes to the box to type into.
  await section(page).getByText('Code', { exact: true }).click()
  await expect(code.first()).toBeFocused()
  await page.keyboard.type('12')
  await expect(code.nth(2)).toBeFocused()
  await send(page)
  await expect(sent(page)).toHaveText('')
  await page.keyboard.type('34')
  await expect(state(page)).toHaveText('{"code":"1234","complete":true,"plain":""}')
  await send(page)
  await expect(sent(page)).toHaveText('[["code","1234"],["key","ab1"],["plain",""]]')
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(code.first()).toHaveValue('')
  await expect(boxes(page, 'Key').first()).toHaveValue('a')
  await send(page)
  await expect(sent(page)).toHaveText('[["code","1234"],["key","ab1"],["plain",""]]')
})

test('a paste fills the boxes; a refused change is undone', async ({ page }) => {
  const code = boxes(page, 'Code')
  await code.first().focus()
  await code.first().evaluate((el) => {
    const data = new DataTransfer()
    data.setData('text/plain', '5678')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }))
  })
  await expect(code.nth(3)).toHaveValue('8')
  await expect(state(page)).toContainText('"code":"5678","complete":true')
  const plain = boxes(page, 'No zeros')
  await plain.first().focus()
  await page.keyboard.type('1')
  await expect(state(page)).toContainText('"plain":"1"')
  await page.keyboard.type('0')
  await expect(plain.nth(1)).toHaveValue('')
  await expect(state(page)).toContainText('"plain":"1"')
})

test('after a delete in the middle, a refused change brings the boxes back', async ({ page }) => {
  const plain = boxes(page, 'No zeros')
  await plain.first().focus()
  await page.keyboard.type('123')
  await expect(state(page)).toContainText('"plain":"123"')
  // Deleting in the middle moves the rest to the left.
  await plain.nth(1).click()
  await page.keyboard.press('Backspace')
  await expect(state(page)).toContainText('"plain":"13"')
  await expect(plain.nth(1)).toHaveValue('3')
  await plain.nth(1).click()
  await page.keyboard.type('0')
  await expect(plain.nth(1)).toHaveValue('3')
  await expect(plain.nth(2)).toHaveValue('')
  await expect(state(page)).toContainText('"plain":"13"')
})
