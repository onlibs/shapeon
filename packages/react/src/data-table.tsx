/**
 * A table of rows: ordered by a column, found by a search, filtered by the app's own fields, on
 * pages. The rows are worked out in the browser.
 *
 * @packageDocumentation
 */

import {
  type DataTableColumn as CoreColumn,
  columnValue,
  connectDataTable,
  type DataTableApi,
  type DataTableCursors,
  type DataTableOptions,
  type DataTablePage,
  type DataTableQuery,
  type DataTableSort,
  dataTableOptionKeys,
  dataTableQuery,
  dataTableStatusDelay,
  goToPage,
  matchRows,
  missingRoot,
  rowPitch,
  type SortDirection,
  searchIndex,
  selectedRowsOf,
  splitProps,
  virtualIndexes,
  virtualItems,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useMergedRef } from './internal/popup'
import { useTexts } from './internal/texts'
import { Pagination } from './pagination'

export type { DataTablePage, DataTableQuery, DataTableSort, SortDirection }

/** A column: its header, what its cells show, and how its value is read, ordered and found. */
export interface DataTableColumn<Row = unknown> extends CoreColumn<Row> {
  /** The header. Default: the key. */
  label?: ReactNode
  /** What a cell shows. Default: the value as text. */
  cell?: ((row: Row, value: unknown) => ReactNode) | undefined
}

export interface UseDataTableOptions<Row = unknown> extends Omit<DataTableOptions<Row>, 'columns'> {
  /**
   * The columns. Keep the array the same between renders (outside the component, or in
   * `useMemo`): a new one works the rows out again.
   */
  columns: readonly DataTableColumn<Row>[]
  /**
   * Called with the new query: a sort, a search, a filter, a page. `signal` ends when the table
   * asks for another query, and when it goes away: for the rows a server may still be sending.
   */
  onQueryChange?: ((query: DataTableQuery, context: { signal: AbortSignal }) => void) | undefined
  /** Called with the keys of the selected rows. */
  onSelectedChange?: ((keys: string[]) => void) | undefined
}

/** State and attributes of a data table, for your own markup. */
export type UseDataTableReturn<Row = unknown> = DataTableApi<Row, HTMLAttributes<HTMLElement>> & {
  /** The columns, as given. */
  columns: readonly DataTableColumn<Row>[]
  /** With `virtual`: the height of a row, measured, else the guess. */
  rowHeight: number
  /**
   * With `virtual`: what the box that scrolls says, for the rows to draw. `keep` is the place of
   * the row with the focus, drawn wherever it is; `null` when none has it.
   */
  setView(view: DataTableView): void
}

/** What the box of a virtual table says: all in pixels but `keep`. */
export interface DataTableView {
  offset?: number | undefined
  viewport?: number | undefined
  rowHeight?: number | undefined
  keep?: number | null | undefined
}

