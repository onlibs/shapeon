/**
 * The state of a data table and the rows it shows, with no framework: one query shape for the
 * browser and for a server, the rows of a query worked out in the browser, and the query in the
 * address of the page.
 *
 * Every function here is pure and keeps nothing between calls. The adapters keep what is worth
 * keeping with their framework, which knows when rows change, also in place: the rows that match
 * (`matchRows`) while only the page changes, and the search texts (`searchIndex`) while the rows
 * stay the same.
 */

import { type Attrs, type Normalize, partsOf, visuallyHidden, warn } from './attrs'
import { clip } from './safe'
import { en, type Texts } from './texts'

declare const process: { env: { NODE_ENV?: string } }

/** The order of a column: up or down. */
export type SortDirection = 'asc' | 'desc'

/** The column that orders the rows, and which way. One column at a time. */
export interface DataTableSort {
  key: string
  direction: SortDirection
}

/**
 * What the table shows: the same shape when the browser works out the rows and when a server
 * does. A change of what is shown (sort, search, filters, page size) goes back to the first page.
 */
export interface DataTableQuery {
  /** The column that orders the rows, or `null` for the order they came in. */
  sort: DataTableSort | null
  /** The text to find, as typed. Empty finds every row. */
  search: string
  /**
   * The value of each filter, by column key, as the app's own fields set it. `undefined`, `null`,
   * `''`, `[]` and a range with no side filter nothing.
   */
  filters: Readonly<Record<string, unknown>>
  /** The page, from 1. */
  page: number
  /** Rows on a page. */
  pageSize: number
  /**
   * For a server that pages with a cursor instead of numbers: the cursor of the page, as the
   * server gave it, or `null` for the first.
   */
  cursor: string | null
}

/** A column, as far as the rows go: how to read, order, find and filter its value. */
export interface DataTableColumn<Row = unknown> {
  /** The key of the column, and of its value in a row unless `value` reads it. */
  key: string
  /** The value of the column in a row. Default: the row's own field `key`. */
  value?: ((row: Row) => unknown) | undefined
  /** Whether the rows can be ordered by this column. Default `false`. */
  sortable?: boolean | undefined
  /** Orders two values; a negative number puts `a` first. Default: numbers, dates, then text. */
  compare?: ((a: unknown, b: unknown) => number) | undefined
  /** Whether the search looks in this column. Default `true`. */
  searchable?: boolean | undefined
  /**
   * Whether a row stays for the column's filter value. Default: the same value, one of a list,
   * or within `{ from, to }`.
   */
  filter?: ((value: unknown, filter: unknown, row: Row) => boolean) | undefined
  /** Where the text of the column stands, for your CSS as `data-align`. Numbers often `end`. */
  align?: 'start' | 'center' | 'end' | undefined
}

/** One page of the rows that match. */
export interface DataTablePage<Row> {
  /** The rows of the page. */
  rows: Row[]
  /** How many rows match, on every page; `NaN` when a server pages with a cursor and does not say. */
  total: number
  /** How many pages there are: 1 at least. */
  pageCount: number
  /** The page shown, within 1 and `pageCount`. */
  page: number
}

/** A whole number from 1 up to a safe size; anything else is 1. */
const atLeastOne = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(1, Math.trunc(value)), Number.MAX_SAFE_INTEGER)
    : 1

/** The first query of a table, with what the app gave over it. */
export function dataTableQuery(given: Partial<DataTableQuery> = {}): DataTableQuery {
  return {
    sort: given.sort ?? null,
    search: given.search ?? '',
    filters: given.filters ?? {},
    page: atLeastOne(given.page ?? 1),
    pageSize: given.pageSize === undefined ? 20 : atLeastOne(given.pageSize),
    cursor: given.cursor ?? null,
  }
}

/** Back to the first page: the rows on the page before are no longer where they were. */
const fromStart = (query: DataTableQuery): DataTableQuery => ({ ...query, page: 1, cursor: null })

/**
 * The query after a click on a column's header: up, then down, then the order the rows came in.
 * Another column starts up.
 */
export function sortBy(query: DataTableQuery, key: string): DataTableQuery {
  const sort = query.sort
  const next: DataTableSort | null =
    sort?.key !== key
      ? { key, direction: 'asc' }
      : sort.direction === 'asc'
        ? { key, direction: 'desc' }
        : null
  return fromStart({ ...query, sort: next })
}

/** The query with another text to find. */
export function searchFor(query: DataTableQuery, search: string): DataTableQuery {
  return search === query.search ? query : fromStart({ ...query, search })
}

/** Sets a key as the object's own: `__proto__` is a key like any other here. */
const setOwn = (target: Record<string, unknown>, key: string, value: unknown) =>
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  })

/** The query with another value of one filter; an empty value takes the filter off. */
export function filterBy(query: DataTableQuery, key: string, value: unknown): DataTableQuery {
  const filters: Record<string, unknown> = { ...query.filters }
  if (isEmpty(value)) delete filters[key]
  else setOwn(filters, key, value)
  return fromStart({ ...query, filters })
}

/** The query on another page. A server that pages with a cursor gives it with the page. */
export function goToPage(
  query: DataTableQuery,
  page: number,
  cursor: string | null = null,
): DataTableQuery {
  return { ...query, page: atLeastOne(page), cursor }
}

