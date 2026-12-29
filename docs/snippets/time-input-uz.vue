<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
import { TimeInput } from '@shapeon/vue/time-input'
</script>

<template>
  <ShapeonProvider :texts="uz">
    <Field label="Yetkazish vaqti">
      <TimeInput name="time" default-value="14:30" :step="30" list />
    </Field>
  </ShapeonProvider>
</template>
