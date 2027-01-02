import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'
import { useState } from 'react'

const first: CalendarEventData[] = [
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'review', label: 'Design review', start: '2027-01-06T14:00', end: '2027-01-06T15:30' },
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
      // The calendar tells the new times: the events are yours, so you move them.
      onEventChange={({ event, start, end }) =>
        setEvents((list) =>
          list.map((one) => (one.value === event.value ? { ...one, start, end } : one)),
        )
      }
      // A new event comes with the name typed in the calendar's dialog.
      onEventCreate={({ start, end, allDay, label }) =>
        setEvents((list) => [...list, { value: `new-${list.length}`, label, start, end, allDay }])
      }
    />
  )
}
