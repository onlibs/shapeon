<script setup lang="ts">
// A feature's words, with its bits of code as <code>.
import type { Bit } from './features'

defineProps<{ text: Bit[] }>()
</script>

<template>
  <p class="feature-text">
    <template v-for="(bit, at) in text" :key="at">
      <code v-if="typeof bit !== 'string'">{{ bit.code }}</code>
      <template v-else>{{ bit }}</template>
    </template>
  </p>
</template>

<style scoped>
.feature-text {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
}
.feature-text code {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--vp-code-bg);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
}
</style>
