import { describe, expect, it } from 'vitest'
import { virtualFirstViewport, virtualIndexes, virtualItems } from './virtual'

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
})
