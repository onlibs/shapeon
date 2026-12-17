import { expect, test } from './fixtures'

test('the server sends the content', async ({ request, baseURL }) => {
  const html = await (await request.get(baseURL ?? '')).text()
  // The label, the chosen item and the error are there without any script.
  for (const text of ['Email', 'We never share it.', 'Enter a valid email', 'Samarqand'])
    expect(html).toContain(text)
  expect(html).toContain('aria-invalid="true"')
  // The input already points at its description and its error.
  const input = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? ''
  const ids = input.match(/aria-describedby="([^"]+)"/)?.[1]?.split(' ') ?? []
  expect(ids).toHaveLength(2)
  for (const id of ids) expect(html).toContain(`id="${id}"`)
  expect(html).not.toContain('role="dialog"')
})

test('hydrates without a mismatch and works', async ({ page }) => {
  await expect(page.getByRole('dialog', { name: 'Open at first' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('combobox', { name: 'City' }).click()
  await page.getByRole('option', { name: 'Toshkent' }).click()
  await expect(page.getByRole('combobox', { name: 'City' })).toHaveText('Toshkent')
  await page.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Server title' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
