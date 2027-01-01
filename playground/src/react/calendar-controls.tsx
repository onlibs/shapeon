import { Calendar, type CalendarEventData, type CalendarViewName } from '@shapeon/react/calendar'
import { useState } from 'react'

// January 2027 in Tashkent: a trip across two weeks, a busy Tuesday, an event of another zone,
// and on Thursday two that overlap, side by side in the week.
const events: CalendarEventData[] = [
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

export function Calendars() {
  const [date, setDate] = useState('2027-01-05')
  const [view, setView] = useState<CalendarViewName>('month')
  const [clicked, setClicked] = useState<string | null>(null)
  return (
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
        timeZone="Asia/Tashkent"
        startOfWeek={1}
        hourCycle={24}
      />
      <output data-testid="calendar-state">{JSON.stringify({ date, view, clicked })}</output>
    </section>
  )
}
