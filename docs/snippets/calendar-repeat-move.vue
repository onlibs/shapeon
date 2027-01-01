<script setup lang="ts">
import { Calendar, type CalendarEventChange, type CalendarEventData } from '@shapeon/vue/calendar'
import { ref } from 'vue'

const events = ref<CalendarEventData[]>([
  {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
  },
])

function change({ event, start, end, recurrence }: CalendarEventChange) {
  events.value = [
    ...events.value.map((one) =>
      one.value !== event.value
        ? one
        : // The calendar worked out the change of the times the question was answered for.
          recurrence
          ? { ...one, ...recurrence.update }
          : { ...one, start, end },
    ),
    // "This event" and "This and following events" make a new event: give it a value.
    ...(recurrence?.add
      ? [{ ...event, ...recurrence.add, value: `${event.value}-${events.value.length}` }]
      : []),
  ]
}
</script>

<template>
  <Calendar :events="events" default-date="2027-01-05" default-view="week" @event-change="change" />
</template>
