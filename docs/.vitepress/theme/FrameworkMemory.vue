<script setup lang="ts">
// The framework that the reader chose on a code tab before, for the first page: its code groups
// are on the page once the layout is. Draws nothing: the code tabs are where the choice is made.
import { nextTick, onMounted } from 'vue'
import { readFramework } from './framework'

onMounted(() => nextTick(readFramework))
</script>

<template>
  <span hidden />
</template>
