import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Steps' })
const checkout = (page: Page) => section(page).getByRole('list', { name: 'Checkout' })
const step = (page: Page, name: string | RegExp) => checkout(page).getByRole('button', { name })

test('steps in order: the open one, those done, and the buttons', async ({ page }) => {
  const output = page.getByTestId('checkout-step')
  const back = section(page).getByRole('button', { name: 'Back', exact: true })
  const next = section(page).getByRole('button', { name: 'Next', exact: true })
  await expect(checkout(page).getByRole('listitem')).toHaveCount(3)
  // Screen readers hear a pause between the label and the description, and before the status.
  const address = step(page, /^Address/)
  await expect(address).toHaveAccessibleName(/^Address\s*,\s*Where to send it$/)
  await expect(address).toHaveAttribute('aria-current', 'step')
  await expect(step(page, 'Shipping')).toBeDisabled()
  await expect(step(page, 'Billing')).toBeDisabled()
  const street = section(page).getByLabel('Street')
  await expect(street).toBeVisible()
  await expect(section(page).getByText('Courier, tomorrow.')).toBeHidden()
  // At the start, back does nothing and keeps the focus.
  await expect(back).toHaveAttribute('aria-disabled', 'true')
  await back.focus()
  await page.keyboard.press('Enter')
  await expect(back).toBeFocused()
  await expect(output).toHaveText('0')

  await street.fill('Amir Temur 1')
  await next.click()
  await expect(output).toHaveText('1')
  await expect(step(page, 'Shipping')).toHaveAttribute('aria-current', 'step')
  await expect(address).toHaveAccessibleName(/^Address\s*,\s*Where to send it\s*,\s*completed$/)
  await expect(address).toBeEnabled()
  await expect(street).toBeHidden()
  await expect(section(page).getByText('Courier, tomorrow.')).toBeVisible()

  // A step that is done opens again, and what was typed in it is still there.
  await address.click()
  await expect(output).toHaveText('0')
  await expect(street).toHaveValue('Amir Temur 1')

  await next.focus()
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter')
  await expect(output).toHaveText('3')
  await expect(section(page).getByText('Order placed.')).toBeVisible()
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
  await expect(checkout(page).locator('[aria-current="step"]')).toHaveCount(0)
  await back.click()
  await expect(output).toHaveText('2')
  await expect(section(page).getByText('Order placed.')).toBeHidden()
})

test('steps that are not in order open in any order', async ({ page }) => {
  const stages = section(page).getByRole('list', { name: 'Stages' })
  const launch = stages.getByRole('button', { name: 'Launch' })
  await expect(stages.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-current', 'step')
  await expect(launch).toBeEnabled()
  await launch.click()
  await expect(launch).toHaveAttribute('aria-current', 'step')
  await expect(stages.getByRole('button', { name: 'Team' })).toHaveAccessibleName(
    /^Team\s*,\s*completed$/,
  )
})
