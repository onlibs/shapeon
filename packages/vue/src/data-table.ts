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
  dataTableQuery,
  dataTableStatusDelay,
  goToPage,
  matchRows,
  missingRoot,
  type SortDirection,
  searchIndex,
  selectedRowsOf,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  getCurrentScope,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  nextTick,
  onBeforeUnmount,
  onScopeDispose,
  provide,
  type Ref,
  shallowRef,
  toValue,
  type VNodeChild,
  watch,
  watchPostEffect,
} from 'vue'
import { type GivenApi, type OptionsOrApi, useGiven } from './internal/given'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'
import { Pagination } from './pagination'

export type { DataTablePage, DataTableQuery, DataTableSort, SortDirection }

/** A column: its header, and how its value is read, ordered and found. */
export interface DataTableColumn<Row = unknown> extends CoreColumn<Row> {
  /** The header. Default: the key. A `header-<key>` slot takes its place. */
  label?: string | undefined
}

export interface UseDataTableOptions<Row = unknown> extends Omit<DataTableOptions<Row>, 'columns'> {
  columns: readonly DataTableColumn<Row>[]
  /** Called with the new query: a sort, a search, a filter, a page. */
  onQueryChange?: ((query: DataTableQuery, context: { signal: AbortSignal }) => void) | undefined
  /** Called with the keys of the selected rows. */
  onSelectedChange?: ((keys: string[]) => void) | undefined
}

/** State and attributes of a data table, for your own markup. */
export type UseDataTableReturn<Row = unknown> = ComputedRef<
  DataTableApi<Row, HTMLAttributes> & {
    /** The columns, as given. */
    columns: readonly DataTableColumn<Row>[]
  }
>

/**
 * The data table without components: bind the attributes to your own elements with `v-bind`.
 * Rows may change in place: the rows that match are worked out again, and only then. For many
 * thousands of rows, keep them in a `shallowRef`, so that Vue does not watch each one, and give
 * it a new array when they change (`rows.value = [...rows.value, order]`); after a change in
 * place, call `triggerRef(rows)`.
 */
export function useDataTable<Row>(
  options: MaybeRefOrGetter<UseDataTableOptions<Row>>,
): UseDataTableReturn<Row> {
  const texts = useTexts()
  const own = shallowRef(dataTableQuery(toValue(options).defaultQuery))
  const ownSelected = shallowRef<readonly (string | number)[]>(
    toValue(options).defaultSelected ?? [],
  )
  const query = computed(() => {
    const given = toValue(options).query
    return given ? dataTableQuery(given) : own.value
  })
  // Apart, so that another page keeps the same values and works out nothing again.
  const sort = computed(() => query.value.sort)
  const search = computed(() => query.value.search)
  const filters = computed(() => query.value.filters)
  // A server orders, finds, filters and pages its rows itself.
  const server = computed(() => toValue(options).server !== undefined)
  const searching = computed(() => !server.value && search.value.trim() !== '')
  // Apart too: a change of another option, such as `label`, keeps the same rows and columns.
  const rows = computed(() => toValue(options).rows)
  const columns = computed(() => toValue(options).columns)
  const locale = computed(() => toValue(options).locale ?? texts.value.locale)
  const index = computed(() =>
    searching.value ? searchIndex(rows.value, columns.value) : undefined,
  )
  const matched = computed(() =>
    server.value
      ? rows.value
      : matchRows(
          rows.value,
          columns.value,
          { sort: sort.value, search: search.value, filters: filters.value },
          locale.value,
          index.value,
        ),
  )
  // The selected rows, worked out again only when the rows or the keys change.
  const selectedKeys = computed(() => toValue(options).selected ?? ownSelected.value)
  const rowKey = computed(() => toValue(options).rowKey)
  const selected = computed(() =>
    selectedRowsOf(rows.value, selectedKeys.value, rowKey.value, server.value),
  )
  let asking: AbortController | undefined
  if (getCurrentScope()) onScopeDispose(() => asking?.abort())
  const cursors: DataTableCursors = { of: '', pages: new Map() }
  const change = (next: DataTableQuery) => {
    own.value = next
    asking?.abort()
    asking = new AbortController()
    toValue(options).onQueryChange?.(next, { signal: asking.signal })
  }
  const table = computed(() => ({
    ...connectDataTable<Row, HTMLAttributes>(
      toValue(options),
      query.value,
      matched.value,
      change,
      normalizeProps,
      texts.value.dataTable,
      {
        keys: selectedKeys.value,
        selected: selected.value,
        onChange: (keys) => {
          ownSelected.value = keys
          toValue(options).onSelectedChange?.(keys)
        },
      },
      cursors,
    ),
    columns: columns.value,
  }))
  // Fewer rows than before: the page that is shown is the last, and the query says so too, so
  // that an address made from it opens a page that is there.
  watch(
    () => [table.value.page, query.value.page] as const,
    ([shown, asked]) => {
      // With a server, only once it has answered (`loading` is false) with a count: before, it
      // has not said how many pages there are.
      const answered =
        !server.value || (toValue(options).loading === false && table.value.total > 0)
      if (answered && shown !== asked) change(goToPage(query.value, shown))
    },
    { immediate: true },
  )
  return table
}

