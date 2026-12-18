<script setup lang="ts">
import { type DateRange, DateRangePicker } from '@shapeon/vue/date-picker'
import { ref } from 'vue'

const stay = ref<DateRange | null>(null)
</script>

<template>
  <div>
    <DateRangePicker v-model="stay" label="Stay" start-name="from" end-name="to" :start-of-week="1" />
    <output>value: {{ JSON.stringify(stay) }}</output>
  </div>
</template>
