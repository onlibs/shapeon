<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import { Steps } from '@shapeon/vue/steps'

const items = [
  { label: 'Address', description: 'Where to send it' },
  { label: 'Delivery', content: 'A courier brings it tomorrow.' },
  { label: 'Payment', content: 'Pay on delivery, in cash or by card.' },
]
</script>

<template>
  <Steps aria-label="Checkout" completed="Thank you: the order is placed." :items="items">
    <template #content="{ item, index }">
      <Field v-if="index === 0" label="Street">
        <Input name="street" />
      </Field>
      <template v-else>{{ item.content }}</template>
    </template>
  </Steps>
</template>
