import {
  Calendar,
  type CalendarEventData,
  type CalendarEventUpdate,
  type CalendarNewEventData,
  type CalendarViewName,
} from '@shapeon/react/calendar'
import { useState } from 'react'

// January 2027 in Tashkent: a trip across two weeks, a busy Tuesday, an event of another zone,
// and on Thursday two that overlap, side by side in the week.
const first: CalendarEventData[] = [
  { value: 'trip', label: 'Trip', start: '2027-01-08', end: '2027-01-12', color: '#0ea5e9' },
  { value: 'holiday', label: 'Holiday', start: '2027-01-14' },
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'lunch', label: 'Lunch', start: '2027-01-05T12:00' },
  { value: 'review', label: 'Review', start: '2027-01-05T14:00', color: '#e11d48' },
  { value: 'demo', label: 'Demo', start: '2027-01-05T16:00' },
  {
    value: 'call',
    label: 'Call with New York',
    start: '2027-01-06T09:00',
    end: '2027-01-06T09:30',
    timeZone: 'America/New_York',
  },
  { value: 'design', label: 'Design', start: '2027-01-07T10:00', end: '2027-01-07T11:30' },
  { value: 'pairing', label: 'Pairing', start: '2027-01-07T10:30', end: '2027-01-07T11:00' },
  { value: 'night', label: 'Night shift', start: '2027-01-20T22:00', end: '2027-01-21T06:00' },
  { value: 'locked', label: 'Locked', start: '2027-01-22T10:00', disabled: true },
]

// Events that repeat: a standup three times a week with one left out, a report on the last Friday
// of each month, and the rent on the first day of each month.
const repeating: CalendarEventData[] = [
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
    except: ['2027-01-15T10:00'],
  },
  {
    value: 'report',
    label: 'Report',
    start: '2027-01-29T11:00',
    repeat: ['RRULE:FREQ=MONTHLY;BYDAY=-1FR'],
  },
  { value: 'rent', label: 'Rent', start: '2026-12-01', repeat: 'FREQ=MONTHLY' },
]

// Events to rename: a click opens the editor. The standup repeats on Monday, Wednesday and Friday.
const editable: CalendarEventData[] = [
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'fixed', label: 'Fixed', start: '2027-01-05T14:00', editable: false },
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T11:00',
    end: '2027-01-04T11:15',
    repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
  },
]

