import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const ROW = '[data-shapeon~="carousel-item-group"]'
const carousel = (page: Page, name: string) =>
  page.getByRole('region', { name: 'Carousels' }).getByRole('region', { name, exact: true })
const next = (region: Locator) => region.getByRole('button', { name: 'Next slide' })
const prev = (region: Locator) => region.getByRole('button', { name: 'Previous slide' })
const indicators = (region: Locator) => region.locator('[data-shapeon~="carousel-indicator"]')
const state = (page: Page) => page.getByTestId('carousels-state')

/**
 * The slide that stands at the row's leading edge once the row is still, with snapping on again:
 * "Slide 3", or "Slide 1'" for a copy. "moving" while it scrolls or goes round.
 */
const landed = (region: Locator) =>
  region.locator(ROW).evaluate(
    (row) =>
      new Promise<string>((done) => {
        const from = [row.scrollLeft, row.scrollTop]
        setTimeout(() => {
          const style = getComputedStyle(row)
          if (from[0] !== row.scrollLeft || from[1] !== row.scrollTop) return done('moving')
          if (style.scrollSnapType === 'none' || style.scrollSnapType === '') return done('moving')
          const vertical = row.getAttribute('data-orientation') === 'vertical'
          const rtl = style.direction === 'rtl'
          const edge = (box: DOMRect) => (vertical ? box.top : rtl ? -box.right : box.left)
          const pad = Number.parseFloat(
            vertical ? style.paddingTop : rtl ? style.paddingRight : style.paddingLeft,
          )
          const start = edge(row.getBoundingClientRect()) + pad
          for (const slide of row.children) {
            if (Math.abs(edge(slide.getBoundingClientRect()) - start) > 2) continue
            const copy = slide.matches('[data-shapeon~="carousel-item-clone"]')
            return done(`${slide.textContent?.trim()}${copy ? "'" : ''}`)
          }
          // A snapping row comes to rest on a slide. Still between two, it is a glide that paused:
          // on a busy machine WebKit drew no frame for 200 ms in the middle of one, and the row
          // moves only with the frames. Read again; one that stays between fails as 'between'.
          done('between')
        }, 150)
      }),
  )

const landsOn = (region: Locator, slide: string) =>
  expect.poll(() => landed(region), { timeout: 8000 }).toBe(slide)

/**
 * Where the row first stands after a press, the very reading that ended the wait: read again,
 * Firefox can be moving the row its last pixel into the snap well after it looked still.
 */
const settled = async (region: Locator) => {
  let at = 'moving'
  await expect
    .poll(async () => (at = await landed(region)), { timeout: 8000 })
    .not.toMatch(/^(moving|between)$/)
  return at
}

