import AxeBuilder from '@axe-core/playwright'
import type { Locator } from '@playwright/test'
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

test('the kit page: the check of a step that is done stands in the middle of its circle', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.goto('/kit.html')
  const indicator = page.locator('[data-shapeon~="steps-indicator"][data-state="complete"]').first()
  await expect(indicator).toBeVisible()
  const box = await indicator.boundingBox()
  if (!box) throw new Error('the indicator has no box')
  // The check is a mask, not an element: it is found in a picture of the circle, as its light
  // pixels on the dark accent, and their middle is compared with the circle's.
  const picture = (await indicator.screenshot()).toString('base64')
  const offset = await page.evaluate(
    async ({ data, width }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${data}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')
      if (!context) return null
      context.drawImage(image, 0, 0)
      const pixels = context.getImageData(0, 0, image.width, image.height).data
      const middle = { x: image.width / 2, y: image.height / 2 }
      let top = Number.POSITIVE_INFINITY
      let bottom = Number.NEGATIVE_INFINITY
      let left = Number.POSITIVE_INFINITY
      let right = Number.NEGATIVE_INFINITY
      for (let y = 0; y < image.height; y++) {
        for (let x = 0; x < image.width; x++) {
          // Inside the circle only: the page around it is light too.
          if (Math.hypot(x + 0.5 - middle.x, y + 0.5 - middle.y) > middle.x * 0.8) continue
          const at = (y * image.width + x) * 4
          if ((pixels[at] ?? 0) + (pixels[at + 1] ?? 0) + (pixels[at + 2] ?? 0) < 600) continue
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
          left = Math.min(left, x)
          right = Math.max(right, x)
        }
      }
      if (top > bottom) return null
      const scale = image.width / width
      return {
        x: ((left + right + 1) / 2 - middle.x) / scale,
        y: ((top + bottom + 1) / 2 - middle.y) / scale,
      }
    },
    { data: picture, width: box.width },
  )
  expect(offset).not.toBeNull()
  expect(Math.abs(offset?.x ?? 99)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(offset?.y ?? 99)).toBeLessThanOrEqual(1.5)
})

test('the kit page: a calendar bar reaches across its days, and a day grows to hold all it opens', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="month"]')
  const day = (date: string) => calendar.locator(`[role="gridcell"][data-date="${date}"]`)
  const box = async (element: ReturnType<typeof day>) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  await calendar.scrollIntoViewIfNeeded()
  // The trip is Friday to Sunday in one week: one bar from the first day to the last.
  const bar = await box(day('2027-01-08').locator('[data-shapeon~="calendar-event"]'))
  const friday = await box(day('2027-01-08'))
  const sunday = await box(day('2027-01-10'))
  expect(Math.abs(bar.x - friday.x - 3)).toBeLessThanOrEqual(1)
  expect(Math.abs(bar.x + bar.width - (sunday.x + sunday.width - 2))).toBeLessThanOrEqual(1)
  expect(bar.y).toBeGreaterThan(friday.y)
  expect(bar.y + bar.height).toBeLessThanOrEqual(friday.y + friday.height)
  // Four events on Tuesday: two, and the button for the rest under them, all inside the day.
  const tuesday = day('2027-01-05')
  const items = tuesday.locator('[data-shapeon~="calendar-event"], [data-shapeon~="calendar-more"]')
  await expect(items).toHaveCount(3)
  const more = tuesday.locator('[data-shapeon~="calendar-more"]')
  const rows = async () => {
    const all = await items.evaluateAll((found) =>
      found.map((one) => {
        const { top, bottom } = one.getBoundingClientRect()
        return { top, bottom }
      }),
    )
    const cell = await box(tuesday)
    for (const [at, one] of all.entries()) {
      expect(one.top).toBeGreaterThan(cell.y)
      expect(one.bottom).toBeLessThanOrEqual(cell.y + cell.height)
      // Each under the one before, none over another.
      if (at) expect(one.top).toBeGreaterThanOrEqual(all[at - 1]?.bottom ?? 0)
    }
    return all.length
  }
  expect(await rows()).toBe(3)
  // The name first, cut if it must be; the time at the end of the event.
  const lunch = items.nth(1)
  const time = await box(lunch.locator('[data-shapeon~="calendar-event-time"]'))
  const title = await box(lunch.locator('[data-shapeon~="calendar-event-title"]'))
  const whole = await box(lunch)
  expect(title.x).toBeLessThan(time.x)
  expect(whole.x + whole.width - (time.x + time.width)).toBeLessThanOrEqual(8)
  const height = (await box(tuesday)).height
  await more.click()
  await expect(items).toHaveCount(5)
  expect(await rows()).toBe(5)
  expect((await box(tuesday)).height).toBeGreaterThan(height)
})

