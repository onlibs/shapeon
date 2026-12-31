import { Kanban, type KanbanColumnValue, type KanbanMove } from '@shapeon/react/kanban'
import { useRef, useState } from 'react'

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const tasks = [
  { value: 'a', label: 'Alpha', column: 'todo' },
  { value: 'b', label: 'Bravo', column: 'todo' },
  { value: 'c', label: 'Charlie', column: 'todo' },
  { value: 'd', label: 'Delta', column: 'doing' },
  { value: 'e', label: 'Echo', column: 'done' },
]

/** A move as the state output shows it. */
const shortMove = (move: KanbanMove | null) =>
  move &&
  (move.type === 'card'
    ? [move.value, `${move.from.column}:${move.from.index}`, `${move.to.column}:${move.to.index}`]
    : [move.value, move.from, move.to])

export function Boards() {
  const [board, setBoard] = useState<KanbanColumnValue[]>([])
  const [move, setMove] = useState<KanbanMove | null>(null)
  const [fail, setFail] = useState(false)
  // Moves wait for the answer until the button gives it: a test reads the board in between.
  const answers = useRef<(() => void)[]>([])
  return (
    <section aria-label="Boards">
      <h2>Kanban</h2>
      <label>
        <input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} />{' '}
        Moves fail
      </label>
      <button
        type="button"
        onClick={() => {
          for (const answer of answers.current.splice(0)) answer()
        }}
      >
        Answer moves
      </button>
      <Kanban
        label="Sprint"
        columns={stages}
        cards={tasks}
        value={board.length ? board : undefined}
        onValueChange={(next, details) => {
          setBoard(next)
          setMove(details.move)
        }}
        onMove={() =>
          fail
            ? new Promise((_, reject) => answers.current.push(() => reject(new Error('no'))))
            : undefined
        }
      />
      <output data-testid="kanban-state">
        {JSON.stringify({
          board: board.map(({ column, cards }) => `${column}:${cards.join(',')}`),
          move: shortMove(move),
        })}
      </output>
      <Kanban label="Locked board" columns={stages} cards={tasks} disabled />
    </section>
  )
}
