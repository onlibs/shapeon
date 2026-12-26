<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import {
  CarouselItem,
  CarouselItemGroup,
  CarouselProgressText,
  CarouselRoot,
} from '@shapeon/vue/carousel'
import { ref } from 'vue'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]
const page = ref(0)
</script>

<template>
  <CarouselRoot v-model="page" aria-label="Offers" :count="slides.length">
    <CarouselItemGroup>
      <CarouselItem v-for="(slide, index) in slides" :key="index" :index="index">
        <div class="slide" :style="{ background: slide.color }">{{ slide.title }}</div>
      </CarouselItem>
    </CarouselItemGroup>
    <p>
      <CarouselProgressText /> ·
      <Button data-size="sm" @click="page = 0">First</Button>
      <Button data-size="sm" @click="page = slides.length - 1">Last</Button>
    </p>
  </CarouselRoot>
</template>
