<script setup lang="ts">
// What the Carousel configurator draws: five slides with the options chosen. A new carousel for
// each choice, as an app that changes them would mount one.
import { Carousel } from '@shapeon/vue/carousel'
import { computed, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const key = computed(() => JSON.stringify(attrs))
const slides = [
  { title: 'One', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Two', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: 'Three', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Four', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Five', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]
</script>

<template>
  <Carousel :key="key" aria-label="Offers" :items="slides" v-bind="attrs">
    <template #item="{ item }">
      <div class="slide" :style="{ background: item.color }">{{ item.title }}</div>
    </template>
  </Carousel>
</template>

<style scoped>
.slide {
  display: grid;
  place-items: center;
  block-size: 9rem;
  border-radius: 0.75rem;
  color: #fff;
  font-size: 1.125rem;
  font-weight: 600;
}
[data-orientation="vertical"] .slide {
  block-size: 100%;
}
</style>
