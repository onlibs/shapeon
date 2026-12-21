<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { MultiSelect } from '@shapeon/vue/multi-select'
import { ref } from 'vue'
import { cities, days, manyItems } from '../data'

const sent = ref('')
const towns = ref<number[]>([])
const kept = ref<number[]>([1])

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function keepToshkent(value: number[]) {
  if (value.includes(1)) kept.value = value
}
</script>

<template>
  <section aria-label="Picks">
    <h2>MultiSelect</h2>
    <form @submit.prevent="submit">
      <Field label="Visited" description="Pick any.">
        <MultiSelect v-model="towns" name="towns" :items="cities" required placeholder="Choose" />
      </Field>
      <MultiSelect label="Work days" name="days" :items="days" :default-value="[4, 1]" />
      <MultiSelect label="Many picks" :items="manyItems" virtual />
      <!-- The app keeps Toshkent in. -->
      <MultiSelect
        label="Kept"
        name="kept"
        :items="cities"
        :model-value="kept"
        @update:model-value="keepToshkent"
      />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="picks">{{ sent }}</output>
    <output data-testid="picks-state">{{ JSON.stringify({ towns, kept }) }}</output>
  </section>
</template>
