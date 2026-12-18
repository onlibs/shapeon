<script setup lang="ts">
import { DatePicker } from '@shapeon/vue/date-picker'
import { FileUpload } from '@shapeon/vue/file-upload'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
</script>

<template>
  <ShapeonProvider :texts="uz">
    <div class="stack">
      <DatePicker label="Yetkazish sanasi" name="sana" default-value="2026-12-18" />
      <FileUpload label="Hujjat" name="hujjat" :max-file-size="5_000_000" />
    </div>
  </ShapeonProvider>
</template>
