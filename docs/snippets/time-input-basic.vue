<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { TimeInput } from '@shapeon/vue/time-input'
import { ref } from 'vue'

const time = ref<string | null>('09:00')
</script>

<template>
  <div>
    <Field label="Opens at">
      <TimeInput v-model="time" name="opens" :step="15" min="06:00" max="22:00" list clearable />
    </Field>
    <output>value: {{ JSON.stringify(time) }}</output>
  </div>
</template>
