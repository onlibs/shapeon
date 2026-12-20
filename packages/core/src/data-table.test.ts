import { describe, expect, it, vi } from 'vitest'
import {
  connectDataTable,
  type DataTableColumn,
  dataTableQuery,
  dataTableRows,
  filterBy,
  goToPage,
  matchRows,
  pageRows,
  queryFromSearchParams,
  queryToSearchParams,
  searchFor,
  searchIndex,
  searchText,
  sortBy,
  withPageSize,
} from './data-table'

interface Order {
  id: number
  name: string
  city: string | null
  total: number | null
  day: string
  tags?: string[]
}

const orders: Order[] = [
  { id: 1, name: 'Item 10', city: 'Toshkent', total: 300, day: '2026-12-03', tags: ['new'] },
  { id: 2, name: 'Item 2', city: 'Samarqand', total: 50, day: '2026-12-18' },
  { id: 3, name: 'Oʻrik', city: null, total: null, day: '2026-11-30', tags: ['gift', 'new'] },
  { id: 4, name: 'olma', city: 'Toshkent', total: 50, day: '2026-12-10' },
  { id: 5, name: 'Behi', city: 'Buxoro', total: 120, day: '2026-12-25' },
]

const columns: DataTableColumn<Order>[] = [
  { key: 'name', sortable: true },
  { key: 'city', sortable: true },
  { key: 'total', sortable: true },
  { key: 'day', sortable: true, searchable: false },
  { key: 'tags' },
]

const ids = (rows: Order[]) => rows.map((row) => row.id)
const rowsOf = (query: Partial<Parameters<typeof dataTableQuery>[0]>, locale?: string) =>
  dataTableRows(orders, columns, dataTableQuery(query), locale)

describe('the query', () => {
  it('starts from defaults, with a page and a size of 1 at least', () => {
    expect(dataTableQuery()).toEqual({
      sort: null,
      search: '',
      filters: {},
      page: 1,
      pageSize: 20,
      cursor: null,
    })
    expect(dataTableQuery({ page: 0, pageSize: -5 })).toMatchObject({ page: 1, pageSize: 1 })
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 2.7])
      expect(dataTableQuery({ page: bad, pageSize: bad })).toMatchObject({
        page: bad === 2.7 ? 2 : 1,
        pageSize: bad === 2.7 ? 2 : 1,
      })
    expect(goToPage(dataTableQuery(), Number.NaN).page).toBe(1)
    expect(withPageSize(dataTableQuery(), Number.NaN).pageSize).toBe(1)
  })

  it('a header: up, down, then the order the rows came in; another column starts up', () => {
    let query = dataTableQuery({ page: 3, cursor: 'c3' })
    query = sortBy(query, 'name')
    expect(query).toMatchObject({ sort: { key: 'name', direction: 'asc' }, page: 1, cursor: null })
    query = sortBy(query, 'name')
    expect(query.sort).toEqual({ key: 'name', direction: 'desc' })
    query = sortBy(query, 'name')
    expect(query.sort).toBeNull()
    expect(sortBy(sortBy(query, 'name'), 'city').sort).toEqual({ key: 'city', direction: 'asc' })
  })

  it('a new search, filter or size goes back to the first page; the same one changes nothing', () => {
    const on3 = goToPage(dataTableQuery(), 3, 'c3')
    expect(on3).toMatchObject({ page: 3, cursor: 'c3' })
    expect(searchFor(on3, 'olma')).toMatchObject({ search: 'olma', page: 1, cursor: null })
    expect(searchFor(on3, '')).toBe(on3)
    expect(withPageSize(on3, 20)).toBe(on3)
    expect(withPageSize(on3, 50)).toMatchObject({ pageSize: 50, page: 1 })
    const filtered = filterBy(on3, 'city', 'Toshkent')
    expect(filtered).toMatchObject({ filters: { city: 'Toshkent' }, page: 1 })
    // An empty value takes the filter off, a range with no side too.
    for (const empty of [undefined, null, '', [], { from: '', to: null }]) {
      expect(filterBy(filtered, 'city', empty).filters).toEqual({})
    }
  })
})