/**
 * The count of rows for screen readers, a moment after the search or a filter stops changing:
 * not on every key, and not on the first render.
 */
function useSaidLater(text: () => string): Ref<string> {
  const said = shallowRef('')
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(text, (next) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      said.value = next
    }, dataTableStatusDelay)
  })
  onBeforeUnmount(() => clearTimeout(timer))
  return said
}

/** What the cells, the headers and the empty row show, from the slots of the simple form. */
export interface DataTableSlots<Row = unknown> extends DefaultSlot {
  /** What the table shows when there are no rows, in place of the texts. */
  empty?: (() => VNodeChild) | undefined
  /** `cell-<key>`: what a cell of that column shows. `header-<key>`: its header. */
  [slot: `cell-${string}`]: ((scope: { row: Row; value: unknown }) => VNodeChild) | undefined
  [slot: `header-${string}`]: (() => VNodeChild) | undefined
}

type AnyTable = UseDataTableReturn['value']

const dataTableKey: InjectionKey<{
  table: ComputedRef<AnyTable>
  slots: DataTableSlots
}> = /* @__PURE__ */ Symbol('shapeon-data-table')

function useDataTableContext(part: string) {
  const context = inject(dataTableKey, null)
  if (!context) throw missingRoot(part, 'DataTableRoot')
  return context
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export type DataTableRootOptions<Row = unknown> = OptionsOrApi<
  DataTableOptions<Row> & GivenApi<UseDataTableReturn<Row>>,
  UseDataTableReturn<Row>
> & {
  columns?: readonly DataTableColumn<Row>[] | undefined
  /** For `v-model:query`. */
  'onUpdate:query'?: ((query: DataTableQuery) => void) | undefined
}

export type DataTableRootProps<Row = unknown> = PartProps<'div', DataTableRootOptions<Row>>

const rootProps = {
  api: anyProp,
  // Required unless an `api` is given: the types say which.
  rows: anyProp,
  columns: anyProp,
  rowKey: anyProp,
  query: anyProp,
  defaultQuery: anyProp,
  locale: anyProp,
  label: anyProp,
  searchLabel: anyProp,
  selectable: { type: Boolean, default: false },
  selected: anyProp,
  defaultSelected: anyProp,
  name: anyProp,
  server: anyProp,
  // Left out, not `false`: only an app that says when its server has answered gets the page fixed.
  loading: { type: Boolean, default: undefined },
}

/** The setup of the root, which the simple form shares. */
function setupRoot(
  props: Record<string, unknown>,
  slots: DataTableSlots,
  emit: (event: 'update:query' | 'update:selected', value: unknown, context?: unknown) => void,
  name: string,
) {
  const table = useGiven(
    name,
    props,
    () =>
      useDataTable(() => ({
        ...(props as unknown as UseDataTableOptions),
        onQueryChange: (query, context) => emit('update:query', query, context),
        onSelectedChange: (keys) => emit('update:selected', keys),
      })),
    ['rows', 'columns'],
  ) as ComputedRef<AnyTable>
  provide(dataTableKey, { table, slots })
  const said = useSaidLater(() => table.value.statusText)
  return { table, said }
}

/**
 * Holds the state. Renders a `<div>` around the table and what goes with it; without a slot, the
 * table and its pages.
 */
export const DataTableRoot: <Row>(
  props: DataTableRootProps<Row>,
) => GenericResult<DataTableRootProps<Row>, DataTableSlots<Row>> = /* @__PURE__ */ define(
  'DataTableRoot',
  rootProps,
  ['update:query', 'update:selected'],
  (props, { attrs, slots, emit }) => {
    const { table, said } = setupRoot(
      props,
      slots as DataTableSlots,
      emit as never,
      'DataTableRoot',
    )
    return () =>
      renderPart('div', props.as, attrs, raw(table.value.getRootProps()), () => [
        slots.default ? slots.default() : [h(DataTableTable), h(DataTablePagination)],
        h('span', raw(table.value.getStatusProps()), said.value),
        ...table.value.hiddenInputs.map((field) =>
          h('input', { key: field.value, type: 'hidden', name: field.name, value: field.value }),
        ),
      ])
  },
) as never

export type DataTableSearchProps = PartProps<'input'>

/** The search field. Each word is found in any column that is searched. */
export const DataTableSearch: PartComponent<'input'> = /* @__PURE__ */ define(
  'DataTableSearch',
  {},
  [],
  (props, { attrs }) => {
    const { table } = useDataTableContext('DataTableSearch')
    return () => renderPart('input', props.as, attrs, raw(table.value.getSearchProps()))
  },
)

export type DataTableTableProps = PartProps<'table'>

/** The `<table>`. Without a slot, its head and its body. */
export const DataTableTable: PartComponent<'table'> = /* @__PURE__ */ define(
  'DataTableTable',
  {},
  [],
  (props, { attrs, slots }) => {
    const { table } = useDataTableContext('DataTableTable')
    return () =>
      renderPart(
        'table',
        props.as,
        attrs,
        raw(table.value.getTableProps()),
        slots.default ?? (() => [h(DataTableHead), h(DataTableBody)]),
      )
  },
)

export type DataTableHeadProps = PartProps<'thead'>

/** The `<thead>` with its row. Without a slot, a header cell for each column. */
export const DataTableHead: PartComponent<'thead'> = /* @__PURE__ */ define(
  'DataTableHead',
  {},
  [],
  (props, { attrs, slots }) => {
    const { table } = useDataTableContext('DataTableHead')
    return () =>
      renderPart('thead', props.as, attrs, raw(table.value.getHeadProps()), () =>
        h(
          'tr',
          raw(table.value.getHeaderRowProps()),
          slots.default
            ? slots.default()
            : [
                table.value.selectable ? h(DataTableSelectAll) : null,
                ...table.value.columns.map((column) =>
                  h(DataTableHeaderCell as never, { key: column.key, column }),
                ),
              ],
        ),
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
 * orders by it, up, down, then as the rows came. A slot takes the place of the label.
 */
export const DataTableHeaderCell: PartComponent<'th', DataTableHeaderCellOptions> =
  /* @__PURE__ */ define(
    'DataTableHeaderCell',
    { column: anyProp },
    [],
    (props, { attrs, slots }) => {
      const { table, slots: shown } = useDataTableContext('DataTableHeaderCell')
      return () => {
        const column = props.column as DataTableColumn
        const label = () =>
          slots.default?.() ?? shown[`header-${column.key}`]?.() ?? column.label ?? column.key
        return renderPart('th', props.as, attrs, raw(table.value.getHeaderCellProps(column)), () =>
          column.sortable
            ? h('button', raw(table.value.getSortTriggerProps(column)), [
                label(),
                h('span', raw(table.value.getSortIndicatorProps(column))),
              ])
            : label(),
        )
      }
    },
  )

export type DataTableBodyProps = PartProps<'tbody'>

/** The `<tbody>`. Without a slot, the rows of the page, or the empty row when there are none. */
export const DataTableBody: PartComponent<'tbody'> = /* @__PURE__ */ define(
  'DataTableBody',
  {},
  [],
  (props, { attrs, slots }) => {
    const { table } = useDataTableContext('DataTableBody')
    return () => {
      const { rows, page, query, keys } = table.value
      const start = (page - 1) * query.pageSize
      return renderPart(
        'tbody',
        props.as,
        attrs,
        raw(table.value.getBodyProps()),
        slots.default ??
          (() =>
            rows.length > 0
              ? rows.map((row, index) =>
                  h(DataTableRow as never, {
                    key: keys[index] ?? index,
                    row,
                    index: start + index,
                  }),
                )
              : h(DataTableEmpty)),
      )
    }
  },
)

export interface DataTableRowOptions {
  /** The row of data. */
  row: unknown
  /** Its place in all the rows that match, from 0. */
  index?: number | undefined
}

export type DataTableRowProps = PartProps<'tr', DataTableRowOptions>

/** One row. Without a slot, a cell for each column. */
export const DataTableRow: PartComponent<'tr', DataTableRowOptions> = /* @__PURE__ */ define(
  'DataTableRow',
  { row: anyProp, index: anyProp },
  [],
  (props, { attrs, slots }) => {
    const { table } = useDataTableContext('DataTableRow')
    return () =>
      renderPart(
        'tr',
        props.as,
        attrs,
        raw(table.value.getRowProps(props.row, (props.index as number | undefined) ?? 0)),
        slots.default ??
          (() => [
            table.value.selectable
              ? h(DataTableRowSelect as never, { row: props.row, index: props.index })
              : null,
            ...table.value.columns.map((column) =>
              h(DataTableCell as never, { key: column.key, column, row: props.row }),
            ),
          ]),
      )
  },
)

export interface DataTableCellOptions {
  /** The column of this cell. */
  column: DataTableColumn<never>
  /** The row of this cell. */
  row: unknown
}

export type DataTableCellProps = PartProps<'td', DataTableCellOptions>

/** One cell. Without a slot, the `cell-<key>` slot of the simple form, else the value as text. */
export const DataTableCell: PartComponent<'td', DataTableCellOptions> = /* @__PURE__ */ define(
  'DataTableCell',
  { column: anyProp, row: anyProp },
  [],
  (props, { attrs, slots }) => {
    const { table, slots: shown } = useDataTableContext('DataTableCell')
    return () => {
      const column = props.column as DataTableColumn
      const value = columnValue(column, props.row)
      const own = shown[`cell-${column.key}`]
      return renderPart(
        'td',
        props.as,
        attrs,
        raw(table.value.getCellProps(column, props.row)),
        slots.default ?? (own ? () => own({ row: props.row, value }) : () => asText(value)),
      )
    }
  },
)

export type DataTableSelectAllProps = PartProps<'th'>

/** The header cell with the box that selects every row of the page, or none. */
export const DataTableSelectAll: PartComponent<'th'> = /* @__PURE__ */ define(
  'DataTableSelectAll',
  {},
  [],
  (props, { attrs }) => {
    const { table } = useDataTableContext('DataTableSelectAll')
    const box = shallowRef<HTMLInputElement>()
    // A box can show "some" only through the DOM: a property, never an attribute in the HTML.
    watchPostEffect(() => {
      if (box.value) box.value.indeterminate = table.value.allSelected === 'indeterminate'
    })
    return () =>
      renderPart('th', props.as, attrs, raw(table.value.getSelectAllCellProps()), () =>
        h('input', {
          ...raw(table.value.getSelectAllProps()),
          ref: box,
          // A selection that the app keeps as it was draws nothing again: show it once more.
          onChange: async () => {
            await nextTick()
            if (!box.value) return
            box.value.checked = table.value.allSelected === true
            box.value.indeterminate = table.value.allSelected === 'indeterminate'
          },
        }),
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
  /* @__PURE__ */ define(
    'DataTableRowSelect',
    { row: anyProp, index: anyProp },
    [],
    (props, { attrs }) => {
      const { table } = useDataTableContext('DataTableRowSelect')
      return () => {
        const key = table.value.keyOf(props.row, (props.index as number | undefined) ?? 0)
        return renderPart('td', props.as, attrs, raw(table.value.getSelectCellProps()), () =>
          h('input', {
            ...raw(table.value.getSelectProps(props.row, key)),
            // A selection that the app keeps as it was draws nothing again: show it once more.
            onChange: async (event: Event) => {
              const input = event.target as HTMLInputElement
              await nextTick()
              input.checked = table.value.isSelected(key)
            },
          }),
        )
      }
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
 * The row in the place of the rows when there are none: one cell across the columns. Without a
 * slot, the `empty` slot of the root, else the texts: "No rows yet", or "Nothing found".
 */
export const DataTableEmpty: PartComponent<'tr'> = /* @__PURE__ */ define(
  'DataTableEmpty',
  {},
  [],
  (props, { attrs, slots }) => {
    const { table, slots: shown } = useDataTableContext('DataTableEmpty')
    return () =>
      renderPart('tr', props.as, attrs, raw(table.value.getEmptyProps()), () =>
        h(
          'td',
          raw(table.value.getEmptyCellProps()),
          slots.default?.() ?? shown.empty?.() ?? table.value.emptyText,
        ),
      )
  },
)

/** The pages of the table: a `Pagination` on its state. Nothing while all rows fit on one page. */
export const DataTablePagination: PartComponent<'nav'> = /* @__PURE__ */ define(
  'DataTablePagination',
  {},
  [],
  (props, { attrs, slots }) => {
    const { table } = useDataTableContext('DataTablePagination')
    return () =>
      table.value.pageCount <= 1
        ? null
        : h(
            Pagination as never,
            {
              label: table.value.pagesLabel,
              disabled: table.value.loading,
              ...attrs,
              as: props.as,
              pageCount: table.value.pageCount,
              page: table.value.page,
              'onUpdate:page': table.value.setPage,
            },
            slots,
          )
  },
)

export type DataTableProps<Row = unknown> = DataTableRootProps<Row> & {
  /** Shows a search field over the table. */
  searchable?: boolean | undefined
}

/**
 * A whole data table in one element: the search when `searchable`, the table, its pages. A cell
 * of a column is drawn by the `cell-<key>` slot, its header by `header-<key>`.
 *
 * @example
 * ```vue
 * <DataTable :rows="orders" :columns="columns" label="Orders" searchable>
 *   <template #cell-total="{ value }">{{ value }} so‘m</template>
 * </DataTable>
 * ```
 */
export const DataTable: <Row>(
  props: DataTableProps<Row>,
) => GenericResult<DataTableProps<Row>, DataTableSlots<Row>> = /* @__PURE__ */ define(
  'DataTable',
  { ...rootProps, searchable: { type: Boolean, default: false } },
  ['update:query', 'update:selected'],
  (props, { attrs, slots, emit }) => {
    const { table, said } = setupRoot(props, slots as DataTableSlots, emit as never, 'DataTable')
    return () =>
      renderPart('div', props.as, attrs, raw(table.value.getRootProps()), () => [
        props.searchable ? h(DataTableSearch) : null,
        h(DataTableTable),
        h(DataTablePagination),
        h('span', raw(table.value.getStatusProps()), said.value),
        ...table.value.hiddenInputs.map((field) =>
          h('input', { key: field.value, type: 'hidden', name: field.name, value: field.value }),
        ),
      ])
  },
) as never
