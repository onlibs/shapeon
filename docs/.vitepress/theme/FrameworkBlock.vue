<script setup lang="ts">
// Content for one framework. All of them are in the HTML (for search engines and llms.txt);
// CSS on `html[data-framework]` shows the chosen one, so nothing changes during hydration.
defineProps<{ only: string }>()
</script>

<template>
  <div class="fw" :data-fw="only"><slot /></div>
</template>
