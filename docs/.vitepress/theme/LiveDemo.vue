<script setup lang="ts">
// A live example: docs/snippets/<name>.vue, the same file that the page's Vue tab shows. The
// React tab shows <name>.tsx; both render the same DOM (the parity test checks that), so the
// example looks and works the same in either.
import { defineAsyncComponent, useTemplateRef } from 'vue'
import { useOwnHeadings } from './ownHeadings'

const { name } = defineProps<{ name: string }>()
const examples = import.meta.glob<{ default: object }>('../../snippets/*.vue')
const load = examples[`../../snippets/${name}.vue`]
if (!load) throw new Error(`[docs] No example docs/snippets/${name}.vue`)
const Example = defineAsyncComponent(load)
useOwnHeadings(useTemplateRef<HTMLElement>('root'))
</script>

<template>
  <div ref="root" class="demo vp-raw" role="group" aria-label="Example">
    <Example />
  </div>
</template>

<style scoped>
.demo {
  margin: 16px 0;
  padding: 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
}
</style>
