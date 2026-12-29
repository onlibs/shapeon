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

test('the kit page: the trigger of a popover with a tooltip looks like the other buttons', async ({
  page,
  browserName,
}) => {
  test.skip(
    !test.info().project.name.startsWith('vue') || browserName !== 'chromium',
    'One page, one browser.',
  )
  await page.goto('/kit.html')
  const trigger = page.getByRole('button', { name: 'Saralash', exact: true })
  await expect(trigger).toHaveAttribute('data-shapeon', 'popover-trigger tooltip-trigger')
  const look = (button: typeof trigger) =>
    button.evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.borderTopWidth, style.borderRadius, style.paddingInlineStart, style.minHeight]
    })
  expect(await look(trigger)).toEqual(
    await look(page.getByRole('button', { name: 'Yuklab olish', exact: true })),
  )
  await trigger.click()
  const panel = page.getByRole('dialog', { name: 'Saralash' })
  await expect(panel).toHaveAccessibleDescription('Roʻyxatda faqat shular qoladi.')
  const { violations } = await new AxeBuilder({ page }).include('[role=dialog]').analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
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
  // Polled: the popup is placed and fades in over a few frames.
  await expect.poll(() => onTop(option)).toBe(true)
  const picked = (await option.textContent())?.trim() ?? ''
  await option.click()
  await expect(dialog).toBeVisible()
  await expect(region).toHaveValue(picked)

  await dialog.getByRole('button', { name: /kalendar/i }).click()
  const calendar = page.getByRole('grid').first()
  await expect(calendar).toBeVisible()
  await expect.poll(() => onTop(calendar)).toBe(true)
  await calendar.getByRole('button', { name: /15/ }).first().click()
  await expect(dialog).toBeVisible()
})

test('the kit page: the clear button of a select lies before its chevron, and the value stops short of it', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.goto('/kit.html')
  const trigger = page.getByRole('combobox', { name: 'Shahar' })
  const clear = page
    .locator('[data-shapeon~="select-root"]', { has: trigger })
    .getByRole('button', { name: 'Tozalash' })
  await expect(clear).toBeVisible()
  const rect = async (locator: ReturnType<typeof page.locator>) => {
    const found = await locator.boundingBox()
    if (!found) throw new Error('not on the page')
    return found
  }
  const box = await rect(trigger)
  const button = await rect(clear)
  // Inside the trigger, centred on it.
  expect(button.x).toBeGreaterThan(box.x)
  expect(button.x + button.width).toBeLessThan(box.x + box.width)
  expect(Math.abs(button.y + button.height / 2 - (box.y + box.height / 2))).toBeLessThan(1)
  // The chevron is after the button, and the value ends before it.
  const chevron = await trigger.evaluate((el) => {
    const after = getComputedStyle(el, '::after')
    const end = el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).paddingRight)
    return { start: end - parseFloat(after.width), end }
  })
  expect(button.x + button.width).toBeLessThanOrEqual(chevron.start)
  const value = await rect(trigger.locator('[data-shapeon~="select-value"]'))
  expect(value.x + value.width).toBeLessThanOrEqual(button.x)
  // A click on it empties the select and does not open the list.
  await clear.click()
  await expect(trigger).toHaveText('Tanlang')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(clear).toBeHidden()
  // While the list is open, it closes the list too, and the focus is back on the trigger.
  await trigger.click()
  await page.getByRole('option').first().click()
  await trigger.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await clear.click()
  await expect(trigger).toHaveText('Tanlang')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('the kit page: a disabled control fades as a whole, once, also a box with an input inside', async ({
  page,
  browserName,
}) => {
  test.skip(
    !test.info().project.name.startsWith('vue') || browserName !== 'chromium',
    'One page, one browser.',
  )
  await page.goto('/kit.html')
  const card = page.locator('section', { hasText: 'Oʻchiq maydonlar' })
  // `input` alone: the input inside a PasswordInput is an `input` too.
  const look = (part: string) =>
    card
      .locator(part === 'input' ? '[data-shapeon="input"]' : `[data-shapeon~="${part}"]`)
      .evaluate((el) => {
        const fade = (node: Element) => Number(getComputedStyle(node).opacity)
        // How faded the parts inside are, counting every box around them up to the control.
        const inside = [...el.querySelectorAll('input:not([type=hidden]), button')].map((node) => {
          let total = 1
          for (let at: Element | null = node; at && at !== el; at = at.parentElement)
            total *= fade(at)
          return total
        })
        return { box: fade(el), cursor: getComputedStyle(el).cursor, inside }
      })
  for (const part of ['input', 'select-trigger']) {
    expect(await look(part), part).toMatchObject({ box: 0.55, cursor: 'not-allowed' })
  }
  for (const part of [
    'combobox-control',
    'date-picker-control',
    'number-input-control',
    'password-input-root',
    'time-input-control',
  ]) {
    const { box, cursor, inside } = await look(part)
    expect({ box, cursor }, part).toEqual({ box: 0.55, cursor: 'not-allowed' })
    expect(inside.length, part).toBeGreaterThan(0)
    for (const fade of inside) expect(fade, part).toBe(1)
  }
})

