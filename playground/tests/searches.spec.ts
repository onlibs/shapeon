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

test('more typing that keeps the matches keeps one highlighted, after a hover or the arrows', async ({
  page,
}) => {
  const town = box(page, 'Town')
  const toshkent = page.getByRole('option', { name: 'Toshkent' })
  await town.click()
  await page.keyboard.type('tosh')
  await expect(options(page)).toHaveText(['Toshkent'])
  // The pointer leaves the list and comes back to the match.
  await toshkent.hover()
  await page.mouse.move(0, 0)
  await expect(toshkent).not.toHaveAttribute('data-highlighted')
  await toshkent.hover()
  await expect(toshkent).toHaveAttribute('data-highlighted', '')
  // The same matches: the engine forgot the hovered item and highlighted none, so Enter picked
  // nothing and emptied the input.
  await page.keyboard.type('k')
  await settle(page)
  await expect(toshkent).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Toshkent')
  await expect(state(page)).toContainText('"search":""')
  // The same after the arrows.
  await typeOver(page, 'Town', 'tosh')
  await expect(options(page)).toHaveText(['Toshkent'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.type('k')
  await settle(page)
  await expect(toshkent).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Toshkent')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  // An emptied input searches for nothing: none is highlighted, and Enter picks nothing.
  await town.click()
  await expect(options(page)).toHaveCount(5)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Backspace')
  await settle(page)
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('')
  await expect(state(page)).toContainText('"town":null')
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

test('several values: tags before the input, picks keep the list open, and every way out works', async ({
  page,
}) => {
  const towns = section(page).getByRole('combobox', { name: 'Stops', exact: true })
  const root = page.locator('[data-shapeon~="combobox-root"]', {
    has: page.getByRole('combobox', { name: 'Stops', exact: true }),
  })
  const tags = root.locator('[data-shapeon~="tag-label"]')
  const sentValues = () =>
    root
      .locator('input[type="hidden"][name="towns"]')
      .evaluateAll((all) => all.map((input) => (input as HTMLInputElement).value))
  await expect(tags).toHaveText(['Toshkent'])

  // Typing and Enter add one; the input empties and the list stays open. Focus, not a click:
  // a list placed under a resting pointer gets a pointer move, which takes the highlight.
  await towns.focus()
  await page.keyboard.type('sam')
  // Enter once the match is highlighted, a frame after typing.
  await expect(options(page).filter({ hasText: 'Samarqand' })).toHaveAttribute(
    'data-highlighted',
    '',
  )
  await page.keyboard.press('Enter')
  await expect(tags).toHaveText(['Toshkent', 'Samarqand'])
  await expect(towns).toHaveValue('')
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(options(page).filter({ hasText: 'Samarqand' })).toHaveAttribute(
    'data-state',
    'checked',
  )
  // A click on a picked item takes it out, on another adds it.
  await options(page).filter({ hasText: 'Toshkent' }).click()
  await options(page).filter({ hasText: 'Buxoro' }).click()
  await expect(tags).toHaveText(['Samarqand', 'Buxoro'])
  await expect(page.getByTestId('stops-state')).toHaveText('[2,3]')
  expect(await sentValues()).toEqual(['2', '3'])

  // Backspace in the empty input takes out the last one.
  await page.keyboard.press('Backspace')
  await expect(tags).toHaveText(['Samarqand'])
  await page.keyboard.type('bux')
  // Enter once the match is highlighted, a frame after typing.
  await expect(options(page).filter({ hasText: 'Buxoro' })).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(tags).toHaveText(['Samarqand', 'Buxoro'])

  // A tag's button takes it out, and the focus goes to the next tag's button.
  await root.getByRole('button', { name: 'Remove Samarqand' }).click()
  await expect(root.getByRole('button', { name: 'Remove Buxoro' })).toBeFocused()
  // The last tag: the focus goes to the input.
  await page.keyboard.press('Enter')
  await expect(tags).toHaveCount(0)
  await expect(towns).toBeFocused()
  await expect(page.getByTestId('stops-state')).toHaveText('[]')
  expect(await sentValues()).toEqual([])

  // A form reset brings back the first value.
  await section(page).getByRole('button', { name: 'Start the stops again' }).click()
  await expect(tags).toHaveText(['Toshkent'])
})

test('several values from a server: a picked item stays a tag when the results leave it out', async ({
  page,
}) => {
  const remote = box(page, 'Found stops')
  const root = page.locator('[data-shapeon~="combobox-root"]', {
    has: page.getByRole('combobox', { name: 'Found stops' }),
  })
  await remote.click()
  await page.keyboard.type('tosh')
  await expect(options(page)).toHaveText(['Toshkent'])
  await page.keyboard.press('Enter')
  await page.keyboard.type('sam')
  await expect(options(page)).toHaveText(['Samarqand'])
  await page.keyboard.press('Enter')
  await expect(root.locator('[data-shapeon~="tag-label"]')).toHaveText(['Toshkent', 'Samarqand'])
})

test('several values, read only: the tags stay, with no buttons, and Backspace takes none', async ({
  page,
  browserName,
}) => {
  const fixed = box(page, 'Fixed stops')
  const root = page.locator('[data-shapeon~="combobox-root"]', {
    has: page.getByRole('combobox', { name: 'Fixed stops' }),
  })
  const tags = root.locator('[data-shapeon~="tag"]')
  await expect(tags).toHaveText(['Toshkent', 'Samarqand'])
  await expect(root.getByRole('button', { name: /^Remove/ })).toHaveCount(0)
  // WebKit goes back a page on Backspace in a read-only input: no way to tell from there.
  if (browserName === 'webkit') return
  await fixed.focus()
  await page.keyboard.press('Backspace')
  await expect(tags).toHaveText(['Toshkent', 'Samarqand'])
})

test('one value: the control holds only the input and the button, as before `multiple`', async ({
  page,
}) => {
  const control = page
    .locator('[data-shapeon~="combobox-root"]', {
      has: page.getByRole('combobox', { name: 'Region' }),
    })
    .locator('[data-shapeon~="combobox-control"]')
  // Not even a comment where the tags would go.
  const kinds = await control.evaluate((element) =>
    Array.from(element.childNodes)
      .filter((node) => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim())
      .map((node) => (node as Element).getAttribute?.('data-shapeon') ?? `#${node.nodeType}`),
  )
  expect(kinds).toEqual(['combobox-input', 'combobox-trigger'])
})

test('a clearable combobox empties its value and its text with its button; none where the value cannot change', async ({
  page,
}) => {
  const depot = section(page).getByRole('combobox', { name: 'Depot', exact: true })
  const root = page.locator('[data-shapeon~="combobox-root"]', {
    has: page.getByRole('combobox', { name: 'Depot', exact: true }),
  })
  const clear = root.getByRole('button', { name: 'Clear' })
  const sentValue = root.locator('input[name="depot"]')
  // The button sits between the input and the one that opens the list, and is not a tab stop.
  const kinds = await root.locator('[data-shapeon~="combobox-control"]').evaluate((element) =>
    Array.from(element.childNodes)
      .filter((node) => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim())
      .map((node) => (node as Element).getAttribute?.('data-shapeon') ?? `#${node.nodeType}`),
  )
  expect(kinds).toEqual(['combobox-input', 'combobox-clear-trigger', 'combobox-trigger'])
  await expect(clear).toHaveAttribute('tabindex', '-1')

  await expect(depot).toHaveValue('Samarqand')
  await expect(sentValue).toHaveValue('2')
  await clear.click()
  await expect(depot).toHaveValue('')
  await expect(sentValue).toHaveCount(0)
  await expect(clear).toBeHidden()
  // The button is gone: the focus is in the input, not on the page.
  await expect(depot).toBeFocused()

  // A pick brings it back. Then a search, with the list open: the click empties the value and
  // the text, and closes the list.
  await page.keyboard.type('tosh')
  // The engine highlights the first match a frame after the list opens.
  await expect(page.getByRole('option', { name: 'Toshkent' })).toHaveAttribute(
    'data-highlighted',
    '',
  )
  await page.keyboard.press('Enter')
  await expect(depot).toHaveValue('Toshkent')
  await expect(clear).toBeVisible()
  await depot.click()
  await settle(page)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('sam')
  await expect(options(page).first()).toBeVisible()
  await clear.click()
  await expect(depot).toHaveValue('')
  await expect(sentValue).toHaveCount(0)
  await expect(options(page)).toHaveCount(0)
  await expect(depot).toBeFocused()

  for (const name of ['Fixed depot', 'Closed depot']) {
    const locked = page.locator('[data-shapeon~="combobox-root"]', {
      has: page.getByRole('combobox', { name }),
    })
    await expect(page.getByRole('combobox', { name })).toHaveValue('Samarqand')
    await expect(locked.locator('[data-shapeon~="combobox-clear-trigger"]')).toHaveCount(1)
    await expect(locked.locator('[data-shapeon~="combobox-clear-trigger"]')).toBeHidden()
  }
})

/**
 * Animation frames of the page wait until `flush`: what a slow device does when keys come before
 * the next frame. Cancelling one still works.
 */
async function holdFrames(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>
    const queue = new Map<number, FrameRequestCallback>()
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    let next = 0
    window.requestAnimationFrame = (callback) => {
      next -= 1
      queue.set(next, callback)
      return next
    }
    window.cancelAnimationFrame = (id) => (id < 0 ? queue.delete(id) : cancel(id)) as undefined
    // Frames asked for by a flushed one run too, and the page gets its own frames back whatever
    // happens.
    w.flushFrames = () => {
      try {
        while (queue.size > 0) {
          const callbacks = [...queue.values()]
          queue.clear()
          for (const callback of callbacks) callback(performance.now())
        }
      } finally {
        window.requestAnimationFrame = request
        window.cancelAnimationFrame = cancel
      }
    }
  })
}
const flushFrames = (page: Page) =>
  page.evaluate(() => (window as unknown as { flushFrames: () => void }).flushFrames())

test('keys before the frame that opens the list win over its highlight of the value', async ({
  page,
}) => {
  const town = box(page, 'Town')
  await town.click()
  await page.getByRole('option', { name: 'Samarqand' }).click()
  await expect(town).toHaveValue('Samarqand')
  // The arrow goes to the first town; the frame of the opening must not take it to the value.
  await holdFrames(page)
  await town.click()
  await page.keyboard.press('ArrowDown')
  await flushFrames(page)
  await settle(page)
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveText(['Toshkent'])
  await page.keyboard.press('Escape')
  // End too: the last town stays highlighted.
  await holdFrames(page)
  await town.click()
  await page.keyboard.press('End')
  await flushFrames(page)
  await settle(page)
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveText(['Nukus'])
  await page.keyboard.press('Escape')
  // An input emptied before that frame stays without a highlight.
  await holdFrames(page)
  await town.click()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Backspace')
  // Frames are held: wait for what needs none.
  await expect(town).toHaveValue('')
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveCount(0)
  await flushFrames(page)
  await settle(page)
  await expect(page.locator('[role="option"][data-highlighted]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('heading', { level: 1 }).click()
  // Text selected before the frame that focuses the input stays selected: Backspace takes all of it.
  await town.click()
  await page.getByRole('option', { name: 'Samarqand' }).click()
  await expect(town).toHaveValue('Samarqand')
  await page.getByRole('heading', { level: 1 }).click()
  await holdFrames(page)
  await town.click()
  await page.keyboard.press('ControlOrMeta+a')
  await flushFrames(page)
  await page.keyboard.press('Backspace')
  await expect(town).toHaveValue('')
})