describe('the rows of a query, in the browser', () => {
  it('as they came, on pages; a page past the last shows the last', () => {
    expect(ids(rowsOf({}).rows)).toEqual([1, 2, 3, 4, 5])
    const second = rowsOf({ pageSize: 2, page: 2 })
    expect(second).toMatchObject({ total: 5, pageCount: 3, page: 2 })
    expect(ids(second.rows)).toEqual([3, 4])
    expect(rowsOf({ pageSize: 2, page: 9 })).toMatchObject({ page: 3 })
    expect(ids(rowsOf({ pageSize: 2, page: 9 }).rows)).toEqual([5])
  })

  it('orders numbers as numbers, text in the order of its language, no value last both ways', () => {
    const by = (key: string, direction: 'asc' | 'desc') =>
      ids(rowsOf({ sort: { key, direction } }).rows)
    expect(by('total', 'asc')).toEqual([2, 4, 5, 1, 3])
    expect(by('total', 'desc')).toEqual([1, 5, 2, 4, 3])
    // `Item 2` before `Item 10`; case does not count; `ʻ` is no letter of its own in en-US.
    expect(by('name', 'asc')).toEqual([5, 2, 1, 3, 4])
    expect(by('city', 'asc')).toEqual([5, 2, 1, 4, 3])
    expect(by('city', 'desc')).toEqual([1, 4, 2, 5, 3])
    // Equal values keep the order they came in.
    expect(by('day', 'asc')).toEqual([3, 1, 4, 2, 5])
  })

  it('orders only by a column that can be ordered, and by its own compare', () => {
    expect(ids(rowsOf({ sort: { key: 'tags', direction: 'asc' } }).rows)).toEqual([1, 2, 3, 4, 5])
    const byLength: DataTableColumn<Order>[] = [
      { key: 'name', sortable: true, compare: (a, b) => String(a).length - String(b).length },
    ]
    const query = dataTableQuery({ sort: { key: 'name', direction: 'asc' } })
    expect(ids(dataTableRows(orders, byLength, query).rows)).toEqual([4, 5, 3, 2, 1])
  })

  it('finds every word in any column that is searched, in any case and any Uzbek apostrophe', () => {
    expect(ids(rowsOf({ search: 'toshkent' }).rows)).toEqual([1, 4])
    expect(ids(rowsOf({ search: "o'rik" }).rows)).toEqual([3])
    expect(ids(rowsOf({ search: 'o‘rik' }).rows)).toEqual([3])
    expect(ids(rowsOf({ search: '  item   toshkent ' }).rows)).toEqual([1])
    expect(ids(rowsOf({ search: 'new' }).rows)).toEqual([1, 3])
    // `day` is not searched.
    expect(rowsOf({ search: '2026-12' }).total).toBe(0)
    expect(searchText('OʻRIK')).toBe("o'rik")
  })

  it('filters by the same value, one of a list, a range; text from the address matches numbers', () => {
    expect(ids(rowsOf({ filters: { city: 'Toshkent' } }).rows)).toEqual([1, 4])
    expect(ids(rowsOf({ filters: { city: ['Buxoro', 'Samarqand'] } }).rows)).toEqual([2, 5])
    expect(ids(rowsOf({ filters: { total: '50' } }).rows)).toEqual([2, 4])
    expect(ids(rowsOf({ filters: { total: { from: 100 } } }).rows)).toEqual([1, 5])
    expect(
      ids(rowsOf({ filters: { day: { from: '2026-12-01', to: '2026-12-15' } } }).rows),
    ).toEqual([1, 4])
    // A value in a list of the row's own.
    expect(ids(rowsOf({ filters: { tags: 'gift' } }).rows)).toEqual([3])
    // Empty filters filter nothing; filters and the search together.
    expect(rowsOf({ filters: { city: '', tags: [] } }).total).toBe(5)
    expect(ids(rowsOf({ filters: { city: 'Toshkent' }, search: 'olma' }).rows)).toEqual([4])
  })

  it("a column's own value and filter", () => {
    const own: DataTableColumn<Order>[] = [
      {
        key: 'month',
        value: (row) => row.day.slice(0, 7),
        filter: (value, filter) => value === filter,
      },
    ]
    const query = dataTableQuery({ filters: { month: '2026-11' } })
    expect(ids(dataTableRows(orders, own, query).rows)).toEqual([3])
  })

  it('in two steps: the rows that match, then a page of them, with the search texts kept', () => {
    const query = dataTableQuery({ search: 'item', pageSize: 1, page: 2 })
    const index = searchIndex(orders, columns)
    expect(index).toHaveLength(5)
    const matched = matchRows(orders, columns, query, 'en-US', index)
    expect(matched).toEqual(matchRows(orders, columns, query))
    expect(pageRows(matched, query)).toEqual({ rows: [orders[1]], total: 2, pageCount: 2, page: 2 })
    // A query written by hand: the page and its size come out whole.
    expect(pageRows(matched, { page: 1.5, pageSize: 0 })).toMatchObject({ page: 1, pageCount: 2 })
    expect(pageRows([], { page: 3, pageSize: 10 })).toEqual({
      rows: [],
      total: 0,
      pageCount: 1,
      page: 1,
    })
  })

  it('no value, NaN and an invalid date last; dates in order, also against ISO text', () => {
    const rows = [
      { id: 1, at: new Date('2026-12-18') },
      { id: 2, at: new Date('nope') },
      { id: 3, at: new Date('2026-01-05') },
      { id: 4, at: null },
    ]
    const cols: DataTableColumn<(typeof rows)[number]>[] = [{ key: 'at', sortable: true }]
    const sorted = (direction: 'asc' | 'desc') =>
      matchRows(rows, cols, dataTableQuery({ sort: { key: 'at', direction } })).map((row) => row.id)
    expect(sorted('asc')).toEqual([3, 1, 2, 4])
    expect(sorted('desc')).toEqual([1, 3, 2, 4])
    const numbers = [{ n: 2 }, { n: Number.NaN }, { n: 1 }]
    const byNumber = matchRows(
      numbers,
      [{ key: 'n', sortable: true }],
      dataTableQuery({ sort: { key: 'n', direction: 'asc' } }),
    )
    expect(byNumber.map((row) => row.n)).toEqual([1, 2, Number.NaN])
    const day = (filter: unknown) =>
      matchRows(rows, cols, dataTableQuery({ filters: { at: filter } })).map((row) => row.id)
    expect(day('2026-12-18T00:00:00.000Z')).toEqual([1])
    expect(day({ from: '2026-06-01' })).toEqual([1])
  })

  it("reads only a row's own field, takes any key, and orders in any language", () => {
    expect(rowsOf({ filters: { toString: 'x' } }).total).toBe(0)
    const query = dataTableQuery()
    expect(filterBy(query, '__proto__', 'x').filters).toEqual(
      Object.defineProperty({}, '__proto__', { value: 'x', enumerable: true }),
    )
    expect(() => rowsOf({ sort: { key: 'name', direction: 'asc' } }, 'en_US')).not.toThrow()
    expect(() => rowsOf({ sort: { key: 'name', direction: 'asc' } }, '')).not.toThrow()
  })
})