/** Starts writing down where the row stands at every frame, along the way the carousel reads. */
const record = (region: Locator) =>
  region.locator(ROW).evaluate((row) => {
    const frames: number[] = []
    const vertical = row.getAttribute('data-orientation') === 'vertical'
    const rtl = getComputedStyle(row).direction === 'rtl'
    Object.assign(row, { frames })
    const tick = () => {
      if ((row as unknown as { frames: number[] }).frames !== frames) return
      frames.push(vertical ? row.scrollTop : rtl ? -row.scrollLeft : row.scrollLeft)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })

/**
 * Stops writing, and counts the frames in which the row glided against the way it was sent, two
 * frames on end or more. The jumps between the copies and the slides, the length of all the
 * slides, are no glide.
 */
const against = (region: Locator, forward: boolean) =>
  region.locator(ROW).evaluate((row, forward) => {
    const frames = (row as unknown as { frames: number[] }).frames
    Object.assign(row, { frames: null })
    const first = row.querySelector('[data-part="item"]')?.getBoundingClientRect()
    const copy = row.querySelector('[data-shapeon~="carousel-item-clone"]')?.getBoundingClientRect()
    const round = first && copy ? Math.hypot(copy.left - first.left, copy.top - first.top) : 1e9
    let wrong = 0
    let run = 0
    for (let at = 1; at < frames.length; at++) {
      const step = (frames[at] as number) - (frames[at - 1] as number)
      const back = Math.abs(step) < round / 2 && (forward ? step < -1 : step > 1)
      run = back ? run + 1 : 0
      if (run >= 2) wrong++
    }
    return wrong
  }, forward)

const current = (region: Locator) =>
  indicators(region).evaluateAll((all) =>
    all.findIndex((one) => one.getAttribute('aria-current') === 'true'),
  )

test.describe('carousel: infinite', () => {
  test('next goes round from the same side, two slides a press, and never glides back', async ({
    page,
  }) => {
    const region = carousel(page, 'Infinite')
    await expect(indicators(region)).toHaveCount(5)
    await record(region)
    const seen: string[] = []
    for (let press = 0; press < 6; press++) {
      await next(region).click()
      seen.push(await settled(region))
    }
    expect(seen).toEqual(['Slide 3', 'Slide 5', 'Slide 2', 'Slide 4', 'Slide 1', 'Slide 3'])
    expect(await against(region, true)).toBe(0)
    expect(await current(region)).toBe(2)
  })

  test('previous goes round back, two slides a press', async ({ page }) => {
    const region = carousel(page, 'Infinite')
    await record(region)
    const seen: string[] = []
    for (let press = 0; press < 5; press++) {
      await prev(region).click()
      seen.push(await settled(region))
    }
    expect(seen).toEqual(['Slide 4', 'Slide 2', 'Slide 5', 'Slide 3', 'Slide 1'])
    expect(await against(region, false)).toBe(0)
  })

  test('fast presses never glide back, and land where the presses add up', async ({ page }) => {
    const region = carousel(page, 'Infinite')
    await record(region)
    for (let press = 0; press < 7; press++) await next(region).click()
    // Seven moves of two from the first slide: fourteen on, the fifth slide.
    await landsOn(region, 'Slide 5')
    expect(await against(region, true)).toBe(0)
    await record(region)
    for (let press = 0; press < 7; press++) await prev(region).click()
    // And fourteen back from the fifth: the first.
    await landsOn(region, 'Slide 1')
    expect(await against(region, false)).toBe(0)
    expect(await current(region)).toBe(0)
  })

  test('turned back on the way round, it lands where the presses add up', async ({ page }) => {
    const region = carousel(page, 'Infinite')
    for (let press = 0; press < 3; press++) await next(region).click()
    await prev(region).click()
    await landsOn(region, 'Slide 5')
    await next(region).click()
    await next(region).click()
    await prev(region).click()
    await prev(region).click()
    await prev(region).click()
    await landsOn(region, 'Slide 3')
  })

  test('the copies are hidden from screen readers and never take the focus', async ({ page }) => {
    const region = carousel(page, 'Infinite')
    const copies = region.locator('[data-shapeon~="carousel-item-clone"]')
    await expect(copies).toHaveCount(3)
    for (const copy of await copies.all()) {
      await expect(copy).toHaveAttribute('aria-hidden', 'true')
      expect(await copy.evaluate((element) => (element as HTMLElement).inert)).toBe(true)
    }
    // Every slide is readable, named from the texts; the copies are not there for them.
    await expect(region.getByRole('group')).toHaveCount(5)
    await expect(region.getByRole('group', { name: '3 of 5' })).toBeVisible()
  })

  test('slides in view stay right when the observer delivers twice before a render', async ({
    page,
  }) => {
    // A busy computer can have two deliveries of the observer before React renders. Here the
    // carousels' observers hold their entries until the test lets them go, and then each entry
    // comes on its own, back to back in one task: no render between them, on any machine.
    await page.addInitScript(() => {
      const held = new Map<IntersectionObserver, IntersectionObserverEntry[]>()
      const callbacks = new WeakMap<IntersectionObserver, IntersectionObserverCallback>()
      ;(window as { deliver?: () => void }).deliver = () => {
        const all = [...held]
        held.clear()
        for (const [observer, entries] of all)
          for (const entry of entries) callbacks.get(observer)?.([entry], observer)
      }
      const Real = window.IntersectionObserver
      window.IntersectionObserver = class extends Real {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          const row =
            options?.root instanceof Element &&
            options.root.matches('[data-shapeon~="carousel-item-group"]')
          super((entries, observer) => {
            if (!row) return callback(entries, observer)
            held.set(observer, [...(held.get(observer) ?? []), ...entries])
          }, options)
          if (row) callbacks.set(this, callback)
        }
        // As a real one: what a disconnected observer had not delivered never comes.
        override disconnect() {
          held.delete(this)
          super.disconnect()
        }
      }
    })
    await page.reload()
    const region = carousel(page, 'Infinite')
    // What has come by now goes; the first entries come a frame after the slides are observed.
    const inView = async () => {
      await page.evaluate(() => (window as { deliver?: () => void }).deliver?.())
      return region
        .locator('[data-shapeon~="carousel-item"][data-inview]')
        .evaluateAll((all) => all.map((slide) => slide.getAttribute('data-index')).join(','))
    }
    // Before the fix, under React, the list kept only the change of the last entry, so each of
    // these was wrong.
    await expect.poll(inView).toBe('0,1')
    for (const want of ['2,3', '4', '1,2']) {
      await next(region).click()
      await settled(region)
      await expect.poll(inView).toBe(want)
    }
  })

  test('the arrow keys on the indicators go one at a time, round at the ends', async ({ page }) => {
    const region = carousel(page, 'Infinite')
    // WebKit does not focus a button that is clicked.
    await indicators(region).first().focus()
    for (const [key, want] of [
      ['ArrowRight', 1],
      ['ArrowRight', 2],
      ['ArrowLeft', 1],
      ['End', 4],
      ['ArrowRight', 0],
      ['Home', 0],
    ] as const) {
      await page.keyboard.press(key)
      await expect.poll(() => current(region)).toBe(want)
    }
    await landsOn(region, 'Slide 1')
  })
})

