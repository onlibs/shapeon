<script setup lang="ts">
import { RadioGroup } from '@shapeon/vue/radio-group'
import { ref } from 'vue'
import { deliveries } from './data'

const price = ref(0)
</script>

<template>
  <div>
    <RadioGroup
      label="Delivery"
      name="delivery"
      :items="deliveries"
      default-value="pickup"
      @update:model-value="(_: unknown, { item }: { item: { price: number } | null }) => (price = item?.price ?? 0)"
    >
      <template #item="{ item }">{{ item.label }}, ${{ item.price }}</template>
    </RadioGroup>
    <output>delivery: ${{ price }}</output>
  </div>
</template>
