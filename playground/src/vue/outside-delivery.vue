<script setup lang="ts">
// The hook inside the Field, so that the field names the input.
import { DatePicker, useDatePicker } from '@shapeon/vue/date-picker'

const day = useDatePicker({ name: 'outside-day', defaultValue: '2026-12-18' })
</script>

<template>
  <DatePicker :api="day" />
  <button type="button" @click="day.setOpen(true)">Show the calendar</button>
</template>