/** The query with another number of rows on a page. */
export function withPageSize(query: DataTableQuery, pageSize: number): DataTableQuery {
  const size = atLeastOne(pageSize)
  return size === query.pageSize ? query : fromStart({ ...query, pageSize: size })
}

/** A value that says nothing: no value, or a NaN or an invalid date. */
const isBlank = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()))

/** A range of a filter: `{ from, to }`, with one side or both. */
const isRange = (value: unknown): value is { from?: unknown; to?: unknown } =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  !(value instanceof Date) &&
  ('from' in value || 'to' in value)

/** Whether a filter value filters nothing. */
const isEmpty = (value: unknown): boolean =>
  isBlank(value) ||
  (Array.isArray(value) && value.length === 0) ||
  (isRange(value) && isBlank(value.from) && isBlank(value.to))

const collators = /* @__PURE__ */ new Map<string, Intl.Collator>()

/**
 * One collator for each language: text ordered as its readers expect, numbers in it as numbers.
 * A language that `Intl` does not take orders as English.
 */
function collatorOf(locale: string): Intl.Collator {
  let collator = collators.get(locale)
  if (!collator) {
    try {
      collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
    } catch {
      collator = new Intl.Collator('en-US', { numeric: true, sensitivity: 'base' })
    }
    collators.set(locale, collator)
  }
  return collator
}

/**
 * Text as the search compares it: one case, one form of each letter, and every apostrophe of
 * Uzbek (`oʻ`, `o‘`, `o'`, `o’`, `o\``) the same.
 */
