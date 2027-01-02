<script setup lang="ts">
import {
  Calendar,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarNewEventData,
} from '@shapeon/vue/calendar'
import { ref } from 'vue'

const events = ref<CalendarEventData[]>([
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'review', label: 'Design review', start: '2027-01-06T14:00', end: '2027-01-06T15:30' },
  { value: 'trip', label: 'Trip to Samarkand', start: '2027-01-08', end: '2027-01-09' },
])

// The calendar tells the new times: the events are yours, so you move them.
function move({ event, start, end }: CalendarEventChange) {
  events.value = events.value.map((one) =>
    one.value === event.value ? { ...one, start, end } : one,
  )
}
// A new event comes with the name typed in the calendar's dialog.
function create({ start, end, allDay, label }: CalendarNewEventData) {
  events.value = [
    ...events.value,
    { value: `new-${events.value.length}`, label, start, end, allDay },
  ]
}
</script>

<template>
  <Calendar
    :events="events"
    default-date="2027-01-05"
    default-view="week"
    :working-hours="{ start: '09:00', end: '18:00' }"
    @event-change="move"
    @event-create="create"
  />
</template>