test('the kit page: a week puts events at their times, side by side, under a head that stays', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const grid = calendar.getByRole('grid')
  const column = (date: string) =>
    calendar.locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  const event = (name: string) => calendar.getByRole('button', { name: new RegExp(`^${name},`) })
  const box = async (element: ReturnType<typeof column>) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  await calendar.scrollIntoViewIfNeeded()
  const tuesday = await box(column('2027-01-05'))
  const hour = tuesday.height / 24
  // Each hour as tall as the kit makes it: nothing squeezes the times to fit the grid.
  expect(hour).toBeCloseTo(48, 0)
  // The times open at the start of work: nine is at the top, under the head and the row of whole days.
  const head = await box(calendar.locator('[data-shapeon~="calendar-head"]'))
  const row = await box(calendar.locator('[data-shapeon~="calendar-week"]'))
  const plan = await box(event('Reja'))
  expect(Math.abs(plan.y - (row.y + row.height))).toBeLessThanOrEqual(2)
  // From nine to ten: an hour tall, at its hour of the column.
  expect(Math.abs(plan.y - tuesday.y - 9 * hour)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(plan.height - hour)).toBeLessThanOrEqual(1.5)
  // The review of the code overlaps it: each in half of the day, side by side.
  const code = await box(event('Kod koʻrigi'))
  expect(Math.abs(code.y - tuesday.y - 9.5 * hour)).toBeLessThanOrEqual(1.5)
  expect(plan.x).toBeLessThan(code.x)
  expect(plan.x + plan.width).toBeLessThanOrEqual(code.x + 1)
  expect(code.x + code.width).toBeLessThanOrEqual(tuesday.x + tuesday.width)
  expect(Math.abs(plan.width - tuesday.width / 2)).toBeLessThanOrEqual(4)
  // The night is in two days: to the end of Wednesday, and from the start of Thursday.
  const night = event('Tungi navbat')
  await expect(night).toHaveCount(2)
  const thursday = await box(column('2027-01-07'))
  const late = await box(night.first())
  expect(Math.abs(late.y + late.height - (tuesday.y + tuesday.height))).toBeLessThanOrEqual(1.5)
  expect(Math.abs((await box(night.nth(1))).y - thursday.y)).toBeLessThanOrEqual(1.5)
  // Now, at noon: a line in the column of today only.
  const now = calendar.locator('[data-shapeon~="calendar-now"]')
  await expect(now).toHaveCount(1)
  const line = await box(now)
  expect(Math.abs(line.y - tuesday.y - 12 * hour)).toBeLessThanOrEqual(2)
  expect(Math.abs(line.x - tuesday.x)).toBeLessThanOrEqual(2)
  // The trip is a bar of whole days above the times, from Friday to Sunday.
  const trip = await box(event('Samarqand safari'))
  const friday = await box(column('2027-01-08'))
  const sunday = await box(column('2027-01-10'))
  expect(trip.y).toBeGreaterThanOrEqual(row.y)
  expect(trip.y + trip.height).toBeLessThanOrEqual(row.y + row.height)
  expect(Math.abs(trip.x - friday.x - 3)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(trip.x + trip.width - (sunday.x + sunday.width - 2))).toBeLessThanOrEqual(1.5)
  // Down to the evening: the head stays where it was, and the hours go under it.
  await grid.evaluate((element) => element.scrollBy(0, element.clientHeight))
  expect((await box(calendar.locator('[data-shapeon~="calendar-head"]'))).y).toBeCloseTo(head.y, 0)
  expect((await box(event('Reja'))).y).toBeLessThan(head.y)
})

test('the kit page: the number of today in the head of a week is on the accent, and a ring round a number stays in the head', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const number = (date: string) =>
    calendar.locator(
      `[data-shapeon~="calendar-day-header"] [data-shapeon~="calendar-day-number"][data-date="${date}"]`,
    )
  await calendar.scrollIntoViewIfNeeded()
  const look = (date: string) =>
    number(date).evaluate((element) => {
      const style = getComputedStyle(element)
      const probe = document.createElement('span')
      probe.style.color = 'var(--shapeon-color-accent-fg)'
      element.append(probe)
      const accent = getComputedStyle(probe).color
      probe.remove()
      return { color: style.color, background: style.backgroundColor, accent }
    })
  // Today: the colour made for the accent, never the colour of the page's words on it.
  const today = await look('2027-01-05')
  expect(today.background).not.toBe('rgba(0, 0, 0, 0)')
  expect(today.color).toBe(today.accent)
  expect(today.color).not.toBe(today.background)
  // Another day keeps the words' colour, on nothing.
  const other = await look('2027-01-06')
  expect(other.background).toBe('rgba(0, 0, 0, 0)')
  expect(other.color).not.toBe(other.accent)
  // The keys' ring round a number, today's and another's, is whole inside the head of its day,
  // also on a page whose lines are tall, as a theme of docs sets them.
  await page.evaluate(() => {
    document.body.style.lineHeight = '24px'
  })
  for (const date of ['2027-01-05', '2027-01-06']) {
    await number(date).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowLeft')
    await expect(number(date)).toBeFocused()
    const ring = await number(date).evaluate((element) => {
      const style = getComputedStyle(element)
      const reach = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth)
      const own = element.getBoundingClientRect()
      const head = element.closest('[data-shapeon~="calendar-day-header"]')?.getBoundingClientRect()
      return {
        style: style.outlineStyle,
        top: own.top - reach,
        bottom: own.bottom + reach,
        headTop: head?.top ?? Number.NaN,
        headBottom: head?.bottom ?? Number.NaN,
      }
    })
    expect(ring.style).toBe('solid')
    expect(ring.top).toBeGreaterThanOrEqual(ring.headTop)
    expect(ring.bottom).toBeLessThanOrEqual(ring.headBottom - 1)
  }
})

