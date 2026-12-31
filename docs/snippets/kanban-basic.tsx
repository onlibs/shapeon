import { Kanban, type KanbanColumnValue } from '@shapeon/react/kanban'
import { useState } from 'react'

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const work = [
  { value: 'call', label: 'Call the bank', column: 'todo' },
  { value: 'report', label: 'Write the report', column: 'todo' },
  { value: 'meet', label: 'Team meeting', column: 'doing' },
  { value: 'mail', label: 'Answer the mail', column: 'done' },
]

export function Sprint() {
  const [board, setBoard] = useState<KanbanColumnValue[]>()
  return (
    <>
      <Kanban label="Sprint" columns={stages} cards={work} value={board} onValueChange={setBoard} />
      <p>{board ? `${board[0]?.cards.length ?? 0} to do` : 'Not moved yet'}</p>
    </>
  )
}
