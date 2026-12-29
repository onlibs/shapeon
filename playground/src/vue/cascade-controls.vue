<script setup lang="ts">
import { Button } from '@shapeon/vue/button'
import { CascadeSelect } from '@shapeon/vue/cascade-select'
import { Field } from '@shapeon/vue/field'
import { ref } from 'vue'
import { addresses, lazyRegions, loadPlaces } from '../data'

const sent = ref('')
const address = ref<string[] | null>(null)
const delivery = ref<string[] | null>(null)
const submit = (event: Event) => {
  sent.value = JSON.stringify([...new FormData(event.currentTarget as HTMLFormElement)])
}
</script>

<template>
  <section aria-label="Cascades">
    <h2>CascadeSelect</h2>
    <form @submit.prevent="submit">
      <Field label="Address" description="A region, a district, then a mahalla.">
        <CascadeSelect
          v-model="address"
          name="address"
          required
          searchable
          clearable
          :items="addresses"
        />
      </Field>
      <Field label="Area">
        <CascadeSelect name="area" any-level :items="addresses" :default-value="['samarkand']" />
      </Field>
      <Field label="Delivery">
        <CascadeSelect
          v-model="delivery"
          name="delivery"
          :items="lazyRegions"
          :load-children="loadPlaces"
        />
      </Field>
      <Field label="Saved place">
        <CascadeSelect
          name="saved"
          :items="lazyRegions"
          :load-children="loadPlaces"
          :default-value="['namangan', 'chust']"
        />
      </Field>
      <div class="row">
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </div>
    </form>
    <Field label="Fixed place">
      <CascadeSelect :items="addresses" :default-value="['tashkent', 'mirzo']" readonly />
    </Field>
    <Field label="Closed place">
      <CascadeSelect :items="addresses" :default-value="['tashkent', 'mirzo']" disabled />
    </Field>
    <output data-testid="cascades">{{ sent }}</output>
    <output data-testid="cascades-state">{{ JSON.stringify({ address, delivery }) }}</output>
  </section>
</template>
