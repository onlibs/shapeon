import { expect, test } from './fixtures'

test('works with the keyboard', async ({ page }) => {
  const trigger = page.getByRole('combobox', { name: 'Controlled city' })
  const option = (name: string) => page.getByRole('option', { name })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toBeFocused()
  await expect(option('Toshkent')).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('End')
  await expect(option('Nukus')).toHaveAttribute('data-highlighted', '')
  // The disabled item before it is skipped.
  await page.keyboard.press('ArrowUp')
  await expect(option('Buxoro')).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveText('Choose')

  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('listbox')).toBeFocused()
  await page.keyboard.type('sam')
  await expect(option('Samarqand')).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveText('Samarqand')
  await expect(trigger).toBeFocused()
  // Numbers stay numbers and the whole item comes back.
  await expect(page.getByTestId('city')).toHaveText('{"city":2,"region":"Zarafshon"}')
})

test('setting the value to undefined clears it', async ({ page }) => {
  const trigger = page.getByRole('combobox', { name: 'Controlled city' })
  for (const name of ['Toshkent', 'Buxoro']) {
    await trigger.click()
    await page.getByRole('option', { name }).click()
    await expect(trigger).toHaveText(name)
    await page.getByRole('button', { name: 'Clear city' }).click()
    await expect(trigger).toHaveText('Choose')
  }
})

test('a disabled item cannot be chosen', async ({ page }) => {
  const trigger = page.getByRole('combobox', { name: 'Controlled city' })
  await trigger.click()
  const option = page.getByRole('option', { name: 'Xiva' })
  await expect(option).toHaveAttribute('aria-disabled', 'true')
  await expect(option).toBeInViewport()
  await option.click({ force: true })
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.getByTestId('city')).toHaveText('{"city":null,"region":""}')
})

test('shows the selected item of a long list in view, as wide as the trigger', async ({ page }) => {
  const trigger = page.getByRole('combobox', { name: 'Year' })
  await trigger.click()
  const selected = page.getByRole('option', { name: '2000' })
  await expect(selected).toBeInViewport()
  await expect(selected).toHaveAttribute('aria-selected', 'true')
  const [list, anchor] = [
    await page.getByRole('listbox').boundingBox(),
    await trigger.boundingBox(),
  ]
  expect(Math.round(list?.width ?? 0)).toBe(Math.round(anchor?.width ?? 1))
  await page.mouse.click(5, 5)
  await expect(page.getByRole('listbox')).toHaveCount(0)
})

test('read only and disabled selects do not change', async ({ page }) => {
  const readOnly = page.getByRole('combobox', { name: 'Read only' })
  await readOnly.focus()
  await expect(readOnly).toBeFocused()
  await expect(readOnly).toHaveAttribute('aria-readonly', 'true')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('e')
  await readOnly.click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(readOnly).toHaveText('Oʻzbekcha')
  await expect(page.getByRole('combobox', { name: 'Disabled select' })).toBeDisabled()
  // Both are clearable, and neither shows the button: nothing can be emptied.
  for (const name of ['Read only', 'Disabled select']) {
    const root = page.locator('[data-shapeon~="select-root"]', {
      has: page.getByRole('combobox', { name }),
    })
    await expect(root.locator('[data-shapeon~="select-clear-trigger"]')).toHaveCount(1)
    await expect(root.locator('[data-shapeon~="select-clear-trigger"]')).toBeHidden()
  }
})

test('a clearable select empties its choice with its button, by mouse and from the keyboard', async ({
  page,
  browserName,
}) => {
  const trigger = page.getByRole('combobox', { name: 'Clearable language' })
  const root = page.locator('[data-shapeon~="select-root"]', { has: trigger })
  const clear = root.getByRole('button', { name: 'Clear' })
  await expect(trigger).toHaveText('Русский')
  await clear.click()
  await expect(trigger).toHaveText('None')
  await expect(clear).toBeHidden()
  // The button is gone: the focus goes back to the trigger, not to the page.
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('listbox')).toHaveCount(0)

  await page.keyboard.press('Enter')
  await page.getByRole('option', { name: 'English' }).click()
  await expect(trigger).toHaveText('English')
  await expect(clear).toBeVisible()
  await trigger.focus()
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(clear).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveText('None')
  await expect(trigger).toBeFocused()
})

test('a virtual list draws only what is in view, and the keyboard reaches every item', async ({
  page,
}) => {
  const trigger = page.getByRole('combobox', { name: 'Many items' })
  await trigger.click()
  const list = page.getByRole('listbox')
  await expect(page.getByRole('option', { name: 'Item 1', exact: true })).toBeVisible()
  // Thousands of items, a few dozen on the page; each says where it stands among all.
  await expect.poll(() => page.getByRole('option').count()).toBeLessThan(60)
  await expect(page.getByRole('option', { name: 'Item 1', exact: true })).toHaveAttribute(
    'aria-setsize',
    '5000',
  )
  await page.keyboard.press('End')
  const last = page.getByRole('option', { name: 'Item 5000', exact: true })
  await expect(last).toBeInViewport()
  await expect(last).toHaveAttribute('aria-posinset', '5000')
  await expect(last).toHaveAttribute('data-highlighted', '')
  // Scrolled by hand to the middle: the items there are drawn.
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2
  })
  await expect(page.getByRole('option', { name: /^Item 25\d\d$/ }).first()).toBeVisible()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(trigger).toHaveText('Item 2')
  await expect(page.getByRole('option')).toHaveCount(0)
})
