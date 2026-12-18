<script setup lang="ts">
// Content for one framework. Both are in the HTML (for search engines and llms.txt); CSS on
// `html[data-framework]` shows the chosen one, so nothing changes during hydration.
defineProps<{ only: 'react' | 'vue' }>()
</script>

<template>
  <div class="fw" :data-fw="only"><slot /></div>
</template>
