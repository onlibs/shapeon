import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Sliders' })
const thumb = (page: Page, name: string) => section(page).getByRole('slider', { name, exact: true })
const state = (page: Page) => page.getByTestId('sliders-state')

test('slider: the keys move a thumb, and the app has the last word', async ({ page }) => {
  const volume = thumb(page, 'Volume')
  await expect(volume).toHaveAttribute('aria-valuenow', '30')
  await expect(volume).toHaveAccessibleDescription('From 0 to 100.')
  await volume.focus()
  await page.keyboard.press('ArrowRight')
  await expect(volume).toHaveAttribute('aria-valuenow', '31')
  await expect(state(page)).toContainText('"volume":31')
  await page.keyboard.press('End')
  await expect(volume).toHaveAttribute('aria-valuenow', '100')
  await page.keyboard.press('Home')
  await expect(volume).toHaveAttribute('aria-valuenow', '0')
  await section(page).getByRole('button', { name: 'Loud' }).click()
  await expect(volume).toHaveAttribute('aria-valuenow', '80')
  await expect(section(page).getByText('80', { exact: true })).toBeVisible()
})

test('slider: a pointer drags the thumb along the track', async ({ page }) => {
  const volume = thumb(page, 'Volume')
  const track = volume.locator('xpath=..').locator('[data-shapeon~="slider-track"]')
  await volume.scrollIntoViewIfNeeded()
  const box = await track.boundingBox()
  const own = await volume.boundingBox()
  if (!box || !own) throw new Error('No layout')
  await page.mouse.move(own.x + own.width / 2, own.y + own.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width + 40, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(volume).toHaveAttribute('aria-valuenow', '100')
  // A click on the track moves the thumb there.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(volume).toHaveAttribute('aria-valuenow', '50')
})

test('slider: a range names its thumbs, keeps them apart, and says when a change ends', async ({
  page,
}) => {
  const from = thumb(page, 'Price Minimum')
  const to = thumb(page, 'Price Maximum')
  await expect(from).toHaveAttribute('aria-valuetext', /100,000/)
  await expect(to).toHaveAttribute('aria-valuenow', '400000')
  await expect(section(page).getByText(/100,000.*400,000/)).toBeVisible()
  await from.focus()
  await page.keyboard.press('PageUp')
  await expect(from).toHaveAttribute('aria-valuenow', '200000')
  await expect(state(page)).toContainText('"ended":[200000,400000]')
  // The first thumb stops at the second.
  await page.keyboard.press('End')
  await expect(from).toHaveAttribute('aria-valuenow', '400000')
  await expect(from).toHaveAttribute('aria-valuemax', '400000')
  await expect(to).toHaveAttribute('aria-valuemin', '400000')
})

test('slider: read only, off, upright, and what the form sends', async ({ page }) => {
  const locked = thumb(page, 'Locked')
  await locked.focus()
  await page.keyboard.press('ArrowRight')
  await expect(locked).toHaveAttribute('aria-valuenow', '7')
  await expect(thumb(page, 'Off')).toHaveAttribute('aria-disabled', 'true')
  await expect(thumb(page, 'Off')).not.toHaveAttribute('tabindex')

  const parts = thumb(page, 'Parts')
  await expect(parts).toHaveAttribute('aria-orientation', 'vertical')
  await parts.focus()
  await page.keyboard.press('ArrowUp')
  await expect(parts).toHaveAttribute('aria-valuenow', '0.5')
  await expect(section(page).getByText('0.5', { exact: true })).toBeVisible()

  await section(page).getByRole('button', { name: 'Send' }).click()
  await expect(page.getByTestId('sliders')).toHaveText(
    JSON.stringify([
      ['volume', '30'],
      ['price', '100000'],
      ['price', '400000'],
      ['locked', '7'],
      ['parts', '0.5'],
    ]),
  )
})
