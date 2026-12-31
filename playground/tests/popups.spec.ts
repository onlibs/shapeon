import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const item = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true })
const log = (page: Page) => page.getByTestId('log')
const menus = (page: Page) => page.getByRole('menu')

/** Whether the popup stands above or below the element, with a small gap. */
async function isNextTo(element: Locator, popup: Locator) {
  const [a, b] = [await element.boundingBox(), await popup.boundingBox()]
  if (!a || !b) return false
  const gap = Math.max(a.y - b.y - b.height, b.y - a.y - a.height)
  return gap > 4 && gap < 12 && b.x < a.x + a.width && b.x + b.width > a.x
}

test('a menu from data, with the pointer', async ({ page }) => {
  const trigger = button(page, 'File')
  await trigger.click()
  await expect(page.getByRole('menu', { name: 'File' })).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(item(page, 'Archive')).toHaveAttribute('aria-disabled', 'true')
  await expect.poll(() => isNextTo(trigger, menus(page))).toBe(true)
  await item(page, 'Archive').click({ force: true })
  await expect(log(page)).toHaveText('')
  // The second click lands on a menu that is closing.
  await item(page, 'Rename').dblclick()
  await expect(menus(page)).toHaveCount(0)
  await expect(log(page)).toHaveText('rename')
  await expect(trigger).toBeFocused()
})

