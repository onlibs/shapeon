<script setup lang="ts">
import { MultiSelect } from '@shapeon/vue/multi-select'
import { ref } from 'vue'
import { days } from './data'

const picked = ref<number[]>([1, 3])
</script>

<template>
  <div>
    <MultiSelect v-model="picked" label="Work days" name="days" placeholder="Choose days" :items="days" />
    <output>value: {{ JSON.stringify(picked) }}</output>
  </div>
</template>
