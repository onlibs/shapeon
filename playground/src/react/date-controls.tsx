import { Button } from '@shapeon/react/button'
import { DatePicker, type DateRange, DateRangePicker } from '@shapeon/react/date-picker'
import { Field } from '@shapeon/react/field'
import { useState } from 'react'

export function Dates() {
  const [sent, setSent] = useState('')
  const [delivery, setDelivery] = useState<string | null>(null)
  const [stay, setStay] = useState<DateRange | null>(null)
  const [weekday, setWeekday] = useState<string | null>('2026-12-15')
  return (
    <section aria-label="Dates">
      <h2>DatePicker</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Delivery" description="Within 2026.">
          <DatePicker
            name="delivery"
            required
            min="2026-01-01"
            max="2026-12-31"
            value={delivery}
            onValueChange={setDelivery}
          />
        </Field>
        <DateRangePicker
          label="Stay"
          startName="from"
          endName="to"
          value={stay}
          onValueChange={setStay}
        />
        <DatePicker label="Born" name="born" defaultValue="1990-05-17" />
        {/* The app takes no Saturday or Sunday. */}
        <DatePicker
          label="Weekday"
          name="weekday"
          value={weekday}
          onValueChange={(value) => {
            const day = value ? new Date(`${value}T00:00:00Z`).getUTCDay() : 1
            if (day !== 0 && day !== 6) setWeekday(value)
          }}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="dates">{sent}</output>
      <output data-testid="dates-state">{JSON.stringify({ delivery, stay, weekday })}</output>
    </section>
  )
}
