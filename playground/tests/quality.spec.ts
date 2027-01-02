import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

/** The rules axe breaks on the whole playground, as it is now. */
const scanOf = (page: Page) => async () =>
  // `region`: a popup at the end of <body> is outside of the landmarks by design.
  (await new AxeBuilder({ page }).disableRules('region').analyze()).violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`,
  )

// Each scan reads the whole playground, which grows with every component: about 10 s a scan on
// WebKit in CI, and up to 18 s on the slower machines CI sometimes gets, which run every test
// about 1.7 times slower. Twelve scans in one test ran past 180 s there (January 2027): six in
// each of two tests leave room for such a machine.
test('axe finds nothing, closed and with lists open', async ({ page, browserName }) => {
  // Playwright's Firefox crashes on a role query after a scan, on static HTML too.
  test.skip(browserName === 'firefox', 'The rules do not depend on the browser.')
  test.setTimeout(180_000)
  const scan = scanOf(page)
  expect(await scan()).toEqual([])
  await page.getByRole('combobox', { name: 'Controlled city' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  expect(await scan()).toEqual([])
  await page.keyboard.press('Escape')
  // A combobox with every item, then with none.
  await page.getByRole('combobox', { name: 'Region' }).click()
  await expect(page.getByRole('option', { name: 'Andijon' })).toBeVisible()
  expect(await scan()).toEqual([])
  await page.getByRole('combobox', { name: 'Region' }).fill('zzz')
  await expect(page.getByText('Nothing found')).toBeVisible()
  expect(await scan()).toEqual([])
  await page.keyboard.press('Escape')
  // A cascade select with three levels open, then with the matches of a search.
  await page.getByRole('combobox', { name: 'Address', exact: true }).press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('listbox', { name: 'Chilonzor' })).toBeVisible()
  expect(await scan()).toEqual([])
  // 1-mavze and 4-mavze: 2-mavze is disabled, and a search leaves it out.
  await page.getByRole('combobox', { name: 'Search' }).fill('mavze')
  await expect(page.getByRole('listbox', { name: 'Search' }).getByRole('option')).toHaveCount(2)
  expect(await scan()).toEqual([])
})

test('axe finds nothing with dialogs, menus, tips and messages open', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'The rules do not depend on the browser.')
  test.setTimeout(180_000)
  const scan = scanOf(page)
  await page.getByRole('button', { name: 'Simple' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.waitForTimeout(250)
  expect(await scan()).toEqual([])
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'View' }).click()
  await page.getByRole('menuitem', { name: 'Share' }).click()
  await expect(page.getByRole('menuitem', { name: 'Email' })).toBeInViewport()
  expect(await scan()).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.getByRole('button', { name: 'Keep' }).hover()
  await expect(page.getByRole('tooltip')).toBeInViewport()
  await page.waitForTimeout(250)
  expect(await scan()).toEqual([])
  await page.getByRole('button', { name: 'Erase' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  // The question hides it from the roles, not from the scan: half faded, it has no contrast.
  await expect(page.locator('[role=tooltip]')).toHaveCount(0)
  await page.waitForTimeout(250)
  expect(await scan()).toEqual([])
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Toast problem' }).click()
  await page.getByRole('button', { name: 'Toggle alert' }).click()
  await page.waitForTimeout(250)
  expect(await scan()).toEqual([])
  // Without an open tab, and pages that cannot be pressed.
  await page.getByRole('tab', { name: 'Fourth' }).first().click()
  await page.getByRole('button', { name: 'No step' }).click()
  await page.getByRole('button', { name: 'Toggle pages' }).click()
  expect(await scan()).toEqual([])
})

test('memory does not grow', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium counts nodes and listeners.')
  // About a minute on a quiet computer, 30 rounds over many components: room for a busy one too.
  test.setTimeout(240_000)
  const devtools = await page.context().newCDPSession(page)
  const count = async () => {
    let last = Number.POSITIVE_INFINITY
    // One collection is not enough: repeat until nothing more goes away.
    for (;;) {
      await devtools.send('HeapProfiler.collectGarbage')
      await page.waitForTimeout(200)
      const { nodes, jsEventListeners } = await devtools.send('Memory.getDOMCounters')
      if (nodes + jsEventListeners >= last) return { nodes, listeners: jsEventListeners }
      last = nodes + jsEventListeners
    }
  }
  const round = async (times: number) => {
    for (let i = 0; i < times; i++) {
      await page.getByRole('button', { name: 'Simple' }).click()
      await page.getByRole('button', { name: 'Done' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.getByRole('combobox', { name: 'Year' }).click()
      await expect(page.getByRole('listbox')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('listbox')).toHaveCount(0)
      // Typed past the browser's editing: its undo list keeps a node for every change.
      const region = page.getByRole('combobox', { name: 'Region' })
      await region.focus()
      await region.evaluate((el: HTMLInputElement) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, 'nam')
        el.dispatchEvent(new Event('input', { bubbles: true }))
      })
      await expect(page.getByRole('option', { name: 'Namangan' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('listbox')).toHaveCount(0)
      await page.getByRole('button', { name: 'View' }).click()
      await page.getByRole('menuitem', { name: 'Share' }).click()
      await page.getByRole('menuitem', { name: 'Email' }).click()
      await expect(page.getByRole('menu')).toHaveCount(0)
      await page.getByRole('button', { name: 'Info' }).focus()
      await page.keyboard.press('Shift')
      await page.getByRole('button', { name: 'No hint' }).focus()
      await page.getByRole('button', { name: 'Toast problem' }).click()
      await page.getByRole('button', { name: 'Retry' }).click()
      await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0)
      const steps = page.getByRole('tablist', { name: 'Steps' })
      await steps.getByRole('tab', { name: 'Second' }).click()
      await steps.getByRole('tab', { name: 'First' }).click()
      const pages = page.getByRole('navigation', { name: 'Pagination' })
      await pages.getByRole('button', { name: 'Next page' }).click()
      await pages.getByRole('button', { name: 'Previous page' }).click()
      await page.getByRole('button', { name: 'Right photo' }).click()
      await expect(page.getByRole('img', { name: 'Ali' })).toHaveAttribute('data-state', 'loaded')
      await page.getByRole('button', { name: 'No photo' }).click()
      // Removed while its list is open.
      const mount = page.getByRole('button', { name: 'Mount' })
      await mount.click()
      await expect(page.getByRole('listbox')).toBeVisible()
      await mount.evaluate((el: HTMLElement) => el.click())
      await expect(page.getByTestId('mounted')).toHaveCount(0)
      await expect(page.getByRole('listbox')).toHaveCount(0)
    }
  }
  // In development Vue keeps component events for DevTools during the first 3 seconds.
  await page.waitForTimeout(3500)
  await round(5)
  const before = await count()
  await round(25)
  const after = await count()
  console.log(test.info().project.name, before, after)
  // A leak of one node or listener per round would show as 25.
  expect(after.nodes - before.nodes).toBeLessThan(25)
  expect(after.listeners - before.listeners).toBeLessThan(25)
})

type Held = { deref(): Element | undefined }
// The browser has `WeakRef`; the ES2019 types of the repository do not.
type Watched = { WeakRef: new (target: Element) => Held; closedPopup?: Held }

test('a closed popup is not kept in memory', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be asked to collect garbage.')
  // The test above counts growth: a popup that keeps only its last closed content does not grow.
  const devtools = await page.context().newCDPSession(page)
  // In development Vue keeps component events for DevTools until its 3 s wait for them ends,
  // which empties this list (React has none).
  await page.waitForFunction(
    () =>
      (window as { __VUE_DEVTOOLS_HOOK_REPLAY__?: unknown }).__VUE_DEVTOOLS_HOOK_REPLAY__ == null,
  )
  await page.getByRole('combobox', { name: 'Year' }).click()
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  await list.evaluate((element) => {
    const watched = window as unknown as Watched
    watched.closedPopup = new watched.WeakRef(element)
  })
  await page.keyboard.press('Escape')
  await expect(list).toHaveCount(0)
  // A collection right after the close sometimes still finds it held, and the next one frees it.
  // Something that keeps it stays: no collection frees it.
  await expect
    .poll(async () => {
      await devtools.send('HeapProfiler.collectGarbage')
      return page.evaluate(() => (window as unknown as Watched).closedPopup?.deref() === undefined)
    })
    .toBe(true)
})
