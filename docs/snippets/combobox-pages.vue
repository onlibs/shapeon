<script setup lang="ts">
import { Combobox } from '@shapeon/vue/combobox'
import { ref, shallowRef } from 'vue'
import { type Place, places, placesAfter } from './data'

const shown = shallowRef<Place[]>(places.slice(0, 20))
const text = ref('')
const loading = ref(false)
const hasMore = ref(true)

// One page of the places with the text, after those already shown.
async function load(after: Place[], typed: string, signal: AbortSignal) {
  loading.value = true
  try {
    const page = await placesAfter(after.length, typed, signal)
    shown.value = [...after, ...page.items]
    hasMore.value = page.hasMore
  } catch {
    // Ended by a newer search: its answer is not needed.
  } finally {
    if (!signal.aborted) loading.value = false
  }
}
function search(typed: string, { signal }: { signal: AbortSignal }) {
  text.value = typed
  load([], typed, signal)
}
</script>

<template>
  <Combobox
    label="Place"
    name="place"
    :items="shown"
    :filter="false"
    :loading="loading"
    :has-more="hasMore"
    @search-change="search"
    @load-more="({ signal }) => load(shown, text, signal)"
  >
    <template #loading><span class="spinner" aria-hidden="true" /> Loading more…</template>
  </Combobox>
</template>
