<script setup lang="ts">
import { Calendar, type CalendarEventData } from '@shapeon/vue/calendar'

// A bakery in Berlin works at night: on March 28 its clocks skip from 02:00 to 03:00,
// and the baking starts right after.
const events: CalendarEventData[] = [
  { value: 'bake', label: 'Baking', start: '2027-03-28T03:00', end: '2027-03-28T05:00' },
]
</script>

<template>
  <Calendar
    :events="events"
    default-date="2027-03-28"
    default-view="week"
    time-zone="Europe/Berlin"
    :working-hours="{ start: '00:00', end: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }"
  />
</template>
