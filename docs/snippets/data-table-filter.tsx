import { DataTable, type DataTableColumn, useDataTable } from '@shapeon/react/data-table'
import { Select } from '@shapeon/react/select'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer' },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]
const cities = [...new Set(orders.map((order) => order.city))].map((city) => ({
  value: city,
  label: city,
}))

export function OrdersByCity() {
  const table = useDataTable({ rows: orders, columns, label: 'Orders by city' })
  return (
    <div className="stack">
      <Select
        label="City"
        placeholder="Every city"
        items={cities}
        value={(table.query.filters.city as string | undefined) ?? null}
        onValueChange={(city) => table.setFilter('city', city)}
      />
      <DataTable api={table} />
    </div>
  )
}
