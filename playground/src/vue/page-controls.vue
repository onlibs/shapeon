<script setup lang="ts">
import { MultiSelect } from '@shapeon/vue/multi-select'
import { Select } from '@shapeon/vue/select'
import { reactive } from 'vue'

const spots = Array.from({ length: 60 }, (_, index) => ({
  value: index + 1,
  label: `Spot ${index + 1}`,
}))

/** Spots from a "server", twenty at a time, after a moment. */
function pages() {
  const list = reactive({
    shown: spots.slice(0, 20),
    loading: false,
    asked: 0,
    more({ signal }: { signal: AbortSignal }) {
      list.loading = true
      list.asked++
      const timer = setTimeout(() => {
        list.shown = spots.slice(0, list.shown.length + 20)
        list.loading = false
      }, 200)
      signal.addEventListener('abort', () => {
        clearTimeout(timer)
        list.loading = false
      })
    },
  })
  return list
}
const one = pages()
const many = pages()
</script>

<template>
  <section aria-label="Pages">
    <h2>Long lists</h2>
    <Select
      label="One spot"
      name="spot"
      :items="one.shown"
      :loading="one.loading"
      :has-more="one.shown.length < spots.length"
      @load-more="one.more"
    >
      <template #loading><span data-testid="spot-spinner">Loading more…</span></template>
    </Select>
    <MultiSelect
      label="Many spots"
      name="spots"
      :items="many.shown"
      :loading="many.loading"
      :has-more="many.shown.length < spots.length"
      @load-more="many.more"
    />
    <output data-testid="pages-state">
      {{ JSON.stringify({ one: [one.shown.length, one.asked], many: [many.shown.length, many.asked] }) }}
    </output>
  </section>
</template>
