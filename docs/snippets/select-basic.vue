<script setup lang="ts">
import { Select } from '@shapeon/vue/select'
import { ref } from 'vue'
import { cities } from './data'

const city = ref<number | null>(2)
</script>

<template>
  <div>
    <Select v-model="city" label="City" name="city" placeholder="Choose a city" :items="cities" />
    <output>value: {{ String(city) }}</output>
  </div>
</template>
