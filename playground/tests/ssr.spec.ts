import { expect, test } from './fixtures'

test('the server sends the content', async ({ request, baseURL }) => {
  const html = await (await request.get(baseURL ?? '')).text()
  // The label, the chosen item and the error are there without any script.
  for (const text of [
    'Email',
    'We never share it.',
    'Enter a valid email',
    'Samarqand',
    'From the server',
    'Keep it safe',
    'Server panel',
    '>SA<',
    'href="?page=5"',
    'aria-current="page"',
    'Server page',
    'aria-valuenow="60"',
    'role="spinbutton"',
    'value="+998 (90) 123-45-67"',
    'aria-label="4 of 4"',
    'value="Samarqand"',
    'Toshkent, Samarqand',
    'value="12/18/2026"',
    'value="14:30"',
    // The path chosen, named by its labels, and its last value for the form.
    'Toshkent / Chilonzor',
    '<option value="chilanzar">',
    'Drop a file here, or',
    // The month with its events, and no today: the server's day may not be the reader's.
    'January 2027',
    'aria-label="Planning, 09:00 AM to 10:00 AM"',
    'aria-label="Server trip, Friday, January 8, 2027 to Monday, January 11, 2027"',
  ])
    expect(html).toContain(text)
  // Next also sends the props of client components; only one panel is drawn.
  expect(html.match(/role="tabpanel"/g)).toHaveLength(1)
  expect(html).toContain('aria-invalid="true"')
  // The checkbox, the switch, one radio and one box of the group.
  expect(html.match(/<input[^>]* checked/g)).toHaveLength(4)
  // The input already points at its description and its error.
  const input = html.match(/<input[^>]*name="email"[^>]*>/)?.[0] ?? ''
  const ids = input.match(/aria-describedby="([^"]+)"/)?.[1]?.split(' ') ?? []
  expect(ids).toHaveLength(2)
  for (const id of ids) expect(html).toContain(`id="${id}"`)
  expect(html).not.toContain('role="dialog"')
  // Every slide, and an indicator for each page: two slides at a time, the last page ends at the
  // fifth slide.
  expect(html).toContain('aria-label="Server slides"')
  expect(html).toContain('aria-label="2 of 5"')
  expect(html).toContain('aria-label="Go to slide 3"')
  expect(html).not.toContain('aria-label="Go to slide 4"')
})

test('hydrates without a mismatch and works', async ({ page }) => {
  await expect(page.getByRole('dialog', { name: 'Open at first' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('combobox', { name: 'City' }).click()
  await page.getByRole('option', { name: 'Toshkent' }).click()
  await expect(page.getByRole('combobox', { name: 'City' })).toHaveText('Toshkent')
  await page.getByText('I agree').click()
  await expect(page.getByRole('checkbox', { name: 'I agree' })).not.toBeChecked()
  await page.getByRole('radio', { name: 'Samarqand' }).check({ force: true })
  await expect(page.getByRole('radio', { name: 'Toshkent' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Actions' }).click()
  await page.getByRole('menuitem', { name: 'Samarqand' }).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save' }).hover()
  await expect(page.getByRole('tooltip')).toHaveText('Saves it')
  await page.getByRole('button', { name: 'Ask' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Notifications (Alt+T)' })).toBeEmpty()
  const slides = page.getByRole('region', { name: 'Server slides' })
  await expect(slides.getByRole('button', { name: /^Go to slide/ })).toHaveCount(3)
  await slides.getByRole('button', { name: 'Next slide' }).click()
  await expect(slides.getByRole('button', { name: 'Go to slide 2' })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await page.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Server title' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('tab', { name: 'More' }).click()
  await expect(page.getByRole('tabpanel')).toHaveText('Second panel')
  await expect(page.getByRole('img', { name: 'Server Avatar' })).toHaveText('SA')
  await expect(page.getByRole('link', { name: 'Page 5' })).toHaveAttribute('href', '?page=5')
  const visited = page.getByRole('group', { name: 'Visited' })
  await visited.getByText('Toshkent').click()
  await expect(visited.getByRole('checkbox', { checked: true })).toHaveCount(2)
  const guests = page.getByRole('spinbutton', { name: 'Guests' })
  await expect(guests).toHaveValue('2')
  await page.getByRole('button', { name: 'Increase' }).click()
  await expect(guests).toHaveValue('3')
  const phone = page.getByRole('textbox', { name: 'Phone' })
  await phone.evaluate((el: HTMLInputElement) => {
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  })
  await phone.press('Backspace')
  await expect(phone).toHaveValue('+998 (90) 123-45-6')
  const pin = page.getByRole('group', { name: 'Server code' }).getByRole('textbox')
  await page.getByText('Server code').click()
  await page.keyboard.type('34')
  await expect(pin.nth(3)).toHaveValue('4')
  const town = page.getByRole('combobox', { name: 'Server town' })
  await expect(town).toHaveValue('Samarqand')
  await town.fill('tosh')
  await expect(page.getByRole('option', { name: 'Toshkent' })).toHaveAttribute(
    'data-highlighted',
    '',
  )
  await page.keyboard.press('Enter')
  await expect(town).toHaveValue('Toshkent')
  const towns = page.getByRole('combobox', { name: 'Server places' })
  await expect(towns).toHaveText('Toshkent, Samarqand')
  await towns.click()
  await page.getByRole('option', { name: 'Toshkent' }).click()
  await page.keyboard.press('Escape')
  await expect(towns).toHaveText('Samarqand')
  const day = page.getByLabel('Server day')
  await expect(day).toHaveValue('12/18/2026')
  await day.fill('12/20/2026')
  await day.press('Enter')
  await expect(page.locator('input[type="hidden"][name="day"]')).toHaveValue('2026-12-20')
  const upload = page.locator('input[type="file"][name="file"]')
  await upload.setInputFiles({
    name: 'a.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('x'),
  })
  await expect(page.getByText('a.pdf', { exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Server page')
  await expect(page.getByRole('progressbar', { name: 'Server progress' })).toHaveAttribute(
    'aria-valuetext',
    '60%',
  )
})

test.describe('with the clock of the browser on January 5, 2027', () => {
  test.use({ today: '2027-01-05T12:00:00+05:00' })

  test('a calendar drawn on the server hydrates, marks today and takes the keys', async ({
    page,
    request,
    baseURL,
  }) => {
    const html = await (await request.get(baseURL ?? '')).text()
    expect(html).not.toContain('aria-current="date"')
    const grid = page.getByRole('grid', { name: 'January 2027' })
    await expect(grid.locator('[aria-current="date"]')).toHaveAttribute('data-date', '2027-01-05')
    const tuesday = grid.getByRole('button', { name: 'Tuesday, January 5, 2027, 1 event' })
    await tuesday.click()
    await page.keyboard.press('ArrowRight')
    await expect(
      grid.getByRole('button', { name: 'Wednesday, January 6, 2027', exact: true }),
    ).toBeFocused()
  })
})
