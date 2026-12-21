import { Button } from '@shapeon/react/button'
import { DataTable, type DataTableColumn, useDataTable } from '@shapeon/react/data-table'
import { useState } from 'react'
import { type Order, orders } from './data'

const columns: DataTableColumn<Order>[] = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City' },
  { key: 'total', label: 'Total', align: 'end' },
]

export function OrdersWithActions() {
  const [shipped, setShipped] = useState<string[]>([])
  const table = useDataTable({
    rows: orders,
    columns,
    label: 'Orders with actions',
    selectable: true,
    defaultQuery: { pageSize: 5 },
  })
  const picked = table.selectedRows
  const ship = () => {
    setShipped(picked.map((order) => order.customer))
    table.clearSelection()
  }
  return (
    <div className="stack">
      <div className="row" role="toolbar" aria-label="Selected orders">
        <span>{picked.length} selected</span>
        <Button data-variant="primary" disabled={picked.length === 0} onClick={ship}>
          Ship
        </Button>
        <Button disabled={picked.length === 0} onClick={table.clearSelection}>
          Clear
        </Button>
      </div>
      <DataTable api={table} />
      {shipped.length > 0 && <p>Shipped: {shipped.join(', ')}</p>}
    </div>
  )
}
