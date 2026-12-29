<script setup lang="ts">
// What the Toast configurator draws: a button that shows a toast of the kind chosen, in a toaster
// of its own with the options chosen. Its own, so the other examples of the page keep theirs.
import { Button } from '@shapeon/vue/button'
import { createToaster, Toaster } from '@shapeon/vue/toast'
import { computed } from 'vue'

const { type = 'plain', options = {} } = defineProps<{
  type?: string
  options?: Record<string, unknown>
}>()
const own = createToaster()
const key = computed(() => JSON.stringify(options))
let count = 0
function show() {
  count += 1
  const title = `Saved, ${count}`
  if (type === 'plain') own.show(title)
  else own.show({ title, type: type as 'info' })
}
</script>

<template>
  <div>
    <Button @click="show">Show a toast</Button>
    <Toaster :key="key" :toaster="own" label="Configurator toasts" :hotkey="false" v-bind="options" />
  </div>
</template>