/** The data table without components: spread the attributes on your own elements. */
export function useDataTable<Row>(options: UseDataTableOptions<Row>): UseDataTableReturn<Row> {
  const texts = useTexts()
  const [own, setOwn] = useState(() => dataTableQuery(options.defaultQuery))
  const [ownSelected, setOwnSelected] = useState(options.defaultSelected ?? [])
  const given = options.query
  const query = useMemo(() => (given ? dataTableQuery(given) : own), [given, own])
  const { rows, columns } = options
  const locale = options.locale ?? texts.locale
  // A server orders, finds, filters and pages its rows itself.
  const server = options.server !== undefined
  const searching = !server && query.search.trim() !== ''
  // The texts of the search, once for these rows and columns; only when a search needs them.
  const index = useMemo(
    () => (searching ? searchIndex(rows, columns) : undefined),
    [rows, columns, searching],
  )
  // Not the page: another page of the same rows works out nothing again.
  const { sort, search, filters } = query
  const matched = useMemo(
    () => (server ? rows : matchRows(rows, columns, { sort, search, filters }, locale, index)),
    [server, rows, columns, sort, search, filters, locale, index],
  )
  // The selected rows, worked out again only when the rows or the keys change.
  const selectedKeys = options.selected ?? ownSelected
  const { rowKey } = options
  const selected = useMemo(
    () => selectedRowsOf(rows, selectedKeys, rowKey, server),
    [rows, selectedKeys, rowKey, server],
  )
  // A virtual table: the rows to draw, from where its box is scrolled.
  const virtual = Boolean(options.virtual) && !server
  const tuning = typeof options.virtual === 'object' ? options.virtual : undefined
  const overscan = tuning?.overscan
  const guess = tuning?.rowHeight
  const [view, setOwnView] = useState(() => ({
    offset: 0,
    viewport: 0,
    rowHeight: guess !== undefined && Number.isFinite(guess) && guess > 0 ? guess : 40,
    // The row itself, not its place: an order or a search moves it.
    keep: undefined as unknown,
  }))
  const windowOf = useCallback(
    (at: typeof view) => {
      const place = at.keep === undefined ? -1 : matched.indexOf(at.keep as Row)
      return virtualIndexes({
        count: matched.length,
        size: at.rowHeight,
        viewport: at.viewport,
        offset: at.offset,
        overscan,
        keep: place < 0 ? undefined : place,
      })
    },
    [matched, overscan],
  )
  const drawn = useMemo(() => (virtual ? windowOf(view) : []), [virtual, windowOf, view])
  const setView = useCallback(
    (next: DataTableView) =>
      setOwnView((before) => {
        const after = {
          offset: next.offset ?? before.offset,
          viewport: next.viewport ?? before.viewport,
          rowHeight: next.rowHeight && next.rowHeight > 0 ? next.rowHeight : before.rowHeight,
          keep:
            next.keep === undefined
              ? before.keep
              : next.keep === null
                ? undefined
                : matched[next.keep],
        }
        // A scroll within the rows drawn draws nothing again.
        const was = windowOf(before)
        const now = windowOf(after)
        const same =
          after.rowHeight === before.rowHeight &&
          after.keep === before.keep &&
          now.length === was.length &&
          now[0] === was[0] &&
          now[now.length - 1] === was[was.length - 1]
        return same ? before : after
      }),
    [matched, windowOf],
  )
  const asking = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => asking.current?.abort(), [])
  const cursors = useRef<DataTableCursors>({ of: '', pages: new Map() }).current
  const change = (next: DataTableQuery) => {
    setOwn(next)
    asking.current?.abort()
    asking.current = new AbortController()
    options.onQueryChange?.(next, { signal: asking.current.signal })
  }
  const table = connectDataTable<Row, HTMLAttributes<HTMLElement>>(
    options,
    query,
    matched,
    change,
    normalizeProps,
    texts.dataTable,
    {
      keys: selectedKeys,
      selected,
      onChange: (keys) => {
        setOwnSelected(keys)
        options.onSelectedChange?.(keys)
      },
    },
    cursors,
    drawn,
  )
  // Fewer rows than before: the page that is shown is the last, and the query says so too, so
  // that an address made from it opens a page that is there.
  const shown = table.page
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the two pages part, not on every new handler.
  useEffect(() => {
    // With a server, only once it has answered (`loading` is false) with a count: before, it has
    // not said how many pages there are.
    const answered = !server || (options.loading === false && table.total > 0)
    if (answered && shown !== query.page) change(goToPage(query, shown))
  }, [shown, query.page])
  return { ...table, columns, rowHeight: view.rowHeight, setView }
}

/**
 * The count of rows for screen readers, a moment after the search or a filter stops changing:
 * not on every key, and not on the first render.
 */
function useSaidLater(text: string): string {
  const [said, setSaid] = useState('')
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const timer = setTimeout(() => setSaid(text), dataTableStatusDelay)
    return () => clearTimeout(timer)
  }, [text])
  return said
}