test('rewind: past the last page it scrolls back to the first', async ({ page }) => {
  const region = carousel(page, 'Rewind')
  await expect(indicators(region)).toHaveCount(3)
  await expect(region.locator('[data-shapeon~="carousel-item-clone"]')).toHaveCount(0)
  await next(region).click()
  await landsOn(region, 'Slide 3')
  // The last page ends at the last slide.
  await next(region).click()
  await landsOn(region, 'Slide 4')
  await next(region).click()
  await landsOn(region, 'Slide 1')
  await prev(region).click()
  await landsOn(region, 'Slide 4')
})

test('without a loop, the arrows stop at the ends', async ({ page }) => {
  const region = carousel(page, 'Bounded')
  await expect(prev(region)).toBeDisabled()
  await next(region).click()
  await next(region).click()
  await landsOn(region, 'Slide 4')
  await expect(next(region)).toBeDisabled()
  await expect(prev(region)).toBeEnabled()
  await expect(region.getByRole('button', { name: 'Start slide rotation' })).toBeHidden()
})

test('right to left: next goes the reading way, and round', async ({ page }) => {
  const region = carousel(page, 'Right to left')
  await record(region)
  for (const slide of ['Slide 3', 'Slide 5', 'Slide 2']) {
    await next(region).click()
    await landsOn(region, slide)
  }
  expect(await against(region, true)).toBe(0)
  await record(region)
  for (const slide of ['Slide 5', 'Slide 3']) {
    await prev(region).click()
    await landsOn(region, slide)
  }
  expect(await against(region, false)).toBe(0)
})

test('a column goes round as well', async ({ page }) => {
  const region = carousel(page, 'Column')
  await record(region)
  for (const slide of ['Slide 2', 'Slide 3', 'Slide 4', 'Slide 5', 'Slide 1']) {
    await next(region).click()
    await landsOn(region, slide)
  }
  expect(await against(region, true)).toBe(0)
  await prev(region).click()
  await landsOn(region, 'Slide 5')
})

test('options it cannot use give a carousel that works, and no style of theirs', async ({
  page,
}) => {
  const region = carousel(page, 'Broken')
  await expect(indicators(region)).toHaveCount(5)
  const row = region.locator(ROW)
  const style = await row.evaluate((element) => element.getAttribute('style') ?? '')
  expect(style).not.toContain('url(')
  expect(style).not.toContain('color')
  await next(region).click()
  await landsOn(region, 'Slide 2')
})

test('from outside: the page follows the app, and the app the page', async ({ page }) => {
  const region = carousel(page, 'Controlled')
  await next(region).click()
  await expect(state(page)).toHaveText('{"page":1}')
  await landsOn(region, 'Slide 2')
  await page.getByRole('button', { name: 'Last slide' }).click()
  await expect.poll(() => current(region)).toBe(4)
  await landsOn(region, 'Slide 5')
  await indicators(region).first().click()
  await expect(state(page)).toHaveText('{"page":0}')
})

