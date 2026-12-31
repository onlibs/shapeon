import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Tables', exact: true })
const table = (page: Page, name: string) => section(page).getByRole('table', { name, exact: true })
/** The first cell of each row of the body. */
const firstCells = (page: Page, name: string) =>
  table(page, name).locator('tbody tr td:first-child')
/** What `aria-busy` was before each change of it, written down in the page as it changes. */
type BusyWatch = { busyWas: (string | null)[]; busyWatch: MutationObserver }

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

test('a table wider than its place scrolls across in a named box, which the keyboard reaches', async ({
  page,
}) => {
  const box = section(page).getByRole('region', { name: 'Orders', exact: true })
  const root = table(page, 'Orders').locator('xpath=ancestor::*[@data-shapeon="data-table-root"]')
  await expect(box).toHaveCount(0)
  // Narrower than the table: the box scrolls, and takes the focus.
  await root.evaluate((element: HTMLElement) => {
    element.style.inlineSize = '8rem'
  })
  await expect(box).toHaveAttribute('tabindex', '0')
  await box.focus()
  await expect(box).toBeFocused()
  await box.evaluate((element) => {
    element.scrollLeft = 1000
  })
  expect(await box.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  // Wide again: the box keeps the focus while it has it, and is a plain box once it is gone.
  await root.evaluate((element: HTMLElement) => {
    element.style.inlineSize = ''
  })
  await expect(box).toBeFocused()
  await box.blur()
  await expect(box).toHaveCount(0)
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
  // The answer comes 150 ms after the ask, and a busy computer can look later than that: the
  // table's busy state is written down as it changes and read once the answer is in.
  await server.evaluate((element) => {
    const watched = window as unknown as BusyWatch
    watched.busyWas = []
    watched.busyWatch = new MutationObserver((changes) => {
      for (const change of changes) watched.busyWas.push(change.oldValue)
    })
    watched.busyWatch.observe(element, { attributeFilter: ['aria-busy'], attributeOldValue: true })
  })
  await total.getByRole('button').click()
  await expect(firstCells(page, 'Server orders').first()).toHaveText('Nigora Aliyeva')
  await expect(server).not.toHaveAttribute('aria-busy')
  const busyWas = await page.evaluate(() => {
    const watched = window as unknown as BusyWatch
    for (const change of watched.busyWatch.takeRecords()) watched.busyWas.push(change.oldValue)
    watched.busyWatch.disconnect()
    return watched.busyWas
  })
  // Not busy, then busy while it asked, then not busy again.
  expect(busyWas).toEqual([null, 'true'])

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
  // The inner locator is looked for inside the root, so it starts from the page.
  const root = section(page).locator('[data-shapeon~="data-table-root"]', {
    has: page.getByRole('table', { name: 'Server orders', exact: true }),
  })
  await expect(root.getByRole('status')).toHaveText('4 rows')
  await expect(asked).toHaveText('Answers from the server: 4')
})

test('a virtual data table: a hundred thousand rows, a few drawn, the focus kept, quick to order', async ({
  page,
}) => {
  const many = table(page, 'Many orders')
  const box = section(page).getByRole('region', { name: 'Many orders' })
  const drawn = many.locator('tbody tr[aria-rowindex]')
  await expect(many).toHaveAttribute('aria-rowcount', '100001')
  await expect(drawn.first()).toHaveAttribute('aria-rowindex', '2')
  expect(await drawn.count()).toBeLessThan(60)

  // Far down: the rows there are drawn, and still only a few.
  await box.evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2
  })
  await expect(drawn.first()).not.toHaveAttribute('aria-rowindex', '2')
  expect(await drawn.count()).toBeLessThan(60)

  // The box of a row has the focus; scrolled away, the row stays and so does the focus. The row
  // is read once it has the focus: until the height of a row is measured, the rows drawn move.
  await drawn.first().getByRole('checkbox').focus()
  const middle = Number(
    await page.evaluate(() => document.activeElement?.closest('tr')?.getAttribute('aria-rowindex')),
  )
  expect(middle).toBeGreaterThan(40_000)
  const firstBox = many.locator(`tbody tr[aria-rowindex="${middle}"]`).getByRole('checkbox')
  await box.evaluate((element) => {
    element.scrollTop = 0
  })
  await expect(many.locator(`tbody tr[aria-rowindex="${middle}"]`)).toHaveCount(1)
  await expect(firstBox).toBeFocused()

  // Ordering a hundred thousand rows: up, then down, by two clicks.
  const sort = many.getByRole('columnheader', { name: 'Total' }).getByRole('button')
  const started = Date.now()
  await sort.click()
  await sort.click()
  await expect(many.locator('tbody tr[aria-rowindex] td:nth-child(2)').first()).toHaveText(
    'Jasur Tursunov 28',
  )
  expect(Date.now() - started).toBeLessThan(3000)

  // A search: the count of rows shrinks, the drawn ones stay few.
  await section(page).getByRole('searchbox', { name: 'Search many orders' }).fill('nukus')
  await expect(many).not.toHaveAttribute('aria-rowcount', '100001')
  expect(await drawn.count()).toBeLessThan(60)
})
