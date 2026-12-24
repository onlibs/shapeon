<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { Input } from '@shapeon/vue/input'
import {
  Steps,
  StepsIndicator,
  StepsItem,
  StepsLabel,
  StepsList,
  StepsRoot,
  StepsTrigger,
} from '@shapeon/vue/steps'
import { ref } from 'vue'

const stages = ['Plan', 'Team', 'Launch']
const step = ref(0)
const items = [
  { label: 'Address', description: 'Where to send it' },
  { label: 'Shipping', content: 'Courier, tomorrow.' },
  { label: 'Billing', content: 'Pay on delivery.' },
]
</script>

<template>
  <section aria-label="Steps">
    <h2>Steps</h2>
    <Steps v-model="step" aria-label="Checkout" completed="Order placed." :items="items">
      <template #content="{ item, index }">
        <Field v-if="index === 0" label="Street">
          <Input name="street" />
        </Field>
        <template v-else>{{ item.content }}</template>
      </template>
    </Steps>
    <output data-testid="checkout-step">{{ step }}</output>
    <StepsRoot :count="stages.length" :linear="false" orientation="vertical" :default-step="1">
      <StepsList aria-label="Stages">
        <StepsItem v-for="(label, index) in stages" :key="label" :index="index">
          <StepsTrigger>
            <StepsIndicator />
            <StepsLabel>{{ label }}</StepsLabel>
          </StepsTrigger>
        </StepsItem>
      </StepsList>
    </StepsRoot>
  </section>
</template>
