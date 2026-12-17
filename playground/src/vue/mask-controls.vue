<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Field } from '@shapeon/vue/field'
import { MaskInput } from '@shapeon/vue/mask-input'
import { ref } from 'vue'

const sent = ref('')
const code = ref('')
const complete = ref(false)

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function capitals(value: string, details: { complete: boolean }) {
  code.value = value.toUpperCase()
  complete.value = details.complete
}
</script>

<template>
  <section aria-label="Masks">
    <h2>MaskInput</h2>
    <form @submit.prevent="submit">
      <Field label="Phone" description="A number in Uzbekistan.">
        <MaskInput
          mask="+998 (##) ###-##-##"
          name="phone"
          placeholder="+998 (__) ___-__-__"
          required
        />
      </Field>
      <MaskInput
        aria-label="Card"
        mask="#### #### #### ####"
        name="card"
        default-value="4242424242424242"
      />
      <!-- The app writes the letters in capitals. -->
      <MaskInput
        aria-label="Code"
        mask="AA-####"
        name="code"
        :model-value="code"
        @update:model-value="capitals"
      />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="masks">{{ sent }}</output>
    <output data-testid="masks-state">{{ JSON.stringify({ code, complete }) }}</output>
  </section>
</template>