test('slides that come later: the carousel takes them', async ({ page }) => {
  const region = carousel(page, 'Late')
  await expect(region.getByRole('group')).toHaveCount(0)
  await page.getByRole('button', { name: 'Load slides' }).click()
  await expect(region.getByRole('group')).toHaveCount(5)
  await expect(indicators(region)).toHaveCount(3)
  await next(region).click()
  await landsOn(region, 'Slide 3')
})

test.describe('carousel: autoplay', () => {
  /** Time that moves only when the test says so. */
  async function stopTime(page: Page) {
    await page.clock.install({ time: new Date('2026-12-26T09:00:00') })
    await page.reload()
    await page.clock.pauseAt(new Date('2026-12-26T10:00:00'))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }

  /**
   * The page now, with the autoplay clock started afresh: the jump of `stopTime` let a tick
   * through, and the pointer passing over the carousel starts its clock again from now.
   */
  async function afresh(page: Page, region: Locator) {
    await region.hover()
    await page.mouse.move(0, 0)
    await expect(region.getByRole('button', { name: 'Stop slide rotation' })).toBeVisible()
    return current(region)
  }

  test('goes on by itself, holds under the pointer, and stops for good once the focus comes in', async ({
    page,
  }) => {
    await stopTime(page)
    const region = carousel(page, 'Autoplay')
    const from = await afresh(page, region)
    const at = (moves: number) => (from + moves) % 5
    await page.clock.runFor(60_500)
    await expect.poll(() => current(region)).toBe(at(1))
    await region.hover()
    await expect(region.getByRole('button', { name: 'Start slide rotation' })).toBeVisible()
    await page.clock.runFor(120_000)
    await expect.poll(() => current(region)).toBe(at(1))
    await page.mouse.move(0, 0)
    await page.clock.runFor(60_500)
    await expect.poll(() => current(region)).toBe(at(2))
    await next(region).focus()
    await expect(region.getByRole('button', { name: 'Start slide rotation' })).toBeVisible()
    await page.clock.runFor(120_000)
    await expect.poll(() => current(region)).toBe(at(2))
    // Its button starts it again.
    await region.getByRole('button', { name: 'Start slide rotation' }).click()
    await page.mouse.move(0, 0)
    await page.clock.runFor(60_500)
    await expect.poll(() => current(region)).toBe(at(3))
  })

  test('stops while the tab is hidden, and goes on when it is shown', async ({ page }) => {
    await stopTime(page)
    const region = carousel(page, 'Autoplay')
    const from = await afresh(page, region)
    const show = (visible: boolean) =>
      page.evaluate((visible) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => (visible ? 'visible' : 'hidden'),
        })
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => !visible })
        document.dispatchEvent(new Event('visibilitychange'))
      }, visible)
    await show(false)
    await page.clock.runFor(120_000)
    await expect.poll(() => current(region)).toBe(from)
    await show(true)
    await page.clock.runFor(60_500)
    await expect.poll(() => current(region)).toBe((from + 1) % 5)
  })

  test('does not start where motion is reduced, and pages jump there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await stopTime(page)
    const region = carousel(page, 'Autoplay')
    await page.clock.runFor(120_000)
    await expect.poll(() => current(region)).toBe(0)
    await expect(region.getByRole('button', { name: 'Start slide rotation' })).toBeVisible()
    await page.clock.resume()
    // A page change jumps: the row never stands between two slides.
    const looped = carousel(page, 'Infinite')
    await record(looped)
    await next(looped).click()
    await next(looped).click()
    await next(looped).click()
    await landsOn(looped, 'Slide 2')
    const between = await looped.locator(ROW).evaluate((row) => {
      const frames = (row as unknown as { frames: number[] }).frames
      Object.assign(row, { frames: null })
      const step = row.querySelector('[data-index="1"]')?.getBoundingClientRect().left ?? 0
      const first = row.querySelector('[data-index="0"]')?.getBoundingClientRect().left ?? 0
      const width = step - first
      return frames.filter((at) => Math.abs(at / width - Math.round(at / width)) > 0.02).length
    })
    expect(between).toBe(0)
  })
})
