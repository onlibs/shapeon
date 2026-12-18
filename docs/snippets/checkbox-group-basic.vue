<script setup lang="ts">
import { CheckboxGroup } from '@shapeon/vue/checkbox-group'
import { ref } from 'vue'
import { days } from './data'

const picked = ref<number[]>([1, 3])
</script>

<template>
  <div>
    <CheckboxGroup v-model="picked" label="Days" name="days" :items="days" />
    <output>value: {{ JSON.stringify(picked) }}</output>
  </div>
</template>
