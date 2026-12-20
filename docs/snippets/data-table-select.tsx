import { DataTable, type DataTableColumn } from '@shapeon/react/data-table'
import { useState } from 'react'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]

export function OrdersToShip() {
  const [picked, setPicked] = useState<string[]>([])
  return (
    <form className="stack">
      <DataTable
        rows={orders}
        columns={columns}
        label="Orders to ship"
        selectable
        name="orders"
        selected={picked}
        onSelectedChange={setPicked}
        defaultQuery={{ pageSize: 5 }}
      />
      <p>{picked.length} selected</p>
    </form>
  )
}
