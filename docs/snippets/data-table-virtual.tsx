import { DataTable, type DataTableColumn } from '@shapeon/react/data-table'
import { manyOrders, type Order } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]

export function ManyOrders() {
  return (
    <DataTable
      rows={manyOrders()}
      columns={columns}
      label="Ten thousand orders"
      searchable
      virtual
    />
  )
}
