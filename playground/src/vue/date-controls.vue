<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerControl,
  DatePickerInput,
  DatePickerLabel,
  DatePickerNextTrigger,
  DatePickerPrevTrigger,
  DatePickerRoot,
  DatePickerTable,
  DatePickerTrigger,
  DatePickerViewControl,
  DatePickerViewTrigger,
  type DateRange,
  DateRangePicker,
} from '@shapeon/vue/date-picker'
import { Field } from '@shapeon/vue/field'
import { ref } from 'vue'

const sent = ref('')
const delivery = ref<string | null>(null)
const stay = ref<DateRange | null>(null)
const weekday = ref<string | null>('2026-12-15')

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
// No Saturday or Sunday can be chosen, from the calendar or typed.
const weekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay())
// The app takes no Saturday or Sunday.
function noWeekend(value: string | null) {
  const day = value ? new Date(`${value}T00:00:00Z`).getUTCDay() : 1
  if (day !== 0 && day !== 6) weekday.value = value
}
</script>

<template>
  <section aria-label="Dates">
    <h2>DatePicker</h2>
    <form @submit.prevent="submit">
      <Field label="Delivery" description="Within 2026.">
        <DatePicker v-model="delivery" name="delivery" required min="2026-01-01" max="2026-12-31" />
      </Field>
      <DateRangePicker v-model="stay" label="Stay" start-name="from" end-name="to" />
      <DatePicker label="Born" name="born" default-value="1990-05-17" />
      <DatePicker label="Weekday" name="weekday" :model-value="weekday" @update:model-value="noWeekend" />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <!-- The buttons of the calendar, your own: icons in the simple form, or any order in parts. -->
    <DatePicker label="Icons" name="icons" default-value="2026-12-18">
      <template #prev-trigger><span data-testid="prev-icon">←</span></template>
      <template #next-trigger><span data-testid="next-icon">→</span></template>
    </DatePicker>
    <DatePickerRoot name="parts" default-value="2026-12-18">
      <DatePickerLabel>Parts</DatePickerLabel>
      <DatePickerControl>
        <DatePickerInput />
        <DatePickerTrigger />
      </DatePickerControl>
      <DatePickerContent>
        <DatePickerCalendar>
          <DatePickerTable />
          <DatePickerViewControl>
            <DatePickerViewTrigger />
            <DatePickerPrevTrigger>◂</DatePickerPrevTrigger>
            <DatePickerNextTrigger>▸</DatePickerNextTrigger>
          </DatePickerViewControl>
        </DatePickerCalendar>
      </DatePickerContent>
    </DatePickerRoot>
    <!-- A week at most, and no weekends: days that cannot be chosen, also when typed. -->
    <DateRangePicker label="Week" :max-days="7" />
    <DatePicker label="Workday" :is-date-unavailable="weekend" />
    <!-- A button that empties the value; none where the value cannot change. -->
    <DatePicker
      label="Deadline"
      name="deadline"
      min="2026-01-01"
      max="2026-12-31"
      default-value="2026-12-18"
      clearable
    />
    <DateRangePicker
      label="Trip"
      start-name="trip-from"
      end-name="trip-to"
      :default-value="{ start: '2026-12-01', end: '2026-12-05' }"
      clearable
    />
    <DatePicker label="Fixed deadline" default-value="2026-12-18" readonly clearable />
    <DatePicker label="Closed deadline" default-value="2026-12-18" disabled clearable />
    <output data-testid="dates">{{ sent }}</output>
    <output data-testid="dates-state">{{ JSON.stringify({ delivery, stay, weekday }) }}</output>
  </section>
</template>
