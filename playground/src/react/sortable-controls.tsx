import { Button } from '@shapeon/react/button'
import {
  SortableList,
  SortableListContent,
  SortableListHandle,
  SortableListItem,
  SortableListLabel,
  SortableListRoot,
  type SortableMove,
  useSortableList,
} from '@shapeon/react/sortable-list'
import { useState } from 'react'

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
]
const colors = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
]
const steps = [
  { value: 'plan', label: 'Plan' },
  { value: 'build', label: 'Build' },
  { value: 'test', label: 'Test', disabled: true },
  { value: 'ship', label: 'Ship' },
]
const many = Array.from({ length: 24 }, (_, at) => ({ value: at + 1, label: `Row ${at + 1}` }))
const tasks = [
  { value: 'write', label: 'Write' },
  { value: 'read', label: 'Read' },
  { value: 'rest', label: 'Rest' },
]

export function Sortables() {
  const [order, setOrder] = useState<string[]>(fruits.map((fruit) => fruit.value))
  const [move, setMove] = useState<SortableMove | null>(null)
  const [sent, setSent] = useState('')
  const own = useSortableList({ items: tasks })
  return (
    <section aria-label="Sortables">
      <h2>SortableList</h2>
      <form
        data-testid="sortable-form"
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify(new FormData(event.currentTarget).getAll('fruits')))
        }}
      >
        <SortableList
          label="Fruits"
          items={fruits}
          value={order}
          name="fruits"
          onValueChange={(next, details) => {
            setOrder(next)
            setMove(details.move)
          }}
        />
        <div className="row">
          <Button type="submit">Send order</Button>
          <Button type="reset">Reset order</Button>
        </div>
      </form>
      <output data-testid="sortable-state">
        {JSON.stringify({ order, move: move && [move.value, move.from, move.to] })}
      </output>
      <output data-testid="sortable-sent">{sent}</output>
      <SortableList label="Row" items={colors} orientation="horizontal" />
      <div dir="rtl">
        <SortableList label="Rtl row" items={colors} orientation="horizontal" />
      </div>
      {/* Nothing goes to the first place, and Test stays where it is. */}
      <SortableList label="Rules" items={steps} canMove={({ to }) => to !== 0} />
      <SortableList label="Locked" items={colors} disabled />
      <div className="sortable-scroll">
        <SortableList label="Long" items={many} />
      </div>
      <SortableListRoot api={own}>
        <SortableListLabel>Tasks</SortableListLabel>
        <SortableListContent>
          {own.items.map((task) => (
            <SortableListItem key={task.value} item={task}>
              <SortableListHandle>⠿</SortableListHandle>
              {task.label}
              <input aria-label={`Note for ${task.label}`} />
            </SortableListItem>
          ))}
        </SortableListContent>
      </SortableListRoot>
      <output data-testid="sortable-tasks">{JSON.stringify(own.value)}</output>
    </section>
  )
}
