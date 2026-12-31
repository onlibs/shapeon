import { describe, expect, it } from 'vitest'
import {
  measureList,
  optionPitch,
  scrollToItem,
  virtualFirstViewport,
  virtualIndexes,
  virtualItems,
  virtualListItems,
  virtualListOf,
} from './virtual'

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, at) => from + at)

describe('virtual rows', () => {
  it('draws the rows in view and a few around them', () => {
    expect(
      virtualIndexes({ count: 1000, size: 40, viewport: 400, offset: 4000, overscan: 2 }),
    ).toEqual(range(98, 112))
    // At the top, nothing before the first; at the end, nothing after the last.
    expect(
      virtualIndexes({ count: 1000, size: 40, viewport: 400, offset: 0, overscan: 2 }),
    ).toEqual(range(0, 12))
    // Scrolled past the end, as while rows go away: the last rows in view.
    expect(
      virtualIndexes({ count: 20, size: 40, viewport: 400, offset: 600, overscan: 2 }),
    ).toEqual(range(8, 20))
  })

  it('before the box is measured, and with numbers that are none', () => {
    const first = virtualIndexes({ count: 1000, size: 40, viewport: 0, offset: 0, overscan: 0 })
    expect(first).toEqual(range(0, virtualFirstViewport / 40))
    expect(virtualIndexes({ count: 0, size: 40, viewport: 400, offset: 0 })).toEqual([])
    expect(virtualIndexes({ count: Number.NaN, size: 40, viewport: 400, offset: 0 })).toEqual([])
    expect(virtualIndexes({ count: 3, size: 0, viewport: 400, offset: Number.NaN })).toEqual([
      0, 1, 2,
    ])
    // Scrolled past the end, as while rows go away: the last rows.
    expect(virtualIndexes({ count: 5, size: 40, viewport: 80, offset: 9999, overscan: 1 })).toEqual(
      [2, 3, 4],
    )
    expect(virtualItems([0, 1], 3, Number.NaN)).toEqual([
      { index: 0 },
      { index: 1 },
      { space: 1, at: 2 },
    ])
  })

  it('keeps the row with the focus wherever it is', () => {
    const view = { count: 1000, size: 40, viewport: 400, offset: 4000, overscan: 0 }
    expect(virtualIndexes({ ...view, keep: 3 })).toEqual([3, ...range(100, 110)])
    expect(virtualIndexes({ ...view, keep: 900 })).toEqual([...range(100, 110), 900])
    expect(virtualIndexes({ ...view, keep: 105 })).toEqual(range(100, 110))
    expect(virtualIndexes({ ...view, keep: 5000 })).toEqual(range(100, 110))
  })

  it('puts empty space where rows are not drawn', () => {
    expect(virtualItems([3, 100, 101, 900], 1000, 40)).toEqual([
      { space: 120, at: 0 },
      { index: 3 },
      { space: 96 * 40, at: 4 },
      { index: 100 },
      { index: 101 },
      { space: 798 * 40, at: 102 },
      { index: 900 },
      { space: 99 * 40, at: 901 },
    ])
    expect(virtualItems([], 0, 40)).toEqual([])
    expect(virtualItems([0, 1], 2, 40)).toEqual([{ index: 0 }, { index: 1 }])
  })

  it('makes each space shorter by the gap between rows, which it gets too', () => {
    expect(virtualItems([2, 3], 6, 40, 8)).toEqual([
      { space: 2 * 40 - 8, at: 0 },
      { index: 2 },
      { index: 3 },
      { space: 2 * 40 - 8, at: 4 },
    ])
    expect(virtualItems([1], 2, 40, Number.NaN)).toEqual([{ space: 40, at: 0 }, { index: 1 }])
    expect(virtualItems([1], 2, 4, 8)).toEqual([{ space: 0, at: 0 }, { index: 1 }])
  })
})