test('the kit page: the delete button of an event shows where the keys or the mouse are, and deletes it', async ({
  page,
  browser,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const event = (name: string) => calendar.getByRole('button', { name: new RegExp(`^${name},`) })
  const cross = (name: string) =>
    event(name).first().locator('[data-shapeon~="calendar-event-delete"]')
  const opacity = (name: string) => () =>
    cross(name).evaluate((one) => getComputedStyle(one).opacity)
  await calendar.scrollIntoViewIfNeeded()
  await expect.poll(opacity('Reja')).toBe('0')
  // The keys on an event, with no mouse before: its button shows.
  await event('Reja').focus()
  await expect.poll(opacity('Reja')).toBe('1')
  await expect.poll(opacity('Kod koʻrigi')).toBe('0')
  await event('Kod koʻrigi').hover()
  await expect.poll(opacity('Kod koʻrigi')).toBe('1')
  // At the top of its end, as tall as a row of the days, with the close icon in it.
  const own = await event('Kod koʻrigi').boundingBox()
  const button = await cross('Kod koʻrigi').boundingBox()
  if (!own || !button) throw new Error('not on the screen')
  expect(Math.abs(button.x + button.width - (own.x + own.width))).toBeLessThanOrEqual(1.5)
  expect(Math.abs(button.y - own.y)).toBeLessThanOrEqual(1.5)
  expect(button.width).toBeCloseTo(22, 0)
  // The icon is drawn: a box of its own, the close icon as its mask.
  const icon = await cross('Kod koʻrigi').evaluate((one) => {
    const before = getComputedStyle(one, '::before')
    return { content: before.content, mask: before.maskImage || before.webkitMaskImage }
  })
  expect(icon.content).not.toBe('none')
  expect(icon.mask).toContain('svg')
  await cross('Kod koʻrigi').click()
  await expect(event('Kod koʻrigi')).toHaveCount(0)
  await expect(calendar.locator('[data-shapeon~="calendar-status"]')).toHaveText(
    /^Kod koʻrigi o‘chirildi: /u,
  )
  // The edge of an event stays the edge's, hidden button or not: the foot of a short event in the
  // times, and in a month the end of an event of whole days. Only this calendar moves events, so
  // only its events have edges, in whichever view it is.
  const under = (name: string, corner: 'end' | 'foot') =>
    page
      .locator(
        `[data-shapeon~="calendar-event"][aria-label^="${name},"]:has(> [data-shapeon~="calendar-event-resize"])`,
      )
      .first()
      .evaluate((one, at) => {
        one.scrollIntoView({ block: 'center' })
        const edge = one.getBoundingClientRect()
        const y = at === 'end' ? edge.top + edge.height / 2 : edge.bottom - 6
        const found = document.elementFromPoint(edge.right - 2, y)
        return found?.getAttribute('data-shapeon') ?? null
      }, corner)
  expect(await under('Kelishuv', 'foot')).toBe('calendar-event-resize')
  await calendar.getByRole('button', { name: 'Oy', exact: true }).click()
  expect(await under('Dam olish kuni', 'end')).toBe('calendar-event-resize')
  expect(await under('Samarqand safari', 'end')).toBe('calendar-event-resize')
  // With no mouse, as on a phone, it shows always, and the words of the event stop before it. The
  // media `hover` is not emulated by itself: a phone of Chromium has none (Firefox has no phones).
  if (testInfo.project.name.endsWith('chromium')) {
    const phone = await browser.newContext({ hasTouch: true, isMobile: true })
    try {
      const touch = await phone.newPage()
      await touch.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
      await touch.goto(new URL('/kit.html', page.url()).href)
      const night = touch
        .locator('[data-shapeon~="calendar-root"][data-view="week"]')
        .getByRole('button', { name: /^Tungi navbat,/ })
        .first()
      const mark = night.locator('[data-shapeon~="calendar-event-delete"]')
      await expect.poll(() => mark.evaluate((one) => getComputedStyle(one).opacity)).toBe('1')
      expect(await night.evaluate((one) => getComputedStyle(one).paddingInlineEnd)).toBe('22px')
    } finally {
      await phone.close()
    }
  }
})

test('the kit page: a click on an event opens its editor over the middle of the calendar', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const event = (name: string) => calendar.getByRole('button', { name: new RegExp(`^${name},`) })
  await calendar.scrollIntoViewIfNeeded()
  await event('Reja').first().click()
  const editor = calendar.getByRole('dialog', { name: 'Tadbirni tahrirlash' })
  const field = editor.getByRole('textbox', { name: 'Nomi' })
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Reja')
  await expect(editor.getByRole('button')).toHaveText(['Saqlash', 'O‘chirish', 'Bekor qilish'])
  // A card over the middle of the calendar, as the dialog of a new event; the field across it.
  const root = await calendar.boundingBox()
  const card = await editor.boundingBox()
  const line = await field.boundingBox()
  if (!root || !card || !line) throw new Error('not on the screen')
  expect(Math.abs(card.x + card.width / 2 - (root.x + root.width / 2))).toBeLessThanOrEqual(2)
  expect(card.y).toBeGreaterThanOrEqual(root.y)
  expect(card.y + card.height).toBeLessThanOrEqual(root.y + root.height)
  expect(line.width).toBeGreaterThan(card.width * 0.7)
  const look = await editor.evaluate((one) => {
    const style = (part: string) =>
      getComputedStyle(one.querySelector(`[data-shapeon~="calendar-editor-${part}"]`) as Element)
    const probe = document.createElement('span')
    probe.style.color = 'var(--shapeon-color-danger-text)'
    one.append(probe)
    const danger = getComputedStyle(probe).color
    probe.style.color = 'var(--shapeon-color-accent)'
    const accent = getComputedStyle(probe).color
    probe.remove()
    return {
      position: getComputedStyle(one).position,
      shadow: getComputedStyle(one).boxShadow,
      save: style('submit').backgroundColor,
      remove: style('delete').color,
      cancel: style('cancel').backgroundColor,
      danger,
      accent,
    }
  })
  expect(look.position).toBe('absolute')
  expect(look.shadow).not.toBe('none')
  expect(look.save).toBe(look.accent)
  expect(look.remove).toBe(look.danger)
  expect(look.cancel).toBe('rgba(0, 0, 0, 0)')
  await field.fill('Reja 2')
  await editor.getByRole('button', { name: 'Saqlash' }).click()
  await expect(editor).toHaveCount(0)
  await expect(event('Reja 2')).toHaveCount(1)
  await expect(calendar.locator('[data-shapeon~="calendar-status"]')).toHaveText('Reja 2 saqlandi.')
})

