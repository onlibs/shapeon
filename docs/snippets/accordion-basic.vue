<script setup lang="ts">
import { Accordion } from '@shapeon/vue/accordion'

const questions = [
  { value: 'delivery', label: 'How long is the delivery?', content: 'Two days in Tashkent.' },
  { value: 'payment', label: 'How can I pay?', content: 'By card or in cash.' },
  { value: 'return', label: 'Can I return an order?', content: 'Within fourteen days.' },
]
</script>

<template>
  <Accordion :items="questions" />
</template>
