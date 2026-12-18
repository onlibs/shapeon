<script setup lang="ts">
import { DatePicker } from '@shapeon/vue/date-picker'
import { FileUpload } from '@shapeon/vue/file-upload'
import { ru, ShapeonProvider, uz } from '@shapeon/vue/texts'
</script>

<template>
  <section aria-label="Languages">
    <h2>Texts</h2>
    <ShapeonProvider :texts="uz">
      <DatePicker label="Sana" name="sana" />
      <FileUpload label="Hujjat" name="hujjat" :max-file-size="1000" />
    </ShapeonProvider>
    <ShapeonProvider :texts="ru">
      <DatePicker label="Дата" name="data" />
    </ShapeonProvider>
  </section>
</template>