test('a menu with the keyboard', async ({ page }) => {
  await button(page, 'File').focus()
  await page.keyboard.press('Enter')
  await expect(item(page, 'New file')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Rename')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowDown')
  // The disabled item is skipped.
  await expect(item(page, 'Remove')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('Escape')
  await expect(menus(page)).toHaveCount(0)
  await expect(button(page, 'File')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'New file')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('r')
  await expect(item(page, 'Rename')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('Enter')
  await expect(log(page)).toHaveText('rename')
  await expect(menus(page)).toHaveCount(0)
})

test('checkboxes and radios in a menu keep it open', async ({ page }) => {
  const view = page.getByTestId('view')
  await button(page, 'View').click()
  const grid = page.getByRole('menuitemcheckbox', { name: 'Grid' })
  await expect(page.getByRole('group', { name: 'Show' })).toBeVisible()
  await expect(grid).toBeChecked()
  await expect(grid.locator('[data-shapeon="menu-item-indicator"]')).toBeVisible()
  await grid.click()
  await expect(grid).not.toBeChecked()
  await expect(grid.locator('[data-shapeon="menu-item-indicator"]')).toBeHidden()
  await page.getByRole('group', { name: 'Size' }).getByText('Large').click()
  await expect(page.getByRole('menuitemradio', { name: 'Large' })).toBeChecked()
  await expect(page.getByRole('menuitemradio', { name: 'Small' })).not.toBeChecked()
  await expect(view).toHaveText('{"grid":false,"size":2}')
  // Found by their text as well.
  await page.keyboard.press('g')
  await expect(grid).toHaveAttribute('data-highlighted')
  await page.keyboard.press('Enter')
  await expect(view).toHaveText('{"grid":true,"size":2}')
  await page.mouse.click(1, 1)
  await expect(menus(page)).toHaveCount(0)
})

test('a menu in a menu', async ({ page, isMobile }) => {
  await button(page, 'View').focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitemcheckbox', { name: 'Grid' })).toHaveAttribute(
    'data-highlighted',
  )
  await page.keyboard.press('s')
  await page.keyboard.press('h')
  await expect(item(page, 'Share')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('menu', { name: 'Share' })).toBeVisible()
  await expect(item(page, 'Email')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowLeft')
  await expect(menus(page)).toHaveCount(1)
  await page.keyboard.press('ArrowRight')
  await expect(item(page, 'Email')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(log(page)).toHaveText('chat')
  await expect(menus(page)).toHaveCount(0)
  await expect(button(page, 'View')).toBeFocused()

  if (isMobile) return
  await button(page, 'View').click()
  await item(page, 'More').hover()
  await item(page, 'More').click({ force: true })
  await page.waitForTimeout(300)
  await expect(menus(page)).toHaveCount(1)
  await item(page, 'Share').hover()
  await item(page, 'Email').click()
  await expect(log(page)).toHaveText('chat, email')
  await expect(menus(page)).toHaveCount(0)
})

test('links in a menu', async ({ page }) => {
  await button(page, 'View').click()
  await expect(item(page, 'Old docs')).toBeInViewport()
  await item(page, 'Old docs').click({ force: true })
  await expect(page).not.toHaveURL(/#/)
  await item(page, 'Docs').click()
  await expect(page).toHaveURL(/#docs$/)
  await expect(log(page)).toHaveText('docs')
  await expect(menus(page)).toHaveCount(0)
})

test('a right click opens the menu of the area', async ({ page }) => {
  const area = page.getByText('Right click here')
  await area.scrollIntoViewIfNeeded()
  const box = await area.boundingBox()
  if (!box) throw new Error('No area')
  const at = { x: 120, y: 12 }
  await area.click({ button: 'right', position: at })
  const menu = page.getByRole('menu', { name: 'Area' })
  await expect(menu).toBeVisible()
  await expect
    .poll(async () => {
      const place = await menu.boundingBox()
      return place && Math.hypot(place.x - box.x - at.x, place.y - box.y - at.y)
    })
    .toBeLessThan(20)
  await item(page, 'Copy').click()
  await expect(log(page)).toHaveText('copy')
  await expect(menus(page)).toHaveCount(0)

  // An area in the area has its own menu, and only that one opens.
  await page.getByText('Inner area').click({ button: 'right' })
  await expect(menus(page)).toHaveCount(1)
  await item(page, 'Inner action').click()
  await expect(menus(page)).toHaveCount(0)
  // A finger that stays down, as a touch screen without a `contextmenu` event reports it.
  const press = { pointerType: 'touch', pointerId: 2, bubbles: true, clientX: 90, clientY: 90 }
  await page.getByText('Inner area').dispatchEvent('pointerdown', press)
  await expect(page.getByRole('menu', { name: 'Inner' })).toBeVisible()
  await expect(menus(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(menus(page)).toHaveCount(0)

  // A menu next to the area's content is not its submenu.
  await button(page, 'Row menu').click()
  await expect(menus(page)).toHaveCount(1)
  await item(page, 'Rename').click()
  await expect(log(page)).toHaveText('copy, inner, row rename')
})

test('a menu item opens a dialog, and focus comes back to the menu button', async ({ page }) => {
  await button(page, 'File').click()
  await item(page, 'Remove').click()
  const dialog = page.getByRole('alertdialog', { name: 'Remove the file?' })
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button(page, 'File')).toBeFocused()
  await expect(log(page)).toHaveText('remove!')

  await page.keyboard.press('Enter')
  await expect(item(page, 'New file')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('End')
  await expect(item(page, 'Remove')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('Enter')
  await dialog.getByRole('button', { name: 'Remove it' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(log(page)).toHaveText('remove!, remove!, removed')
})

test('a menu by hand', async ({ page }) => {
  await button(page, 'Hook menu').click()
  await item(page, 'By hand').click()
  await expect(log(page)).toHaveText('by hand')
  await expect(menus(page)).toHaveCount(0)
})

test('a tooltip under the pointer', async ({ page }) => {
  const tooltip = page.getByRole('tooltip')
  const keep = button(page, 'Keep')
  // The delay is measured on the page's clock, from the pointer's coming to the tooltip's: the
  // test's own waits run late on a busy machine (in CI a wait of 150 ms took 209, and the check
  // came after the 400 ms had passed).
  await keep.evaluate((element) => {
    const times: number[] = []
    Object.assign(window, { tooltipTimes: times })
    element.addEventListener('pointerenter', () => times.push(performance.now()), { once: true })
    new MutationObserver((_, observer) => {
      const tip = document.querySelector('[role="tooltip"]')
      if (!tip || tip.closest('[hidden]')) return
      times.push(performance.now())
      observer.disconnect()
    }).observe(document.body, { childList: true, subtree: true, attributes: true })
  })
  await keep.hover()
  await expect(tooltip).toHaveText('Saves the file')
  const [came = 0, opened = 0] = await page.evaluate(
    () => (window as unknown as { tooltipTimes: number[] }).tooltipTimes,
  )
  // The open delay is 400 ms; a timer may fire late, never early.
  expect(opened - came).toBeGreaterThanOrEqual(390)
  await expect(keep).toHaveAccessibleDescription('Saves the file')
  await expect.poll(() => isNextTo(keep, tooltip)).toBe(true)
  // The pointer can go over the text.
  await tooltip.hover()
  await page.waitForTimeout(300)
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tooltip).toHaveCount(0)

  await page.mouse.move(0, 0)
  await keep.hover()
  await expect(tooltip).toBeVisible()
  await keep.click()
  await expect(tooltip).toHaveCount(0)
  await expect(log(page)).toHaveText('keep')

  await button(page, 'No hint').hover()
  await page.waitForTimeout(600)
  await expect(tooltip).toHaveCount(0)
})

test('a tooltip on keyboard focus, on the trigger of a dialog', async ({ page, browserName }) => {
  const tooltip = page.getByRole('tooltip')
  const next = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  // Focus scrolls the page, and that must not close the hint.
  await page.evaluate(() => scrollTo(0, 0))
  await button(page, 'No hint').focus({ preventScroll: true } as object)
  await page.keyboard.press(next)
  const info = button(page, 'Info')
  await expect(info).toBeFocused()
  await expect(tooltip).toHaveText('Opens a window')
  await expect.poll(() => isNextTo(info, tooltip)).toBe(true)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Info window' })).toBeVisible()
  await expect(tooltip).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(info).toBeFocused()
  await page.keyboard.press(next)
  await expect(tooltip.filter({ hasText: 'Hint by hand' })).toBeVisible()
  await expect(tooltip).toHaveCount(1)
})

test('a question stays open while it works and when the answer is no', async ({ page }) => {
  // The work ends when the test says so: a busy computer could end it before Escape and the
  // click on "Keep it" come, and then they would rightly close the question.
  await page.evaluate(() => {
    ;(window as { holdAnswers?: boolean }).holdAnswers = true
  })
  const answer = () => page.evaluate(() => window.dispatchEvent(new Event('playground:answer')))
  await button(page, 'Erase').click()
  const dialog = page.getByRole('alertdialog', { name: 'Erase it?' })
  const confirm = dialog.getByRole('button', { name: 'Erase all' })
  await expect(dialog).toHaveClass('question')
  await expect(dialog).toHaveAccessibleDescription('Nothing is left.')
  await expect(confirm).toHaveClass('danger')
  await expect(dialog.getByRole('button', { name: 'Keep it' })).toBeFocused()
  // An outside click does not count as an answer.
  await page.mouse.click(1, 1)
  await confirm.dblclick()
  await expect(confirm).toHaveAttribute('data-loading')
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Keep it' }).click({ force: true })
  await expect(dialog).toBeVisible()
  await expect(confirm).toHaveAttribute('data-loading')
  await answer()
  await expect(dialog.getByRole('alert')).toHaveText('Try again')
  await expect(confirm).not.toHaveAttribute('data-loading')
  await expect(log(page)).toHaveText('asked')
  await confirm.click()
  await expect(confirm).toHaveAttribute('data-loading')
  await answer()
  await expect(dialog).toHaveCount(0)
  await expect(log(page)).toHaveText('asked, asked')
  await expect(button(page, 'Erase')).toBeFocused()
})

test('a popover: focus goes into it and comes back', async ({ page }) => {
  const trigger = button(page, 'Filters')
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Filters' })
  await expect(panel).toHaveAccessibleDescription('Narrow the list.')
  await expect(panel).not.toHaveAttribute('aria-modal')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => isNextTo(trigger, panel)).toBe(true)
  await expect(panel.getByRole('combobox', { name: 'Popover city' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test('a select in a popover closes first, the popover stays', async ({ page }) => {
  await button(page, 'Filters').click()
  const panel = page.getByRole('dialog', { name: 'Filters' })
  const select = panel.getByRole('combobox', { name: 'Popover city' })
  await select.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(panel).toBeVisible()
  await select.click()
  await page.getByRole('option', { name: 'Buxoro' }).click()
  await expect(select).toHaveText('Buxoro')
  await expect(panel).toBeVisible()
  // For two frames after the list closes, a click still counts as one in the list.
  await page.waitForTimeout(100)
  await page.mouse.click(5, 5)
  await expect(panel).toHaveCount(0)
  await button(page, 'Filters').click()
  await panel.getByRole('button', { name: 'Apply' }).click()
  await expect(panel).toHaveCount(0)
  await expect(log(page)).toHaveText('applied')
  await expect(button(page, 'Filters')).toBeFocused()
})

test('Tab goes from the button into the popover, and out to what follows', async ({
  page,
  browserName,
}) => {
  // Safari moves between buttons only with Option+Tab, unless the user changes that.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  const trigger = button(page, 'Filters')
  await trigger.focus()
  await page.keyboard.press('Enter')
  const panel = page.getByRole('dialog', { name: 'Filters' })
  await expect(panel.getByRole('combobox', { name: 'Popover city' })).toBeFocused()
  await page.keyboard.press(`Shift+${tab}`)
  await expect(trigger).toBeFocused()
  await expect(panel).toBeVisible()
  await page.keyboard.press(tab)
  await expect(panel.getByRole('combobox', { name: 'Popover city' })).toBeFocused()
  await page.keyboard.press(tab)
  await expect(panel.getByRole('button', { name: 'Apply' })).toBeFocused()
  // The panel is at the end of the page, but the order is that of the button.
  await page.keyboard.press(tab)
  await expect(button(page, 'Send link')).toBeFocused()
  await expect(panel).toHaveCount(0)
})

test('a modal popover keeps focus inside, and can be controlled', async ({ page, browserName }) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  const trigger = button(page, 'Send link')
  const sharing = page.getByTestId('sharing')
  await trigger.hover()
  await expect(page.getByRole('tooltip')).toHaveText('Copies a link')
  await expect(trigger).toHaveAccessibleDescription('Copies a link')
  await trigger.click()
  await expect(sharing).toHaveText('true')
  const panel = page.getByRole('dialog', { name: 'Link' })
  await expect(panel).toHaveAttribute('aria-modal', 'true')
  await expect(panel.getByRole('link', { name: 'Open the link' })).toBeFocused()
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press(tab)
    expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await page.mouse.click(5, 5)
  await expect(panel).toHaveCount(0)
  await expect(sharing).toHaveText('false')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await panel.getByRole('button', { name: 'Close link' }).click()
  await expect(panel).toHaveCount(0)
  await expect(sharing).toHaveText('false')
  await expect(trigger).toBeFocused()
})

test('a popover by hand', async ({ page }) => {
  const trigger = button(page, 'Hook popover')
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Hook panel' })
  await expect.poll(() => isNextTo(trigger, panel)).toBe(true)
  const [a, b] = [await trigger.boundingBox(), await panel.boundingBox()]
  expect(b && a && b.y < a.y).toBe(true)
  await panel.getByRole('button', { name: 'Close by hand' }).click()
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('a drawer from the end: focus stays inside, comes back, and the app hears once', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  const trigger = button(page, 'Order details')
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Order 1024' })
  await expect(panel).toHaveAccessibleDescription('Paid, not shipped yet.')
  await expect(panel).toHaveAttribute('aria-modal', 'true')
  await expect(panel.getByRole('combobox', { name: 'Drawer city' })).toBeFocused()
  // At the right edge of the screen, the full height.
  const width = page.viewportSize()?.width ?? 0
  await expect
    .poll(async () => {
      const box = await panel.boundingBox()
      return box && Math.round(box.x + box.width) === width && box.y === 0
    })
    .toBe(true)
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press(tab)
    expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  // Once, not again when the panel has gone.
  await page.waitForTimeout(300)
  await expect(log(page)).toHaveText('order true, order false')
})

test('a swipe to its edge closes a drawer', async ({ page }) => {
  await button(page, 'Order details').click()
  const panel = page.getByRole('dialog', { name: 'Order 1024' })
  // Polled: the panel slides in first.
  const width = page.viewportSize()?.width ?? 0
  await expect
    .poll(async () => {
      const box = await panel.boundingBox()
      return box && Math.round(box.x + box.width)
    })
    .toBe(width)
  const box = await panel.boundingBox()
  if (!box) throw new Error('No panel')
  // From an empty place: on a text, the mouse selects it instead, as it should.
  const y = box.y + box.height - 40
  await page.mouse.move(box.x + 20, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, y, { steps: 10 })
  await page.mouse.move(box.x + 320, y, { steps: 10 })
  await page.mouse.up()
  await expect(panel).toHaveCount(0)
  await expect(log(page)).toHaveText('order true, order false')
})

test('a sheet from the bottom, controlled; a cancelled close keeps it open', async ({ page }) => {
  const sheet = page.getByTestId('sheet')
  const trigger = button(page, 'Sheet')
  await trigger.click()
  await expect(sheet).toHaveText('true')
  const panel = page.getByRole('dialog', { name: 'Sheet' })
  const height = page.viewportSize()?.height ?? 0
  await expect
    .poll(async () => {
      const box = await panel.boundingBox()
      return box && Math.round(box.y + box.height) === height && box.x === 0
    })
    .toBe(true)
  await panel.getByRole('button', { name: 'Stay' }).click()
  await expect(panel).toBeVisible()
  await expect(sheet).toHaveText('true')
  await panel.getByRole('button', { name: 'Close sheet' }).click()
  await expect(panel).toHaveCount(0)
  await expect(sheet).toHaveText('false')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await page.mouse.click(5, 5)
  await expect(panel).toHaveCount(0)
  await expect(sheet).toHaveText('false')
})

test('a drawer that is not modal leaves the page usable', async ({ page }) => {
  const scrolls = () =>
    page.evaluate(() =>
      [document.documentElement, document.body].map((el) => getComputedStyle(el).overflow),
    )
  const before = await scrolls()
  await button(page, 'Menu panel').click()
  const panel = page.getByRole('dialog', { name: 'Sections' })
  await expect(panel).not.toHaveAttribute('aria-modal', 'true')
  await expect.poll(async () => (await panel.boundingBox())?.x).toBe(0)
  await expect(panel.getByRole('link', { name: 'Orders' })).toBeFocused()
  // Screen readers still find the page, and it still scrolls.
  await expect(button(page, 'Order details')).toBeVisible()
  expect(await scrolls()).toEqual(before)
  // No shade over the page: a click there reaches it.
  await expect(page.locator('[data-shapeon~="drawer-backdrop"]')).toHaveCount(0)
  const width = page.viewportSize()?.width ?? 0
  const hit = await page.evaluate(
    (x) => document.elementFromPoint(x, 5)?.closest('[data-shapeon^="drawer"]')?.outerHTML ?? '',
    width - 5,
  )
  expect(hit).toBe('')
  await page.mouse.click(width - 5, 5)
  await expect(panel).toHaveCount(0)
})

test('a drawer that the app keeps open after a swipe goes back in place', async ({ page }) => {
  await button(page, 'Draft').click()
  const panel = page.getByRole('dialog', { name: 'Draft' })
  const width = page.viewportSize()?.width ?? 0
  const right = async () => {
    const box = await panel.boundingBox()
    return box && Math.round(box.x + box.width)
  }
  await expect.poll(right).toBe(width)
  const box = await panel.boundingBox()
  if (!box) throw new Error('No panel')
  const y = box.y + box.height - 40
  await page.mouse.move(box.x + 20, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, y, { steps: 10 })
  await page.mouse.move(box.x + 320, y, { steps: 10 })
  await page.mouse.up()
  await expect(log(page)).toHaveText('kept')
  await expect(panel).not.toHaveAttribute('data-dragging')
  await expect.poll(right).toBe(width)
  await panel.getByRole('button', { name: 'Discard' }).click()
  await expect(panel).toHaveCount(0)
})
