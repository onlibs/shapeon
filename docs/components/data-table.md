---
description: A table of rows, ordered by a column, found by a search, filtered by your own fields and on pages, with the query in the address of the page.
---

# DataTable

A table of rows: ordered by a column, found by a search, filtered, on pages.

<Demo name="data-table-basic" />

::: code-group

<<< @/snippets/data-table-basic.tsx [React]

<<< @/snippets/data-table-basic.vue [Vue]

:::

::: info In 0.3
DataTable grows in steps: this is the table in the browser. Selection, a server that works out the rows and virtual scrolling for very long lists come next; see the [roadmap](/roadmap).
:::

## When to use

Use `DataTable` for rows of the same kind that people compare, order and look through: orders, customers, payments. For a short list of choices, use a [Select](./select); for a few facts about one thing, a [Card](./card).

## Examples

### Columns

`columns` says what the table shows. Each column has a `key`, the field of a row (or `value`, a function that reads it), and a `label` for its header. `sortable` lets a click on the header order the rows: up, down, then as they came. `align: 'end'` sets numbers to the right. A cell shows its value as text: `cell` in React, a `cell-<key>` slot in Vue, draws it your way.

Keep `columns` the same array between renders, outside the component or in `useMemo`: a new array works the rows out again.

### Search

`searchable` shows a search field. Each word is found in any column, in any order, with no care for case or for the way an Uzbek apostrophe is written (`oʻ`, `o‘`, `o'`). `searchable: false` on a column leaves it out of the search.

### Filters

The fields of the filters are yours: a [Select](./select), a [DatePicker](./date-picker), anything. DataTable keeps their values in its query, and a row stays when its value is the same, one of a list, or within `{ from, to }`. A column's own `filter` decides for itself.

<Demo name="data-table-filter" />

::: code-group

<<< @/snippets/data-table-filter.tsx [React]

<<< @/snippets/data-table-filter.vue [Vue]

:::

### The query

All that the table shows is one query: `{ sort, search, filters, page, pageSize }`. Give `defaultQuery` to start from it, or `query` with `onQueryChange` (`v-model:query` in Vue) to keep it in your state. A change of the order, the search or a filter goes back to the first page.

### The query in the address

`queryToSearchParams` and `queryFromSearchParams` from `@shapeon/core` write the query in the address of the page and read it back, so that a link opens the same rows: `?sort=-total&q=tashkent&page=2`. What equals the defaults is left out. Your router keeps the address.

```ts
import { queryFromSearchParams, queryToSearchParams } from '@shapeon/core'

const query = queryFromSearchParams(location.search, { pageSize: 20 })
history.replaceState(null, '', `?${queryToSearchParams(query, { pageSize: 20 })}`)
```

### With the parts

`DataTableRoot` holds the state; `DataTableSearch`, `DataTableTable`, `DataTableHead`, `DataTableHeaderCell`, `DataTableBody`, `DataTableRow`, `DataTableCell`, `DataTableEmpty` and `DataTablePagination` draw it, each with its default content when it has none of its own. `useDataTable` gives the state and the attributes for markup of your own.

## Accessibility

The table is a `<table>` with its head and its cells, named by `label`. A header that orders has a button and `aria-sort` on its cell. After a search or a filter, screen readers hear how many rows there are now. When no row is left, one cell across the columns says so: "No rows yet", or "Nothing found" after a search; both come from the [texts](/guide/texts). The pages are a [Pagination](./pagination) named after the table, so that two tables on a page are told apart.

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves to the search, the buttons of the headers, then the pages. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On a header: orders by its column. |

## Styling

| Part | Element | States |
|---|---|---|
| `data-table-root` | `<div>` | |
| `input data-table-search` | `<input>` | |
| `data-table-table` | `<table>` | |
| `data-table-head` | `<thead>` | |
| `data-table-header-cell` | `<th>` | `aria-sort`, `data-sortable`, `data-align` |
| `data-table-sort-trigger` | `<button>` | `data-direction`: `asc`, `desc`, `none` |
| `data-table-sort-indicator` | `<span>` | `data-direction` |
| `data-table-body` | `<tbody>` | |
| `data-table-row` | `<tr>` | |
| `data-table-cell` | `<td>` | `data-align` |
| `data-table-empty`, `data-table-empty-cell` | `<tr>`, `<td>` | |

## API

<!--@include: ../.generated/data-table.md-->
