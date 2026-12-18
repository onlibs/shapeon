import { Button } from '@shapeon/react/button'
import { Menu } from '@shapeon/react/menu'
import { useState } from 'react'

const actions = [
  { value: 'rename', label: 'Rename' },
  { value: 'copy', label: 'Make a copy' },
  { value: 'move', label: 'Move', disabled: true },
  { value: 'delete', label: 'Delete' },
]

export function FileActions() {
  const [last, setLast] = useState('')
  return (
    <div className="row">
      <Menu as={Button} items={actions} onSelect={(value) => setLast(String(value))}>
        Actions
      </Menu>
      <output>{last}</output>
    </div>
  )
}
