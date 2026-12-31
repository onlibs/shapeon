import {
  Kanban,
  type KanbanColumnValue,
  type KanbanMove,
  type KanbanNewCard,
  type KanbanPlace,
} from '@shapeon/react/kanban'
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

const people = [
  { value: 'ann', label: 'Ann' },
  { value: 'bob', label: 'Bob' },
]
const teamTasks = [
  { value: 'l', label: 'Lima', column: 'todo', lane: 'ann' },
  { value: 'm', label: 'Mike', column: 'todo', lane: 'ann' },
  { value: 'n', label: 'November', column: 'doing', lane: 'ann' },
  { value: 'o', label: 'Oscar', column: 'todo', lane: 'bob' },
  { value: 'p', label: 'Papa', column: 'done', lane: 'bob' },
]

// A long column, drawn in part.
const backlogColumns = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'next', label: 'Next' },
]
const backlogTasks = [
  ...Array.from({ length: 1000 }, (_, at) => ({
    value: `t${at + 1}`,
    label: `Task ${at + 1}`,
    column: 'backlog',
  })),
  { value: 'n1', label: 'Next one', column: 'next' },
]

// Cards picked and moved together.
const pickStages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing' },
  { value: 'done', label: 'Done' },
]
const pickTasks = [
  { value: 'q', label: 'Quebec', column: 'todo' },
  { value: 'r', label: 'Romeo', column: 'todo' },
  { value: 's', label: 'Sierra', column: 'todo' },
  { value: 't', label: 'Tango', column: 'doing' },
  { value: 'u', label: 'Uniform', column: 'done' },
]

// Cards added under a column: Doing takes one card in all, and has it.
const addStages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 1 },
  { value: 'done', label: 'Done' },
]
const addTasks = [
  { value: 'v', label: 'Victor', column: 'todo', lane: 'ann' },
  { value: 'w', label: 'Whiskey', column: 'doing', lane: 'bob' },
]

/** A place as the state output shows it: `todo:0`, or with a lane `ann/todo:0`. */
const shortPlace = (place: KanbanPlace) =>
  `${place.lane === undefined ? '' : `${place.lane}/`}${place.column}:${place.index}`

/** A move as the state output shows it. */
const shortMove = (move: KanbanMove | null) =>
  move &&
  (move.type === 'cards'
    ? [move.values, move.from.map(shortPlace), move.to.map(shortPlace)]
    : move.type === 'card'
      ? [move.value, shortPlace(move.from), shortPlace(move.to)]
      : [move.value, move.from, move.to])

/** A board as the state output shows it: each part of a column, `ann/todo:l,m` with a lane. */
const shortBoard = (board: KanbanColumnValue[]) =>
  board.map(
    ({ column, lane, cards }) =>
      `${lane === undefined ? '' : `${lane}/`}${column}:${cards.join(',')}`,
  )

/** A board with a lane for each person. */
function TeamBoard() {
  const [board, setBoard] = useState<KanbanColumnValue[]>([])
  const [move, setMove] = useState<KanbanMove | null>(null)
  const [collapsed, setCollapsed] = useState<string[]>([])
  return (
    <>
      <Kanban
        label="Team"
        columns={stages}
        cards={teamTasks}
        lanes={people}
        value={board.length ? board : undefined}
        onValueChange={(next, details) => {
          setBoard(next)
          setMove(details.move)
        }}
        onCollapsedLanesChange={setCollapsed}
      />
      <output data-testid="team-state">
        {JSON.stringify({ board: shortBoard(board), move: shortMove(move), collapsed })}
      </output>
    </>
  )
}

/** A board whose columns draw only the cards in view. */
function BacklogBoard() {
  const [sizes, setSizes] = useState<number[]>([])
  const [move, setMove] = useState<KanbanMove | null>(null)
  return (
    <>
      <Kanban
        label="Backlog board"
        columns={backlogColumns}
        cards={backlogTasks}
        virtual
        onValueChange={(next, details) => {
          setSizes(next.map((part) => part.cards.length))
          setMove(details.move)
        }}
      />
      <output data-testid="backlog-state">
        {JSON.stringify({ sizes, move: shortMove(move) })}
      </output>
    </>
  )
}

/** A board whose cards can be picked and moved together. */
function PickBoard() {
  const [board, setBoard] = useState<KanbanColumnValue[]>([])
  const [move, setMove] = useState<KanbanMove | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  return (
    <>
      <Kanban
        label="Pick board"
        columns={pickStages}
        cards={pickTasks}
        multiple
        selected={selected}
        onSelectedChange={setSelected}
        value={board.length ? board : undefined}
        onValueChange={(next, details) => {
          setBoard(next)
          setMove(details.move)
        }}
      />
      <output data-testid="pick-state">
        {JSON.stringify({ board: shortBoard(board), move: shortMove(move), selected })}
      </output>
    </>
  )
}

function AddBoard() {
  const [cards, setCards] = useState(addTasks)
  const [added, setAdded] = useState<KanbanNewCard | null>(null)
  const [fail, setFail] = useState(false)
  // A failing add waits for the answer until the button gives it: a test reads the form in between.
  const answers = useRef<(() => void)[]>([])
  return (
    <>
      <label>
        <input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} />{' '}
        Adds fail
      </label>
      <button
        type="button"
        onClick={() => {
          for (const answer of answers.current.splice(0)) answer()
        }}
      >
        Answer adds
      </button>
      <Kanban
        label="Add board"
        columns={addStages}
        cards={cards}
        lanes={people}
        onAdd={(card) => {
          setAdded(card)
          if (fail)
            return new Promise((_, reject) => answers.current.push(() => reject(new Error('no'))))
          setCards((all) => [
            ...all,
            {
              value: `new${all.length}`,
              label: card.text,
              column: String(card.column),
              lane: String(card.lane),
            },
          ])
          return undefined
        }}
      />
      <output data-testid="add-state">
        {JSON.stringify({
          cards: cards.map((card) => `${card.lane}/${card.column}:${card.label}`),
          added,
        })}
      </output>
    </>
  )
}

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
          board: shortBoard(board),
          move: shortMove(move),
        })}
      </output>
      <Kanban label="Locked board" columns={stages} cards={tasks} disabled />
      <TeamBoard />
      <BacklogBoard />
      <PickBoard />
      <AddBoard />
    </section>
  )
}
