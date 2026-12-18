import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Languages' })

for (const { name, locale, typed, placeholder, open, prev, title, monday, first } of [
  {
    name: 'Sana',
    locale: 'uz',
    typed: '18.12.2026',
    placeholder: 'kk.oo.yyyy',
    open: 'Kalendarni ochish',
    prev: 'Oldingi oy',
    title: 'Dekabr 2026',
    monday: 'dushanba',
    first: 'Du',
  },
  {
    name: 'Дата',
    locale: 'ru',
    typed: '18.12.2026',
    placeholder: 'дд.мм.гггг',
    open: 'Открыть календарь',
    prev: 'Предыдущий месяц',
    title: 'Декабрь 2026',
    monday: 'понедельник',
    first: 'Пн',
  },
]) {
  test(`a date picker in ${locale}: the order of a typed date, the words, and Monday first`, async ({
    page,
  }) => {
    const input = section(page).getByLabel(name, { exact: true })
    await expect(input).toHaveAttribute('placeholder', placeholder)
    await input.fill(typed)
    await input.press('Enter')
    await expect(input).toHaveValue(typed)
    await expect(
      section(page).locator(`input[type="hidden"][name="${name === 'Sana' ? 'sana' : 'data'}"]`),
    ).toHaveValue('2026-12-18')
    await section(page).getByRole('button', { name: open }).click()
    const calendar = page.locator('[data-shapeon~="date-picker-content"][data-state="open"]')
    await expect(calendar.getByRole('button', { name: prev })).toBeVisible()
    // The pack's own words: the same in every browser, also where it does not know the language.
    await expect(calendar.locator('[data-shapeon~="date-picker-view-trigger"]')).toHaveText(title)
    const head = calendar.locator('[data-shapeon~="date-picker-table-header"]').first()
    await expect(head).toHaveText(first)
    await expect(head).toHaveAttribute('aria-label', monday)
    await expect(
      calendar.locator('[data-shapeon~="date-picker-table-cell-trigger"][data-selected]'),
    ).toHaveAttribute('aria-label', /18/)
    await page.keyboard.press('Escape')
  })
}

test('a file upload in uz: the words of the zone and a refusal', async ({ page }) => {
  await expect(section(page).getByRole('button', { name: 'faylni tanlang' })).toBeVisible()
  await section(page)
    .locator('input[type="file"][name="hujjat"]')
    .setInputFiles({
      name: 'katta.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(2000, 1),
    })
  await expect(section(page).getByText('katta.pdf: Hajmi 1 kB dan katta.')).toBeVisible()
})

test('a number in uz: typed with a comma or a point, written the Uzbek way in every browser', async ({
  page,
}) => {
  const sum = section(page).getByRole('spinbutton', { name: 'Summa' })
  const sent = section(page).locator('input[type="hidden"][name="summa"]')
  await sum.fill('1234,5')
  await expect(sent).toHaveValue('1234.5')
  await sum.blur()
  await expect(sum).toHaveValue('1\u00a0234,50\u00a0so‘m')
  await sum.fill('99.9')
  await expect(sent).toHaveValue('99.9')
  // Ambiguous: not read at all, rather than read wrong.
  await sum.evaluate((el: HTMLInputElement) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, '1,234.5')
    el.dispatchEvent(new InputEvent('input', { bubbles: true }))
  })
  await expect(sent).toHaveValue('')
  await sum.fill('7')
  await sum.press('ArrowUp')
  await expect(sum).toHaveValue('8,00\u00a0so‘m')
})
