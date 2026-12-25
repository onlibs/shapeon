<script setup lang="ts">
import { ToggleGroup } from '@shapeon/vue/toggle-group'
import { ref } from 'vue'

const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]
const align = ref<string | null>('left')
</script>

<template>
  <ToggleGroup v-model="align" aria-label="Alignment" :items="alignments" />
</template>
