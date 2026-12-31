import { SortableList } from '@shapeon/react/sortable-list'
import { useState } from 'react'

const tasks = [
  { value: 'call', label: 'Call the bank' },
  { value: 'report', label: 'Write the report' },
  { value: 'meet', label: 'Team meeting' },
]

export function Today() {
  const [order, setOrder] = useState(['call', 'report', 'meet'])
  return (
    <>
      <SortableList label="Today" items={tasks} value={order} onValueChange={setOrder} />
      <p>{order.join(', ')}</p>
    </>
  )
}