const DataTableContext = /* @__PURE__ */ createContext<UseDataTableReturn | null>(null)

function useDataTableContext(part: string): UseDataTableReturn {
  const context = useContext(DataTableContext)
  if (!context) throw missingRoot(part, 'DataTableRoot')
  return context
}

export type DataTableRootProps<Row = unknown> = OptionsOrApi<
  UseDataTableOptions<Row>,
  UseDataTableReturn<Row>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseDataTableOptions | 'api'> & {
    /** What the table shows when there are no rows, in place of the texts. */
    empty?: ReactNode
  }

/** The root's `empty`, for the row in the place of the rows. */
const EmptyContext = /* @__PURE__ */ createContext<ReactNode>(undefined)

const rootKeys: Record<keyof UseDataTableOptions, true> = {
  ...dataTableOptionKeys,
  onQueryChange: true,
  onSelectedChange: true,
}

/**
 * Holds the state. Renders a `<div>` around the table and what goes with it; without children,
 * the table and its pages.
 */
export const DataTableRoot: <Row>(props: DataTableRootProps<Row>) => ReactNode =
  /* @__PURE__ */ definePart('DataTableRoot', (props, ref) => {
    const { api: given, ...own } = props as DataTableRootProps
    const [options, rest] = splitProps<UseDataTableOptions>(own, rootKeys)
    const { children, empty, ...attrs } = rest as { children?: ReactNode; empty?: ReactNode }
    const table = useGiven('DataTableRoot', given, useDataTable, options) as UseDataTableReturn
    const said = useSaidLater(table.statusText)
    return (
      <DataTableContext.Provider value={table}>
        <EmptyContext.Provider value={empty}>
          {renderPart(
            'div',
            attrs,
            { ...table.getRootProps() },
            ref,
            <>
              {children ?? (
                <>
                  <DataTableTable />
                  <DataTablePagination />
                </>
              )}
              <span {...table.getStatusProps()}>{said}</span>
              {table.hiddenInputs.map((field) => (
                <input key={field.value} type="hidden" name={field.name} value={field.value} />
              ))}
            </>,
          )}
        </EmptyContext.Provider>
      </DataTableContext.Provider>
    )
  }) as never

export type DataTableSearchProps = PartProps<'input'>

/** The search field. Each word is found in any column that is searched. */
export const DataTableSearch: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'DataTableSearch',
  (props, ref) =>
    renderPart('input', props, { ...useDataTableContext('DataTableSearch').getSearchProps() }, ref),
)

export type DataTableTableProps = PartProps<'table'>

/** The `<table>`. Without children, its head and its body. */
export const DataTableTable: PartComponent<'table'> = /* @__PURE__ */ definePart<'table'>(
  'DataTableTable',
  (props, ref) => {
    const table = useDataTableContext('DataTableTable')
    const inBox = useContext(ViewportContext)
    const element = renderPart('table', props, { ...table.getTableProps() }, ref, [
      <DataTableHead key="head" />,
      <DataTableBody key="body" />,
    ])
    // The table scrolls in its box, across when it is wide and down when virtual: put in one,
    // unless it is in yours.
    return inBox ? element : <DataTableViewport>{element}</DataTableViewport>
  },
)

const ViewportContext = /* @__PURE__ */ createContext(false)

export type DataTableViewportProps = PartProps<'div'>

/**
 * The box around the table, which scrolls across when the table is wider. A virtual table also
 * scrolls down in it: give it a height (the kit gives `30rem`). It reads how far it is scrolled,
 * its size and that of a row, and which row has the focus.
 */
