<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputLabel,
  NumberInputRoot,
} from '@shapeon/vue/number-input'
import { ref } from 'vue'

const usd = { style: 'currency', currency: 'USD' } as const
const sent = ref('')
const guests = ref<number | null>()
const capped = ref<number | null>(3)

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function cap(value: number | null) {
  if (value === null || value <= 5) capped.value = value
}
</script>

<template>
  <section aria-label="Numbers">
    <h2>NumberInput</h2>
    <form @submit.prevent="submit">
      <Field label="Guests" description="From 1 to 10.">
        <NumberInput
          name="guests"
          :min="1"
          :max="10"
          :default-value="2"
          @update:model-value="(value) => (guests = value)"
        />
      </Field>
      <NumberInput
        label="Price"
        name="price"
        :format-options="usd"
        :step="0.5"
        :default-value="1234.5"
      />
      <Field label="Quantity" required>
        <NumberInput name="qty" placeholder="How many" />
      </Field>
      <!-- The app takes nothing above 5. -->
      <NumberInput label="Capped" name="capped" :model-value="capped" @update:model-value="cap" />
      <!-- Buttons with words are named by the same words. -->
      <NumberInputRoot
        name="parts"
        :min="0"
        :step="0.1"
        :default-value="0.2"
        increment-label="Up"
        decrement-label="Down"
        class="row"
      >
        <NumberInputLabel>Parts</NumberInputLabel>
        <NumberInputControl>
          <NumberInputInput />
          <NumberInputIncrement>Up</NumberInputIncrement>
          <NumberInputDecrement>Down</NumberInputDecrement>
        </NumberInputControl>
      </NumberInputRoot>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="numbers">{{ sent }}</output>
    <output data-testid="numbers-state">{{
      JSON.stringify({ guests: guests ?? null, capped })
    }}</output>
  </section>
</template>
