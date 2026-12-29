<script setup lang="ts">
// A component of a configurator, a new one for each choice of its props: some, such as the value
// at first, are read once. The variables (the style) change the look of the same one.
import { type Component, computed, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ of: Component }>()
const attrs = useAttrs()
const key = computed(() => JSON.stringify({ ...attrs, style: undefined }))
</script>

<template>
  <component :is="of" :key="key" v-bind="attrs" />
</template>
