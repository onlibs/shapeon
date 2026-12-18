<script setup lang="ts">
import { Combobox } from '@shapeon/vue/combobox'
import { ref } from 'vue'
import { cities } from './data'

const city = ref<number | null>(null)
</script>

<template>
  <div>
    <Combobox v-model="city" label="City" name="city" placeholder="Type a city" :items="cities" />
    <output>value: {{ String(city) }}</output>
  </div>
</template>