describe('the query in the address of the page', () => {
  it('leaves out what equals the defaults, and comes back as it was', () => {
    const defaults = { pageSize: 20 }
    expect(queryToSearchParams(dataTableQuery(defaults), defaults).toString()).toBe('')
    const query = dataTableQuery({
      sort: { key: 'total', direction: 'desc' },
      search: 'olma toshkent',
      filters: { city: ['Toshkent', 'Buxoro'], total: { from: 100 }, empty: '' },
      page: 3,
      pageSize: 50,
      cursor: 'abc',
    })
    const params = queryToSearchParams(query, defaults)
    expect(params.toString()).toBe(
      'sort=-total&q=olma+toshkent&f.city%5B%5D=Toshkent&f.city%5B%5D=Buxoro&f.total=%7B%22from%22%3A100%7D&page=3&size=50&cursor=abc',
    )
    expect(queryFromSearchParams(params, defaults)).toEqual({
      ...query,
      filters: { city: ['Toshkent', 'Buxoro'], total: { from: 100 } },
    })
  })

  it('a default taken off stays off; a list of one stays a list; text stays text', () => {
    const defaults = {
      sort: { key: 'day', direction: 'desc' as const },
      search: 'olma',
      filters: { city: 'Toshkent' },
    }
    const off = dataTableQuery({ ...defaults, sort: null, search: '', filters: {} })
    const params = queryToSearchParams(off, defaults)
    expect(params.toString()).toBe('sort=&q=&f.city=')
    expect(queryFromSearchParams(params, defaults)).toEqual(off)
    const one = dataTableQuery({ filters: { tags: ['new'], note: '{"x":1}', from: { to: 5 } } })
    expect(queryFromSearchParams(queryToSearchParams(one))).toEqual(one)
    const at = new Date('2026-12-18T00:00:00.000Z')
    expect(queryToSearchParams(dataTableQuery({ filters: { at } })).get('f.at')).toBe(
      '2026-12-18T00:00:00.000Z',
    )
    expect(queryFromSearchParams('f.__proto__=x').filters).toEqual(
      Object.defineProperty({}, '__proto__', { value: 'x', enumerable: true }),
    )
  })

  it('takes a string, its own names, and leaves out a page that is no page', () => {
    expect(queryFromSearchParams('?sort=name&page=0&size=x&f.=1')).toEqual(
      dataTableQuery({ sort: { key: 'name', direction: 'asc' } }),
    )
    expect(queryFromSearchParams('page=2.5&f.note={no')).toMatchObject({
      page: 1,
      filters: { note: '{no' },
    })
    expect(queryFromSearchParams('page=99999999999999999999').page).toBe(1)
    // An empty prefix for filters is none: `f.` stays.
    expect(queryFromSearchParams('q=x&f.a=1', {}, { filter: '' })).toMatchObject({
      search: 'x',
      filters: { a: '1' },
    })
    const names = { sort: 'o', search: 's', page: 'p', pageSize: 'n', filter: 'filter_' }
    const query = dataTableQuery({
      sort: { key: 'day', direction: 'asc' },
      filters: { city: 'Nukus' },
      page: 2,
    })
    const params = queryToSearchParams(query, {}, names)
    expect(params.toString()).toBe('o=day&filter_city=Nukus&p=2')
    expect(queryFromSearchParams(params, {}, names)).toEqual(query)
  })
})