export const searchText = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ʻʼ‘’`´']/g, "'")

const own = Object.prototype.hasOwnProperty

/** The value of a column in a row: only the row's own field, never one it inherits. */
export const columnValue = <Row>(column: DataTableColumn<Row>, row: Row): unknown =>
  readValue(column, row)

const readValue = <Row>(column: DataTableColumn<Row>, row: Row): unknown => {
  if (column.value) return column.value(row)
  return typeof row === 'object' && row !== null && own.call(row, column.key)
    ? (row as Record<string, unknown>)[column.key]
    : undefined
}

const asText = (value: unknown): string =>
  isBlank(value)
    ? ''
    : Array.isArray(value)
      ? value.map(asText).join(' ')
      : value instanceof Date
        ? value.toISOString()
        : String(value)

/** A date as its time, also an ISO text against a date; else the value as it is. */
const timeOf = (value: unknown, other: unknown): unknown => {
  if (value instanceof Date) return value.getTime()
  if (other instanceof Date && typeof value === 'string') {
    const time = Date.parse(value)
    return Number.isNaN(time) ? value : time
  }
  return value
}

/** The default order: numbers, dates (also against ISO text), true after false, then text. */
function compareValues(a: unknown, b: unknown, collator: Intl.Collator): number {
  const left = timeOf(a, b)
  const right = timeOf(b, a)
  if (typeof left === 'number' && typeof right === 'number')
    return left < right ? -1 : left > right ? 1 : 0
  if (typeof left === 'boolean' && typeof right === 'boolean') return Number(left) - Number(right)
  return collator.compare(String(left), String(right))
}

/** Equal, also a number and its text, a date and its ISO text: a filter from an address is text. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (isBlank(a) || isBlank(b)) return false
  const left = timeOf(a, b)
  const right = timeOf(b, a)
  return left === right || String(left) === String(right)
}

/** The default filter: the same value, one of a list, or within `{ from, to }`. */
function keeps(value: unknown, filter: unknown, collator: Intl.Collator): boolean {
  if (Array.isArray(filter)) {
    const values = Array.isArray(value) ? value : [value]
    return values.some((one) => filter.some((wanted) => same(one, wanted)))
  }
  if (isRange(filter)) {
    if (isBlank(value)) return false
    const { from, to } = filter
    if (!isBlank(from) && compareValues(value, from, collator) < 0) return false
    if (!isBlank(to) && compareValues(value, to, collator) > 0) return false
    return true
  }
  return Array.isArray(value) ? value.some((one) => same(one, filter)) : same(value, filter)
}

/**
 * The text of each row that the search looks in. Worth keeping while the rows and the columns
 * stay the same, and giving to `matchRows`: each search then only compares.
 */
export function searchIndex<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
): string[] {
  const searched = columns.filter((column) => column.searchable !== false)
  return rows.map((row) =>
    searchText(searched.map((column) => asText(readValue(column, row))).join('\u0000')),
  )
}

/**
 * The rows that a query lets through, in its order: the filters, then the search, then the
 * order. A filter of a key that no column has reads the row's own field of that name. Only a
 * column that can be ordered orders the rows.
 *
 * @param index The texts of `searchIndex` for these rows and columns, kept by the adapter.
 */
export function matchRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
  query: Pick<DataTableQuery, 'sort' | 'search' | 'filters'>,
  locale = 'en-US',
  index?: readonly string[],
): Row[] {
  const collator = collatorOf(locale)
  const byKey = new Map(columns.map((column) => [column.key, column]))
  const filters = Object.keys(query.filters)
    .map((key) => [key, query.filters[key]] as const)
    .filter(([, value]) => !isEmpty(value))
  const words = searchText(query.search.trim()).split(/\s+/).filter(Boolean)
  const texts = words.length ? (index ?? searchIndex(rows, columns)) : []
  const out: Row[] = []
  rows.forEach((row, at) => {
    for (const [key, filter] of filters) {
      const column = byKey.get(key) ?? { key }
      const value = readValue(column, row)
      if (!(column.filter ? column.filter(value, filter, row) : keeps(value, filter, collator)))
        return
    }
    // Every word somewhere in the row, in any order.
    if (words.length && !words.every((word) => (texts[at] ?? '').includes(word))) return
    out.push(row)
  })
  const sort = query.sort
  const column = sort && byKey.get(sort.key)
  if (!sort || !column?.sortable) return out
  const sign = sort.direction === 'desc' ? -1 : 1
  const compare = column.compare ?? ((a: unknown, b: unknown) => compareValues(a, b, collator))
  // Each value read once, not on every comparison.
  const values = out.map((row) => readValue(column, row))
  const order = out.map((_, at) => at)
  order.sort((a, b) => {
    const left = values[a]
    const right = values[b]
    // No value goes last both ways; equal values keep the order they came in.
    if (isBlank(left) || isBlank(right)) return isBlank(left) ? (isBlank(right) ? a - b : 1) : -1
    return sign * compare(left, right) || a - b
  })
  return order.map((at) => out[at] as Row)
}

/** One page of the rows that match: a page past the last shows the last. */
export function pageRows<Row>(
  matched: readonly Row[],
  query: Pick<DataTableQuery, 'page' | 'pageSize'>,
): DataTablePage<Row> {
  const pageSize = atLeastOne(query.pageSize)
  const total = matched.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(atLeastOne(query.page), pageCount)
  const start = (page - 1) * pageSize
  return { rows: matched.slice(start, start + pageSize), total, pageCount, page }
}

/** The page of a query, worked out in the browser at once: `matchRows`, then `pageRows`. */
export function dataTableRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableColumn<Row>[],
  query: DataTableQuery,
  locale = 'en-US',
): DataTablePage<Row> {
  return pageRows(matchRows(rows, columns, query, locale), query)
}

/** The names of a query in the address of the page. */
export interface DataTableParamNames {
  /** Default `sort`: `name` up, `-name` down. A column key cannot start with `-`. */
  sort?: string | undefined
  /** Default `q`. */
  search?: string | undefined
  /** Default `page`. */
  page?: string | undefined
  /** Default `size`. */
  pageSize?: string | undefined
  /** Default `cursor`. */
  cursor?: string | undefined
  /** In front of each filter's key, not empty. Default `f.`: `f.city=1`, a list `f.city[]=1`. */
  filter?: string | undefined
}

const names = (
  given: DataTableParamNames = {},
): { [Name in keyof DataTableParamNames]-?: string } => ({
  sort: given.sort || 'sort',
  search: given.search || 'q',
  page: given.page || 'page',
  pageSize: given.pageSize || 'size',
  cursor: given.cursor || 'cursor',
  filter: given.filter || 'f.',
})

/** A filter value as text: a date as ISO text, a range as JSON. */
const toParam = (value: unknown): string =>
  value instanceof Date
    ? value.toISOString()
    : isRange(value)
      ? JSON.stringify(value)
      : String(value)

/**
 * The query as the search part of an address, to keep it in the address of the page: a link
 * then opens the same rows. What equals `defaults` is left out, so the first page has a short
 * address; a default that was taken off is written empty, so it does not come back. A list of a
 * filter goes as `f.key[]`, one parameter for each value.
 */
export function queryToSearchParams(
  query: DataTableQuery,
  defaults: Partial<DataTableQuery> = {},
  paramNames?: DataTableParamNames,
): URLSearchParams {
  const name = names(paramNames)
  const base = dataTableQuery(defaults)
  const params = new URLSearchParams()
  if (JSON.stringify(query.sort) !== JSON.stringify(base.sort))
    params.set(
      name.sort,
      query.sort ? `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.key}` : '',
    )
  if (query.search !== base.search) params.set(name.search, query.search)
  for (const key of Object.keys(query.filters)) {
    const value = query.filters[key]
    if (isEmpty(value)) continue
    if (Array.isArray(value)) {
      for (const one of value) params.append(`${name.filter}${key}[]`, toParam(one))
    } else params.set(`${name.filter}${key}`, toParam(value))
  }
  // A default filter taken off is written empty, so the default does not come back.
  for (const key of Object.keys(base.filters)) {
    if (!isEmpty(base.filters[key]) && isEmpty(query.filters[key]))
      params.set(`${name.filter}${key}`, '')
  }
  if (query.page !== base.page) params.set(name.page, String(query.page))
  if (query.pageSize !== base.pageSize) params.set(name.pageSize, String(query.pageSize))
  if (query.cursor) params.set(name.cursor, query.cursor)
  return params
}

/**
 * The query in the search part of an address, over `defaults`. Filters come back as text, a list
 * of text from `f.key[]`, or a range `{ from, to }`; the app turns text into numbers or dates if
 * it needs them. An empty sort, search or filter takes off the default. A page or a size that is
 * no whole number above 0 is left out.
 */
export function queryFromSearchParams(
  params: URLSearchParams | string,
  defaults: Partial<DataTableQuery> = {},
  paramNames?: DataTableParamNames,
): DataTableQuery {
  const name = names(paramNames)
  const read = typeof params === 'string' ? new URLSearchParams(params) : params
  const query = dataTableQuery(defaults)
  // An address can be long and is anyone's: each value is read up to `maxText`, a key up to 256
  // characters, a list up to 1000 values.
  const text = (value: string | null) => (value === null ? null : clip(value))
  const sort = text(read.get(name.sort))
  if (sort !== null) {
    const key = sort.replace(/^-/, '')
    query.sort = key ? { key, direction: sort.startsWith('-') ? 'desc' : 'asc' } : null
  }
  query.search = text(read.get(name.search)) ?? query.search
  const whole = (text: string | null) =>
    text && /^[1-9]\d{0,14}$/.test(text) ? Number(text) : null
  query.page = whole(read.get(name.page)) ?? query.page
  query.pageSize = whole(read.get(name.pageSize)) ?? query.pageSize
  query.cursor = text(read.get(name.cursor)) || query.cursor
  const filters: Record<string, unknown> = { ...query.filters }
  for (const param of new Set(read.keys())) {
    if (!param.startsWith(name.filter)) continue
    const list = param.endsWith('[]')
    const key = param.slice(name.filter.length, list ? -2 : undefined)
    if (!key || key.length > 256) continue
    const values = read
      .getAll(param)
      .slice(0, 1000)
      .filter((value) => value !== '')
      .map((value) => fromParam(clip(value)))
    if (list ? values.length > 0 : values[0] !== undefined)
      setOwn(filters, key, list ? values : values[0])
    else delete filters[key]
  }
  query.filters = filters
  return query
}

/** A filter value from the address: a range as it was written, any other text as text. */
function fromParam(text: string): unknown {
  if (!text.startsWith('{')) return text
  try {
    const value = JSON.parse(text) as unknown
    const keys = isRange(value) ? Object.keys(value) : []
    return keys.length > 0 && keys.every((key) => key === 'from' || key === 'to') ? value : text
  } catch {
    return text
  }
}

/** What the app gives a data table, as far as the core goes. */
/** What a server says of the rows that match, besides the page of them. */
export type DataTableServer =
  | {
      /** How many rows match, on every page. */
      total: number
      nextCursor?: undefined
    }
  | {
      /** The cursor of the next page, as the server gave it, or `null` on the last page. */
      nextCursor: string | null
      total?: undefined
    }

export interface DataTableOptions<Row = unknown> {
  /** All rows, in the order they came. Give a new array when they change, or change them in place in Vue. */
  rows: readonly Row[]
  /** The columns: how to read, order, find and filter each value. */
  columns: readonly DataTableColumn<Row>[]
  /**
   * What tells the rows apart: the key of a field, or a function. Default: `id`, else the place of
   * the row in `rows`. The selection keeps these keys: give one that stays when rows change.
   */
  rowKey?: string | ((row: Row) => string | number) | undefined
  /** Shows a box to select each row, and one in the header for the rows of the page. */
  selectable?: boolean | undefined
  /** The keys of the selected rows, to control them: set them with the change handler. */
  selected?: readonly (string | number)[] | undefined
  /** The keys of the rows selected at first, when `selected` is not set. */
  defaultSelected?: readonly (string | number)[] | undefined
  /** Sends the keys of the selected rows with a form, one field each under this name. */
  name?: string | undefined
  /**
   * The rows come from a server, already ordered, found, filtered and paged for the query, and
   * are shown as they came. `total`: how many rows match, for numbered pages. `nextCursor`: for a
   * server that pages with a cursor, that of the next page, or `null` on the last.
   */
  server?: DataTableServer | undefined
  /** Rows are on their way: the table says it is busy, and its pages wait. */
  loading?: boolean | undefined
  /**
   * All rows that match in one box that scrolls, with only those in view drawn: for many
   * thousands of rows, in place of pages. Rows have one height, measured from the first one
   * drawn; `rowHeight` is the guess before that. Not with `server`, which gives pages.
   */
  virtual?: boolean | { rowHeight?: number | undefined; overscan?: number | undefined } | undefined
  /** The query, to control it: set it with the change handler. */
  query?: Partial<DataTableQuery> | undefined
  /** The query at first, when `query` is not set: a sort, a page size, filters. */
  defaultQuery?: Partial<DataTableQuery> | undefined
  /** The language of the order of text. Default: the provider's, else `en-US`. */
  locale?: string | undefined
  /** The name of the table for screen readers, when no heading names it. */
  label?: string | undefined
  /** The name of the search field. Default: the provider's texts, else `Search`. */
  searchLabel?: string | undefined
}

export const dataTableOptionKeys: Record<keyof DataTableOptions, true> = {
  rows: true,
  columns: true,
  rowKey: true,
  selectable: true,
  selected: true,
  defaultSelected: true,
  name: true,
  server: true,
  loading: true,
  virtual: true,
  query: true,
  defaultQuery: true,
  locale: true,
  label: true,
  searchLabel: true,
}

export interface DataTableApi<Row = unknown, Props = Attrs> extends DataTablePage<Row> {
  /** The query now. */
  query: DataTableQuery
  /** The rows that match on every page, in order; with a server, the rows it gave. */
  matched: readonly Row[]
  /** Rows are on their way from a server. */
  loading: boolean
  /** All rows scroll in one box, and only those in view are drawn. */
  virtual: boolean
  /** The place of each row of the page among the rows that match, from 0. */
  rowIndexes: number[]
  /** Sets the whole query: the change handler is called. */
  setQuery(query: DataTableQuery): void
  /** Orders by a column: up, down, then as the rows came. */
  toggleSort(key: string): void
  /** Sets the order, or `null` for the order the rows came in. */
  setSort(sort: DataTableSort | null): void
  /** Sets the text to find. */
  setSearch(search: string): void
  /** Sets one filter; an empty value takes it off. */
  setFilter(key: string, value: unknown): void
  /** Goes to a page. */
  setPage(page: number): void
  /** Sets the number of rows on a page. */
  setPageSize(pageSize: number): void
  /** The key of a row, from `rowKey`. */
  keyOf(row: Row, index: number): string
  /** The keys of the rows of the page, in order, each one once: a repeated key gets its place. */
  keys: string[]
  /** Whether each row has a box to select it. */
  selectable: boolean
  /** The keys of the selected rows, on every page, that are still in `rows`, in their order. */
  selected: string[]
  /** The selected rows, in the order of `rows`. */
  selectedRows: Row[]
  /** Whether the row of a key is selected. */
  isSelected(key: string | number): boolean
  /** Selects the row of a key, or takes it out of the selection. */
  toggleSelected(key: string | number): void
  /** Selects every row of the page, or none of them when all already are. */
  toggleAllSelected(): void
  /** Sets the selection: the keys of the rows. The change handler gets them in the order of the rows. */
  setSelected(keys: readonly (string | number)[]): void
  /** Selects no row. */
  clearSelection(): void
  /** All rows of the page are selected (`true`), some (`'indeterminate'`), or none (`false`). */
  allSelected: boolean | 'indeterminate'
  /** The fields that send the selection with a form: render them in the root. */
  hiddenInputs: { name: string; value: string }[]
  getSelectAllCellProps(): Props
  getSelectAllProps(): Props
  getSelectCellProps(): Props
  getSelectProps(row: Row, key: string): Props
  /** What screen readers hear after the search or a filter changes; render it in the root. */
  statusText: string
  /** What the table shows when no row is there or none matches; empty while there are rows. */
  emptyText: string
  /** The name of the table's pages for screen readers: each landmark has a name of its own. */
  pagesLabel: string
  getRootProps(): Props
  /**
   * The box around the table. A virtual table scrolls in it, down and across; another one only
   * across, when it is wider than the box. `scrolls`: the box is narrower than the table, as the
   * adapter measures it. A box that scrolls is a named region that takes the focus, to scroll by
   * keyboard; a box that does not scroll clips nothing.
   */
  getViewportProps(scrolls?: boolean): Props
  /** Empty space for the rows of a virtual table that are not drawn, in pixels. */
  getSpaceProps(height: number): Props
  getSpaceCellProps(): Props
  getSearchProps(): Props
  getStatusProps(): Props
  getTableProps(): Props
  getHeadProps(): Props
  getHeaderRowProps(): Props
  getHeaderCellProps(column: DataTableColumn<Row>): Props
  getSortTriggerProps(column: DataTableColumn<Row>): Props
  getSortIndicatorProps(column: DataTableColumn<Row>): Props
  getBodyProps(): Props
  getRowProps(row: Row, index: number): Props
  getCellProps(column: DataTableColumn<Row>, row: Row): Props
  getEmptyProps(): Props
  getEmptyCellProps(): Props
}

/** Keys already warned about: once each. */
const repeated = /* @__PURE__ */ new Set<string>()
/** Said once: rows from a server with no key of their own cannot be selected across pages. */
let keyless = false
/** Said once: `virtual` with `server`, which pages. */
let paged = false

/** The keys of all rows that match in a virtual table, by the array of them and `rowKey`. */
const keysOfMatched = /* @__PURE__ */ new WeakMap<object, { by: unknown; keys: Set<string> }>()
function cachedKeys(
  matched: readonly unknown[],
  by: unknown,
  read: () => Set<string>,
): Set<string> {
  const known = keysOfMatched.get(matched)
  if (known && known.by === by) return known.keys
  const keys = read()
  keysOfMatched.set(matched, { by, keys })
  return keys
}

/** The rows of a virtual table to draw, by their places among those that match. */
function virtualPage<Row>(matched: readonly Row[], drawn: readonly number[]): DataTablePage<Row> {
  const rows: Row[] = []
  for (const index of drawn) if (index < matched.length) rows.push(matched[index] as Row)
  return { rows, total: matched.length, pageCount: 1, page: 1 }
}

/** The page that a server gave, with the count of pages from what it says. */
function serverPage<Row>(
  rows: readonly Row[],
  query: DataTableQuery,
  server: DataTableServer,
): DataTablePage<Row> {
  const size = atLeastOne(query.pageSize)
  if (server.total === undefined) {
    // A cursor: no count; the next page is there while the server gives its cursor. With no
    // cursor, the server gives the first page, whatever number the query says.
    const asked = query.cursor === null ? 1 : atLeastOne(query.page)
    const pageCount = asked + (server.nextCursor === null ? 0 : 1)
    return { rows: [...rows], total: Number.NaN, pageCount, page: asked }
  }
  const asked = atLeastOne(query.page)
  // A count that is no count: at least the rows up to these.
  const total =
    Number.isFinite(server.total) && server.total >= 0
      ? Math.trunc(server.total)
      : (asked - 1) * size + rows.length
  const pageCount = Math.max(1, Math.ceil(total / size))
  return { rows: [...rows], total, pageCount, page: Math.min(asked, pageCount) }
}

/** How long screen readers wait after the last change of the search before hearing the count. */
export const dataTableStatusDelay = 500

/** Whether a query lets through less than every row: a search or a filter is set. */
const narrows = (query: DataTableQuery) =>
  query.search.trim() !== '' ||
  Object.keys(query.filters).some((key) => !isEmpty(query.filters[key]))

/** The key that a row brings itself, if any. */
function ownKeyOf<Row>(
  row: Row,
  rowKey: DataTableOptions<Row>['rowKey'] = 'id',
): string | undefined {
  const key =
    typeof rowKey === 'function'
      ? rowKey(row)
      : typeof row === 'object' && row !== null && own.call(row, rowKey)
        ? (row as Record<string, unknown>)[rowKey]
        : undefined
  return key === undefined || key === null ? undefined : String(key)
}

/** The selected rows that are still there, and their keys. */
export interface DataTableSelected<Row = unknown> {
  /** In the order of the rows, each once. */
  keys: string[]
  /** In their order. */
  rows: Row[]
}

/**
 * The selected rows that are still in `rows`, and their keys, each once, in the order of the
 * rows. A row with no key of its own is keyed by its first place in the rows (`#4`), which stays
 * when they are ordered, found or paged; the same row twice shares one key, as two rows with one
 * id do. With `server`, `rows` are one page: every key stays, in the order given, and `rows` are
 * the selected ones of that page. Pure, like `matchRows`: the adapter keeps it while the rows and
 * the keys stay.
 */
