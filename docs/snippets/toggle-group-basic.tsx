import { ToggleGroup } from '@shapeon/react/toggle-group'
import { useState } from 'react'

const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

export function Alignment() {
  const [align, setAlign] = useState<string | null>('left')
  return (
    <ToggleGroup aria-label="Alignment" items={alignments} value={align} onValueChange={setAlign} />
  )
}
