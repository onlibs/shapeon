import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'
import { useState } from 'react'

const first: CalendarEventData[] = [
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
  },
]

export function Week() {
  const [events, setEvents] = useState(first)
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      onEventChange={({ event, start, end, recurrence }) =>
        setEvents((list) => [
          ...list.map((one) =>
            one.value !== event.value
              ? one
              : // The calendar worked out the change of the times the question was answered for.
                recurrence
                ? { ...one, ...recurrence.update }
                : { ...one, start, end },
          ),
          // "This event" and "This and following events" make a new event: give it a value.
          ...(recurrence?.add
            ? [{ ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
            : []),
        ])
      }
    />
  )
}
