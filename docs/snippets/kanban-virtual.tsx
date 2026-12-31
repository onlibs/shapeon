import { Kanban, type KanbanColumnValue } from '@shapeon/react/kanban'
import { useState } from 'react'

const stages = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]
const tickets = Array.from({ length: 500 }, (_, at) => ({
  value: `t${at + 1}`,
  label: `Ticket ${at + 1}`,
  column: 'backlog',
}))

export function LongBacklog() {
  const [board, setBoard] = useState<KanbanColumnValue[]>()
  const doing = board?.find((part) => part.column === 'doing')?.cards.length ?? 0
  return (
    <>
      <Kanban
        label="Support"
        columns={stages}
        cards={tickets}
        value={board}
        onValueChange={setBoard}
        virtual
      />
      <p>{doing} in progress</p>
    </>
  )
}
