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
  await keep.hover()
  await page.waitForTimeout(150)
  await expect(tooltip).toHaveCount(0)
  await expect(tooltip).toHaveText('Saves the file')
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
  await expect(dialog.getByRole('alert')).toHaveText('Try again')
  await expect(confirm).not.toHaveAttribute('data-loading')
  await expect(log(page)).toHaveText('asked')
  await confirm.click()
  await expect(dialog).toHaveCount(0)
  await expect(log(page)).toHaveText('asked, asked')
  await expect(button(page, 'Erase')).toBeFocused()
})
