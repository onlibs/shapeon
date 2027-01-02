<script setup lang="ts">
import { Calendar, type CalendarEventData } from '@shapeon/vue/calendar'
import { ref } from 'vue'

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
const zone = ref('Asia/Tashkent')
</script>

<template>
  <Calendar
    v-model:time-zone="zone"
    :events="events"
    default-date="2027-01-05"
    default-view="week"
    time-zone-picker
  />
</template>
