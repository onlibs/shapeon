import { expect, test } from './fixtures'

test('a removable tag: its button is named with the tag, takes it out, and the focus moves on', async ({
  page,
}) => {
  const tags = page.getByTestId('removable-tags')
  const remove = (name: string) => tags.getByRole('button', { name: `Remove ${name}` })
  await expect(remove('Toshkent')).toBeVisible()
  await expect(remove('Samarqand')).toBeVisible()
  // The tags without `onRemove` have no button.
  await expect(page.getByRole('button', { name: /Remove (Draft|Paid)/ })).toHaveCount(0)

  // The middle one: the focus goes to the next tag's button.
  await remove('Samarqand').click()
  await expect(tags).not.toContainText('Samarqand')
  await expect(remove('Buxoro')).toBeFocused()

  // The last one, from the keyboard: the focus goes back to the one before.
  await page.keyboard.press('Enter')
  await expect(tags).not.toContainText('Buxoro')
  await expect(remove('Toshkent')).toBeFocused()

  // The only one left: nothing to move to, and nothing breaks.
  await page.keyboard.press(' ')
  await expect(tags.locator('[data-shapeon~="tag"]')).toHaveCount(0)
})

test('a tag taken out after a request: the focus waits for it, then moves on', async ({ page }) => {
  const tags = page.getByTestId('later-tags')
  const remove = (name: string) => tags.getByRole('button', { name: `Remove ${name}` })
  // From the keyboard: Safari does not focus a button on a click.
  await remove('Andijon').focus()
  await page.keyboard.press('Enter')
  // The request is on its way: the tag and the focus stay.
  await expect(remove('Andijon')).toBeFocused()
  await expect(tags).not.toContainText('Andijon')
  await expect(remove('Namangan')).toBeFocused()
})
