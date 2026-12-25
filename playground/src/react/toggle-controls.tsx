import { Button } from '@shapeon/react/button'
import { ToggleGroup, ToggleGroupItem, ToggleGroupRoot } from '@shapeon/react/toggle-group'
import { useState } from 'react'

const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
  { value: 'justify', label: 'Justify', disabled: true },
]
const formats = [
  { value: 'bold', label: 'Bold' },
  { value: 'italic', label: 'Italic' },
  { value: 'underline', label: 'Underline' },
]
const views = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
]
const sizes = [
  { value: 1, label: 'Small' },
  { value: 2, label: 'Large' },
]

export function Toggles() {
  const [align, setAlign] = useState<string | null>('center')
  const [format, setFormat] = useState<string[]>(['bold'])
  return (
    <section aria-label="Toggles">
      <h2>ToggleGroup</h2>
      <ToggleGroup
        aria-label="Alignment"
        items={alignments}
        value={align}
        onValueChange={setAlign}
      />
      <ToggleGroup
        aria-label="Format"
        items={formats}
        multiple
        value={format}
        onValueChange={setFormat}
      />
      <ToggleGroup aria-label="View" items={views} defaultValue="list" deselectable={false} />
      <ToggleGroup aria-label="Locked" items={views} defaultValue="grid" disabled />
      <ToggleGroupRoot aria-label="Size" items={sizes} orientation="vertical">
        {sizes.map((size) => (
          <ToggleGroupItem key={size.value} item={size}>
            {size.label} size
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <div className="row">
        <Button onClick={() => setAlign('right')}>Align right</Button>
        <Button onClick={() => setFormat([])}>Plain</Button>
      </div>
      <output data-testid="toggles-state">{JSON.stringify({ align, format })}</output>
    </section>
  )
}
