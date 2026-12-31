import { Kanban, type KanbanColumnValue } from '@shapeon/react/kanban'
import { useState } from 'react'

const stages = [
  { value: 'new', label: 'New' },
  { value: 'week', label: 'This week' },
  { value: 'later', label: 'Later' },
]
const issues = [
  { value: 'i1', label: 'Login fails on Safari', column: 'new' },
  { value: 'i2', label: 'Export cuts long names', column: 'new' },
  { value: 'i3', label: 'Typo on the price page', column: 'new' },
  { value: 'i4', label: 'Slow search with filters', column: 'new' },
  { value: 'i5', label: 'Dark mode in emails', column: 'later' },
]

export function Triage() {
  const [board, setBoard] = useState<KanbanColumnValue[]>()
  const [selected, setSelected] = useState<string[]>([])
  return (
    <>
      <Kanban
        label="Triage"
        columns={stages}
        cards={issues}
        value={board}
        onValueChange={setBoard}
        multiple
        selected={selected}
        onSelectedChange={setSelected}
      />
      <p>{selected.length} selected</p>
    </>
  )
}
