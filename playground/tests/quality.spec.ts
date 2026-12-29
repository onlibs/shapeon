import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

test('axe finds nothing, closed and open', async ({ page, browserName }) => {
  // Playwright's Firefox crashes on a role query after a scan, on static HTML too.
  test.skip(browserName === 'firefox', 'The rules do not depend on the browser.')
  // Several scans of the whole playground: WebKit in CI needs more than the usual 30 s.
  test.slow()
  const scan = async () =>
    // `region`: a popup at the end of <body> is outside of the landmarks by design.
    (await new AxeBuilder({ page }).disableRules('region').analyze()).violations.map(
      ({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`,
    )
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
  await page.keyboard.press('Escape')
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
