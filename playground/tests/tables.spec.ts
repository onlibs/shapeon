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
  const search = section(page).getByRole('searchbox', { name: 'Search' })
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
