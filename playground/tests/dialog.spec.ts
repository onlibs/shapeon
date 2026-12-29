import { expect, test } from './fixtures'

test('keeps focus inside and gives it back', async ({ page, browserName }) => {
  // Safari moves between buttons only with Option+Tab, unless the user changes that.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  const trigger = page.getByRole('button', { name: 'Simple' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Simple dialog' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAccessibleDescription('One element.')
  await expect(dialog.getByLabel('Name')).toBeFocused()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press(tab)
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('a select inside closes first, the dialog stays', async ({ page }) => {
  await page.getByRole('button', { name: 'Simple' }).click()
  const dialog = page.getByRole('dialog')
  const select = dialog.getByRole('combobox', { name: 'Dialog city' })
  await select.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(dialog).toBeVisible()
  await select.click()
  await page.getByRole('option', { name: 'Buxoro' }).click()
  await expect(select).toHaveText('Buxoro')
  await expect(dialog).toBeVisible()
  // For two frames after the list closes, a click still counts as one in the list.
  await page.waitForTimeout(100)
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)
})

test('an alert dialog asks for an answer; a cancelled click keeps it open', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Delete' })
  await expect(trigger).toHaveAttribute('data-shapeon', 'button dialog-trigger')
  await trigger.click()
  const dialog = page.getByRole('alertdialog', { name: 'Delete the file?' })
  await page.mouse.click(5, 5)
  await dialog.getByRole('button', { name: 'Stay' }).click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('can be controlled from code', async ({ page }) => {
  const open = page.getByTestId('open')
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Controlled', exact: true }).click()
    await expect(open).toHaveText('true')
    await page.getByRole('button', { name: 'Close from code' }).click()
    await expect(open).toHaveText('false')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Controlled', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(open).toHaveText('false')
})

test('stays on the page until its closing animation ends', async ({ page }) => {
  await page.getByRole('button', { name: 'Simple' }).click()
  await expect(page.getByRole('dialog').getByLabel('Name')).toBeFocused()
  // How long the closed dialog stays; its animation in style.css takes 150 ms. The watch is on
  // before Escape, and the time starts when the dialog itself turns closed: a change elsewhere on
  // the page, as a select whose levels load, is no start.
  await page.evaluate(() => {
    const stayed = new Promise<number>((resolve) => {
      let closedAt = 0
      new MutationObserver((records) => {
        const dialog = document.querySelector('[role=dialog]')
        const turned = records.some(
          (record) => record.target === dialog && record.attributeName === 'data-state',
        )
        if (turned && dialog?.getAttribute('data-state') === 'closed' && !closedAt)
          closedAt = performance.now()
        if (!dialog && closedAt) resolve(performance.now() - closedAt)
      }).observe(document.body, { subtree: true, childList: true, attributes: true })
    })
    Object.assign(window, { stayed })
  })
  await page.keyboard.press('Escape')
  expect(
    await page.evaluate(() => (window as unknown as { stayed: Promise<number> }).stayed),
  ).toBeGreaterThan(120)
  await expect(page.locator('[data-shapeon="dialog-backdrop"]')).toHaveCount(0)
})

test('opening again during the closing animation keeps it open', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Simple' })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await trigger.evaluate((el: HTMLElement) => el.click())
  await page.waitForTimeout(400)
  await expect(dialog).toHaveAttribute('data-state', 'open')
})

test('works without components', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Hook dialog' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Made by hand' })
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})
