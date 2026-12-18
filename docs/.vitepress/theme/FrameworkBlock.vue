<script setup lang="ts">
// Content for one framework. All of them are in the HTML (for search engines and llms.txt);
// CSS on `html[data-framework]` shows the chosen one, so nothing changes during hydration.
import { FRAMEWORKS } from './framework'

const { only } = defineProps<{ only: string }>()
// A key that is not in docs/frameworks.json would hide the block for everyone: the build stops.
if (!FRAMEWORKS.some((item) => item.key === only)) {
  throw new Error(`[docs] <Fw only="${only}">: no such framework in docs/frameworks.json`)
}
</script>

<template>
  <div class="fw" :data-fw="only"><slot /></div>
</template>
