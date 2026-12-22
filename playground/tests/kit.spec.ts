import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

const modes = { light: 'Yorugʻ', dark: 'Toʻq' }
const themes = {
  mono: 'Qora-oq',
  blue: 'Koʻk',
  green: 'Yashil',
  violet: 'Binafsha',
  orange: 'Toʻq sariq',
  rose: 'Qizil',
}

test('the kit page: axe finds nothing in light and dark mode, in every theme', async ({
  page,
  browserName,
}) => {
  // The kit page is one, in Vue; its colours do not depend on the browser.
  test.skip(
    !test.info().project.name.startsWith('vue') || browserName !== 'chromium',
    'One page, one browser.',
  )
  test.slow()
  await page.goto('/kit.html')
  await expect(page.getByRole('table', { name: 'Buyurtmalar' })).toBeVisible()
  const html = page.locator('html')
  const found: string[] = []
  for (const [mode, modeLabel] of Object.entries(modes)) {
    await page
      .getByRole('radiogroup', { name: 'Rejim' })
      .getByText(modeLabel, { exact: true })
      .click()
    await expect(html).toHaveAttribute('data-shapeon-mode', mode)
    for (const [theme, themeLabel] of Object.entries(themes)) {
      await page
        .getByRole('radiogroup', { name: 'Rang' })
        .getByText(themeLabel, { exact: true })
        .click()
      await expect(html).toHaveAttribute('data-shapeon-theme', theme)
      // The transitions of the colours end first: axe reads what is drawn.
      await page.waitForTimeout(200)
      const { violations } = await new AxeBuilder({ page }).disableRules('region').analyze()
      for (const { id, nodes } of violations)
        for (const node of nodes) found.push(`${mode}, ${theme}, ${id}: ${node.html}`)
    }
  }
  expect(found).toEqual([])
})

test('the kit page: a list and a calendar in a dialog open above it, and a pick keeps it', async ({
  page,
  browserName,
}) => {
  test.skip(
    !test.info().project.name.startsWith('vue') || browserName !== 'chromium',
    'One page, one browser.',
  )
  await page.goto('/kit.html')
  await page.getByRole('button', { name: 'Oynani ochish' }).click()
  const dialog = page.getByRole('dialog', { name: 'Manzilni oʻzgartirish' })
  await expect(dialog).toBeVisible()
  /** Whether the element is the one drawn on top at its middle, not under the dialog. */
  const onTop = (locator: ReturnType<typeof page.locator>) =>
    locator.evaluate((element) => {
      const box = element.getBoundingClientRect()
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return !!top && (element === top || element.contains(top))
    })

  const region = dialog.getByRole('combobox', { name: 'Hudud' })
  await region.click()
  const option = page.getByRole('option').first()
  await expect(option).toBeVisible()
  expect(await onTop(option)).toBe(true)
  const picked = (await option.textContent())?.trim() ?? ''
  await option.click()
  await expect(dialog).toBeVisible()
  await expect(region).toHaveValue(picked)

  await dialog.getByRole('button', { name: /kalendar/i }).click()
  const calendar = page.getByRole('grid').first()
  await expect(calendar).toBeVisible()
  expect(await onTop(calendar)).toBe(true)
  await calendar.getByRole('button', { name: /15/ }).first().click()
  await expect(dialog).toBeVisible()
})
