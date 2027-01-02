import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'
import { useState } from 'react'

// A call at 10:00 in Tashkent: in another zone, the calendar shows it at its time there.
const events: CalendarEventData[] = [
  {
    value: 'call',
    label: 'Call',
    start: '2027-01-05T10:00',
    end: '2027-01-05T11:00',
    timeZone: 'Asia/Tashkent',
  },
]

export function ZonePicker() {
  const [zone, setZone] = useState('Asia/Tashkent')
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone={zone}
      onTimeZoneChange={setZone}
      timeZonePicker
    />
  )
}
