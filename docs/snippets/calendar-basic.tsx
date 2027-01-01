import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'
import { useState } from 'react'

const events: CalendarEventData[] = [
  { value: 'trip', label: 'Trip to Samarkand', start: '2027-01-08', end: '2027-01-11' },
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'lunch', label: 'Team lunch', start: '2027-01-05T12:30' },
  { value: 'review', label: 'Design review', start: '2027-01-05T15:00', color: '#e11d48' },
  { value: 'call', label: 'Call the bank', start: '2027-01-05T17:00' },
  { value: 'off', label: 'Day off', start: '2027-01-14' },
  { value: 'report', label: 'Monthly report', start: '2027-01-29T11:00', color: '#16a34a' },
]

export function Month() {
  const [picked, setPicked] = useState<CalendarEventData>()
  return (
    <>
      <Calendar events={events} defaultDate="2027-01-05" onEventClick={setPicked} />
      <p>{picked ? `Picked: ${picked.label}` : 'Pick an event'}</p>
    </>
  )
}
