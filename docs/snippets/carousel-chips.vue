<script setup lang="ts">
import { Carousel } from '@shapeon/vue/carousel'

const categories = [
  'Phones',
  'Laptops',
  'Tablets',
  'Watches',
  'Headphones',
  'Cameras',
  'Speakers',
  'Consoles',
  'Monitors',
  'Keyboards',
  'Printers',
  'Chargers',
]
</script>

<template>
  <Carousel aria-label="Categories" :items="categories" :spacing="8" auto-size :indicators="false" data-fade>
    <template #item="{ item }">
      <button type="button" class="chip">{{ item }}</button>
    </template>
  </Carousel>
</template>
