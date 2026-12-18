import { MultiSelect } from '@shapeon/react/multi-select'
import { useState } from 'react'
import { days } from './data'

export function WorkDays() {
  const [picked, setPicked] = useState<number[]>([1, 3])
  return (
    <div>
      <MultiSelect
        label="Work days"
        name="days"
        placeholder="Choose days"
        items={days}
        value={picked}
        onValueChange={setPicked}
      />
      <output>value: {JSON.stringify(picked)}</output>
    </div>
  )
}
