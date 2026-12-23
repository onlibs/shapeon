<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Combobox } from '@shapeon/vue/combobox'
import { Field } from '@shapeon/vue/field'
import { ref, shallowRef } from 'vue'
import { type City, cities, manyItems, regions } from '../data'

const sent = ref('')
const town = ref<number | null>(null)
const search = ref('')
const picky = ref<number | null>(1)
const towns = ref<number[]>([1])

// Items from a "server": the cities that start with the text, after a moment.
const found = shallowRef<City[]>(cities)
const loading = ref(false)
let last = 0
function lookUp(text: string) {
  const call = ++last
  loading.value = true
  setTimeout(() => {
    if (call !== last) return
    found.value = cities.filter((city) => city.label.toLowerCase().startsWith(text.toLowerCase()))
    loading.value = false
  }, 300)
}

// Places from a "server", twenty at a time, after a moment.
const places = Array.from({ length: 60 }, (_, index) => ({
  value: index + 1,
  label: `Place ${index + 1}`,
}))
const shownPlaces = shallowRef(places.slice(0, 20))
const pagedLoading = ref(false)
const asked = ref(0)
function loadMore({ signal }: { signal: AbortSignal }) {
  pagedLoading.value = true
  asked.value++
  const timer = setTimeout(() => {
    shownPlaces.value = places.slice(0, shownPlaces.value.length + 20)
    pagedLoading.value = false
  }, 200)
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    pagedLoading.value = false
  })
}

// The same "server" for several towns: a picked town stays a tag when the results leave it out.
const foundMany = shallowRef<City[]>(cities)
const loadingMany = ref(false)
let lastMany = 0
function lookUpMany(text: string) {
  const call = ++lastMany
  loadingMany.value = true
  setTimeout(() => {
    if (call !== lastMany) return
    foundMany.value = cities.filter((city) =>
      city.label.toLowerCase().startsWith(text.toLowerCase()),
    )
    loadingMany.value = false
  }, 300)
}

function submit(event: Event) {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
function noSamarqand(value: number | null) {
  if (value !== 2) picky.value = value
}
</script>

<template>
  <section aria-label="Search">
    <h2>Combobox</h2>
    <form @submit.prevent="submit">
      <Field label="Town" description="Type a part of the name.">
        <Combobox
          v-model="town"
          name="town"
          :items="cities"
          required
          placeholder="Search"
          @search-change="search = $event"
        />
      </Field>
      <Combobox
        label="Region"
        name="region"
        :items="regions"
        default-value="fg"
        empty-label="Nothing found"
      />
      <!-- The app takes no Samarqand. -->
      <Combobox
        label="Picky"
        name="picky"
        :items="cities"
        :model-value="picky"
        @update:model-value="noSamarqand"
      />
      <Combobox
        label="Remote"
        name="remote"
        :items="found"
        :filter="false"
        :loading="loading"
        @search-change="lookUp"
      >
        <template #item="{ item }">{{ item.label }} ({{ item.region }})</template>
      </Combobox>
      <Combobox
        label="Paged"
        name="paged"
        :items="shownPlaces"
        :loading="pagedLoading"
        :has-more="shownPlaces.length < places.length"
        @load-more="loadMore"
      >
        <template #loading><span data-testid="spinner">Loading more…</span></template>
      </Combobox>
      <Combobox label="Many" :items="manyItems" virtual />
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <form aria-label="Stops">
      <Combobox v-model="towns" label="Stops" name="towns" multiple :items="cities" placeholder="Add a town" />
      <Combobox
        label="Found stops"
        name="remote-towns"
        multiple
        :items="foundMany"
        :filter="false"
        :loading="loadingMany"
        @search-change="lookUpMany"
      />
      <Combobox label="Fixed stops" multiple readonly :items="cities" :default-value="[1, 2]" />
      <Button type="reset">Start the stops again</Button>
    </form>
    <!-- A button that empties the value; none where the value cannot change. -->
    <Combobox label="Depot" name="depot" :items="cities" :default-value="2" clearable />
    <Combobox label="Fixed depot" :items="cities" :default-value="2" readonly clearable />
    <Combobox label="Closed depot" :items="cities" :default-value="2" disabled clearable />
    <output data-testid="stops-state">{{ JSON.stringify(towns) }}</output>
    <output data-testid="search">{{ sent }}</output>
    <output data-testid="search-state">{{ JSON.stringify({ town, search, picky }) }}</output>
    <output data-testid="paged-state">
      {{ JSON.stringify({ count: shownPlaces.length, asked }) }}
    </output>
  </section>
</template>
