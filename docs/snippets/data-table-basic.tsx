import { DataTable, type DataTableColumn } from '@shapeon/react/data-table'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  {
    key: 'total',
    label: 'Total',
    sortable: true,
    align: 'end',
    cell: (order) => `${order.total} USD`,
  },
]

export function Orders() {
  return (
    <DataTable
      rows={orders}
      columns={columns}
      label="Orders"
      searchable
      defaultQuery={{ pageSize: 5 }}
    />
  )
}