test('the kit page: each way a skeleton moves, tuned by its variables, and still where motion is reduced', async ({
  page,
  browserName,
}) => {
  test.skip(
    !test.info().project.name.startsWith('vue') || browserName !== 'chromium',
    'One page, one browser.',
  )
  await page.goto('/kit.html')
  const look = (kind: string) =>
    page.locator(`[data-skeleton="${kind}"] [data-shapeon~="skeleton"]`).evaluate((el) => {
      const own = getComputedStyle(el)
      const after = getComputedStyle(el, '::after')
      return {
        animation: own.animationName,
        after: after.content === 'none' ? undefined : after.animationName,
        attachment: own.backgroundAttachment,
        image: own.backgroundImage === 'none' ? 'none' : 'gradient',
        flow: own.getPropertyValue('--shapeon-skeleton-flow').trim(),
      }
    })
  expect(await look('wave')).toMatchObject({ animation: 'none', after: 'shapeon-skeleton-wave' })
  expect(await look('shimmer')).toMatchObject({
    animation: 'shapeon-skeleton-shimmer',
    attachment: 'fixed',
    image: 'gradient',
  })
  expect(await look('breathe')).toMatchObject({ animation: 'shapeon-skeleton-breathe' })
  expect(await look('none')).toMatchObject({ animation: 'none', after: undefined })
  expect(await look('wave')).toMatchObject({ flow: '1' })
  // The light goes the way of reading, and the app's angle and width are used.
  const wave = page.locator('[data-skeleton="wave"]')
  await wave.evaluate((el) => {
    el.setAttribute('dir', 'rtl')
    el.setAttribute('style', '--shapeon-skeleton-angle: 115deg; --shapeon-skeleton-band: 20%')
  })
  expect(await look('wave')).toMatchObject({ flow: '-1' })
  expect(
    await wave
      .locator('[data-shapeon~="skeleton"]')
      .evaluate((el) => getComputedStyle(el, '::after').backgroundImage),
  ).toMatch(/^linear-gradient\(115deg, .* 40%, .* 50%, .* 60%\)$/)
  // Less motion: every kind still, and no light left standing as a stripe.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const kind of ['wave', 'shimmer', 'breathe', 'none'])
    expect(await look(kind), kind).toMatchObject({ animation: 'none' })
  expect(await look('wave')).toMatchObject({ after: 'none' })
  expect(await look('shimmer')).toMatchObject({ image: 'none' })
})

test('a cascade select: levels side by side, one at a time on a narrow screen', async ({
  page,
}) => {
  test.skip(!test.info().project.name.startsWith('vue'), 'The kit page is in Vue.')
  await page.goto('/kit.html')
  const address = page.getByRole('combobox', { name: 'Manzil', exact: true })
  // Its own back button: the steps of the page have an "Orqaga" too.
  const back = page
    .locator('[data-shapeon~="cascade-select-content"]')
    .getByRole('button', { name: 'Orqaga' })
  await address.click()
  // Its value's levels open, side by side.
  for (const name of ['Manzil', 'Toshkent', 'Chilonzor'])
    await expect(page.getByRole('listbox', { name, exact: true })).toBeVisible()
  await expect(back).toBeHidden()
  await page.keyboard.press('Escape')

  await page.setViewportSize({ width: 390, height: 800 })
  await address.click()
  // Only the last level, with a back button that goes up a level.
  await expect(page.getByRole('listbox', { name: 'Chilonzor', exact: true })).toBeVisible()
  await expect(page.getByRole('listbox', { name: 'Toshkent', exact: true })).toBeHidden()
  await back.click()
  await expect(page.getByRole('listbox', { name: 'Toshkent', exact: true })).toBeVisible()
  await expect(page.getByRole('listbox', { name: 'Chilonzor', exact: true })).toHaveCount(0)
  // The levels fit the screen.
  const box = await page.locator('[data-shapeon~="cascade-select-content"]').boundingBox()
  expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true)
})
