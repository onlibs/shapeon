import { describe, expect, it, vi } from 'vitest'
import { createMoreLoader, nearEnd } from './more'

const page = (count: number) => Array.from({ length: count }, (_, index) => index)

describe('more items for a long list', () => {
  it('asks once per page', () => {
    const loader = createMoreLoader()
    const asks = vi.fn()
    loader.onLoadMore = asks
    const first = page(20)
    loader.request(first)
    loader.request(first)
    expect(asks).toHaveBeenCalledTimes(1)
    loader.request(page(40))
    expect(asks).toHaveBeenCalledTimes(2)
  })

  it('not while a request runs; when it ends, also with an error, it may ask again', () => {
    const loader = createMoreLoader()
    const asks = vi.fn()
    loader.onLoadMore = asks
    const items = page(20)
    loader.request(items)
    loader.loading(true)
    loader.request(items, true)
    expect(asks).toHaveBeenCalledTimes(1)
    // Failed: the same items, and the request is over.
    loader.loading(false)
    loader.request(items)
    expect(asks).toHaveBeenCalledTimes(2)
  })

  it('a button asks again for the same page', () => {
    const loader = createMoreLoader()
    const asks = vi.fn()
    loader.onLoadMore = asks
    const items = page(20)
    loader.request(items)
    loader.request(items, true)
    expect(asks).toHaveBeenCalledTimes(2)
  })

  it('after a new search, nothing until the app gives another list', () => {
    const loader = createMoreLoader()
    const signals: AbortSignal[] = []
    loader.onLoadMore = ({ signal }) => signals.push(signal)
    const old = page(20)
    loader.request(old)
    loader.abort(old)
    expect(signals[0]?.aborted).toBe(true)
    loader.request(old)
    loader.request(old, true)
    expect(signals).toHaveLength(1)
    // The results of the new text: a page after them may be asked for.
    loader.request(page(20))
    expect(signals).toHaveLength(2)
  })

  it('a new request ends the one before', () => {
    const loader = createMoreLoader()
    const signals: AbortSignal[] = []
    loader.onLoadMore = ({ signal }) => signals.push(signal)
    loader.request(page(1))
    loader.request(page(2))
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false])
  })

  it('waits a few frames at most for a list to be laid out, and stops when it is gone', () => {
    vi.useFakeTimers()
    try {
      const loader = createMoreLoader()
      const check = vi.fn(() => loader.later())
      loader.check = check
      loader.later()
      vi.advanceTimersByTime(5000)
      expect(check.mock.calls.length).toBeLessThanOrEqual(60)
      const gone = createMoreLoader()
      const look = vi.fn()
      gone.check = look
      gone.later()
      gone.dispose()
      vi.advanceTimersByTime(100)
      expect(look).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('asks nothing without a handler', () => {
    const loader = createMoreLoader()
    expect(() => loader.request(page(1))).not.toThrow()
  })

  it('the end is near when scrolled to it, or when the list is too short to scroll', () => {
    const list = (scrollHeight: number, scrollTop: number, clientHeight: number) =>
      ({ scrollHeight, scrollTop, clientHeight }) as Element
    expect(nearEnd(list(1000, 0, 200))).toBe(false)
    expect(nearEnd(list(1000, 780, 200))).toBe(true)
    expect(nearEnd(list(100, 0, 100))).toBe(true)
    // Not laid out yet.
    expect(nearEnd(list(0, 0, 0))).toBe(false)
    expect(nearEnd(null)).toBe(false)
  })
})
