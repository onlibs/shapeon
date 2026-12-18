import { Checkbox } from '@shapeon/react/checkbox'
import { useState } from 'react'

const tasks = ['Write', 'Review', 'Ship']

export function TaskList() {
  const [done, setDone] = useState(['Write'])
  return (
    <div className="stack">
      <Checkbox
        checked={done.length === tasks.length}
        indeterminate={done.length > 0 && done.length < tasks.length}
        onCheckedChange={(checked) => setDone(checked ? tasks : [])}
      >
        All tasks
      </Checkbox>
      {tasks.map((task) => (
        <Checkbox
          key={task}
          checked={done.includes(task)}
          onCheckedChange={(checked) =>
            setDone((now) => (checked ? [...now, task] : now.filter((name) => name !== task)))
          }
        >
          {task}
        </Checkbox>
      ))}
    </div>
  )
}