export function selectedRowsOf<Row>(
  rows: readonly Row[],
  keys: readonly (string | number)[],
  rowKey?: DataTableOptions<Row>['rowKey'],
  server?: boolean,
): DataTableSelected<Row> {
  const chosen = new Set(keys.map(String))
  const found = new Set<string>()
  const picked: Row[] = []
  if (chosen.size === 0) return { keys: [], rows: picked }
  if (server) {
    // A row with no key of its own has none that holds on another page: it is never selected.
    for (const row of rows) {
      const key = ownKeyOf(row, rowKey)
      if (key !== undefined && chosen.has(key)) picked.push(row)
    }
    return { keys: [...chosen], rows: picked }
  }
  const first = new Map<Row, number>()
  rows.forEach((row, place) => {
    let key = ownKeyOf(row, rowKey)
    if (key === undefined) {
      if (!first.has(row)) first.set(row, place)
      key = `#${first.get(row)}`
    }
    if (!chosen.has(key)) return
    picked.push(row)
    found.add(key)
  })
  return { keys: [...found], rows: picked }
}

/** The cursors of the pages seen, kept by the adapter while the query orders and finds the same. */
export interface DataTableCursors {
  /** The order, search, filters and page size that the cursors are of. */
  of: string
  /** The cursor that opens each page seen. */
  pages: Map<number, string | null>
}

