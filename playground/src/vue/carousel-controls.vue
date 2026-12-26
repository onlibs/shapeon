<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Carousel } from '@shapeon/vue/carousel'
import { ref } from 'vue'

const slides = ['Slide 1', 'Slide 2', 'Slide 3', 'Slide 4', 'Slide 5']
const page = ref(0)
const late = ref<string[]>([])
</script>

<template>
  <section aria-label="Carousels">
    <h2>Carousel</h2>
    <Carousel aria-label="Infinite" :items="slides" :slides-per-page="2" :spacing="12" loop="infinite">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Rewind" :items="slides" :slides-per-page="2" :spacing="12" loop="rewind">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Bounded" :items="slides" :slides-per-page="2">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Autoplay" :items="slides" :autoplay="{ delay: 60000 }">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Right to left" :items="slides" :slides-per-page="2" loop="infinite" dir="rtl">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Column" :items="slides" orientation="vertical" loop="infinite">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel
      aria-label="Broken"
      :items="slides"
      :slides-per-page="-3"
      :slides-per-move="Number.NaN"
      spacing="red; color: blue"
      padding="url(x)"
    >
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel v-model="page" aria-label="Controlled" :items="slides">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <Carousel aria-label="Late" :items="late" :slides-per-page="2">
      <template #item="{ item }"><div class="slide">{{ item }}</div></template>
    </Carousel>
    <div class="row">
      <Button @click="page = 4">Last slide</Button>
      <Button @click="late = slides">Load slides</Button>
    </div>
    <output data-testid="carousels-state">{{ JSON.stringify({ page }) }}</output>
  </section>
</template>
