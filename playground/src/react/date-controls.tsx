import { Button } from '@shapeon/react/button'
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerControl,
  DatePickerInput,
  DatePickerLabel,
  DatePickerNextTrigger,
  DatePickerPrevTrigger,
  DatePickerRoot,
  DatePickerTable,
  DatePickerTrigger,
  DatePickerViewControl,
  DatePickerViewTrigger,
  type DateRange,
  DateRangePicker,
} from '@shapeon/react/date-picker'
import { Field } from '@shapeon/react/field'
import { useState } from 'react'

/** No Saturday or Sunday can be chosen, from the calendar or typed. */
const weekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay())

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
      {/* The buttons of the calendar, your own: icons in the simple form, or any order in parts. */}
      <DatePicker
        label="Icons"
        name="icons"
        defaultValue="2026-12-18"
        prevTrigger={<span data-testid="prev-icon">←</span>}
        nextTrigger={<span data-testid="next-icon">→</span>}
      />
      <DatePickerRoot name="parts" defaultValue="2026-12-18">
        <DatePickerLabel>Parts</DatePickerLabel>
        <DatePickerControl>
          <DatePickerInput />
          <DatePickerTrigger />
        </DatePickerControl>
        <DatePickerContent>
          <DatePickerCalendar>
            <DatePickerTable />
            <DatePickerViewControl>
              <DatePickerViewTrigger />
              <DatePickerPrevTrigger>◂</DatePickerPrevTrigger>
              <DatePickerNextTrigger>▸</DatePickerNextTrigger>
            </DatePickerViewControl>
          </DatePickerCalendar>
        </DatePickerContent>
      </DatePickerRoot>
      {/* A week at most, and no weekends: days that cannot be chosen, also when typed. */}
      <DateRangePicker label="Week" maxDays={7} />
      <DatePicker label="Workday" isDateUnavailable={weekend} />
      {/* A button that empties the value; none where the value cannot change. */}
      <DatePicker
        label="Deadline"
        name="deadline"
        min="2026-01-01"
        max="2026-12-31"
        defaultValue="2026-12-18"
        clearable
      />
      <DateRangePicker
        label="Trip"
        startName="trip-from"
        endName="trip-to"
        defaultValue={{ start: '2026-12-01', end: '2026-12-05' }}
        clearable
      />
      <DatePicker label="Fixed deadline" defaultValue="2026-12-18" readOnly clearable />
      <DatePicker label="Closed deadline" defaultValue="2026-12-18" disabled clearable />
      <output data-testid="dates">{sent}</output>
      <output data-testid="dates-state">{JSON.stringify({ delivery, stay, weekday })}</output>
    </section>
  )
}