describe('virtual lists of choices', () => {
  /** A list of options laid out 30 pixels apart, as jsdom cannot lay them out. */
  function list(count: number, height = 120) {
    const box = document.createElement('div')
    Object.defineProperty(box, 'clientHeight', { value: height })
    for (let at = 0; at < count; at++) {
      const option = document.createElement('div')
      option.setAttribute('role', 'option')
      option.setAttribute('aria-posinset', String(at + 1))
      Object.defineProperty(option, 'offsetTop', { value: at * 30 })
      Object.defineProperty(option, 'offsetHeight', { value: 30 })
      box.append(option)
    }
    return box
  }

  it('turns on with true or settings, and stays off without', () => {
    expect(virtualListOf(true)).toEqual({})
    expect(virtualListOf({ itemHeight: 40 })).toEqual({ itemHeight: 40 })
    expect(virtualListOf(false)).toBeUndefined()
    expect(virtualListOf(undefined)).toBeUndefined()
  })

  it('measures the height of an item from the layout, and nothing from a list not laid out', () => {
    expect(optionPitch(list(3))).toBe(30)
    expect(optionPitch(list(0))).toBeUndefined()
    const flat = document.createElement('div')
    flat.innerHTML = '<div role="option" aria-posinset="1"></div>'
    expect(optionPitch(flat)).toBeUndefined()
  })

  it('reads a list no taller than the window', () => {
    expect(measureList(list(3, 999_999))).toEqual({
      offset: 0,
      viewport: window.innerHeight,
      size: 30,
    })
  })

  it('reads the items of another kind of list, and the gap of a flex list', () => {
    const cards = document.createElement('ul')
    cards.style.display = 'flex'
    cards.style.rowGap = '8px'
    for (let at = 0; at < 2; at++) {
      const card = document.createElement('li')
      card.setAttribute('aria-posinset', String(at + 1))
      Object.defineProperty(card, 'offsetTop', { value: at * 44 })
      Object.defineProperty(card, 'offsetHeight', { value: 36 })
      cards.append(card)
    }
    document.body.append(cards)
    expect(optionPitch(cards)).toBeUndefined()
    expect(measureList(cards, 'li[aria-posinset]')).toMatchObject({ size: 44, gap: 8 })
    cards.style.display = 'block'
    expect(measureList(cards, 'li[aria-posinset]').gap).toBeUndefined()
    cards.remove()
  })

  it('measures from two items one after the other, past an item kept out of its place', () => {
    const box = document.createElement('ul')
    const add = (place: number, top: number) => {
      const item = document.createElement('li')
      item.setAttribute('aria-posinset', String(place))
      Object.defineProperty(item, 'offsetTop', { value: top })
      Object.defineProperty(item, 'offsetHeight', { value: 36 })
      box.append(item)
    }
    // The item with the focus, at place 3, drawn first; then 495 and 496, 44 pixels apart.
    add(3, 88)
    add(495, 21_736)
    add(496, 21_780)
    expect(optionPitch(box, 'li')).toBe(44)
    const lone = document.createElement('ul')
    lone.append(box.children[0] as Element)
    expect(optionPitch(lone, 'li')).toBe(36)
  })

  it('scrolls as little as it takes for an item to be in view', () => {
    const box = list(100)
    scrollToItem(box, 10)
    expect(box.scrollTop).toBe(330 - 120)
    scrollToItem(box, 9)
    expect(box.scrollTop).toBe(330 - 120)
    scrollToItem(box, 2)
    expect(box.scrollTop).toBe(60)
    scrollToItem(box, -1)
    scrollToItem(null, 3)
    expect(box.scrollTop).toBe(60)
  })

  it('draws the items in view with space for the rest, and keeps the highlighted one', () => {
    const items = virtualListItems(
      { overscan: 0 },
      1000,
      { offset: 300, viewport: 120, size: 30 },
      900,
    )
    expect(items).toEqual([
      { space: 300, at: 0 },
      { index: 10 },
      { index: 11 },
      { index: 12 },
      { index: 13 },
      { space: (900 - 14) * 30, at: 14 },
      { index: 900 },
      { space: 99 * 30, at: 901 },
    ])
    // Before anything is measured: the guess of the app, else 36 pixels.
    const guessed = virtualListItems(
      { itemHeight: 50, overscan: 0 },
      1000,
      { offset: 0, viewport: 0, size: undefined },
      undefined,
    )
    expect(guessed.filter((item) => 'index' in item)).toHaveLength(virtualFirstViewport / 50)
  })
})
