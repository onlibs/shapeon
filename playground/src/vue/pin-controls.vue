<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { PinInput } from '@shapeon/vue/pin-input'
import { ref } from 'vue'

const sent = ref('')
const code = ref('')
const complete = ref(false)
const plain = ref('')

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function typed(value: string, details: { complete: boolean }) {
  code.value = value
  complete.value = details.complete
}
function noZeros(value: string) {
  if (!value.includes('0')) plain.value = value
}
</script>

<template>
  <section aria-label="Codes">
    <h2>PinInput</h2>
    <form @submit.prevent="submit">
      <Field label="Code" description="From the SMS.">
        <PinInput name="code" otp required @update:model-value="typed" />
      </Field>
      <PinInput label="Key" name="key" :count="3" type="alphanumeric" mask default-value="ab1" />
      <!-- The app takes no zero. -->
      <PinInput
        label="No zeros"
        name="plain"
        :count="3"
        :model-value="plain"
        @update:model-value="noZeros"
      />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="codes">{{ sent }}</output>
    <output data-testid="codes-state">{{ JSON.stringify({ code, complete, plain }) }}</output>
  </section>
</template>
