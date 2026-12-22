<script setup lang="ts">
import { Field } from '@shapeon/vue/field'
import { Slider } from '@shapeon/vue/slider'
import { ref } from 'vue'

const price = ref([100, 400])
</script>

<template>
  <Field label="Price">
    <Slider
      v-model="price"
      :max="500"
      :step="10"
      :format-options="{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }"
      show-value
    />
  </Field>
</template>
