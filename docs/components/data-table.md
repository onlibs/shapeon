---
description: A table of rows, ordered by a column, found by a search, filtered by your own fields and on pages, with the query in the address of the page.
since: 0.3.0
---

<script setup>
import { DataTable } from '@shapeon/vue/data-table'
import { orderColumns, orders } from '../configurators/items'
import { dataTable } from '../configurators/data-table'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# DataTable

A table of rows: ordered by a column, found by a search, filtered, on pages.

<Demo name="data-table-basic" />

::: code-group

<<< @/snippets/data-table-basic.tsx [React]

<<< @/snippets/data-table-basic.vue [Vue]

:::

## When to use

Use `DataTable` for rows of the same kind that people compare, order and look through: orders, customers, payments. For a short list of choices, use a [Select](./select); for a few facts about one thing, a [Card](./card).

## Examples

### Try the options

Choose a search field, a selection, the rows on a page and how close they stand, and copy the code: only what differs from the defaults is written.

<Configurator :schema="dataTable" v-slot="{ props, attrs }">
  <FreshPreview :of="DataTable" label="Orders" :rows="orders" :columns="orderColumns" v-bind="{ ...props, ...attrs }" />
</Configurator>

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

### Selection

`selectable` puts a box before each row, and one in the header that selects the rows of the page, or none of them. The selection is the keys of the rows (`rowKey`, by default `id`), kept across pages, searches and filters: `defaultSelected` to start from, or `selected` with `onSelectedChange` (`v-model:selected` in Vue). With `name`, a form sends the keys, one field each. `useDataTable` also gives `selectedRows`, `setSelected` and `clearSelection`, for a bar of actions of your own.

<Demo name="data-table-select" />

::: code-group

<<< @/snippets/data-table-select.tsx [React]

<<< @/snippets/data-table-select.vue [Vue]

:::

### Actions on the selected rows

`useDataTable` gives the selected rows and `clearSelection`: a bar of your own works on them, and the table takes the same state with `api`.

<Demo name="data-table-actions" />

::: code-group

<<< @/snippets/data-table-actions.tsx [React]

<<< @/snippets/data-table-actions.vue [Vue]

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

With a router, the query is read from the address and each change goes back to it, so the Back button and a shared link show the same rows. Keep the defaults outside the component, the same object every time:

::: code-group

```tsx [React Router]
import { queryFromSearchParams, queryToSearchParams } from '@shapeon/core'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

const defaults = { pageSize: 20 }

function Orders() {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => queryFromSearchParams(params, defaults), [params])
  return (
    <DataTable
      rows={orders}
      columns={columns}
      label="Orders"
      query={query}
      onQueryChange={(next) => setParams(queryToSearchParams(next, defaults), { replace: true })}
    />
  )
}
```

```vue [Vue Router]
<script setup lang="ts">
import { type DataTableQuery, queryFromSearchParams, queryToSearchParams } from '@shapeon/core'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const defaults = { pageSize: 20 }
const route = useRoute()
const router = useRouter()
const query = computed(() =>
  queryFromSearchParams(new URL(route.fullPath, 'http://page').searchParams, defaults),
)
const change = (next: DataTableQuery) => {
  const search = queryToSearchParams(next, defaults).toString()
  router.replace(search ? `${route.path}?${search}` : route.path)
}
</script>

<template>
  <DataTable :rows="orders" :columns="columns" label="Orders" :query="query" @update:query="change" />
</template>
```

:::

Both keep only the parameters of the table in the address; when the page has others, add them to what `queryToSearchParams` gives.

### Virtual scrolling

For many thousands of rows in the browser, `virtual` puts them all in one box that scrolls, in place of pages, and draws only those in view and a few around them: ten thousand rows or a hundred thousand scroll as lightly as fifty. Ordering, the search, filters and selection work as before; the box in the header then selects every row that matches. The header stays on top while the rows scroll.

<Demo name="data-table-virtual" />

::: code-group

<<< @/snippets/data-table-virtual.tsx [React]

<<< @/snippets/data-table-virtual.vue [Vue]

:::

The box is `30rem` high: set `--shapeon-data-table-height` in your CSS for another height, or `100%` in a container that has one. Rows have one height, measured from the first one drawn, so a cell keeps to one line; `virtual: { rowHeight, overscan }` gives the guess before that and how many rows are drawn around those in view. The row with the focus stays drawn when it scrolls away, so the keyboard never loses its place. With a server, the table has pages.

### On a narrow screen

Every table is in a box, `DataTableViewport`, that scrolls across when the table is wider than the box: on a phone the columns keep their width and the page does not move sideways. The box measures itself, and while the table is wider it is a region named after the table that takes the focus, so the keyboard scrolls it too. With `DataTableRoot`, `DataTableTable` puts itself in one, unless it is already in yours.

### Rows close together

With the [kit](/guide/kit), `data-size="sm"` on the table makes its rows lower and its text smaller, for many rows at a glance.

```html
<DataTable data-size="sm" :rows="orders" :columns="columns" label="Orders" />
```

### While the rows load

