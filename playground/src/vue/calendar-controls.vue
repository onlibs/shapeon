<script setup lang="ts">
import {
  Calendar,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventDeletion,
  type CalendarEventUpdate,
  type CalendarNewEventData,
  type CalendarOccurrence,
  type CalendarViewName,
} from '@shapeon/vue/calendar'
import { ref } from 'vue'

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
const repeatClicked = ref('')
// The app keeps the events that repeat: it sets what a change of their times gives.
const repeatEvents = ref(repeating)
const repeatChanged = ref('')
function changeRepeating({ event, start, end, recurrence }: CalendarEventChange) {
  repeatChanged.value = `${recurrence?.scope ?? 'one'} ${start}`
  repeatEvents.value = [
    ...repeatEvents.value.map((one) =>
      one.value !== event.value
        ? one
        : recurrence
          ? { ...one, ...recurrence.update }
          : { ...one, start, end },
    ),
    ...(recurrence?.add
      ? [{ ...event, ...recurrence.add, value: `${event.value}-${repeatEvents.value.length}` }]
      : []),
  ]
}
function removeRepeating({ event, recurrence }: CalendarEventDeletion) {
  repeatChanged.value = `deleted ${recurrence?.scope ?? 'one'} ${recurrence?.occurrence.start}`
  repeatEvents.value = recurrence?.update
    ? repeatEvents.value.map((one) =>
        one.value === event.value ? { ...one, ...recurrence.update } : one,
      )
    : repeatEvents.value.filter((one) => one.value !== event.value)
}
function clickRepeating(event: CalendarEventData, occurrence?: CalendarOccurrence) {
  repeatClicked.value = `${event.value} ${occurrence?.start}`
}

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
// The app keeps the events to rename, and says what the editor gave last.
const editEvents = ref(editable)
const edited = ref('')
// The zone chosen in the picker.
const zone = ref<string | null>(null)
/** Sets what the editor gives: a new name, or for a time that repeats, the times that take it. */
function rename({ event, label, recurrence }: CalendarEventUpdate) {
  edited.value = `${event.value} ${label} ${recurrence?.scope ?? 'one'}`
  const list = editEvents.value
  const changed = list.map((one) =>
    one.value === event.value ? { ...one, ...(recurrence ? recurrence.update : { label }) } : one,
  )
  editEvents.value = recurrence?.add
    ? [...changed, { ...event, ...recurrence.add, value: `${event.value}-${list.length}` }]
    : changed
}
function removeEdited({ event }: CalendarEventDeletion) {
  edited.value = `deleted ${event.value}`
  editEvents.value = editEvents.value.filter((one) => one.value !== event.value)
}

const date = ref('2027-01-05')
const view = ref<CalendarViewName>('month')
const working = { start: '09:00', end: '18:00' }
const clicked = ref<string | null>(null)
// The app keeps its events: a move or a new event comes back to it.
const events = ref(first)
const changed = ref<string | null>(null)
const created = ref<CalendarNewEventData | null>(null)
const deleted = ref<string | null>(null)
function remove({ event }: CalendarEventDeletion) {
  deleted.value = String(event.value)
  events.value = events.value.filter((one) => one.value !== event.value)
}
function change({ event, start, end }: CalendarEventChange) {
  changed.value = `${event.value} ${start} ${end}`
  events.value = events.value.map((one) =>
    one.value === event.value ? { ...one, start, end } : one,
  )
}
function create(range: CalendarNewEventData) {
  created.value = range
  events.value = [
    ...events.value,
    {
      value: `new-${events.value.length}`,
      label: range.label,
      start: range.start,
      end: range.end,
      allDay: range.allDay,
    },
  ]
}
</script>

<template>
  <section aria-label="Calendars">
    <h2>Calendar</h2>
    <Calendar
      v-model:date="date"
      v-model:view="view"
      :working-hours="working"
      :events="events"
      time-zone="Asia/Tashkent"
      :secondary-time-zones="['America/New_York']"
      :start-of-week="1"
      :hour-cycle="24"
      @event-click="(event: CalendarEventData) => (clicked = String(event.value))"
      @event-change="change"
      @event-create="create"
      @event-delete="remove"
    />
    <output data-testid="calendar-state">{{ JSON.stringify({ date, view, clicked, changed, created, deleted }) }}</output>
  </section>
  <section aria-label="Repeating events">
    <h2>Repeating events</h2>
    <Calendar
      :events="repeatEvents"
      default-date="2027-01-05"
      time-zone="Asia/Tashkent"
      :start-of-week="1"
      :hour-cycle="24"
      @event-click="clickRepeating"
      @event-change="changeRepeating"
      @event-delete="removeRepeating"
    />
    <output data-testid="repeat-state">{{ repeatClicked }}</output>
    <output data-testid="repeat-change">{{ repeatChanged }}</output>
  </section>
  <section aria-label="Editing events">
    <h2>Editing events</h2>
    <Calendar
      :events="editEvents"
      default-date="2027-01-05"
      default-view="week"
      time-zone="Asia/Tashkent"
      :start-of-week="1"
      :hour-cycle="24"
      @event-update="rename"
      @event-delete="removeEdited"
    />
    <output data-testid="edit-state">{{ edited }}</output>
  </section>
  <section aria-label="Clock changes">
    <h2>Clock changes</h2>
    <Calendar
      :events="[{ value: 'night', label: 'Night shift', start: '2027-03-28T01:00', end: '2027-03-28T04:00' }]"
      default-date="2027-03-28"
      default-view="day"
      :views="['day']"
      time-zone="Europe/Berlin"
      :hour-cycle="24"
    />
  </section>
  <section aria-label="Time zone picker">
    <h2>Time zone picker</h2>
    <Calendar
      :events="[
        {
          value: 'call',
          label: 'Call',
          start: '2027-01-05T10:00:00+05:00',
          end: '2027-01-05T11:00:00+05:00',
        },
      ]"
      default-date="2027-01-05"
      default-view="day"
      :views="['day', 'week']"
      default-time-zone="Asia/Tashkent"
      time-zone-picker
      :hour-cycle="24"
      @update:time-zone="zone = $event"
    />
    <output data-testid="zone-state">{{ zone }}</output>
  </section>
</template>