describe('the parts of a table', () => {
  const plain = { element: (attrs: object) => attrs } as never

  it('each row of the page has a key of its own, also when two rows share one', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const rows = [{ id: 1 }, { id: 1 }, { id: 2 }, { name: 'no id' }]
    const table = connectDataTable({ rows, columns: [] }, dataTableQuery(), rows, () => {}, plain)
    expect(table.keys).toEqual(['1', '1#1', '2', '#3'])
    expect(error).toHaveBeenCalledTimes(1)
    error.mockRestore()
    const byName = connectDataTable(
      { rows: orders, columns, rowKey: (row) => row.name },
      dataTableQuery({ pageSize: 2, page: 2 }),
      orders,
      () => {},
      plain,
    )
    expect(byName.keys).toEqual(['Oʻrik', 'olma'])
  })

  it('says how many rows after a search or a filter, and what is shown when none is left', () => {
    const at = (query: Partial<Parameters<typeof dataTableQuery>[0]>, rows = orders) =>
      connectDataTable(
        { rows, columns, label: 'Orders' },
        dataTableQuery(query),
        matchRows(rows, columns, dataTableQuery(query)),
        () => {},
        plain,
      )
    expect(at({})).toMatchObject({ statusText: '', emptyText: '', pagesLabel: 'Pages of Orders' })
    expect(at({ search: 'toshkent' })).toMatchObject({ statusText: '2 rows', emptyText: '' })
    expect(at({ search: 'nobody' })).toMatchObject({
      statusText: '0 rows',
      emptyText: 'Nothing found',
    })
    expect(at({}, [])).toMatchObject({ emptyText: 'No rows yet' })
  })
})
