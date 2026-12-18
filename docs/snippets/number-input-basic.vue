<script setup lang="ts">
import { NumberInput } from '@shapeon/vue/number-input'
import { ref } from 'vue'

const usd = { style: 'currency', currency: 'USD' } as const
const guests = ref<number | null>(2)
const price = ref<number | null>(1234.5)
</script>

<template>
  <div class="stack">
    <NumberInput v-model="guests" label="Guests" name="guests" :min="1" :max="10" />
    <NumberInput v-model="price" label="Price" name="price" :format-options="usd" :step="0.5" />
    <output>guests: {{ String(guests) }}, price: {{ String(price) }}</output>
  </div>
</template>
