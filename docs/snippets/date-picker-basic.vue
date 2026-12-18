<script setup lang="ts">
import { DatePicker } from '@shapeon/vue/date-picker'
import { ref } from 'vue'

const day = ref<string | null>('2026-12-18')
</script>

<template>
  <div>
    <DatePicker v-model="day" label="Delivery" name="delivery" min="2026-01-01" max="2027-12-31" />
    <output>value: {{ JSON.stringify(day) }}</output>
  </div>
</template>
