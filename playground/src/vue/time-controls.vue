<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import {
  type IsoTime,
  TimeInput,
  TimeInputContent,
  TimeInputControl,
  TimeInputInput,
  TimeInputItem,
  TimeInputRoot,
  TimeInputTrigger,
} from '@shapeon/vue/time-input'
import { ref } from 'vue'

// The shifts of a day: the list has these times only.
const shifts = ['06:00', '14:00', '22:00']

const sent = ref('')
const start = ref<IsoTime | null>(null)
const meeting = ref<IsoTime | null>('11:00')

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
// The clock of the language. The app always keeps a time, never one at lunch (13:xx).
function noLunch(time: IsoTime | null) {
  if (time && !time.startsWith('13:')) meeting.value = time
}
</script>

<template>
  <section aria-label="Times">
    <h2>TimeInput</h2>
    <form @submit.prevent="submit">
      <Field label="Start" description="Between 09:00 and 18:00.">
        <TimeInput
          v-model="start"
          name="start"
          :hour-cycle="24"
          required
          min="09:00"
          max="18:00"
          :step="15"
          list
        />
      </Field>
      <Field label="Alarm">
        <TimeInput name="alarm" :hour-cycle="12" default-value="07:30" clearable />
      </Field>
      <Field label="Lap">
        <TimeInput name="lap" :hour-cycle="24" seconds default-value="00:01:30" />
      </Field>
      <Field label="Meeting">
        <TimeInput name="meeting" list :model-value="meeting" @update:model-value="noLunch" />
      </Field>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <!-- Parts: the app's own times, each drawn its own way. -->
    <Field label="Shift">
      <TimeInputRoot name="shift" :hour-cycle="24" default-value="14:00" list :times="shifts">
        <TimeInputControl>
          <TimeInputInput />
          <TimeInputTrigger>▾</TimeInputTrigger>
        </TimeInputControl>
        <TimeInputContent>
          <TimeInputItem v-for="time in shifts" :key="time" :time="time">
            Shift at {{ time }}
          </TimeInputItem>
        </TimeInputContent>
      </TimeInputRoot>
    </Field>
    <Field label="Fixed time">
      <TimeInput :hour-cycle="24" default-value="10:00" readonly list clearable />
    </Field>
    <Field label="Closed time">
      <TimeInput :hour-cycle="24" default-value="10:00" disabled list clearable />
    </Field>
    <output data-testid="times">{{ sent }}</output>
    <output data-testid="times-state">{{ JSON.stringify({ start, meeting }) }}</output>
  </section>
</template>
