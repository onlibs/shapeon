import { DatePicker } from '@shapeon/react/date-picker'
import { useState } from 'react'

export function Delivery() {
  const [day, setDay] = useState<string | null>('2026-12-18')
  return (
    <div>
      <DatePicker
        label="Delivery"
        name="delivery"
        min="2026-01-01"
        max="2027-12-31"
        value={day}
        onValueChange={setDay}
      />
      <output>value: {JSON.stringify(day)}</output>
    </div>
  )
}
