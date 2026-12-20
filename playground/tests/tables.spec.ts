import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Tables' })
const table = (page: Page, name: string) => section(page).getByRole('table', { name, exact: true })
/** The first cell of each row of the body. */
const firstCells = (page: Page, name: string) =>
  table(page, name).locator('tbody tr td:first-child')

test('a data table: pages, a sort by click and by keyboard, a search', async ({ page }) => {
  const orders = table(page, 'Orders')
  await expect(firstCells(page, 'Orders')).toHaveCount(5)
  await expect(firstCells(page, 'Orders').first()).toHaveText('Ali Valiyev')
  const pages = section(page).getByRole('navigation', { name: 'Pages of Orders' })
  await pages.getByRole('button', { name: 'Page 2' }).click()
  await expect(firstCells(page, 'Orders').first()).toHaveText('Bekzod Qodirov')

  // A click orders up, and goes back to the first page.
  const total = orders.getByRole('columnheader', { name: 'Total' })
  await expect(total).toHaveAttribute('aria-sort', 'none')
  await total.getByRole('button').click()
  await expect(total).toHaveAttribute('aria-sort', 'ascending')
  await expect(firstCells(page, 'Orders').first()).toHaveText('Nigora Aliyeva')
  await expect(pages.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  // The keyboard: Enter on the focused header button orders down.
  await total.getByRole('button').press('Enter')
  await expect(total).toHaveAttribute('aria-sort', 'descending')
  await expect(firstCells(page, 'Orders').first()).toHaveText('Otabek Yusupov')

  // The search: every word, any Uzbek apostrophe; the status says how many.
  const search = section(page).getByRole('searchbox', { name: 'Search', exact: true })
  await search.fill('toshkent')
  await expect(firstCells(page, 'Orders')).toHaveCount(4)
  await expect(section(page).getByRole('status').first()).toHaveText('4 rows')
  await search.fill("o'rol")
  await expect(firstCells(page, 'Orders')).toHaveText(['Oʻrol Karimov'])
  await search.fill('nobody here')
  await expect(orders.locator('tbody td')).toHaveText('Nothing found')
  await expect(orders.locator('tbody td')).toHaveAttribute('colspan', '3')
})

test("a data table filtered by the app's own field", async ({ page }) => {
  await expect(firstCells(page, 'Filtered orders')).toHaveCount(12)
  await section(page).getByLabel('City filter').fill('Buxoro')
  await expect(firstCells(page, 'Filtered orders')).toHaveText(['Oʻrol Karimov', 'Sardor Ergashev'])
  await section(page).getByLabel('City filter').fill('')
  await expect(firstCells(page, 'Filtered orders')).toHaveCount(12)
})

test('a data table with boxes: rows, the page, other pages, and a form', async ({ page }) => {
  const picked = table(page, 'Picked orders')
  const form = section(page).getByRole('form', { name: 'Picked orders form' })
  const said = form.getByText(/^Picked:/)
  await expect(said).toHaveText('Picked: none')
  await picked.getByRole('checkbox', { name: 'Select Ali Valiyev' }).check()
  await expect(said).toHaveText('Picked: 1')
  await expect(picked.locator('tr[data-selected]')).toHaveCount(1)
  // The header box is partly checked; a click selects the rest of the page.
  const all = picked.getByRole('checkbox', { name: 'Select the rows of this page' })
  await expect(all).toHaveJSProperty('indeterminate', true)
  await all.check()
  await expect(said).toHaveText('Picked: 1, 2, 3, 4, 5')
  await expect(all).toHaveJSProperty('indeterminate', false)
  // The next page has none of them; the first keeps them.
  await form
    .getByRole('navigation', { name: 'Pages of Picked orders' })
    .getByRole('button', { name: 'Page 2' })
    .click()
  await expect(all).not.toBeChecked()
  await picked.getByRole('checkbox').nth(1).press('Space')
  await expect(said).toHaveText('Picked: 1, 2, 3, 4, 5, 6')
  const sent = await form.evaluate((element) =>
    new FormData(element as HTMLFormElement).getAll('orders'),
  )
  expect(sent).toEqual(['1', '2', '3', '4', '5', '6'])
})

test('a data table on a server: rows come, a sort and a page ask again, a search asks once', async ({
  page,
}) => {
  const server = table(page, 'Server orders')
  const asked = section(page).getByText(/^Answers from the server:/)
  await expect(server).not.toHaveAttribute('aria-busy')
  await expect(firstCells(page, 'Server orders')).toHaveCount(5)
  await expect(firstCells(page, 'Server orders').first()).toHaveText('Ali Valiyev')
  await expect(asked).toHaveText('Answers from the server: 1')

  const total = server.getByRole('columnheader', { name: 'Total' })
  await total.getByRole('button').click()
  await expect(server).toHaveAttribute('aria-busy', 'true')
  await expect(server).not.toHaveAttribute('aria-busy')
  await expect(firstCells(page, 'Server orders').first()).toHaveText('Nigora Aliyeva')

  const pages = section(page).getByRole('navigation', { name: 'Pages of Server orders' })
  await pages.getByRole('button', { name: 'Page 3' }).click()
  await expect(firstCells(page, 'Server orders')).toHaveText(['Dilnoza Rahimova', 'Otabek Yusupov'])
  await expect(asked).toHaveText('Answers from the server: 3')

  // Typed fast, the earlier texts are dropped: one answer, to the last.
  await section(page)
    .getByRole('searchbox', { name: 'Search the server' })
    .pressSequentially('tosh')
  await expect(server).not.toHaveAttribute('aria-busy')
  await expect(firstCells(page, 'Server orders')).toHaveCount(4)
  await expect(section(page).getByRole('status').last()).toHaveText('4 rows')
  await expect(asked).toHaveText('Answers from the server: 4')
})
