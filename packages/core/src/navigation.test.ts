import { describe, expect, it, vi } from 'vitest'
import { plain } from './attrs'
import { avatarStatus, connectAvatar, initialsOf, nextResult } from './avatar'
import { connectPagination, type PaginationOptions, pageItems } from './pagination'
import { openTab } from './tabs'

describe('pages', () => {
  it('their number stays, and a gap is never one page', () => {
    for (const siblings of [0, 1, 2])
      for (const boundaries of [0, 1, 2])
        for (const count of [1, 2, 5, 6, 7, 8, 9, 10, 30]) {
          const length = Math.min(count, 2 * boundaries + 2 * siblings + 3)
          for (let page = 1; page <= count; page++) {
            const items = pageItems(page, count, siblings, boundaries)
            const place = `page ${page} of ${count}, ${siblings} ${boundaries}: ${items}`
            expect(items, place).toHaveLength(length)
            expect(items, place).toContain(page)
            expect(new Set(items).size, place).toBe(length)
            const numbers = [0, ...items, count + 1]
            numbers.forEach((item, index) => {
              const [before, after] = [numbers[index - 1], numbers[index + 1]]
              if (typeof item === 'string')
                expect((after as number) - (before as number), place).toBeGreaterThan(2)
              else if (typeof after === 'number') expect(after - item, place).toBe(1)
            })
          }
        }
  })

  const connect = (options: PaginationOptions, current?: number) => {
    const onChange = vi.fn()
    return { api: connectPagination(options, current, onChange, plain), onChange }
  }
  const press = (attrs: Record<string, unknown>, defaultPrevented = false) =>
    (attrs.onClick as (event: unknown) => void)({ defaultPrevented })

  it('a wrong page or number of pages still works', () => {
    for (const [pageCount, current, page, count] of [
      [0, undefined, 1, 1],
      [-3, 2, 1, 1],
      [Number.NaN, 1, 1, 1],
      [2.5, 3, 2, 2],
      [5, 0, 1, 5],
      [5, -1, 1, 5],
      [5, 99, 5, 5],
      [5, Number.NaN, 1, 5],
      [5, Number.POSITIVE_INFINITY, 1, 5],
      [Number.POSITIVE_INFINITY, 3, 1, 1],
      ['7' as unknown as number, '3' as unknown as number, 3, 7],
      ['abc' as unknown as number, 'x' as unknown as number, 1, 1],
    ] as const) {
      const { api } = connect({ pageCount }, current)
      expect([api.page, api.pageCount]).toEqual([page, count])
    }
    expect(connect({ pageCount: 99, siblings: -1, boundaries: Number.NaN }, 50).api.items).toEqual([
      1,
      'ellipsis-start',
      50,
      'ellipsis-end',
      99,
    ])
    const many = { pageCount: 1e9, siblings: Number.POSITIVE_INFINITY }
    expect(connect(many, 1).api.items).toHaveLength(7)
    expect(connect({ pageCount: 3, boundaries: 1e9 }, 1).api.items).toEqual([1, 2, 3])
  })

  it('tells only about a page that is another one', () => {
    const { api, onChange } = connect({ pageCount: 3 }, 3)
    press(api.getPageProps(3))
    press(api.getNextProps())
    press(api.getPageProps(1), true)
    api.setPage(99)
    expect(onChange).not.toHaveBeenCalled()
    press(api.getPreviousProps())
    api.setPage(-1)
    expect(onChange.mock.calls).toEqual([[2], [1]])
    const off = connect({ pageCount: 3, disabled: true }, 2)
    press(off.api.getNextProps())
    expect(off.onChange).not.toHaveBeenCalled()
  })

  it('links have an address only when they lead somewhere', () => {
    const { api } = connect({ pageCount: 3, href: '/{page}?p={page}' }, 1)
    expect(api.getPageProps(2)).toMatchObject({ href: '/2?p=2' })
    expect(api.getPageProps(2)).not.toHaveProperty('onClick')
    expect(api.getPreviousProps()).toMatchObject({ role: 'link', 'aria-disabled': true })
    expect(api.getPreviousProps()).not.toHaveProperty('href')
    const own = connect({ pageCount: 3, href: (page) => (page === 1 ? '/' : `/${page}`) }, 2)
    expect(own.api.getPreviousProps()).toMatchObject({ href: '/' })
  })
})

describe('avatar', () => {
  it('initials', () => {
    for (const [name, initials] of [
      ['Ali Valiyev', 'AV'],
      ['  ali   oʻgʻli valiyev ', 'AV'],
      ['Ali', 'A'],
      ['“Ali” (Valiyev)', 'AV'],
      ['истина', 'И'],
      ['istanbul', 'I'],
      ['李小龍', '李'],
      ['𐐨 b', '𐐀B'],
      ['7 Up', '7U'],
      ['- !', ''],
      ['', ''],
      [undefined, ''],
    ] as const)
      expect(initialsOf(name), String(name)).toBe(initials)
  })

  it('a result counts only for its own picture', () => {
    expect(avatarStatus(undefined, undefined)).toBe('error')
    expect(avatarStatus('', undefined)).toBe('error')
    expect(avatarStatus('a', undefined)).toBe('loading')
    expect(avatarStatus('a', { src: 'a', loaded: true })).toBe('loaded')
    expect(avatarStatus('a', { src: 'a', loaded: false })).toBe('error')
    expect(avatarStatus('b', { src: 'a', loaded: false })).toBe('loading')
    const old = { src: 'a', loaded: true }
    expect(nextResult(old, { src: 'a', loaded: true })).toBe(old)
  })

  it('says a name, or nothing at all', () => {
    const fallback = (options: object) =>
      connectAvatar(options, 'error', () => {}, plain).getFallbackProps()
    expect(fallback({ name: 'Ali' })).toMatchObject({ role: 'img', 'aria-label': 'Ali' })
    expect(fallback({ name: 'Ali', alt: 'Me' })).toMatchObject({ 'aria-label': 'Me' })
    expect(fallback({ name: 'Ali', alt: '' })).toMatchObject({ 'aria-hidden': true })
    expect(fallback({})).toMatchObject({ 'aria-hidden': true })
  })
})

it('the tab to open', () => {
  const items = [
    { value: 0, label: 'a', disabled: true },
    { value: 1, label: 'b' },
    { value: 2, label: 'c' },
  ]
  expect(openTab(items, undefined)).toBe(1)
  expect(openTab(items, 2)).toBe(2)
  expect(openTab(items, 9)).toBe(1)
  expect(openTab(items, null)).toBeNull()
  // Off, but the app opened it.
  expect(openTab(items, 0)).toBe(0)
  expect(openTab(items.slice(0, 1), undefined)).toBe(0)
  expect(openTab([], 1)).toBeNull()
})
