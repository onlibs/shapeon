<script setup lang="ts">
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from '@shapeon/vue/select'
import { ref } from 'vue'
import { cities } from './data'

const city = ref<number | null>(null)
</script>

<template>
  <SelectRoot v-model="city" :items="cities" name="city">
    <SelectLabel>City</SelectLabel>
    <SelectTrigger>
      <SelectValue placeholder="Choose a city" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem v-for="item in cities" :key="item.value" :item="item">
        {{ item.label }} <small>({{ item.region }})</small>
        <SelectItemIndicator> ✓</SelectItemIndicator>
      </SelectItem>
    </SelectContent>
  </SelectRoot>
</template>
