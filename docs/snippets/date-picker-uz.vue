<script setup lang="ts">
import { DatePicker } from '@shapeon/vue/date-picker'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
</script>

<template>
  <ShapeonProvider :texts="uz">
    <DatePicker label="Yetkazish sanasi" name="delivery" default-value="2026-12-18" />
  </ShapeonProvider>
</template>
