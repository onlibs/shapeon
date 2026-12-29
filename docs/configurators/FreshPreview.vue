<script setup lang="ts">
// A component of a configurator, a new one for each choice of its props: some, such as the value
// at first, are read once. The variables (the style) change the look of the same one. What it
// holds, such as the words of a trigger, is passed on.
import { type Component, computed, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ of: Component }>()
const attrs = useAttrs()
/** A component given as a prop, such as `as`, is no choice: it is left out of the key. */
const choice = (name: string, value: unknown) => {
  if (name === '' || value === null || typeof value !== 'object') return value
  const { setup, render } = value as { setup?: unknown; render?: unknown }
  return typeof setup === 'function' || typeof render === 'function' ? undefined : value
}
const key = computed(() => JSON.stringify({ ...attrs, style: undefined }, choice))
</script>

<template>
  <component :is="of" :key="key" v-bind="attrs"><slot /></component>
</template>
