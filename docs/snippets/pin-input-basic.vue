<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { PinInput } from '@shapeon/vue/pin-input'
import { ref } from 'vue'

const code = ref('')
const complete = ref(false)

function typed(value: string, details: { complete: boolean }) {
  code.value = value
  complete.value = details.complete
}
</script>

<template>
  <div>
    <Field label="Code" description="The 6 digits from the SMS.">
      <PinInput :model-value="code" name="code" :count="6" otp @update:model-value="typed" />
    </Field>
    <output>value: {{ JSON.stringify(code) }}, complete: {{ String(complete) }}</output>
  </div>
</template>
