import { Kanban, type KanbanNewCard } from '@shapeon/react/kanban'
import { useRef, useState } from 'react'

const stages = [
  { value: 'ideas', label: 'Ideas' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]

export function Ideas() {
  const [cards, setCards] = useState([
    { value: 'c1', label: 'Write the intro', column: 'ideas' },
    { value: 'c2', label: 'Pick the photos', column: 'doing' },
  ])
  // The app makes the card, with a value of its own: here the next number, never used before.
  const last = useRef(2)
  const add = ({ text, column }: KanbanNewCard) => {
    last.current += 1
    const value = `c${last.current}`
    setCards((all) => [...all, { value, label: text, column: String(column) }])
  }
  return <Kanban label="Ideas" columns={stages} cards={cards} onAdd={add} />
}
