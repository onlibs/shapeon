import { Field } from '@shapeon/react/field'
import { TimeInput } from '@shapeon/react/time-input'
import { useState } from 'react'

export function Opening() {
  const [time, setTime] = useState<string | null>('09:00')
  return (
    <div>
      <Field label="Opens at">
        <TimeInput
          name="opens"
          step={15}
          min="06:00"
          max="22:00"
          list
          clearable
          value={time}
          onValueChange={setTime}
        />
      </Field>
      <output>value: {JSON.stringify(time)}</output>
    </div>
  )
}