/** The selection of a table, as the adapter keeps it. */
export interface DataTableSelection<Row = unknown> {
  /** The keys selected now. */
  keys: readonly (string | number)[]
  /** Called with the new keys. */
  onChange(keys: string[]): void
  /** `selectedRowsOf` of the rows and the keys, kept by the adapter; worked out when not given. */
  selected?: DataTableSelected<Row> | undefined
}

/**
 * A data table: its query, the page of rows, and the attributes of its parts. `matched` comes
 * from `matchRows`, kept by the adapter while the rows, the columns and what is shown stay.
 */
export function connectDataTable<Row, Props = Attrs>(
  options: DataTableOptions<Row>,
  query: DataTableQuery,
  matched: readonly Row[],
  onQueryChange: (query: DataTableQuery) => void,
  normalize: Normalize,
  texts: Texts['dataTable'] = en.dataTable,
  selection: DataTableSelection<Row> = { keys: [], onChange: () => {} },
  /** With a server that pages with a cursor: the cursor of each page seen, kept by the adapter. */
  cursors: DataTableCursors = { of: '', pages: new Map() },
  /** With `virtual`: the places of the rows to draw (`virtualIndexes`), kept by the adapter. */
  drawn: readonly number[] = [],
): DataTableApi<Row, Props> {
  const part = partsOf<Props>('data-table', normalize)
  const { server } = options
  const virtual = Boolean(options.virtual) && !server
  if (options.virtual && server && process.env.NODE_ENV !== 'production' && !paged) {
    paged = true
    warn('DataTable: `virtual` is for rows in the browser; with `server`, the table has pages.')
  }
  if (server?.nextCursor !== undefined) {
    // Another order, search, filter or page size: the cursors seen are of other rows.
    const of = JSON.stringify([query.sort, query.search, query.filters, query.pageSize])
    if (cursors.of !== of) {
      cursors.of = of
      cursors.pages.clear()
    }
  }
  const loading = options.loading === true
  const page = server
    ? serverPage(options.rows, query, server)
    : virtual
      ? virtualPage(matched, drawn)
      : pageRows(matched, query)
  const set = (next: DataTableQuery) => {
    if (next !== query) onQueryChange(next)
  }
  const toggleSort = (key: string) => set(sortBy(query, key))
  const directionOf = (column: DataTableColumn<Row>) =>
    query.sort?.key === column.key ? query.sort.direction : undefined
  const { rowKey } = options
  /** Else the first place of the row in all rows, as `selectedRowsOf` keys it. */
  const keyOf = (row: Row, index: number) => {
    const key = ownKeyOf(row, rowKey)
    if (key !== undefined) return key
    if (server && options.selectable && process.env.NODE_ENV !== 'production' && !keyless) {
      keyless = true
      warn('DataTable: rows from a server need a key of their own to be selected: give `rowKey`.')
    }
    const place = options.rows.indexOf(row)
    return `#${place < 0 ? index : place}`
  }

  const searched = narrows(query)
  // The selection: only keys of rows that are still there count.
  const found =
    selection.selected ?? selectedRowsOf(options.rows, selection.keys, rowKey, server !== undefined)
  const selected = found.keys
  const picked = new Set(selected)
  // Always in the order of the rows, each key once, and only keys of rows that are there; with a
  // server, every key, as the rows of other pages are not here.
  const setSelected = (keys: readonly (string | number)[]) =>
    selection.onChange(selectedRowsOf(options.rows, keys, rowKey, server !== undefined).keys)
  const toggleSelected = (key: string | number) => {
    const one = String(key)
    setSelected(picked.has(one) ? selected.filter((other) => other !== one) : [...selected, one])
  }
  const start = (page.page - 1) * atLeastOne(query.pageSize)
  const rowIndexes = virtual
    ? drawn.filter((index) => index < matched.length)
    : page.rows.map((_, at) => start + at)
  const keys: string[] = []
  const seen = new Set<string>()
  page.rows.forEach((row, at) => {
    let key = keyOf(row, rowIndexes[at] ?? at)
    if (seen.has(key)) {
      if (process.env.NODE_ENV !== 'production' && !repeated.has(key)) {
        repeated.add(key)
        warn(`DataTable: two rows have the key "${key}": give \`rowKey\` a field that is unique.`)
      }
      for (let extra = rowIndexes[at] ?? at; seen.has(key); extra++) key = `${key}#${extra}`
    }
    seen.add(key)
    keys.push(key)
  })
  // The keys that the boxes of the page select: a repeated key is one box's worth.
  /** The key that selects a row: with a server, only one of its own, which holds on every page. */
  const pickKey = (row: Row, index: number) => (server ? ownKeyOf(row, rowKey) : keyOf(row, index))
  // The rows that the box in the header selects: those of the page, or all of a virtual table.
  const scope = virtual ? matched : page.rows
  const scopeKeys = () => {
    const found = new Set<string>()
    scope.forEach((row, at) => {
      const key = pickKey(row, virtual ? at : (rowIndexes[at] ?? at))
      if (key !== undefined) found.add(key)
    })
    return found
  }
  // A virtual table has many rows: their keys are read only while something is selected, and
  // once for the same rows that match.
  const onPageSet = !virtual
    ? scopeKeys()
    : picked.size === 0
      ? undefined
      : cachedKeys(matched, rowKey, scopeKeys)
  const onPage = onPageSet ? [...onPageSet].filter((key) => picked.has(key)).length : 0
  const allSelected: boolean | 'indeterminate' =
    onPageSet && onPageSet.size > 0 && onPage === onPageSet.size
      ? true
      : onPage > 0
        ? 'indeterminate'
        : false
  const toggleAllSelected = () => {
    const all = onPageSet ?? cachedKeys(matched, rowKey, scopeKeys)
    setSelected(
      allSelected === true
        ? selected.filter((key) => !all.has(key))
        : [...selected, ...[...all].filter((key) => !picked.has(key))],
    )
  }
  const firstColumn = options.columns[0]
  /** A row by its first column, to name its box: "Select Ali Valiyev"; else by its number. */
  const nameOf = (row: Row) => {
    const value = firstColumn ? columnValue(firstColumn, row) : undefined
    return asText(value) || texts.row((rowIndexes[page.rows.indexOf(row)] ?? 0) + 1)
  }
  const box = (checked: boolean, label: string, onChange: () => void, disabled?: boolean) =>
    part('select', {
      type: 'checkbox',
      checked,
      disabled,
      'aria-label': label,
      'data-state': checked ? 'checked' : 'unchecked',
      onChange,
    })
  return {
    ...page,
    query,
    matched: server ? options.rows : matched,
    loading,
    virtual,
    rowIndexes,
    setQuery: set,
    toggleSort,
    setSort: (sort) => set(fromStart({ ...query, sort })),
    setSearch: (search) => set(searchFor(query, search)),
    setFilter: (key, value) => set(filterBy(query, key, value)),
    setPage: (target) => {
      // Before a server's first answer, its count is not known: no last page yet.
      const next =
        server?.total !== undefined && page.total === 0
          ? atLeastOne(target)
          : Math.min(atLeastOne(target), page.pageCount)
      if (server?.total !== undefined || !server) return set(goToPage(query, next))
      // A cursor: the next page's from the server, a page seen before from the memory, else the
      // first page, whose cursor is none.
      if (next === page.page + 1 && server.nextCursor !== null) {
        cursors.pages.set(next, server.nextCursor)
        return set(goToPage(query, next, server.nextCursor))
      }
      const known = cursors.pages.get(next)
      set(next === 1 || known === undefined ? goToPage(query, 1) : goToPage(query, next, known))
    },
    setPageSize: (size) => set(withPageSize(query, size)),
    keyOf,
    keys,
    selectable: options.selectable === true,
    selected,
    selectedRows: found.rows,
    isSelected: (key) => picked.has(String(key)),
    toggleSelected,
    toggleAllSelected,
    setSelected,
    clearSelection: () => setSelected([]),
    allSelected,
    hiddenInputs: options.name
      ? selected.map((value) => ({ name: options.name as string, value }))
      : [],
    getSelectAllCellProps: () => part('select-all-cell', { scope: 'col' }),
    getSelectAllProps: () =>
      ({
        ...box(
          allSelected === true,
          virtual ? texts.selectAllRows : texts.selectAll,
          toggleAllSelected,
          // No row that can be selected: none, or rows from a server with no key of their own.
          virtual ? scope.length === 0 : onPageSet?.size === 0,
        ),
        'data-state':
          allSelected === 'indeterminate' ? 'indeterminate' : allSelected ? 'checked' : 'unchecked',
      }) as Props,
    getSelectCellProps: () => part('select-cell', {}),
    getSelectProps: (row, key) => {
      const own = !server || ownKeyOf(row, rowKey) !== undefined
      return box(
        own && picked.has(key),
        texts.selectRow(nameOf(row)),
        () => {
          if (own) toggleSelected(key)
        },
        !own,
      )
    },
    // Nothing while rows are on their way: the count would be of the rows before.
    // With a cursor there is no count: only that nothing was found.
    statusText:
      !searched || loading
        ? ''
        : !Number.isNaN(page.total)
          ? texts.results(page.total)
          : page.rows.length === 0
            ? texts.results(0)
            : '',
    emptyText:
      page.rows.length > 0
        ? ''
        : loading
          ? texts.loading
          : searched
            ? texts.noResults
            : texts.empty,
    pagesLabel: texts.pages(options.label),
    getRootProps: () => part('root', { 'data-loading': loading ? '' : undefined }),
    getSearchProps: () =>
      normalize.element({
        'data-shapeon': 'input data-table-search',
        type: 'search',
        autoComplete: 'off',
        value: query.search,
        'aria-label': options.searchLabel ?? texts.search,
        onChange: (event: { currentTarget: { value: string } }) =>
          set(searchFor(query, event.currentTarget.value)),
      } as Attrs) as Props,
    getStatusProps: () => part('status', { role: 'status', style: visuallyHidden }),
    getTableProps: () =>
      part('table', {
        'aria-label': options.label,
        'aria-busy': loading || undefined,
        // Of a virtual table only some rows are there: screen readers hear how many in all.
        'aria-rowcount': virtual ? matched.length + 1 : undefined,
      }),
    getViewportProps: (scrolls = false) => {
      // Scrolls by keyboard too; named after the table. A virtual box with no height would draw
      // every row: its height is the variable's, which your CSS sets.
      const focusable = virtual || scrolls
      return part('viewport', {
        role: focusable ? 'region' : undefined,
        tabIndex: focusable ? 0 : undefined,
        'aria-label': focusable ? options.label : undefined,
        'data-virtual': virtual ? '' : undefined,
        // Only a box that scrolls clips: a popup of the app in a cell of a table that fits stays
        // whole.
        style: virtual
          ? { overflow: 'auto', maxBlockSize: 'var(--shapeon-data-table-height, 30rem)' }
          : { overflowX: scrolls ? 'auto' : undefined },
      })
    },
    getSpaceProps: (height) =>
      part('space', { 'aria-hidden': true, style: { height: `${Math.max(0, height)}px` } }),
    getSpaceCellProps: () =>
      part('space-cell', {
        colSpan: Math.max(1, options.columns.length + (options.selectable ? 1 : 0)),
        style: { padding: 0, border: 0 },
      }),
    getHeadProps: () => part('head', {}),
    getHeaderRowProps: () => part('header-row', { 'aria-rowindex': virtual ? 1 : undefined }),
    getHeaderCellProps: (column) => {
      const direction = directionOf(column)
      return part('header-cell', {
        scope: 'col',
        'aria-sort': column.sortable
          ? direction === 'asc'
            ? 'ascending'
            : direction === 'desc'
              ? 'descending'
              : 'none'
          : undefined,
        'data-align': column.align,
        'data-sortable': column.sortable ? '' : undefined,
      })
    },
    getSortTriggerProps: (column) =>
      part('sort-trigger', {
        type: 'button',
        'data-direction': directionOf(column) ?? 'none',
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (!event.defaultPrevented) toggleSort(column.key)
        },
      }),
    getSortIndicatorProps: (column) =>
      part('sort-indicator', {
        'aria-hidden': true,
        'data-direction': directionOf(column) ?? 'none',
      }),
    getBodyProps: () => part('body', {}),
    getRowProps: (row, index) =>
      part('row', {
        'data-selected': picked.has(pickKey(row, index) ?? '') ? '' : undefined,
        'aria-rowindex': virtual ? index + 2 : undefined,
      }),
    getCellProps: (column) => part('cell', { 'data-align': column.align }),
    getEmptyProps: () => part('empty', {}),
    getEmptyCellProps: () =>
      part('empty-cell', {
        colSpan: Math.max(1, options.columns.length + (options.selectable ? 1 : 0)),
      }),
  }
}