test('the kit page: a year puts its months side by side, with a dot under each busy day', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  // The month of the page becomes a year: a card of its own would slow every check of the page.
  const calendar = page.locator('[data-shapeon~="calendar-root"]').first()
  await calendar.scrollIntoViewIfNeeded()
  const year = calendar.getByRole('button', { name: 'Yil', exact: true })
  await year.click()
  await expect(calendar).toHaveAttribute('data-view', 'year')
  // Axe on the year, in the light mode of the kit. The pointer stays on the pressed button: under
  // it, the button keeps the colours it is pressed with.
  const { violations } = await new AxeBuilder({ page })
    .include('[data-shapeon~="calendar-root"][data-view="year"]')
    .analyze()
  expect(violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.html}`))).toEqual(
    [],
  )
  const months = calendar.getByRole('grid')
  await expect(months).toHaveCount(12)
  const boxes = await months.evaluateAll((all) =>
    all.map((one) => {
      const box = one.getBoundingClientRect()
      return { top: Math.round(box.top), left: box.left, right: box.right, height: box.height }
    }),
  )
  // Side by side in rows, each as tall as the others: six weeks in every month.
  expect(boxes[1]?.top).toBe(boxes[0]?.top)
  expect(boxes[1]?.left).toBeGreaterThan(boxes[0]?.right ?? 0)
  expect(new Set(boxes.map((one) => Math.round(one.height))).size).toBe(1)
  const grid = calendar.locator('[data-shapeon~="calendar-grid"]')
  expect(await grid.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(false)
  // The days of the months around are empty cells: no number, no button.
  const january = months.first()
  await expect(january.locator('[data-outside] [data-shapeon~="calendar-day-number"]')).toHaveCount(
    0,
  )
  // A dot under the number of a busy day, in its colour; none under a free day.
  const number = (date: string) =>
    calendar.locator(`[role="gridcell"][data-date="${date}"] [data-shapeon~="calendar-day-number"]`)
  const dot = (date: string) =>
    number(date).evaluate((element) => {
      const after = getComputedStyle(element, '::after')
      // The dot is its border: as wide as both sides of it.
      const width =
        Number.parseFloat(after.width) +
        Number.parseFloat(after.borderLeftWidth) +
        Number.parseFloat(after.borderRightWidth)
      return { content: after.content, width, color: after.borderTopColor }
    })
  const busy = await dot('2027-01-08')
  expect(busy.content).toBe('""')
  expect(busy.width).toBe(4)
  expect(busy.color).toBe(
    await number('2027-01-08').evaluate((element) => getComputedStyle(element).color),
  )
  expect((await dot('2027-01-04')).content).toBe('none')
  // Today is marked as in a month, with its dot in the colour it is written in.
  const today = await dot('2027-01-05')
  expect(today.color).toBe(
    await number('2027-01-05').evaluate((element) => getComputedStyle(element).color),
  )
})

test('the kit page: a drag moves an event, its foot makes it longer, and empty times make a new one', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const column = (date: string) =>
    calendar.locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  const event = (where: ReturnType<typeof column>, name: string) =>
    where.getByRole('button', { name: new RegExp(`^${name},`) })
  const box = async (element: ReturnType<typeof column>) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  await calendar.scrollIntoViewIfNeeded()
  const tuesday = await box(column('2027-01-05'))
  const wednesday = await box(column('2027-01-06'))
  const hour = tuesday.height / 24
  // Reja, from nine to ten on Tuesday, taken by its middle to Wednesday, an hour later.
  const plan = await box(event(column('2027-01-05'), 'Reja'))
  const from = { x: plan.x + plan.width / 2, y: plan.y + plan.height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(wednesday.x + wednesday.width / 2, from.y + hour, { steps: 10 })
  // While it is held, it is drawn where it would go.
  await expect(event(column('2027-01-06'), 'Reja')).toHaveAttribute('data-dragging', '')
  await expect(event(column('2027-01-05'), 'Reja')).toHaveCount(0)
  await page.mouse.up()
  const moved = event(column('2027-01-06'), 'Reja')
  await expect(moved).toHaveAccessibleName(/^Reja, 10:00 . 11:00$/)
  await expect(moved).not.toHaveAttribute('data-dragging', '')
  const at = await box(moved)
  expect(Math.abs(at.y - wednesday.y - 10 * hour)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(at.height - hour)).toBeLessThanOrEqual(1.5)

  // Tushlik, at noon: its foot, drawn at the end of its half hour, pulled an hour down.
  const lunch = event(column('2027-01-05'), 'Tushlik')
  const foot = await box(lunch.locator('[data-shapeon~="calendar-event-resize"]'))
  await page.mouse.move(foot.x + foot.width / 2, foot.y + foot.height / 2)
  await page.mouse.down()
  await page.mouse.move(foot.x + foot.width / 2, foot.y + foot.height / 2 + hour, { steps: 10 })
  await page.mouse.up()
  await expect(lunch).toHaveAccessibleName(/^Tushlik, 12:00 . 13:00$/)
  expect(Math.abs((await box(lunch)).height - hour)).toBeLessThanOrEqual(1.5)

  // On empty Saturday, from two to half past three: the outline while it is drawn, then the event.
  const saturday = await box(column('2027-01-09'))
  await page.mouse.move(saturday.x + saturday.width / 2, saturday.y + 14 * hour + 4)
  await page.mouse.down()
  await page.mouse.move(saturday.x + saturday.width / 2, saturday.y + 15.5 * hour - 4, {
    steps: 10,
  })
  await expect(column('2027-01-09').locator('[data-draft]')).toHaveCount(1)
  await page.mouse.up()
  // Its name is asked in a dialog over the middle of the calendar.
  const dialog = calendar.getByRole('dialog', { name: 'Yangi tadbir' })
  await expect(dialog.getByRole('textbox', { name: 'Nomi' })).toBeFocused()
  // A card of at most 22rem, over the middle of the calendar both ways, not under its grid.
  const asked = await box(dialog)
  const whole = await box(calendar)
  expect(asked.width).toBeLessThanOrEqual(22 * 16 + 0.5)
  expect(Math.abs(asked.x + asked.width / 2 - (whole.x + whole.width / 2))).toBeLessThanOrEqual(1.5)
  expect(Math.abs(asked.y + asked.height / 2 - (whole.y + whole.height / 2))).toBeLessThanOrEqual(
    1.5,
  )
  await page.keyboard.type('Qahva')
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(column('2027-01-09').locator('[data-draft]')).toHaveCount(0)
  await expect(event(column('2027-01-09'), 'Qahva')).toHaveAccessibleName(/^Qahva, 14:00 . 15:30$/)
})

test('the kit page: a short event in the times keeps its name in sight, and its time is what is cut', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  await calendar.scrollIntoViewIfNeeded()
  const box = async (element: ReturnType<typeof calendar.locator>) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  // Half an hour: room for one line, which is its name.
  const sync = calendar
    .locator('[data-shapeon~="calendar-column"][data-date="2027-01-06"]')
    .getByRole('button', { name: /^Kelishuv,/ })
  const whole = await box(sync)
  const title = await box(sync.locator('[data-shapeon~="calendar-event-title"]'))
  const line = await sync
    .locator('[data-shapeon~="calendar-event-title"]')
    .evaluate((element) => Number.parseFloat(getComputedStyle(element).lineHeight))
  expect(title.height).toBeGreaterThanOrEqual(line - 0.5)
  expect(title.y).toBeGreaterThanOrEqual(whole.y)
  expect(title.y + title.height).toBeLessThanOrEqual(whole.y + whole.height + 0.5)
  // The time is under it, cut by the event.
  const time = await box(sync.locator('[data-shapeon~="calendar-event-time"]'))
  expect(time.y).toBeGreaterThanOrEqual(title.y + title.height - 0.5)
})

test('the kit page: the time zone picker stands over the calendar, and its list scrolls to the zone the keys are on, not the page', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page
    .locator('[data-shapeon~="calendar-root"]')
    .filter({ has: page.locator('[data-shapeon~="calendar-zone-trigger"]') })
  const trigger = calendar.locator('[data-shapeon~="calendar-zone-trigger"]')
  const picker = calendar.locator('[data-shapeon~="calendar-zone-picker"]')
  const list = picker.locator('[data-shapeon~="calendar-zone-picker-list"]')
  const box = async (element: typeof trigger) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  /** Whether an element is all in sight in the list's box. */
  const inList = async (element: typeof trigger) => {
    const [outer, inner] = [await box(list), await box(element)]
    return inner.y >= outer.y - 0.5 && inner.y + inner.height <= outer.y + outer.height + 0.5
  }
  await calendar.scrollIntoViewIfNeeded()
  // At the end of the header, right before the views.
  await expect(trigger).toHaveText('Tashkent (UTC+5)')
  const header = await box(calendar.locator('[data-shapeon~="calendar-header"]'))
  const button = await box(trigger)
  const views = await box(calendar.locator('[data-shapeon~="calendar-views"]'))
  expect(button.x).toBeGreaterThan(header.x + header.width / 2)
  expect(button.x + button.width).toBeLessThanOrEqual(views.x)
  expect(views.x - (button.x + button.width)).toBeLessThan(12)
  // With the button at the bottom of the screen, the field of the list is below it: the focus
  // brings it into view. WebKit does so a little after the focus, Chromium and Firefox at once:
  // the page is read once the field is in sight.
  await trigger.evaluate((one) => one.scrollIntoView({ block: 'end' }))
  await trigger.click()
  const field = picker.locator('[data-shapeon~="calendar-zone-picker-input"]')
  await expect(field).toBeFocused()
  await expect(field).toBeInViewport({ ratio: 1 })
  const scrolled = await page.evaluate(() => window.scrollY)
  // Over the middle of the calendar, as its other dialogs.
  const whole = await box(calendar)
  const dialog = await box(picker)
  expect(Math.abs(dialog.x + dialog.width / 2 - (whole.x + whole.width / 2))).toBeLessThanOrEqual(2)
  expect(dialog.y).toBeGreaterThanOrEqual(whole.y)
  expect(dialog.y + dialog.height).toBeLessThanOrEqual(whole.y + whole.height)
  // The list scrolls in its own box, down to the zone shown, which is in the accent's colour.
  const own = list.locator('[data-current]')
  await expect(own).toHaveAttribute('aria-selected', 'true')
  expect(await list.evaluate((one) => one.scrollHeight > one.clientHeight)).toBe(true)
  expect(await list.evaluate((one) => one.scrollTop)).toBeGreaterThan(0)
  expect(await inList(own)).toBe(true)
  const look = await own.evaluate((one) => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--shapeon-color-accent-text)'
    one.append(probe)
    const accent = getComputedStyle(probe).color
    probe.remove()
    const css = getComputedStyle(one)
    const offset = one.querySelector('[data-shapeon~="calendar-zone-option-offset"]') as HTMLElement
    return {
      accent: css.color === accent,
      weight: css.fontWeight,
      highlighted: css.backgroundColor !== 'rgba(0, 0, 0, 0)',
      // The offset at the end of the row.
      offsetAtEnd:
        one.getBoundingClientRect().right - offset.getBoundingClientRect().right <
        Number.parseFloat(css.paddingRight) + 1,
    }
  })
  expect(look).toEqual({ accent: true, weight: '500', highlighted: true, offsetAtEnd: true })
  // The keys go down a page at a time: the zone they are on stays in sight, and the page does not move.
  const active = list.locator('[aria-selected="true"]')
  for (let at = 0; at < 4; at++) {
    await page.keyboard.press('PageDown')
    expect(await inList(active)).toBe(true)
  }
  for (let at = 0; at < 60; at++) await page.keyboard.press('PageUp')
  await expect(list.locator('[data-shapeon~="calendar-zone-option"]').first()).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(await list.evaluate((one) => one.scrollTop)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
  await page.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('the kit page: the hour the clocks skip is a striped band behind the events, at its times', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page
    .locator('[data-shapeon~="calendar-root"][data-view="day"]')
    .filter({ has: page.locator('[data-clock-change]') })
  const column = calendar.locator('[data-shapeon~="calendar-column"]')
  const band = column.locator('[data-shapeon~="calendar-clock-change"]')
  const shift = calendar.getByRole('button', { name: /^Navbatchilik,/ })
  await calendar.scrollIntoViewIfNeeded()
  const box = async (element: typeof band) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  expect(await band.textContent()).toBe('02:00\u00a0→ 03:00')
  await expect(band).toHaveAttribute('title', 'Soat 02:00 da vaqt 1 soat oldinga suriladi')
  // The times open at eight, below it: down to it, in the middle of the grid, to point at it.
  const grid = calendar.getByRole('grid')
  expect(await grid.evaluate((one) => one.scrollTop)).toBeGreaterThan(0)
  await band.evaluate((one) => one.scrollIntoView({ block: 'center' }))
  const day = await box(column)
  const hour = day.height / 24
  const stripe = await box(band)
  // From two to three: an hour tall, the width of the column.
  expect(Math.abs(stripe.y - day.y - 2 * hour)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(stripe.height - hour)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(stripe.x - day.x)).toBeLessThanOrEqual(1.5)
  expect(Math.abs(stripe.width - day.width)).toBeLessThanOrEqual(1.5)
  const style = await band.evaluate((one) => {
    const css = getComputedStyle(one)
    return {
      stripes: css.backgroundImage.startsWith('repeating-linear-gradient('),
      top: css.borderTopStyle,
      bottom: css.borderBottomStyle,
      events: css.pointerEvents,
      overflow: css.overflow,
      wrap: css.whiteSpace,
    }
  })
  expect(style).toEqual({
    stripes: true,
    top: 'dashed',
    bottom: 'dashed',
    events: 'none',
    overflow: 'hidden',
    wrap: 'normal',
  })
  // The shift from one to four goes across it, and is drawn over it: a click on the band is its.
  const over = await box(shift)
  expect(over.y).toBeLessThan(stripe.y)
  expect(over.y + over.height).toBeGreaterThan(stripe.y + stripe.height)
  const hit = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x as number, y as number)?.closest('button')?.textContent,
    [over.x + over.width / 2, stripe.y + stripe.height / 2],
  )
  expect(hit).toContain('Navbatchilik')
  // It is painted over the band too: the band comes first in the column.
  expect(await band.evaluate((one) => one === one.parentElement?.firstElementChild)).toBe(true)
})

test('the kit page: other time zones stand in columns at the side of the times, each hour on its line', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page
    .locator('[data-shapeon~="calendar-root"][data-view="day"]')
    .filter({ has: page.locator('[data-shapeon~="calendar-zone"]') })
  await calendar.scrollIntoViewIfNeeded()
  const box = async (element: ReturnType<typeof calendar.locator>) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  const axis = await box(calendar.locator('[data-shapeon~="calendar-axis"]'))
  const column = await box(calendar.locator('[data-shapeon~="calendar-column"]'))
  // The side is as wide as its zones: the kit's width and a column for each of the two.
  expect(axis.width).toBeCloseTo(4.25 * 16 + 2 * 3.75 * 16, 0)
  expect(Math.abs(axis.x + axis.width - column.x)).toBeLessThanOrEqual(1)
  // At noon: seven in London, two at night in New York, each in its column, all on one line.
  const noon = calendar.locator('[data-shapeon~="calendar-hour"][data-hour="12"]')
  const london = await box(noon.locator('[data-zone="Europe/London"]'))
  const york = await box(noon.locator('[data-zone="America/New_York"]'))
  await expect(noon.locator('[data-zone="Europe/London"]')).toHaveText('07:00')
  await expect(noon.locator('[data-zone="America/New_York"]')).toHaveText('02:00')
  const own = await box(noon)
  expect(london.x).toBeGreaterThanOrEqual(axis.x)
  expect(london.x + london.width).toBeLessThan(york.x)
  expect(york.x + york.width).toBeLessThan(own.x + own.width - york.width)
  for (const one of [london, york])
    expect(Math.abs(one.y + one.height / 2 - (own.y + own.height / 2))).toBeLessThanOrEqual(1)
  // The offsets in the corner end where their hours end.
  const corner = calendar.locator('[data-shapeon~="calendar-corner"]')
  await expect(corner).toHaveText('UTC UTC-5 UTC+5')
  const londonOffset = await box(corner.locator('[data-zone="Europe/London"]'))
  const yorkOffset = await box(corner.locator('[data-zone="America/New_York"]'))
  expect(
    Math.abs(londonOffset.x + londonOffset.width - (london.x + london.width)),
  ).toBeLessThanOrEqual(1)
  expect(Math.abs(yorkOffset.x + yorkOffset.width - (york.x + york.width))).toBeLessThanOrEqual(1)
  // The meeting kept in London's time shows it under its time here, inside it.
  const meeting = calendar.getByRole('button', { name: /^Londondagi uchrashuv,/ })
  await expect(meeting).toHaveText('Londondagi uchrashuv 12:00 – 13:00 07:00 – 08:00 (London)')
  const there = await box(meeting.locator('[data-shapeon~="calendar-event-zone"]'))
  const whole = await box(meeting)
  expect(there.y + there.height).toBeLessThanOrEqual(whole.y + whole.height + 0.5)
  expect(there.x + there.width).toBeLessThanOrEqual(whole.x + whole.width + 0.5)
})

test('the kit page: a time of an event that repeats, dragged, asks over the calendar which times change', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const column = (date: string) =>
    calendar.locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  const sync = (date: string) => column(date).getByRole('button', { name: /^Kelishuv,/ })
  const box = async (element: Locator) => {
    const found = await element.boundingBox()
    if (!found) throw new Error('not on the screen')
    return found
  }
  await calendar.scrollIntoViewIfNeeded()
  const wednesday = await box(column('2027-01-06'))
  const thursday = await box(column('2027-01-07'))
  const hour = wednesday.height / 24
  await sync('2027-01-06').scrollIntoViewIfNeeded()
  // Wednesday's time, taken by its middle to Thursday, an hour later.
  const time = await box(sync('2027-01-06'))
  const from = { x: time.x + time.width / 2, y: time.y + time.height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(thursday.x + thursday.width / 2, from.y + hour, { steps: 10 })
  await page.mouse.up()
  const question = calendar.getByRole('dialog', {
    name: 'Kelishuv takrorlanadi: qaysi vaqtlarini o‘zgartirish kerak?',
  })
  await expect(question).toBeVisible()
  await expect(question.getByRole('button', { name: 'Shu tadbir' })).toBeFocused()
  // It waits where it went, and the question stands over the middle of the calendar.
  await expect(sync('2027-01-07')).toHaveAttribute('aria-busy', 'true')
  const root = await box(calendar)
  const asked = await box(question)
  expect(Math.abs(asked.x + asked.width / 2 - (root.x + root.width / 2))).toBeLessThanOrEqual(2)
  expect(asked.y).toBeGreaterThanOrEqual(root.y)
  expect(asked.y + asked.height).toBeLessThanOrEqual(root.y + root.height)
  // The calendar under it waits.
  await expect(calendar.locator('[data-shapeon~="calendar-grid"]')).toHaveAttribute('inert', '')
  await question.getByRole('button', { name: 'Barcha tadbirlar' }).click()
  await expect(question).toHaveCount(0)
  // All of them a day later and an hour later: Tuesday, Thursday and Saturday at four.
  for (const date of ['2027-01-05', '2027-01-07', '2027-01-09'])
    await expect(sync(date)).toHaveAccessibleName(/^Kelishuv, 16:00 . 16:30/)
  await expect(sync('2027-01-04')).toHaveCount(0)
  // Measured again: the times scrolled to bring Wednesday's into view.
  const moved = await box(sync('2027-01-07'))
  const day = await box(column('2027-01-07'))
  expect(Math.abs(moved.y - day.y - 16 * hour)).toBeLessThanOrEqual(1.5)
})

/** Finger events sent at once: each call to the page takes longer than a hold on a busy machine. */
async function finger(target: Locator, steps: [string, { x: number; y: number }][]) {
  await target.evaluate((element, steps) => {
    for (const [type, at] of steps)
      element.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          button: type === 'pointermove' ? -1 : 0,
          buttons: type === 'pointerup' ? 0 : 1,
          clientX: at.x,
          clientY: at.y,
        }),
      )
  }, steps)
}

test('the kit page: a finger moves an event once it holds still, and its foot at once', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('vue'), 'the kit page is a Vue page')
  await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+05:00'))
  await page.goto('/kit.html')
  const calendar = page.locator('[data-shapeon~="calendar-root"][data-view="week"]')
  const column = (date: string) =>
    calendar.locator(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
  await calendar.scrollIntoViewIfNeeded()
  const tuesday = await column('2027-01-05').boundingBox()
  if (!tuesday) throw new Error('not on the screen')
  const hour = tuesday.height / 24
  const code = column('2027-01-05').getByRole('button', { name: /^Kod koʻrigi,/ })
  const at = await code.boundingBox()
  if (!at) throw new Error('not on the screen')
  const x = at.x + at.width / 2
  const y = at.y + 10
  // Moved before the hold is over, the finger scrolls: nothing is dragged.
  await finger(code, [
    ['pointerdown', { x, y }],
    ['pointermove', { x, y: y + 30 }],
  ])
  await page.waitForTimeout(350)
  await finger(code, [['pointerup', { x, y: y + 30 }]])
  await expect(code).not.toHaveAttribute('data-dragging', '')
  // Held still for a moment, it is picked up, and goes an hour later.
  await finger(code, [['pointerdown', { x, y }]])
  await expect(code).toHaveAttribute('data-dragging', '')
  await finger(code, [
    ['pointermove', { x, y: y + hour }],
    ['pointerup', { x, y: y + hour }],
  ])
  await expect(code).toHaveAccessibleName(/^Kod koʻrigi, 10:30 . 11:30$/)
  // The foot takes a finger at once: it does not scroll.
  const foot = code.locator('[data-shapeon~="calendar-event-resize"]')
  const edge = await foot.boundingBox()
  if (!edge) throw new Error('not on the screen')
  const ex = edge.x + edge.width / 2
  const ey = edge.y + edge.height / 2
  await finger(foot, [
    ['pointerdown', { x: ex, y: ey }],
    ['pointermove', { x: ex, y: ey + hour / 2 }],
    ['pointerup', { x: ex, y: ey + hour / 2 }],
  ])
  await expect(code).toHaveAccessibleName(/^Kod koʻrigi, 10:30 . 12:00$/)
})
