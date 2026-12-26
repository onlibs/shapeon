<script setup lang="ts">
import {
  CarouselControl,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselItemGroup,
  CarouselNextTrigger,
  CarouselPrevTrigger,
  CarouselRoot,
} from '@shapeon/vue/carousel'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]
</script>

<template>
  <CarouselRoot aria-label="Photos of the product" :count="slides.length">
    <CarouselItemGroup>
      <CarouselItem v-for="(slide, index) in slides" :key="index" :index="index">
        <div class="slide" :style="{ background: slide.color }">{{ slide.title }}</div>
      </CarouselItem>
    </CarouselItemGroup>
    <CarouselControl>
      <CarouselPrevTrigger />
      <CarouselIndicatorGroup>
        <CarouselIndicator v-for="(slide, index) in slides" :key="index" :page="index">
          <span class="thumb" :style="{ background: slide.color }" />
        </CarouselIndicator>
      </CarouselIndicatorGroup>
      <CarouselNextTrigger />
    </CarouselControl>
  </CarouselRoot>
</template>
