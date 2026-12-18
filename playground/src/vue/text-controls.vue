<script setup lang="ts">
import { DatePicker } from '@shapeon/vue/date-picker'
import { FileUpload } from '@shapeon/vue/file-upload'
import { NumberInput } from '@shapeon/vue/number-input'
import { ru, ShapeonProvider, uz } from '@shapeon/vue/texts'
</script>

<template>
  <section aria-label="Languages">
    <h2>Texts</h2>
    <ShapeonProvider :texts="uz">
      <DatePicker label="Sana" name="sana" />
      <FileUpload label="Hujjat" name="hujjat" :max-file-size="1000" />
      <NumberInput label="Summa" name="summa" :format-options="{ style: 'currency', currency: 'UZS' }" />
    </ShapeonProvider>
    <ShapeonProvider :texts="ru">
      <DatePicker label="Дата" name="data" />
    </ShapeonProvider>
  </section>
</template>
