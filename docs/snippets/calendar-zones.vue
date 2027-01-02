<script setup lang="ts">
import { Calendar, type CalendarEventData } from '@shapeon/vue/calendar'

// A call kept in New York's time: the calendar shows it in its own zone, and New York's time too.
const events: CalendarEventData[] = [
  {
    value: 'call',
    label: 'Call with New York',
    start: '2027-01-05T09:00',
    end: '2027-01-05T10:00',
    timeZone: 'America/New_York',
  },
]
</script>

<template>
  <Calendar
    :events="events"
    default-date="2027-01-05"
    default-view="week"
    :secondary-time-zones="['America/New_York', 'Europe/London']"
  />
</template>
