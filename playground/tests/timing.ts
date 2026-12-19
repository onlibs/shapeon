import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Scrolls a list to its end, again until it moves: a popup not yet placed has no height limit,
 * so it does not scroll, and a scroll then fires no event. A person scrolls only what they see.
 */
export async function scrollToEnd(list: Locator): Promise<void> {
  await expect
    .poll(() =>
      list.evaluate((element) => {
        element.scrollTo(0, element.scrollHeight)
        return element.scrollTop > 0
      }),
    )
    .toBe(true)
}

/** What an element was like at the moment it came. */
export interface Seen {
  visible: boolean
  text: string
  attributes: Record<string, string>
}

/**
 * Watches for an element that is on the page only for a moment, such as the spinner of a page
 * that comes in 200 ms, and gives what it and the `others` were like when it came. A check that
 * polls can miss so short a moment on a busy computer; a MutationObserver sees every change.
 * Call it before the action, and the function it gives after.
 */
export async function watchFor(
  page: Page,
  selector: string,
  ...others: string[]
): Promise<() => Promise<(Seen | null)[]>> {
  await page.evaluate(
    (selectors) => {
      // As `toBeVisible` and `toHaveText` see it: a box of some size, not hidden; spaces joined.
      const look = (element: Element | null) =>
        element && {
          visible:
            element.checkVisibility({ visibilityProperty: true }) &&
            element.getBoundingClientRect().width * element.getBoundingClientRect().height > 0,
          text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
          attributes: Object.fromEntries(
            [...element.attributes].map((attribute) => [attribute.name, attribute.value]),
          ),
        }
      // Already there, it would say nothing about the action.
      if (document.querySelector(selectors[0] as string))
        throw new Error(`${selectors[0]} is on the page before the action`)
      ;(window as { seen?: Promise<unknown> }).seen = new Promise((done) => {
        const take = () => {
          if (!document.querySelector(selectors[0] as string)) return false
          done(selectors.map((one) => look(document.querySelector(one))))
          return true
        }
        const observer = new MutationObserver(() => {
          if (take()) observer.disconnect()
        })
        // Never came: nothing seen, for the test to say so rather than wait for its timeout. Longer
        // than `scrollToEnd` may try for (5 s), as the watch starts before the action.
        setTimeout(() => {
          observer.disconnect()
          done(selectors.map(() => null))
        }, 10_000)
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          characterData: true,
        })
      })
    },
    [selector, ...others],
  )
  return () => page.evaluate(() => (window as { seen?: Promise<(Seen | null)[]> }).seen ?? [])
}
