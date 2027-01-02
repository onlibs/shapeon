import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'
import { useState } from 'react'

const first: CalendarEventData[] = [
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'review', label: 'Design review', start: '2027-01-06T14:00', end: '2027-01-06T15:30' },
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
  },
  { value: 'trip', label: 'Trip to Samarkand', start: '2027-01-08', end: '2027-01-09' },
]

export function Week() {
  const [events, setEvents] = useState(first)
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      workingHours={{ start: '09:00', end: '18:00' }}
      // The events are yours: set the new name, or, for some times of one that repeats, set what
      // the calendar worked out on it and add the event it made.
      onEventUpdate={({ event, label, recurrence }) =>
        setEvents((list) => [
          ...list.map((one) =>
            one.value === event.value
              ? { ...one, ...(recurrence ? recurrence.update : { label }) }
              : one,
          ),
          ...(recurrence?.add
            ? [{ ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
            : []),
        ])
      }
      onEventDelete={({ event, recurrence }) =>
        setEvents((list) =>
          recurrence?.update
            ? list.map((one) =>
                one.value === event.value ? { ...one, ...recurrence.update } : one,
              )
            : list.filter((one) => one.value !== event.value),
        )
      }
    />
  )
}
