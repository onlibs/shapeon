<script setup lang="ts">
import { Input } from '@shapeon/vue/input'
import { ref } from 'vue'

const text = ref('')
</script>

<template>
  <div>
    <Input v-model="text" aria-label="Search" placeholder="Search" />
    <output>{{ text.length }} characters</output>
  </div>
</template>