export const DataTableViewport: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'DataTableViewport',
  ({ children, ...props }, ref) => {
    const table = useDataTableContext('DataTableViewport')
    const box = useRef<HTMLDivElement | null>(null)
    const latest = useRef(table)
    latest.current = table
    // Wider than its box: it scrolls, so the keyboard can reach it.
    const [wide, setWide] = useState(false)
    const measure = useCallback(() => {
      const element = box.current
      if (!element) return
      // A box with the focus stays focusable until the focus leaves it, or the focus would fall out.
      setWide(element.scrollWidth > element.clientWidth || element === document.activeElement)
      if (!latest.current.virtual) return
      latest.current.setView({
        offset: element.scrollTop,
        viewport: element.clientHeight,
        rowHeight: rowPitch(element),
      })
    }, [])
    useEffect(() => {
      const element = box.current
      if (!element) return
      measure()
      if (typeof ResizeObserver === 'undefined') return
      const observer = new ResizeObserver(measure)
      observer.observe(element)
      // The table grows across with its rows, the box does not.
      if (element.firstElementChild) observer.observe(element.firstElementChild)
      return () => observer.disconnect()
    }, [measure])
    // Made virtual later: the rows to draw come from the box.
    useEffect(() => {
      if (table.virtual) measure()
    }, [table.virtual, measure])
    const own = useCallback((node: HTMLDivElement | null) => {
      box.current = node
    }, [])
    const merged = useMergedRef(ref as never, own)
    return renderPart(
      'div',
      props,
      {
        ...table.getViewportProps(wide),
        // Another table: measured again when the focus leaves, which may end its region.
        ...(!table.virtual && { onBlur: measure }),
        ...(table.virtual && {
          onScroll: measure,
          // The row with the focus stays drawn, so that the focus does not fall out.
          onFocus: (event: FocusEvent<HTMLDivElement>) => {
            const row = (event.target as Element).closest?.('[aria-rowindex]')
            const place = Number(row?.getAttribute('aria-rowindex'))
            if (place >= 2) table.setView({ keep: place - 2 })
          },
          onBlur: (event: FocusEvent<HTMLDivElement>) => {
            const element = event.currentTarget
            if (element.contains(event.relatedTarget as Node | null)) return
            // With no new owner the focus may only have left the window: it comes back here.
            setTimeout(() => {
              if (!element.contains(document.activeElement)) latest.current.setView({ keep: null })
            })
          },
        }),
      },
      merged as never,
      <ViewportContext.Provider value={true}>{children}</ViewportContext.Provider>,
    )
  },
)

export type DataTableHeadProps = PartProps<'thead'>

/** The `<thead>` with its row. Without children, a header cell for each column. */
export const DataTableHead: PartComponent<'thead'> = /* @__PURE__ */ definePart<'thead'>(
  'DataTableHead',
  ({ children, ...props }, ref) => {
    const table = useDataTableContext('DataTableHead')
    return renderPart(
      'thead',
      props,
      { ...table.getHeadProps() },
      ref,
      <tr {...table.getHeaderRowProps()}>
        {children ?? (
          <>
            {table.selectable && <DataTableSelectAll />}
            {table.columns.map((column) => (
              <DataTableHeaderCell key={column.key} column={column} />
            ))}
          </>
        )}
      </tr>,
    )
  },
)

export interface DataTableHeaderCellOptions {
  /** The column of this header. */
  column: DataTableColumn<never>
}

export type DataTableHeaderCellProps = PartProps<'th', DataTableHeaderCellOptions>

/**
 * The header of a column, `aria-sort` on it. A column that can be ordered gets a button: a click
 * orders by it, up, down, then as the rows came. Children take the place of the label.
 */
export const DataTableHeaderCell: PartComponent<'th', DataTableHeaderCellOptions> =
  /* @__PURE__ */ definePart<'th', DataTableHeaderCellOptions>(
    'DataTableHeaderCell',
    ({ column, children, ...props }, ref) => {
      const table = useDataTableContext('DataTableHeaderCell')
      const one = column as DataTableColumn
      const label = children ?? one.label ?? one.key
      return renderPart(
        'th',
        props,
        { ...table.getHeaderCellProps(one) },
        ref,
        one.sortable ? (
          <button {...table.getSortTriggerProps(one)}>
            {label}
            <span {...table.getSortIndicatorProps(one)} />
          </button>
        ) : (
          label
        ),
      )
    },
  )

