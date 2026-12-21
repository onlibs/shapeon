import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { scrollToEnd, watchFor } from './timing'

const section = (page: Page) => page.getByRole('region', { name: 'Search' })
const sent = (page: Page) => page.getByTestId('search')
const state = (page: Page) => page.getByTestId('search-state')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()
const box = (page: Page, name: string) => section(page).getByRole('combobox', { name })
const options = (page: Page) => page.getByRole('option')

/** Two frames: the engine puts the caret at the end a frame after a choice or a click. */
const settle = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )

/** Types over the whole text of the input, as a user who selects it first. */
async function typeOver(page: Page, name: string, text: string) {
  await box(page, name).click()
  await settle(page)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(text)
}

test('typing finds items, Enter picks the first, and the form gets the value', async ({ page }) => {
  const town = box(page, 'Town')
  await expect(town).toHaveAccessibleDescription('Type a part of the name.')
  await expect(town).toHaveAttribute('placeholder', 'Search')
  // Required and empty: the browser stops the form.
  await send(page)
  await expect(sent(page)).toHaveText('')
  await town.click()
  await expect(options(page)).toHaveCount(5)
  await page.keyboard.type('SAM')
  await expect(options(page)).toHaveText(['Samarqand'])
  await expect(state(page)).toContainText('"search":"SAM"')
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Samarqand')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(state(page)).toHaveText('{"town":2,"search":"","picky":1}')
  await send(page)
  await expect(sent(page)).toHaveText('[["town","2"],["region","fg"],["picky","1"]]')
  // The list opens with every item again.
  await town.click()
  await expect(options(page)).toHaveCount(5)
  await expect(page.getByRole('option', { name: 'Samarqand' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.keyboard.press('Escape')
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(town).toHaveValue('')
  await expect(state(page)).toContainText('"town":null')
  await expect(box(page, 'Region')).toHaveValue('Fargʻona')
})

test('the search ignores case and the kind of apostrophe; no match says so', async ({ page }) => {
  const region = box(page, 'Region')
  await typeOver(page, 'Region', "farg'")
  await expect(options(page)).toHaveText(['Fargʻona'])
  await typeOver(page, 'Region', 'QORAQALPOGʻ')
  await expect(options(page)).toHaveText(["Qoraqalpog'iston"])
  await typeOver(page, 'Region', 'zzz')
  await expect(options(page)).toHaveCount(0)
  await expect(page.getByText('Nothing found')).toBeVisible()
  // Escape gives up the search: the input shows the value again.
  await page.keyboard.press('Escape')
  await expect(region).toHaveValue('Fargʻona')
  await send(page)
  await expect(sent(page)).toHaveText('')
  // Nothing found, and focus leaves: the value stays too.
  await typeOver(page, 'Region', 'zzz')
  await page.keyboard.press('Tab')
  await expect(region).toHaveValue('Fargʻona')
})

test('emptying the input clears the value; a refused change keeps the old one', async ({
  page,
}) => {
  const town = box(page, 'Town')
  await town.click()
  await page.getByRole('option', { name: 'Toshkent' }).click()
  await expect(town).toHaveValue('Toshkent')
  await expect(town).toBeFocused()
  await expect(state(page)).toContainText('"town":1')
  await settle(page)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Backspace')
  await expect(state(page)).toContainText('"town":null')
  await page.keyboard.press('Tab')
  await expect(town).toHaveValue('')
  // The app takes no Samarqand: by a click or by Enter.
  const picky = box(page, 'Picky')
  await picky.click()
  await page.getByRole('option', { name: 'Samarqand' }).click()
  await expect(picky).toHaveValue('Toshkent')
  await typeOver(page, 'Picky', 'sam')
  await page.keyboard.press('Enter')
  await expect(picky).toHaveValue('Toshkent')
  await expect(state(page)).toContainText('"picky":1')
  await typeOver(page, 'Picky', 'bux')
  await page.keyboard.press('Enter')
  await expect(picky).toHaveValue('Buxoro')
  await expect(state(page)).toContainText('"picky":3')
})

test('results from a server: the app finds the items, and the label stays after them', async ({
  page,
}) => {
  const remote = box(page, 'Remote')
  await remote.click()
  await page.keyboard.type('bu')
  await expect(options(page)).toHaveText(['Buxoro (Zarafshon)'])
  // The results come late: the engine marks the first one a moment after they are drawn.
  await expect(options(page).first()).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await expect(remote).toHaveValue('Buxoro')
  // The search is over: the app loads every item again.
  await remote.click()
  await expect(options(page)).toHaveCount(5)
  await page.keyboard.press('Escape')
  await typeOver(page, 'Town', 'nuk')
  await page.keyboard.press('Enter')
  await send(page)
  await expect(sent(page)).toHaveText('[["town","5"],["region","fg"],["picky","1"],["remote","3"]]')
})

test('keyboard: the label and the arrows; the button opens the list and is not a tab stop', async ({
  page,
}) => {
  const town = box(page, 'Town')
  await section(page).getByText('Town', { exact: true }).click()
  await expect(town).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(options(page).first()).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Samarqand')
  const trigger = section(page).getByRole('button', { name: 'Show suggestions' }).first()
  await expect(trigger).toHaveAttribute('tabindex', '-1')
  await trigger.click()
  await expect(options(page)).toHaveCount(5)
  await expect(town).toBeFocused()
  await expect(page.getByRole('option', { name: 'Xiva' })).toHaveAttribute('aria-disabled', 'true')
  await trigger.click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
})

test('a long list loads more near its end, once per page, with its own spinner', async ({
  page,
}) => {
  const paged = box(page, 'Paged')
  const state = page.getByTestId('paged-state')
  await paged.click()
  const list = page.getByRole('listbox')
  // Twenty are more than the list shows: nothing more yet.
  await expect(options(page)).toHaveCount(20)
  await expect(state).toHaveText('{"count":20,"asked":0}')
  // Scrolled to its end: the next page, and the spinner while it comes.
  const seen = await watchFor(page, '[data-testid="spinner"]')
  await scrollToEnd(list)
  expect((await seen())[0]?.visible).toBe(true)
  await expect(options(page)).toHaveCount(40)
  await expect(page.getByTestId('spinner')).toBeHidden()
  await expect(state).toHaveText('{"count":40,"asked":1}')
  // With the keyboard: the last item highlighted asks too.
  await page.keyboard.press('Escape')
  await paged.press('ArrowUp')
  await expect(options(page)).toHaveCount(60)
  await expect(state).toHaveText('{"count":60,"asked":2}')
  // No more pages: the end of the list asks nothing.
  await scrollToEnd(list)
  await page.evaluate(() => new Promise((done) => setTimeout(done, 300)))
  await expect(state).toHaveText('{"count":60,"asked":2}')
})

test('a virtual list draws only what is in view, also as typing narrows it', async ({ page }) => {
  const input = box(page, 'Many')
  await input.click()
  await expect(page.getByRole('option', { name: 'Item 1', exact: true })).toHaveAttribute(
    'aria-setsize',
    '5000',
  )
  await expect.poll(() => options(page).count()).toBeLessThan(60)
  // Scrolled far down, then narrowed: the list moves up and draws what is there now.
  await page.getByRole('listbox').evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  // Item 49, 490 to 499 and 4900 to 4999.
  await input.fill('Item 49')
  await expect(page.getByRole('option', { name: 'Item 49', exact: true })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Item 49', exact: true })).toHaveAttribute(
    'aria-setsize',
    '111',
  )
  // Up from the first goes round to the last match, which is drawn and scrolled into view.
  await page.keyboard.press('ArrowUp')
  const last = page.getByRole('option', { name: 'Item 4999', exact: true })
  await expect(last).toBeInViewport()
  await expect(last).toHaveAttribute('aria-posinset', '111')
  await page.keyboard.press('Enter')
  await expect(input).toHaveValue('Item 4999')
})
