import { DataTable, type DataTableColumn } from '@shapeon/react/data-table'
import { useState } from 'react'
import { orders } from '../data'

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
    </section>
  )
}
