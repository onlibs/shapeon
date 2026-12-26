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
  <!-- In a page, leave the gutter out: the row goes on to the screen's edges. Here it stops at the
       edges of this box. -->
  <Carousel
    aria-label="Offers of the week"
    :items="slides"
    :slides-per-page="2"
    :spacing="16"
    loop="infinite"
    data-bleed
    data-fade
    style="--shapeon-carousel-gutter: 24px"
  >
    <template #item="{ item }">
      <div class="slide" :style="{ background: item.color }">{{ item.title }}</div>
    </template>
  </Carousel>
</template>
