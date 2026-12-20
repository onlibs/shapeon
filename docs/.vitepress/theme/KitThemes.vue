<script setup lang="ts">
// Turns the whole site to one of the kit's colour themes: every example on every page follows.
import { onMounted, ref } from 'vue'
import { KIT_THEMES, setKitTheme, storedKitTheme } from './kit'

const theme = ref('')
onMounted(() => {
  theme.value = storedKitTheme()
})
const choose = (next: string) => {
  theme.value = next
  setKitTheme(next)
}
</script>

<template>
  <div class="kit-themes" role="group" aria-label="Colour theme of the examples">
    <button
      v-for="item in KIT_THEMES"
      :key="item.value"
      type="button"
      data-shapeon="button"
      data-size="sm"
      :data-variant="theme === item.value ? 'primary' : undefined"
      :aria-pressed="theme === item.value"
      :data-shapeon-theme="item.value || 'mono'"
      @click="choose(item.value)"
    >
      {{ item.label }}
    </button>
  </div>
</template>

<style scoped>
.kit-themes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}
</style>