While a table from a server has no rows yet, it says "Loading…" in their place. `empty` (React) or the `#empty` slot (Vue) puts your own there, such as a [Skeleton](./skeleton). Given only while `loading`, as here, the texts come back when nothing is found.

::: code-group

```tsx [React]
<DataTable
  rows={rows}
  columns={columns}
  label="Orders"
  server={{ total }}
  loading={loading}
  empty={loading ? <Skeleton style={{ inlineSize: '60%' }} /> : undefined}
/>
```

```vue [Vue]
<DataTable :rows="rows" :columns="columns" label="Orders" :server="{ total }" :loading="loading">
  <template v-if="loading" #empty>
    <Skeleton :style="{ inlineSize: '60%' }" />
  </template>
</DataTable>
```

:::

### With a server

When the rows are many, a server orders, finds, filters and pages them. Give `server` with how many rows match, `{ total }`, and the rows of the page: the table shows them as they came, and its query (`query` with `onQueryChange`, `v-model:query` in Vue) says which page to ask for. `loading` tells screen readers the table is busy, holds the pages, and says "Loading…" while the table has no rows yet. Before the first answer the count is not known, so a page from the address is asked for as it is; once `loading` is `false` and the server has given its count, a page past the last goes to the last. The core's `dataTableRows` runs in Node too, so a server in JavaScript can answer with the same rules as the browser.

<Demo name="data-table-server" />

::: code-group

<<< @/snippets/data-table-server.tsx [React]

<<< @/snippets/data-table-server.vue [Vue]

:::

`onQueryChange` also gives a `signal` that ends when the query changes again: pass it to `fetch` when you ask from the handler. While a search is typed, wait a moment with the same signal before you ask, so that only the last text reaches the server.

A server that pages with a cursor instead of numbers gives `{ nextCursor }`, `null` on the last page. The query then carries the `cursor` of the page to ask for. The table keeps the cursors of the pages it has seen, to go back, until the order, the search, a filter or the page size changes; from an address with no pages seen before it, it goes back to the first. With no cursor, the page is the first. There is no count to say, so screen readers hear only that nothing was found.

```ts
const answer = await fetch(`/api/orders?after=${query.cursor ?? ''}`, { signal })
const { rows, next } = await answer.json()
// The table gets `rows`, and `server: { nextCursor: next }`.
```

With a server, the selection keeps the keys of rows on other pages: give each row a key of its own (`rowKey`, by default `id`). A row without one cannot be selected, as its place on one page is another row's on the next.

### With the parts

`DataTableRoot` holds the state; `DataTableSearch`, `DataTableTable`, `DataTableHead`, `DataTableSelectAll`, `DataTableHeaderCell`, `DataTableBody`, `DataTableRow`, `DataTableRowSelect`, `DataTableCell`, `DataTableEmpty` and `DataTablePagination` draw it, each with its default content when it has none of its own. `useDataTable` gives the state and the attributes for markup of your own.

## Accessibility

The table is a `<table>` with its head and its cells, named by `label`. A header that orders has a button and `aria-sort` on its cell. After a search or a filter, screen readers hear how many rows there are now. When no row is left, one cell across the columns says so: "No rows yet", or "Nothing found" after a search; both come from the [texts](/guide/texts). The box of a row is named after its first cell ("Select Ali Valiyev"), the one in the header "Select the rows of this page"; it shows "some" when part of the page is selected. The pages are a [Pagination](./pagination) named after the table, so that two tables on a page are told apart. A virtual table says how many rows there are in all (`aria-rowcount`) and the place of each row drawn (`aria-rowindex`). The box of a virtual table, and of one wider than its box, is a region named after the table, which scrolls by keyboard too.

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | Moves to the search, the buttons of the headers, the boxes, then the pages. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On a header: orders by its column. |
| <kbd>Space</kbd> | On a box: selects its row, or the rows of the page. |

## Styling

| Part | Element | States |
|---|---|---|
| `data-table-root` | `<div>` | `data-loading`; with the kit, `data-size="sm"` from you |
| `data-table-viewport` | `<div>` | `data-virtual`; `role="region"` while it scrolls |
| `input data-table-search` | `<input>` | |
| `data-table-table` | `<table>` | `aria-busy` |
| `data-table-head` | `<thead>` | |
| `data-table-header-cell` | `<th>` | `aria-sort`, `data-sortable`, `data-align` |
| `data-table-sort-trigger` | `<button>` | `data-direction`: `asc`, `desc`, `none` |
| `data-table-sort-indicator` | `<span>` | `data-direction` |
| `data-table-body` | `<tbody>` | |
| `data-table-select-all-cell`, `data-table-select-cell` | `<th>`, `<td>` | |
| `data-table-select` | `<input type="checkbox">` | `data-state`: `checked`, `unchecked`, `indeterminate` |
| `data-table-row` | `<tr>` | `data-selected` |
| `data-table-cell` | `<td>` | `data-align` |
| `data-table-empty`, `data-table-empty-cell` | `<tr>`, `<td>` | |
| `data-table-space`, `data-table-space-cell` | `<tr>`, `<td>` | the room of the rows not drawn |

## API

<!--@include: ../.generated/data-table.md-->