/** Sets what the editor gives: a new name, or for a time that repeats, the times that take it. */
function renamed(list: CalendarEventData[], { event, label, recurrence }: CalendarEventUpdate) {
  const changed = list.map((one) =>
    one.value === event.value ? { ...one, ...(recurrence ? recurrence.update : { label }) } : one,
  )
  return recurrence?.add
    ? [...changed, { ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
    : changed
}

// New York at the side of the times of a week and a day, besides Tashkent.
const zones = ['America/New_York']
// Berlin puts its clocks from 02:00 to 03:00 that night: the shift goes across the skipped hour.
const nightShift: CalendarEventData[] = [
  { value: 'night', label: 'Night shift', start: '2027-03-28T01:00', end: '2027-03-28T04:00' },
]

// A call at 10:00 in Tashkent: another zone of the picker shows it at its time there.
const call: CalendarEventData[] = [
  {
    value: 'call',
    label: 'Call',
    start: '2027-01-05T10:00:00+05:00',
    end: '2027-01-05T11:00:00+05:00',
  },
]

export function Calendars() {
  const [zone, setZone] = useState<string | null>(null)
  const [date, setDate] = useState('2027-01-05')
  const [view, setView] = useState<CalendarViewName>('month')
  const [clicked, setClicked] = useState<string | null>(null)
  // The app keeps its events: a move or a new event comes back to it.
  const [events, setEvents] = useState(first)
  const [changed, setChanged] = useState<string | null>(null)
  const [created, setCreated] = useState<CalendarNewEventData | null>(null)
  const [deleted, setDeleted] = useState<string | null>(null)
  const [repeatClicked, setRepeatClicked] = useState('')
  // The app keeps the events that repeat: it sets what a change of their times gives.
  const [repeatEvents, setRepeatEvents] = useState(repeating)
  const [repeatChanged, setRepeatChanged] = useState('')
  // The app keeps the events to rename, and says what the editor gave last.
  const [editEvents, setEditEvents] = useState(editable)
  const [edited, setEdited] = useState('')
  return (
    <>
      <section aria-label="Calendars">
        <h2>Calendar</h2>
        <Calendar
          events={events}
          date={date}
          onDateChange={setDate}
          view={view}
          onViewChange={setView}
          workingHours={{ start: '09:00', end: '18:00' }}
          onEventClick={(event) => setClicked(String(event.value))}
          onEventChange={({ event, start, end }) => {
            setChanged(`${event.value} ${start} ${end}`)
            setEvents((list) =>
              list.map((one) => (one.value === event.value ? { ...one, start, end } : one)),
            )
          }}
          onEventCreate={(range) => {
            setCreated(range)
            setEvents((list) => [
              ...list,
              {
                value: `new-${list.length}`,
                label: range.label,
                start: range.start,
                end: range.end,
                allDay: range.allDay,
              },
            ])
          }}
          onEventDelete={({ event }) => {
            setDeleted(String(event.value))
            setEvents((list) => list.filter((one) => one.value !== event.value))
          }}
          timeZone="Asia/Tashkent"
          secondaryTimeZones={zones}
          startOfWeek={1}
          hourCycle={24}
        />
        <output data-testid="calendar-state">
          {JSON.stringify({ date, view, clicked, changed, created, deleted })}
        </output>
      </section>
      <section aria-label="Repeating events">
        <h2>Repeating events</h2>
        <Calendar
          events={repeatEvents}
          defaultDate="2027-01-05"
          timeZone="Asia/Tashkent"
          startOfWeek={1}
          hourCycle={24}
          onEventClick={(event, occurrence) =>
            setRepeatClicked(`${event.value} ${occurrence?.start}`)
          }
          onEventChange={({ event, start, end, recurrence }) => {
            setRepeatChanged(`${recurrence?.scope ?? 'one'} ${start}`)
            setRepeatEvents((list) => [
              ...list.map((one) =>
                one.value !== event.value
                  ? one
                  : recurrence
                    ? { ...one, ...recurrence.update }
                    : { ...one, start, end },
              ),
              ...(recurrence?.add
                ? [{ ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
                : []),
            ])
          }}
          onEventDelete={({ event, recurrence }) => {
            setRepeatChanged(
              `deleted ${recurrence?.scope ?? 'one'} ${recurrence?.occurrence.start}`,
            )
            setRepeatEvents((list) =>
              recurrence?.update
                ? list.map((one) =>
                    one.value === event.value ? { ...one, ...recurrence.update } : one,
                  )
                : list.filter((one) => one.value !== event.value),
            )
          }}
        />
        <output data-testid="repeat-state">{repeatClicked}</output>
        <output data-testid="repeat-change">{repeatChanged}</output>
      </section>
      <section aria-label="Editing events">
        <h2>Editing events</h2>
        <Calendar
          events={editEvents}
          defaultDate="2027-01-05"
          defaultView="week"
          timeZone="Asia/Tashkent"
          startOfWeek={1}
          hourCycle={24}
          onEventUpdate={(update) => {
            setEdited(`${update.event.value} ${update.label} ${update.recurrence?.scope ?? 'one'}`)
            setEditEvents((list) => renamed(list, update))
          }}
          onEventDelete={({ event }) => {
            setEdited(`deleted ${event.value}`)
            setEditEvents((list) => list.filter((one) => one.value !== event.value))
          }}
        />
        <output data-testid="edit-state">{edited}</output>
      </section>
      <section aria-label="Clock changes">
        <h2>Clock changes</h2>
        <Calendar
          events={nightShift}
          defaultDate="2027-03-28"
          defaultView="day"
          views={['day']}
          timeZone="Europe/Berlin"
          hourCycle={24}
        />
      </section>
      <section aria-label="Time zone picker">
        <h2>Time zone picker</h2>
        <Calendar
          events={call}
          defaultDate="2027-01-05"
          defaultView="day"
          views={['day', 'week']}
          defaultTimeZone="Asia/Tashkent"
          timeZonePicker
          hourCycle={24}
          onTimeZoneChange={setZone}
        />
        <output data-testid="zone-state">{zone}</output>
      </section>
    </>
  )
}
