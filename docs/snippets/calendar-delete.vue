<script setup lang="ts">
import { Calendar, type CalendarEventData, type CalendarEventDeletion } from '@shapeon/vue/calendar'
import { ref } from 'vue'

const events = ref<CalendarEventData[]>([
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
])

// The events are yours: take out the one deleted, or, for some times of one that repeats, set
// what the calendar worked out on it.
function remove({ event, recurrence }: CalendarEventDeletion) {
  events.value = recurrence?.update
    ? events.value.map((one) =>
        one.value === event.value ? { ...one, ...recurrence.update } : one,
      )
    : events.value.filter((one) => one.value !== event.value)
}
</script>

<template>
  <Calendar
    :events="events"
    default-date="2027-01-05"
    default-view="week"
    :working-hours="{ start: '09:00', end: '18:00' }"
    @event-delete="remove"
  />
</template>