export type DataTableBodyProps = PartProps<'tbody'>

/** The `<tbody>`. Without children, the rows of the page, or the empty row when there are none. */
export const DataTableBody: PartComponent<'tbody'> = /* @__PURE__ */ definePart<'tbody'>(
  'DataTableBody',
  (props, ref) => {
    const table = useDataTableContext('DataTableBody')
    let at = 0
    const rows =
      table.rows.length === 0 ? (
        <DataTableEmpty />
      ) : table.virtual ? (
        // The rows drawn, with empty space for the others.
        virtualItems(table.rowIndexes, table.total, table.rowHeight).map((item) => {
          if ('space' in item)
            return (
              <tr key={`space-${item.at}`} {...table.getSpaceProps(item.space)}>
                <td {...table.getSpaceCellProps()} />
              </tr>
            )
          const index = at++
          return (
            <DataTableRow
              key={table.keys[index] ?? index}
              row={table.rows[index]}
              index={item.index}
            />
          )
        })
      ) : (
        table.rows.map((row, index) => (
          <DataTableRow
            key={table.keys[index] ?? index}
            row={row}
            index={table.rowIndexes[index] ?? index}
          />
        ))
      )
    return renderPart('tbody', props, { ...table.getBodyProps() }, ref, rows)
  },
)

export interface DataTableRowOptions {
  /** The row of data. */
  row: unknown
  /** Its place in all the rows that match, from 0. */
  index?: number | undefined
}

export type DataTableRowProps = PartProps<'tr', DataTableRowOptions>

/** One row. Without children, a cell for each column. */
export const DataTableRow: PartComponent<'tr', DataTableRowOptions> = /* @__PURE__ */ definePart<
  'tr',
  DataTableRowOptions
>('DataTableRow', ({ row, index = 0, ...props }, ref) => {
  const table = useDataTableContext('DataTableRow')
  return renderPart(
    'tr',
    props,
    { ...table.getRowProps(row, index as number) },
    ref,
    <>
      {table.selectable && <DataTableRowSelect row={row} index={index as number} />}
      {table.columns.map((column) => (
        <DataTableCell key={column.key} column={column} row={row} />
      ))}
    </>,
  )
})

export interface DataTableCellOptions {
  /** The column of this cell. */
  column: DataTableColumn<never>
  /** The row of this cell. */
  row: unknown
}

export type DataTableCellProps = PartProps<'td', DataTableCellOptions>

/** One cell. Without children, the column's `cell`, else its value as text. */
export const DataTableCell: PartComponent<'td', DataTableCellOptions> = /* @__PURE__ */ definePart<
  'td',
  DataTableCellOptions
>('DataTableCell', ({ column, row, ...props }, ref) => {
  const table = useDataTableContext('DataTableCell')
  const one = column as DataTableColumn
  const value = columnValue(one, row)
  return renderPart(
    'td',
    props,
    { ...table.getCellProps(one, row) },
    ref,
    one.cell ? one.cell(row, value) : asText(value),
  )
})

export type DataTableSelectAllProps = PartProps<'th'>

/** The header cell with the box that selects every row of the page, or none. */
export const DataTableSelectAll: PartComponent<'th'> = /* @__PURE__ */ definePart<'th'>(
  'DataTableSelectAll',
  (props, ref) => {
    const table = useDataTableContext('DataTableSelectAll')
    const partly = table.allSelected === 'indeterminate'
    const box = table.getSelectAllProps() as InputHTMLAttributes<HTMLInputElement>
    return renderPart(
      'th',
      props,
      { ...table.getSelectAllCellProps() },
      ref,
      <input
        {...box}
        // A box can show "some" only through the DOM.
        ref={(input) => {
          if (input) input.indeterminate = partly
        }}
        onChange={(event) => {
          box.onChange?.(event)
          // A click clears "some"; when the selection stays as it was, nothing draws it again.
          event.currentTarget.indeterminate = partly
        }}
      />,
    )
  },
)

