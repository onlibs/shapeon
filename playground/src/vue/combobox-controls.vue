<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { Combobox } from '@shapeon/vue/combobox'
import { Field } from '@shapeon/vue/field'
import { ref, shallowRef } from 'vue'
import { type City, cities, regions } from '../data'

const sent = ref('')
const town = ref<number | null>(null)
const search = ref('')
const picky = ref<number | null>(1)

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
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <output data-testid="search">{{ sent }}</output>
    <output data-testid="search-state">{{ JSON.stringify({ town, search, picky }) }}</output>
  </section>
</template>
