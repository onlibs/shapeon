import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import {
  type IsoTime,
  TimeInput,
  TimeInputContent,
  TimeInputControl,
  TimeInputInput,
  TimeInputItem,
  TimeInputRoot,
  TimeInputTrigger,
} from '@shapeon/react/time-input'
import { useState } from 'react'

/** The shifts of a day: the list has these times only. */
const shifts = ['06:00', '14:00', '22:00']

export function Times() {
  const [sent, setSent] = useState('')
  const [start, setStart] = useState<IsoTime | null>(null)
  const [meeting, setMeeting] = useState<IsoTime | null>('11:00')
  return (
    <section aria-label="Times">
      <h2>TimeInput</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Start" description="Between 09:00 and 18:00.">
          <TimeInput
            name="start"
            hourCycle={24}
            required
            min="09:00"
            max="18:00"
            step={15}
            list
            value={start}
            onValueChange={setStart}
          />
        </Field>
        <Field label="Alarm">
          <TimeInput name="alarm" hourCycle={12} defaultValue="07:30" clearable />
        </Field>
        <Field label="Lap">
          <TimeInput name="lap" hourCycle={24} seconds defaultValue="00:01:30" />
        </Field>
        {/* The clock of the language. The app always keeps a time, never one at lunch (13:xx). */}
        <Field label="Meeting">
          <TimeInput
            name="meeting"
            list
            value={meeting}
            onValueChange={(time) => {
              if (time && !time.startsWith('13:')) setMeeting(time)
            }}
          />
        </Field>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      {/* Parts: the app's own times, each drawn its own way. */}
      <Field label="Shift">
        <TimeInputRoot name="shift" hourCycle={24} defaultValue="14:00" list times={shifts}>
          <TimeInputControl>
            <TimeInputInput />
            <TimeInputTrigger>▾</TimeInputTrigger>
          </TimeInputControl>
          <TimeInputContent>
            {shifts.map((time) => (
              <TimeInputItem key={time} time={time}>
                Shift at {time}
              </TimeInputItem>
            ))}
          </TimeInputContent>
        </TimeInputRoot>
      </Field>
      <Field label="Fixed time">
        <TimeInput hourCycle={24} defaultValue="10:00" readOnly list clearable />
      </Field>
      <Field label="Closed time">
        <TimeInput hourCycle={24} defaultValue="10:00" disabled list clearable />
      </Field>
      <output data-testid="times">{sent}</output>
      <output data-testid="times-state">{JSON.stringify({ start, meeting })}</output>
    </section>
  )
}
