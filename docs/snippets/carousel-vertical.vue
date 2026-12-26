<script setup lang="ts">
import { Carousel } from '@shapeon/vue/carousel'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]
</script>

<template>
  <Carousel aria-label="News" :items="slides" orientation="vertical" :slides-per-page="2" :spacing="12">
    <template #item="{ item }">
      <div class="slide tall" :style="{ background: item.color }">{{ item.title }}</div>
    </template>
  </Carousel>
</template>
