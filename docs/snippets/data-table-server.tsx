import { DataTable, type DataTableColumn, type DataTableQuery } from '@shapeon/react/data-table'
import { useEffect, useState } from 'react'
import { type Order, ordersFrom } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]

export function OrdersOnAServer() {
  const [query, setQuery] = useState<Partial<DataTableQuery>>({ pageSize: 5 })
  const [page, setPage] = useState<{ rows: Order[]; total: number }>({ rows: [], total: 0 })
  const [loading, setLoading] = useState(true)
  // Each new query asks again; the answer to the one before is not waited for.
  useEffect(() => {
    const asking = new AbortController()
    setLoading(true)
    ordersFrom(query, asking.signal).then(
      (next) => {
        setPage(next)
        setLoading(false)
      },
      () => {},
    )
    return () => asking.abort()
  }, [query])
  return (
    <DataTable
      rows={page.rows}
      columns={columns}
      label="Orders on a server"
      searchable
      server={{ total: page.total }}
      loading={loading}
      query={query}
      onQueryChange={setQuery}
    />
  )
}
