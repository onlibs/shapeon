import { CheckboxGroup } from '@shapeon/react/checkbox-group'
import { useState } from 'react'
import { days } from './data'

export function WorkDays() {
  const [picked, setPicked] = useState<number[]>([1, 3])
  return (
    <div>
      <CheckboxGroup
        label="Days"
        name="days"
        items={days}
        value={picked}
        onValueChange={setPicked}
      />
      <output>value: {JSON.stringify(picked)}</output>
    </div>
  )
}
