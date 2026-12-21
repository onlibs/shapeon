import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Picks' })
const sent = (page: Page) => page.getByTestId('picks')
const state = (page: Page) => page.getByTestId('picks-state')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const trigger = (page: Page, name: string) => section(page).getByRole('combobox', { name })
const option = (page: Page, name: string) => page.getByRole('option', { name, exact: true })

test('picks stay open, the form gets every value in the order of the items', async ({ page }) => {
  await expect(trigger(page, 'Work days')).toHaveText('Mon, Thu')
  // Nothing in Visited: required stops the form, and the browser points at the trigger.
  await send(page)
  await expect(trigger(page, 'Visited')).toBeFocused()
  await expect(sent(page)).toHaveText('')

  await trigger(page, 'Visited').click()
  await option(page, 'Nukus').click()
  // The list stays open for the next pick.
  await expect(page.getByRole('listbox')).toBeVisible()
  await option(page, 'Samarqand').click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(trigger(page, 'Visited')).toHaveText('Samarqand, Nukus')
  await expect(state(page)).toContainText('"towns":[2,5]')

  await send(page)
  await expect(sent(page)).toHaveText(
    '[["towns","2"],["towns","5"],["days","1"],["days","4"],["kept","1"]]',
  )
  // A reset goes back to the first values.
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(trigger(page, 'Visited')).toHaveText('Choose')
  await expect(trigger(page, 'Work days')).toHaveText('Mon, Thu')
  // The form agrees with the screen right after a reset, also for those not touched.
  await send(page)
  await expect(trigger(page, 'Visited')).toBeFocused()
  await trigger(page, 'Visited').click()
  await option(page, 'Buxoro').click()
  await page.keyboard.press('Escape')
  await send(page)
  await expect(sent(page)).toHaveText('[["towns","3"],["days","1"],["days","4"],["kept","1"]]')
  // Reset again with nothing changed in Work days and Kept since: both still go.
  await section(page).getByRole('button', { name: 'Reset' }).click()
  const data = await section(page)
    .locator('form')
    .evaluate((form: HTMLFormElement) => JSON.stringify([...new FormData(form)]))
  expect(data).toBe('[["days","1"],["days","4"],["kept","1"]]')
})

test('the keyboard ticks and unticks; a refused change is undone', async ({ page }) => {
  const days = trigger(page, 'Work days')
  await days.focus()
  await page.keyboard.press('Enter')
  // The list takes the focus once it is open; keys before that go to the trigger.
  await expect(page.getByRole('listbox')).toBeFocused()
  await expect(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true')
  // Down to Tue, tick it; Mon is unticked with Space.
  await page.keyboard.press('Home')
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(option(page, 'Tue')).toHaveAttribute('aria-selected', 'true')
  await expect(option(page, 'Mon')).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press('Escape')
  await expect(days).toBeFocused()
  await expect(days).toHaveText('Tue, Thu')

  // The app keeps Toshkent in: unticking it changes nothing.
  await trigger(page, 'Kept').click()
  await option(page, 'Toshkent').click()
  await expect(option(page, 'Toshkent')).toHaveAttribute('aria-selected', 'true')
  await option(page, 'Buxoro').click()
  await page.keyboard.press('Escape')
  await expect(trigger(page, 'Kept')).toHaveText('Toshkent, Buxoro')
  await expect(state(page)).toContainText('"kept":[1,3]')
})

test("a click on the field's label moves focus to the trigger, and no native list opens", async ({
  page,
  browserName,
}) => {
  await section(page).getByText('Visited', { exact: true }).click()
  await expect(trigger(page, 'Visited')).toBeFocused()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  const open = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    try {
      return [...document.querySelectorAll('select')].some((select) => select.matches(':open'))
    } catch {
      return null
    }
  })
  if (browserName === 'chromium') expect(open).toBe(false)
  else expect(open).not.toBe(true)
})

test('a virtual list draws only what is in view, and the keyboard ticks its last item', async ({
  page,
}) => {
  const trigger = page.getByRole('combobox', { name: 'Many picks' })
  await trigger.click()
  await expect(page.getByRole('option', { name: 'Item 1', exact: true })).toHaveAttribute(
    'aria-setsize',
    '5000',
  )
  await expect.poll(() => page.getByRole('option').count()).toBeLessThan(60)
  await page.keyboard.press('End')
  const last = page.getByRole('option', { name: 'Item 5000', exact: true })
  await expect(last).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(last).toHaveAttribute('aria-selected', 'true')
})
