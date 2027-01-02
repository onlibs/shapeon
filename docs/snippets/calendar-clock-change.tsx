import { Calendar, type CalendarEventData } from '@shapeon/react/calendar'

// A bakery in Berlin works at night: on March 28 its clocks skip from 02:00 to 03:00,
// and the baking starts right after.
const events: CalendarEventData[] = [
  { value: 'bake', label: 'Baking', start: '2027-03-28T03:00', end: '2027-03-28T05:00' },
]

export function ClockChange() {
  return (
    <Calendar
      events={events}
      defaultDate="2027-03-28"
      defaultView="week"
      timeZone="Europe/Berlin"
      workingHours={{ start: '00:00', end: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }}
    />
  )
}
