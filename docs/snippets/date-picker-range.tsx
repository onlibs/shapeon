import { type DateRange, DateRangePicker } from '@shapeon/react/date-picker'
import { useState } from 'react'

export function Stay() {
  const [stay, setStay] = useState<DateRange | null>(null)
  return (
    <div>
      <DateRangePicker
        label="Stay"
        startName="from"
        endName="to"
        startOfWeek={1}
        value={stay}
        onValueChange={setStay}
      />
      <output>value: {JSON.stringify(stay)}</output>
    </div>
  )
}