export interface DataTableRowSelectOptions {
  /** The row that this box selects. */
  row: unknown
  /** Its place in all the rows that match, from 0. */
  index?: number | undefined
}

export type DataTableRowSelectProps = PartProps<'td', DataTableRowSelectOptions>

/** The cell with the box that selects one row. */
export const DataTableRowSelect: PartComponent<'td', DataTableRowSelectOptions> =
  /* @__PURE__ */ definePart<'td', DataTableRowSelectOptions>(
    'DataTableRowSelect',
    ({ row, index = 0, ...props }, ref) => {
      const table = useDataTableContext('DataTableRowSelect')
      const key = table.keyOf(row, index as number)
      return renderPart(
        'td',
        props,
        { ...table.getSelectCellProps() },
        ref,
        <input {...table.getSelectProps(row, key)} />,
      )
    },
  )

/** A value as a cell shows it by default. */
const asText = (value: unknown): string =>
  value === null || value === undefined
    ? ''
    : Array.isArray(value)
      ? value.map(asText).join(', ')
      : String(value)

export type DataTableEmptyProps = PartProps<'tr'>

/**
 * The row in the place of the rows when there are none: one cell across the columns. Without
 * children, the root's `empty`, else the texts: "No rows yet", or "Nothing found" after a search
 * or a filter.
 */
export const DataTableEmpty: PartComponent<'tr'> = /* @__PURE__ */ definePart<'tr'>(
  'DataTableEmpty',
  ({ children, ...props }, ref) => {
    const table = useDataTableContext('DataTableEmpty')
    const empty = useContext(EmptyContext)
    return renderPart(
      'tr',
      props,
      { ...table.getEmptyProps() },
      ref,
      <td {...table.getEmptyCellProps()}>{children ?? empty ?? table.emptyText}</td>,
    )
  },
)

export type DataTablePaginationProps = Omit<
  ComponentPropsWithRef<typeof Pagination>,
  'pageCount' | 'page' | 'onPageChange' | 'api'
>

/** The pages of the table: a `Pagination` on its state. Nothing while all rows fit on one page. */
export function DataTablePagination(props: DataTablePaginationProps): ReactNode {
  const table = useDataTableContext('DataTablePagination')
  if (table.pageCount <= 1) return null
  return (
    <Pagination
      label={table.pagesLabel}
      disabled={table.loading}
      {...(props as object)}
      pageCount={table.pageCount}
      page={table.page}
      onPageChange={table.setPage}
    />
  )
}

export type DataTableProps<Row = unknown> = DataTableRootProps<Row> & {
  /** Shows a search field over the table. */
  searchable?: boolean | undefined
}

/**
 * A whole data table in one element: the search when `searchable`, the table, its pages.
 *
 * @example
 * ```tsx
 * const columns = [
 *   { key: 'name', label: 'Name', sortable: true },
 *   { key: 'total', label: 'Total', sortable: true, align: 'end' },
 * ]
 * <DataTable rows={orders} columns={columns} label="Orders" searchable />
 * ```
 */
export const DataTable: <Row>(props: DataTableProps<Row>) => ReactNode = /* @__PURE__ */ definePart(
  'DataTable',
  ({ searchable, ...props }, ref) => (
    <DataTableRoot {...(props as DataTableRootProps)} ref={ref as never}>
      {searchable ? <DataTableSearch /> : null}
      <DataTableTable />
      <DataTablePagination />
    </DataTableRoot>
  ),
) as never
