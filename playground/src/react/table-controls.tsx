import type { DataTableQuery } from '@shapeon/react/data-table'
import { DataTable, type DataTableColumn } from '@shapeon/react/data-table'
import { useEffect, useState } from 'react'
import { manyOrders, orders, ordersFrom } from '../data'

type Order = (typeof orders)[number]

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]

/** A data table: the same DOM as in Vue. */
export function Tables() {
  const [city, setCity] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [query, setQuery] = useState<Partial<DataTableQuery>>({ pageSize: 5 })
  const [page, setPage] = useState<{ rows: Order[]; total: number }>({ rows: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [asked, setAsked] = useState(0)
  useEffect(() => {
    const asking = new AbortController()
    setLoading(true)
    ordersFrom(query, asking.signal).then(
      (next) => {
        // Answers only: a query that changed before its answer is dropped.
        setAsked((count) => count + 1)
        setPage(next)
        setLoading(false)
      },
      () => {},
    )
    return () => asking.abort()
  }, [query])
  return (
    <section aria-label="Tables">
      <h2>DataTable</h2>
      <label>
        City filter <input onChange={(event) => setCity(event.currentTarget.value)} />
      </label>
      <DataTable
        rows={orders}
        columns={columns}
        label="Orders"
        searchable
        defaultQuery={{ pageSize: 5 }}
      />
      <DataTable
        rows={orders}
        columns={columns}
        label="Filtered orders"
        defaultQuery={{ pageSize: 50 }}
        query={city ? { pageSize: 50, filters: { city } } : undefined}
      />
      <form aria-label="Picked orders form">
        <DataTable
          rows={orders}
          columns={columns}
          label="Picked orders"
          selectable
          name="orders"
          defaultQuery={{ pageSize: 5 }}
          selected={picked}
          onSelectedChange={setPicked}
        />
        <p>Picked: {picked.join(', ') || 'none'}</p>
      </form>
      <DataTable
        rows={page.rows}
        columns={columns}
        label="Server orders"
        searchable
        searchLabel="Search the server"
        server={{ total: page.total }}
        loading={loading}
        query={query}
        onQueryChange={setQuery}
      />
      <p>Answers from the server: {asked}</p>
      <DataTable
        rows={manyOrders()}
        columns={columns}
        label="Many orders"
        searchable
        searchLabel="Search many orders"
        selectable
        virtual
      />
    </section>
  )
}
