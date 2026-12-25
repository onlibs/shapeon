import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Toggles' })
const button = (page: Page, group: string, name: string) =>
  section(page)
    .getByRole('group', { name: group })
    .or(section(page).getByRole('radiogroup', { name: group }))
    .getByRole('button', { name, exact: true })
    .or(
      section(page)
        .getByRole('radiogroup', { name: group })
        .getByRole('radio', { name, exact: true }),
    )
const state = (page: Page) => page.getByTestId('toggles-state')

test('toggle group: Tab lands on the pressed button, the arrows move, Space presses', async ({
  page,
}) => {
  await button(page, 'Alignment', 'Left').scrollIntoViewIfNeeded()
  // The last button before the group, in the section above.
  await page.getByRole('region', { name: 'Ratings' }).getByRole('button', { name: 'Reset' }).focus()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Alignment', 'Center')).toBeFocused()
  // An arrow and Space at once: Space presses the button the arrow went to.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(state(page)).toHaveText('{"align":"right","format":["bold"]}')
  // Round, past the disabled one.
  await page.keyboard.press('ArrowRight')
  await expect(button(page, 'Alignment', 'Left')).toBeFocused()
  // Shift+Tab leaves the group, and Tab comes back to the pressed button.
  await page.keyboard.press('Shift+Tab')
  await expect(button(page, 'Alignment', 'Left')).not.toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Alignment', 'Right')).toBeFocused()
  // Tab goes on to the next group.
  await page.keyboard.press('Tab')
  await expect(button(page, 'Format', 'Bold')).toBeFocused()
})

test('toggle group: several pressed, a click on the pressed one, a disabled group', async ({
  page,
}) => {
  await button(page, 'Format', 'Italic').click()
  await expect(state(page)).toHaveText('{"align":"center","format":["bold","italic"]}')
  await expect(button(page, 'Format', 'Italic')).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => document.activeElement?.matches(':focus-visible'))).toBe(false)
  await button(page, 'Alignment', 'Center').click()
  await expect(state(page)).toHaveText('{"align":null,"format":["bold","italic"]}')
  // Not deselectable: a click on the pressed one keeps it.
  await button(page, 'View', 'List').click()
  await expect(button(page, 'View', 'List')).toHaveAttribute('aria-checked', 'true')
  await expect(button(page, 'Locked', 'Grid')).toBeDisabled()
  // The disabled group is no stop for Tab.
  await button(page, 'View', 'List').focus()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Size', 'Small size')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(button(page, 'Size', 'Large size')).toBeFocused()
  await section(page).getByRole('button', { name: 'Align right' }).click()
  await expect(button(page, 'Alignment', 'Right')).toHaveAttribute('aria-checked', 'true')
})
