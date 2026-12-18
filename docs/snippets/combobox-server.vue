<script setup lang="ts">
import { Combobox } from '@shapeon/vue/combobox'
import { ref } from 'vue'
import { type City, cities, findCities } from './data'

const found = ref<City[]>(cities)
const loading = ref(false)
let last = 0

async function search(text: string) {
  const call = ++last
  loading.value = true
  const result = await findCities(text)
  // An older answer that comes late is dropped.
  if (call !== last) return
  found.value = result
  loading.value = false
}
</script>

<template>
  <Combobox label="City" name="city" :items="found" :filter="false" :loading="loading" @search-change="search">
    <template #item="{ item }">{{ item.label }} ({{ item.region }})</template>
  </Combobox>
</template>
