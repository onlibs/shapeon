<script setup lang="ts">
// React or Vue for the whole site, in the navigation bar.
import { nextTick, onMounted } from 'vue'
import { type Framework, framework, readFramework, setFramework } from './framework'

const options: { value: Framework; label: string }[] = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
]

// The first page: its code groups are on the page once the layout is.
onMounted(() => nextTick(readFramework))
</script>

<template>
  <div class="framework-switch" role="group" aria-label="Framework">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="framework === option.value"
      @click="setFramework(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.framework-switch {
  display: flex;
  margin-inline-start: 16px;
  padding: 2px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
button {
  padding: 2px 10px;
  border-radius: 6px;
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 500;
}
button:hover {
  color: var(--vp-c-text-1);
}
button[aria-pressed="true"] {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
</style>
