<script setup lang="ts">
import { Tabs } from '@shapeon/vue/tabs'

const sections = [
  { value: 'details', label: 'Details', content: 'Size, colour and weight.' },
  { value: 'reviews', label: 'Reviews', content: 'What buyers say.' },
  { value: 'delivery', label: 'Delivery', content: 'Two days in Tashkent.' },
]
</script>

<template>
  <Tabs aria-label="Product" :items="sections">
    <template #content="{ item }">{{ item.content }}</template>
  </Tabs>
</template>
